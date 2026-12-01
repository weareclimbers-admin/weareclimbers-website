import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { PREORDER_FLOW, PREORDER_PACK, FETES_SALE } from '@/lib/preorder'
import { sendCapiEvent } from '@/lib/meta-capi'
import { SHOP_CONTENT } from '@/lib/meta-content'
import { sendEmail } from '@/lib/email/send'
import { WAC_CONTACT_EMAIL } from '@/lib/email/wacEmail'
import { markNotified, readNotified } from '@/lib/email/notified'
import { capitalize, safeFirstName } from '@/lib/email/templates/common'
import {
  buildOrderConfirmationEmail,
  buildPaymentFailedEmail,
  buildPreorderInternalEmail,
  buildRefundEmail,
  buildRefundInternalEmail,
  type OrderConfirmationData,
} from '@/lib/email/templates/order'

// Webhook Stripe DÉDIÉ au site (endpoint + whsec distincts des Cloud Functions
// coach — ne jamais partager). Les events Stripe sont broadcastés à tout le
// compte : on ne traite QUE les paiements portant metadata.flow = 'preorder_v2',
// tout le reste (abonnements coach, bracelet) est ignoré silencieusement en 200.
//
// Events à abonner sur l'endpoint (minimum nécessaire) :
//   checkout.session.completed
//   checkout.session.async_payment_succeeded
//   checkout.session.async_payment_failed
//   charge.refunded
//
// Variables d'env requises : STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET (le whsec
// de CET endpoint) + RESEND_API_KEY (e-mails). Optionnelles : EMAIL_FROM,
// BREVO_PREORDER_LIST_ID (liste « clients pré-commande »), PREORDER_NOTIFY_TO
// (fallback julien@weareclimbers.fr).

/**
 * Délai de livraison annoncé dans l'e-mail selon la vente : précommande des fêtes
 * (metadata price_tier, CGV §4.2) ou pré-commande d'octobre (fenêtre historique).
 */
function deliverySchedule(session: Stripe.Checkout.Session): OrderConfirmationData['schedule'] {
  switch (session.metadata?.price_tier) {
    case 'flash-159':
      return { label: 'Livraison prévue', value: 'Avant Noël', detail: capitalize(FETES_SALE.flash.delivery) }
    case 'standard-179':
      return {
        label: 'Livraison prévue',
        value: `Au plus tard le ${FETES_SALE.standard.deliveryDeadline}`,
        detail: FETES_SALE.standard.delivery,
      }
    default:
      return PREORDER_PACK.deliveryWindow
        ? { label: 'Expédition estimée', value: PREORDER_PACK.deliveryWindow }
        : null
  }
}

/** Infos de livraison — l'emplacement varie selon la version d'API Stripe
 *  (session.shipping_details → session.collected_information.shipping_details). */
interface ShippingInfo {
  name?: string | null
  address?: {
    line1?: string | null
    line2?: string | null
    postal_code?: string | null
    city?: string | null
    state?: string | null
    country?: string | null
  } | null
}

function getShippingInfo(session: Stripe.Checkout.Session): ShippingInfo | undefined {
  const s = session as unknown as {
    collected_information?: { shipping_details?: ShippingInfo | null } | null
    shipping_details?: ShippingInfo | null
  }
  return s.collected_information?.shipping_details ?? s.shipping_details ?? undefined
}

function formatAddress(session: Stripe.Checkout.Session): string {
  // Mode relais : pas d'adresse de livraison collectée → adresse de facturation.
  const addr = getShippingInfo(session)?.address ?? session.customer_details?.address
  if (!addr) return '—'
  return (
    [addr.line1, addr.line2, `${addr.postal_code ?? ''} ${addr.city ?? ''}`.trim(), addr.country]
      .filter(Boolean)
      .join(', ') || '—'
  )
}

function formatEur(amountInCents: number | null | undefined): string {
  if (amountInCents === null || amountInCents === undefined) return '—'
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amountInCents / 100)
}

function customerName(session: Stripe.Checkout.Session): string {
  return getShippingInfo(session)?.name || session.customer_details?.name || ''
}

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | undefined {
  return typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
}

function dashboardPaymentUrl(paymentIntentId: string | undefined | null): string | null {
  return paymentIntentId ? `https://dashboard.stripe.com/payments/${paymentIntentId}` : null
}

function shopNotifyTo(): string {
  return process.env.PREORDER_NOTIFY_TO || 'julien@weareclimbers.fr'
}

/** Données lues par API en complément du payload (line items + facture). */
interface OrderExtras {
  /** « 1 × Prévente — Bracelet + App WAC » ; vide si illisible. */
  quantityLabel: string
  invoicePdfUrl: string | null
  invoiceHostedUrl: string | null
}

async function buildOrderExtras(session: Stripe.Checkout.Session): Promise<OrderExtras> {
  const extras: OrderExtras = { quantityLabel: '', invoicePdfUrl: null, invoiceHostedUrl: null }

  try {
    const lineItems = await getStripe().checkout.sessions.listLineItems(session.id, { limit: 10 })
    extras.quantityLabel = lineItems.data.map((li) => `${li.quantity ?? 1} × ${li.description}`).join(' + ')
  } catch (err) {
    console.error('stripe-webhook: lecture line items impossible', err)
  }

  // Facture générée par invoice_creation (route checkout) — le PDF est hébergé
  // par Stripe, accessible sans authentification : on peut le lier dans l'email client.
  try {
    const invoiceId = typeof session.invoice === 'string' ? session.invoice : session.invoice?.id
    if (invoiceId) {
      const invoice = await getStripe().invoices.retrieve(invoiceId)
      extras.invoicePdfUrl = invoice.invoice_pdf ?? null
      extras.invoiceHostedUrl = invoice.hosted_invoice_url ?? null
    }
  } catch (err) {
    console.error('stripe-webhook: lecture facture impossible', err)
  }

  return extras
}

/**
 * Notification interne « nouvelle pré-commande » (ou « paiement échoué »).
 * Best-effort, ne lève jamais : la commande est déjà payée côté Stripe, un
 * échec d'e-mail ne doit rien casser. Un event rejoué dans les 24 h ne double
 * pas l'e-mail (clé d'idempotence Resend).
 */
async function notifyNewPreorder(
  session: Stripe.Checkout.Session,
  extras: OrderExtras,
  kind: 'paid' | 'payment_failed' = 'paid',
) {
  try {
    const addr = getShippingInfo(session)?.address

    // Garde-fou zone : un client DOM qui choisit la zone « France métropolitaine »
    // (pays FR + code postal 97x/98x) paie la TVA métropole et le port métropole
    // à tort → à traiter à la main (ajustement/remboursement partiel).
    const zone = session.metadata?.zone ?? '—'
    const domLeak = zone === 'fr' && addr?.country === 'FR' && /^9[78]/.test(addr?.postal_code ?? '')

    const relay = session.metadata?.relay_point_code
      ? `${session.metadata.relay_name || '—'} — ${session.metadata.relay_zip || ''} ${session.metadata.relay_city || ''} (n° ${session.metadata.relay_point_code}, ${session.metadata.relay_country || ''})`
      : null

    const tier = session.metadata?.price_tier
    const priceLabel = tier
      ? tier === 'flash-159'
        ? `${FETES_SALE.flash.priceTtc} € (prix réduit, livraison avant Noël)`
        : `${PREORDER_PACK.priceTtc} €`
      : null

    const email = buildPreorderInternalEmail({
      kind,
      customerName: customerName(session),
      customerEmail: session.customer_details?.email || '',
      phone: session.customer_details?.phone || '',
      items: extras.quantityLabel,
      total: formatEur(session.amount_total),
      partnerOffer: session.metadata?.partner_offer || null,
      priceLabel,
      zone: session.metadata?.shipping_mode ? `${zone} · ${session.metadata.shipping_mode}` : zone,
      relay,
      address: formatAddress(session),
      invoiceUrl: extras.invoiceHostedUrl,
      paymentUrl: dashboardPaymentUrl(paymentIntentIdOf(session)),
      sessionId: session.id,
      domLeak,
    })

    await sendEmail({
      tag: 'stripe-webhook/prevente-interne',
      to: shopNotifyTo(),
      email,
      replyTo: session.customer_details?.email,
      fromName: 'Boutique WAC',
      idempotencyKey: `preorder-internal/${session.id}/${kind}`,
    })
  } catch (err) {
    console.error('stripe-webhook: échec notification interne', err)
  }
}

/**
 * Email de confirmation CUSTOM au client (décision Julien 14/08) : récap de
 * commande + lien vers la facture Stripe (PDF hébergé par Stripe). On n'active
 * pas les emails automatiques du compte Stripe : réglage partagé avec le coach.
 * Best-effort : le reçu de paiement reste consultable côté Stripe quoi qu'il arrive.
 */
async function sendCustomerConfirmation(session: Stripe.Checkout.Session, extras: OrderExtras) {
  const customerEmail = session.customer_details?.email
  if (!customerEmail) return

  try {
    const m = session.metadata
    const relayPlace = [m?.relay_name, `${m?.relay_zip ?? ''} ${m?.relay_city ?? ''}`.trim()]
      .filter(Boolean)
      .join(', ')

    const email = buildOrderConfirmationEmail({
      firstName: safeFirstName(session.customer_details?.name),
      customerEmail,
      items: extras.quantityLabel,
      total: formatEur(session.amount_total),
      delivery: m?.relay_point_code
        ? { value: 'Point relais', detail: relayPlace }
        : { value: 'À domicile', detail: formatAddress(session) },
      schedule: deliverySchedule(session),
      invoiceUrl: extras.invoicePdfUrl || extras.invoiceHostedUrl,
      // Achat via créateur partenaire : 3 mois premium octroyés par e-mail (CF app).
      premiumMonths: m?.grant_premium_months === '3' ? 3 : null,
    })

    await sendEmail({
      tag: 'stripe-webhook/confirmation',
      to: customerEmail,
      email,
      replyTo: WAC_CONTACT_EMAIL,
      idempotencyKey: `order-confirmation/${session.id}`,
    })
  } catch (err) {
    console.error('stripe-webhook: échec confirmation client', err)
  }
}

/** Paiement asynchrone échoué : le client est invité à repasser commande. Best-effort. */
async function sendPaymentFailed(session: Stripe.Checkout.Session, extras: OrderExtras) {
  const customerEmail = session.customer_details?.email
  if (!customerEmail) return

  try {
    const email = buildPaymentFailedEmail({
      firstName: safeFirstName(session.customer_details?.name),
      items: extras.quantityLabel,
      total: formatEur(session.amount_total),
    })
    await sendEmail({
      tag: 'stripe-webhook/paiement-echoue',
      to: customerEmail,
      email,
      replyTo: WAC_CONTACT_EMAIL,
      idempotencyKey: `payment-failed/${session.id}`,
    })
  } catch (err) {
    console.error('stripe-webhook: échec e-mail paiement échoué', err)
  }
}

/** Session Checkout d'un PaymentIntent (nom, e-mail, metadata de la commande). */
async function findSessionByPaymentIntent(paymentIntentId: string): Promise<Stripe.Checkout.Session | null> {
  try {
    const sessions = await getStripe().checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 })
    return sessions.data[0] ?? null
  } catch (err) {
    console.error('stripe-webhook: lecture de la session du paiement impossible', err)
    return null
  }
}

/**
 * Remboursement (total ou partiel) d'une précommande : e-mail au client avec le
 * montant + alerte interne. Une fois par remboursement : le cumul remboursé
 * (charge.amount_refunded) sert de jeton, mémorisé sur le PaymentIntent.
 */
async function handleRefund(event: Stripe.Event) {
  const charge = event.data.object as Stripe.Charge
  const paymentIntentId =
    typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id
  if (!paymentIntentId) return

  // Filtre du flux : la charge porte en principe la metadata du PaymentIntent ;
  // sinon on la lit sur la session Checkout (droit déjà utilisé par le site).
  if (charge.metadata?.flow && charge.metadata.flow !== PREORDER_FLOW) return
  const session = await findSessionByPaymentIntent(paymentIntentId)
  if ((charge.metadata?.flow || session?.metadata?.flow) !== PREORDER_FLOW) return

  // Un jeton par destinataire, indexé sur le cumul remboursé (unique par remboursement).
  const clientToken = `refund_${charge.amount_refunded}`
  const internalToken = `refund_${charge.amount_refunded}_int`
  const already = await readNotified(paymentIntentId) // null : illisible, on envoie quand même
  if (already?.includes(clientToken) && already.includes(internalToken)) {
    console.log('stripe-webhook: remboursement déjà notifié', paymentIntentId, charge.amount_refunded)
    return
  }

  // Montant de CE remboursement = cumul actuel − cumul précédent.
  const previous = (event.data.previous_attributes as { amount_refunded?: number } | undefined)?.amount_refunded
  const thisRefund =
    typeof previous === 'number' && charge.amount_refunded > previous
      ? charge.amount_refunded - previous
      : charge.amount_refunded

  const customerEmail =
    session?.customer_details?.email || charge.billing_details?.email || charge.receipt_email || ''
  const name = (session ? customerName(session) : '') || charge.billing_details?.name || ''
  const amounts = {
    amount: formatEur(thisRefund),
    full: charge.refunded,
    totalPaid: formatEur(charge.amount),
    totalRefunded: formatEur(charge.amount_refunded),
  }

  const sent: string[] = []
  if (customerEmail && !already?.includes(clientToken)) {
    const result = await sendEmail({
      tag: 'stripe-webhook/remboursement',
      to: customerEmail,
      email: buildRefundEmail({ firstName: safeFirstName(name), ...amounts }),
      replyTo: WAC_CONTACT_EMAIL,
      idempotencyKey: `refund/${charge.id}/${charge.amount_refunded}`,
    })
    if (result.ok) sent.push(clientToken)
  }

  if (!already?.includes(internalToken)) {
    const internal = await sendEmail({
      tag: 'stripe-webhook/remboursement-interne',
      to: shopNotifyTo(),
      email: buildRefundInternalEmail({
        customerName: name,
        customerEmail,
        customerNotified: sent.includes(clientToken) || Boolean(already?.includes(clientToken)),
        paymentUrl: dashboardPaymentUrl(paymentIntentId),
        ...amounts,
      }),
      replyTo: customerEmail,
      fromName: 'Boutique WAC',
      idempotencyKey: `refund-internal/${charge.id}/${charge.amount_refunded}`,
    })
    if (internal.ok) sent.push(internalToken)
  }

  await markNotified(paymentIntentId, sent)
}

/**
 * Ajout du client à la liste Brevo « clients pré-commande » (distincte de la
 * liste d'attente #11 et de la liste coachs #10). Nécessite BREVO_API_KEY +
 * BREVO_PREORDER_LIST_ID — skip silencieux (loggé) tant que la liste n'existe pas.
 */
async function addToBrevoPreorderList(session: Stripe.Checkout.Session) {
  const apiKey = process.env.BREVO_API_KEY
  const listId = process.env.BREVO_PREORDER_LIST_ID
  const email = session.customer_details?.email
  if (!email) return
  if (!apiKey || !listId) {
    const missing = [!apiKey && 'BREVO_API_KEY', !listId && 'BREVO_PREORDER_LIST_ID']
      .filter(Boolean)
      .join(' + ')
    // En local c'est attendu : BREVO_API_KEY ne vit que dans Vercel (choix post-purge git).
    console.error(`stripe-webhook: ${missing} absente(s) — client non ajouté à la liste Brevo`)
    return
  }

  try {
    const firstName = (session.customer_details?.name || '').trim().split(/\s+/)[0] || ''
    const response = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        email: email.toLowerCase().trim(),
        attributes: { PRENOM: firstName },
        listIds: [parseInt(listId)],
        updateEnabled: true, // déjà en liste d'attente → le contact gagne juste la liste clients
      }),
    })
    if (!response.ok && response.status !== 204) {
      console.error('stripe-webhook: Brevo a refusé le contact', response.status, await response.text())
    }
  } catch (err) {
    console.error('stripe-webhook: échec ajout Brevo', err)
  }
}

/**
 * Meta CAPI — Purchase serveur (le canal le plus fiable : déclenché à la
 * confirmation Stripe, contourne adblockers/iOS/refus JS). Dédoublonné avec le
 * pixel navigateur via event_id = purchase_<session_id>, identique des deux côtés.
 *
 * Gaté sur le consentement marketing capturé au checkout (metadata.fb_consent).
 * Les signaux _fbp/_fbc/IP/UA viennent aussi de la metadata : le webhook n'a
 * pas le navigateur du client. Best-effort — sendCapiEvent ne lève jamais.
 */
async function sendPurchaseCapi(session: Stripe.Checkout.Session) {
  if (session.metadata?.fb_consent !== 'granted') return
  const value = session.amount_total != null ? session.amount_total / 100 : null
  if (value === null) return // Purchase exige une valeur monétaire

  const details = session.customer_details
  const addr = getShippingInfo(session)?.address ?? details?.address
  const nameParts = (details?.name || '').trim().split(/\s+/).filter(Boolean)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.weareclimbers.fr'

  await sendCapiEvent({
    eventName: 'Purchase',
    eventId: `purchase_${session.id}`,
    eventSourceUrl: `${siteUrl}/boutique/merci`,
    userData: {
      email: details?.email,
      phone: details?.phone,
      firstName: nameParts[0] ?? null,
      lastName: nameParts.length > 1 ? nameParts.slice(1).join(' ') : null,
      city: addr?.city,
      zip: addr?.postal_code,
      country: addr?.country,
      fbp: session.metadata?.fb_fbp ?? null,
      fbc: session.metadata?.fb_fbc ?? null,
      clientIp: session.metadata?.fb_client_ip ?? null,
      userAgent: session.metadata?.fb_client_ua ?? null,
    },
    customData: {
      ...SHOP_CONTENT,
      value,
      currency: (session.currency ?? 'eur').toUpperCase(),
      order_id: session.id,
    },
  })
}

async function handlePaidPreorder(session: Stripe.Checkout.Session) {
  const extras = await buildOrderExtras(session)
  // Chaque étape est best-effort : la commande est payée, rien ne doit lever.
  await notifyNewPreorder(session, extras)
  await sendCustomerConfirmation(session, extras)
  await addToBrevoPreorderList(session)
  await sendPurchaseCapi(session)
  // Compteur « grimpeurs ont déjà choisi WAC » de la boutique : à jour dès l'achat.
  try {
    revalidatePath('/boutique')
  } catch (err) {
    console.error('stripe-webhook: revalidation /boutique impossible', err)
  }
  // NB : l'expédition n'est PAS créée ici. Modèle « carnet de commandes » : les
  // étiquettes Boxtal sont générées en lot via scripts/create-boxtal-shipments.mjs.
}

export async function POST(request: NextRequest) {
  const whsec = process.env.STRIPE_WEBHOOK_SECRET
  if (!whsec) {
    console.error('stripe-webhook: STRIPE_WEBHOOK_SECRET manquante')
    return NextResponse.json({ error: 'Configuration serveur manquante' }, { status: 500 })
  }

  const signature = request.headers.get('stripe-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Signature manquante' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    const payload = await request.text()
    event = getStripe().webhooks.constructEvent(payload, signature, whsec)
  } catch (err) {
    console.error('stripe-webhook: signature invalide', err)
    return NextResponse.json({ error: 'Signature invalide' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.metadata?.flow !== PREORDER_FLOW) break // autre flux du compte → ignorer
        // completed avec payment_status 'unpaid' = moyen de paiement asynchrone :
        // on attend async_payment_succeeded pour considérer la commande payée.
        if (session.payment_status === 'paid') {
          await handlePaidPreorder(session)
        }
        break
      }
      case 'checkout.session.async_payment_failed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.metadata?.flow !== PREORDER_FLOW) break
        const extras = await buildOrderExtras(session)
        await notifyNewPreorder(session, extras, 'payment_failed')
        await sendPaymentFailed(session, extras)
        break
      }
      case 'charge.refunded':
        await handleRefund(event)
        break
      default:
        // Event non géré (abonné par erreur ou ajouté plus tard) : 200 sans action.
        break
    }
  } catch (err) {
    // Erreur de traitement APRÈS signature valide : on log mais on renvoie 200 —
    // le paiement est déjà acté côté Stripe, et un 500 ferait rejouer l'event en
    // boucle (le traitement ici est de la notification best-effort, pas du critique).
    console.error('stripe-webhook: erreur de traitement', event.type, err)
  }

  return NextResponse.json({ received: true }, { status: 200 })
}

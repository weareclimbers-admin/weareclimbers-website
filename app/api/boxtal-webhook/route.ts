import { NextRequest, NextResponse, after } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { verifyWebhookSignature, type BoxtalTrackingStatus } from '@/lib/boxtal'
import { isEmailConfigured, sendEmail } from '@/lib/email/send'
import { WAC_CONTACT_EMAIL, type RenderedEmail } from '@/lib/email/wacEmail'
import { markNotified, readNotified } from '@/lib/email/notified'
import { safeFirstName } from '@/lib/email/templates/common'
import {
  buildDeliveredEmail,
  buildFailedAttemptEmail,
  buildPickupPointEmail,
  buildReturnedEmail,
  buildShippedEmail,
  buildShippingAlertEmail,
  type ShippingNoticeData,
} from '@/lib/email/templates/shipping'

// Webhook Boxtal — suivi des colis (TRACKING_CHANGED) et documents (DOCUMENT_CREATED).
// Sécurité : en-tête `x-bxt-signature` = HMAC SHA256 du corps BRUT, secret =
// BOXTAL_WEBHOOK_SECRET (le même fourni à la souscription, cf. scripts/setup-boxtal-webhooks.mjs).
// Boxtal exige une réponse 2xx en < 2 s → on répond tout de suite et l'email de
// suivi part APRÈS la réponse via after(). Une souscription ne reçoit que les
// events des commandes créées par la MÊME app API v3.
//
// Dédoublonnage : chaque statut notifié est mémorisé sur le PaymentIntent Stripe
// (lib/email/notified.ts) ; un statut déjà notifié ne repart jamais. Les envois
// rapprochés (event rejoué) sont aussi couverts par la clé d'idempotence Resend.
//
// ⚠️ Non testable en localhost (Boxtal doit joindre une URL publique) : à valider
// en preview/prod, après avoir créé la souscription avec le script dédié.

/**
 * Statuts de suivi qui déclenchent un e-mail : au client (jalons utiles) et/ou en
 * interne (colis retourné, incident). ANNOUNCED, IN_TRANSIT et OUT_FOR_DELIVERY
 * ne déclenchent rien.
 *
 * `code` : jeton court mémorisé sur le PaymentIntent (lib/email/notified.ts).
 * `rank` : avancement du colis. Un e-mail client n'est pas envoyé si un statut
 * plus avancé a déjà été notifié (event Boxtal arrivé en retard : pas de « en
 * route » après « livré », pas de « livré » après « retourné »).
 */
const TRACKING_PLAN: Partial<
  Record<
    BoxtalTrackingStatus,
    { code: string; rank: number; client?: (d: ShippingNoticeData) => RenderedEmail; internal?: boolean }
  >
> = {
  SHIPPED: { code: 'shipped', rank: 1, client: buildShippedEmail },
  REACHED_DELIVERY_PICKUP_POINT: { code: 'pickup', rank: 2, client: buildPickupPointEmail },
  FAILED_ATTEMPT: { code: 'failed_attempt', rank: 2, client: buildFailedAttemptEmail },
  DELIVERED: { code: 'delivered', rank: 3, client: buildDeliveredEmail },
  RETURNED: { code: 'returned', rank: 4, client: buildReturnedEmail, internal: true },
  EXCEPTION: { code: 'exception', rank: 0, internal: true },
}

/** Avancement le plus haut déjà notifié au client (0 si aucun). */
function notifiedRank(tokens: string[]): number {
  return Math.max(
    0,
    ...Object.values(TRACKING_PLAN)
      .filter((p) => p?.client && tokens.includes(`track_${p.code}`))
      .map((p) => p?.rank ?? 0),
  )
}

interface BoxtalTrackingEvent {
  type?: string
  shipmentExternalId?: string
  shippingOrderId?: string
  payload?: {
    trackings?: {
      status?: string
      message?: string
      trackingNumber?: string
      packageTrackingUrl?: string
    }[]
  }
}

/** Commande retrouvée via l'id PaymentIntent (= shipmentExternalId). */
interface OrderCustomer {
  email: string
  name: string
  relay: ShippingNoticeData['relay']
}

async function findCustomer(paymentIntentId: string): Promise<OrderCustomer | null> {
  try {
    const sessions = await getStripe().checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 })
    const session: Stripe.Checkout.Session | undefined = sessions.data[0]
    const email = session?.customer_details?.email
    if (!email) {
      console.error('boxtal-webhook: commande ou e-mail client introuvable pour', paymentIntentId)
      return null
    }
    const m = session.metadata
    const place = `${m?.relay_zip ?? ''} ${m?.relay_city ?? ''}`.trim()
    return {
      email,
      name: session.customer_details?.name || '',
      relay: m?.relay_point_code ? { name: m.relay_name || 'Point relais', place } : null,
    }
  } catch (err) {
    console.error('boxtal-webhook: lookup client impossible', err)
    return null
  }
}

async function notifyTracking(event: BoxtalTrackingEvent) {
  const tracking = event.payload?.trackings?.[0]
  const status = tracking?.status as BoxtalTrackingStatus | undefined
  const plan = status ? TRACKING_PLAN[status] : undefined
  if (!status || !plan) return // statut intermédiaire (IN_TRANSIT, etc.) → pas d'email

  const paymentIntentId = event.shipmentExternalId
  if (!paymentIntentId) return
  // Sans clé Resend, ne rien mémoriser : le statut doit pouvoir partir plus tard.
  if (!isEmailConfigured()) {
    console.error('boxtal-webhook: RESEND_API_KEY absente, suivi non notifié', status)
    return
  }

  // Un jeton par destinataire : une alerte interne ratée n'est pas masquée par
  // l'e-mail client parti (et inversement).
  const clientToken = `track_${plan.code}`
  const internalToken = `track_${plan.code}_int`
  const already = await readNotified(paymentIntentId) // null : illisible, on envoie quand même

  const lateEvent = Boolean(already && notifiedRank(already) > plan.rank)
  const wantClient = Boolean(plan.client) && !already?.includes(clientToken) && !lateEvent
  const wantInternal = Boolean(plan.internal) && !already?.includes(internalToken)
  if (!wantClient && !wantInternal) {
    console.log('boxtal-webhook: statut déjà notifié ou dépassé', paymentIntentId, status)
    return
  }

  const customer = await findCustomer(paymentIntentId)
  const trackingNumber = tracking?.trackingNumber || null
  const trackingUrl = tracking?.packageTrackingUrl || null
  const sent: string[] = []

  if (wantClient && plan.client && customer) {
    const result = await sendEmail({
      tag: `boxtal-webhook/${status}`,
      to: customer.email,
      email: plan.client({
        firstName: safeFirstName(customer.name),
        trackingNumber,
        trackingUrl,
        relay: customer.relay,
      }),
      replyTo: WAC_CONTACT_EMAIL,
      idempotencyKey: `tracking/${paymentIntentId}/${status}/client`,
    })
    if (result.ok) sent.push(clientToken)
  }

  if (wantInternal && (status === 'RETURNED' || status === 'EXCEPTION')) {
    const result = await sendEmail({
      tag: `boxtal-webhook/${status}-interne`,
      to: process.env.PREORDER_NOTIFY_TO || 'julien@weareclimbers.fr',
      email: buildShippingAlertEmail({
        status,
        customerName: customer?.name || '',
        customerEmail: customer?.email || '',
        trackingNumber,
        trackingUrl,
        carrierMessage: tracking?.message || null,
        shippingOrderId: event.shippingOrderId || null,
        customerNotified: sent.includes(clientToken) || Boolean(already?.includes(clientToken)),
        paymentUrl: `https://dashboard.stripe.com/payments/${paymentIntentId}`,
      }),
      replyTo: customer?.email,
      fromName: 'Suivi Boxtal WAC',
      idempotencyKey: `tracking/${paymentIntentId}/${status}/interne`,
    })
    if (result.ok) sent.push(internalToken)
  }

  await markNotified(paymentIntentId, sent)
}

export async function POST(request: NextRequest) {
  const secret = process.env.BOXTAL_WEBHOOK_SECRET
  if (!secret) {
    console.error('boxtal-webhook: BOXTAL_WEBHOOK_SECRET manquante')
    return NextResponse.json({ error: 'Configuration serveur manquante' }, { status: 500 })
  }

  const raw = await request.text()
  const signature = request.headers.get('x-bxt-signature')
  if (!verifyWebhookSignature(raw, signature, secret)) {
    return NextResponse.json({ error: 'Signature invalide' }, { status: 401 })
  }

  let event: BoxtalTrackingEvent
  try {
    event = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Corps illisible' }, { status: 400 })
  }

  // Réponse rapide (< 2 s exigé par Boxtal) : l'email part APRÈS la réponse.
  if (event.type === 'TRACKING_CHANGED') {
    after(() => notifyTracking(event).catch((err) => console.error('boxtal-webhook: échec notif suivi', err)))
  }
  // DOCUMENT_CREATED : non traité ici (étiquettes récupérées par le script d'expédition).

  return NextResponse.json({ received: true }, { status: 200 })
}

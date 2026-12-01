/**
 * Prévisualisation de TOUS les e-mails du site, avec des données fictives.
 * Aucun envoi, aucun appel réseau : les modèles sont des fonctions pures.
 *
 *   npx --yes tsx scripts/email/preview-all.ts <dossier de sortie>
 *
 * Écrit un .html et un .txt par e-mail, plus un index.html cliquable.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { escapeHtml, WAC_EMAIL_VERSION, type RenderedEmail } from '../../lib/email/wacEmail'
import {
  buildOrderConfirmationEmail,
  buildPaymentFailedEmail,
  buildPreorderInternalEmail,
  buildRefundEmail,
  buildRefundInternalEmail,
} from '../../lib/email/templates/order'
import {
  buildDeliveredEmail,
  buildFailedAttemptEmail,
  buildPickupPointEmail,
  buildReturnedEmail,
  buildShippedEmail,
  buildShippingAlertEmail,
  type ShippingNoticeData,
} from '../../lib/email/templates/shipping'
import {
  buildCoachLeadAckEmail,
  buildCoachLeadInternalEmail,
  buildContactAckEmail,
  buildContactInternalEmail,
} from '../../lib/email/templates/leads'

const outDir = process.argv[2]
if (!outDir) {
  console.error('Usage : npx --yes tsx scripts/email/preview-all.ts <dossier de sortie>')
  process.exit(1)
}

// ── Données fictives ────────────────────────────────────────────────────────

const FIRST = 'Camille'
const CUSTOMER = 'Camille Martin'
const EMAIL = 'camille.martin@example.com'
const PI = 'pi_3FAKEpreview000000000000'
const DASHBOARD = `https://dashboard.stripe.com/payments/${PI}`
const ITEMS = '1 × Prévente — Bracelet + App WAC'
const TOTAL = '179,00 €'
const TRACKING: ShippingNoticeData = {
  firstName: FIRST,
  trackingNumber: 'XY123456789FR',
  trackingUrl: 'https://www.boxtal.com/fr/fr/suivi-colis?ref=XY123456789FR',
  relay: { name: 'Tabac Presse du Port', place: '64210 Bidart' },
}

interface Preview {
  file: string
  group: string
  trigger: string
  email: RenderedEmail
}

const previews: Preview[] = [
  {
    file: 'commande-confirmee',
    group: 'Boutique (Stripe)',
    trigger: 'checkout.session.completed payé (ou async_payment_succeeded), client',
    email: buildOrderConfirmationEmail({
      firstName: FIRST,
      customerEmail: EMAIL,
      items: ITEMS,
      total: TOTAL,
      delivery: { value: 'Point relais', detail: 'Tabac Presse du Port, 64210 Bidart' },
      schedule: {
        label: 'Livraison prévue',
        value: 'Au plus tard le 15 janvier 2027',
        detail: 'On fait tout pour te livrer avant les fêtes, selon les délais d’approvisionnement de notre fournisseur.',
      },
      invoiceUrl: 'https://pay.stripe.com/invoice/acct_fake/invst_fake/pdf',
      premiumMonths: 3,
    }),
  },
  {
    file: 'commande-confirmee-domicile',
    group: 'Boutique (Stripe)',
    trigger: 'Variante : livraison à domicile, prix réduit avant Noël, sans offre premium',
    email: buildOrderConfirmationEmail({
      firstName: FIRST,
      customerEmail: EMAIL,
      items: ITEMS,
      total: '159,00 €',
      delivery: { value: 'À domicile', detail: '12 rue des Grimpeurs, 64210 Bidart, FR' },
      schedule: { label: 'Livraison prévue', value: 'Avant Noël', detail: 'Entre le 11 et le 18 décembre' },
      invoiceUrl: 'https://pay.stripe.com/invoice/acct_fake/invst_fake/pdf',
      premiumMonths: null,
    }),
  },
  {
    file: 'prevente-interne',
    group: 'Boutique (Stripe)',
    trigger: 'Même événement, alerte interne (PREORDER_NOTIFY_TO)',
    email: buildPreorderInternalEmail({
      kind: 'paid',
      customerName: CUSTOMER,
      customerEmail: EMAIL,
      phone: '+33 6 12 34 56 78',
      items: ITEMS,
      total: TOTAL,
      partnerOffer: 'createur-exemple',
      priceLabel: '179 €',
      zone: 'fr · relay',
      relay: 'Tabac Presse du Port — 64210 Bidart (n° FR12345, FR)',
      address: '12 rue des Grimpeurs, 64210 Bidart, FR',
      invoiceUrl: 'https://invoice.stripe.com/i/acct_fake/test_fake',
      paymentUrl: DASHBOARD,
      sessionId: 'cs_test_fake',
      domLeak: false,
    }),
  },
  {
    file: 'paiement-echoue',
    group: 'Boutique (Stripe)',
    trigger: 'checkout.session.async_payment_failed, client',
    email: buildPaymentFailedEmail({ firstName: FIRST, items: ITEMS, total: TOTAL }),
  },
  {
    file: 'paiement-echoue-interne',
    group: 'Boutique (Stripe)',
    trigger: 'checkout.session.async_payment_failed, alerte interne (avec garde-fou DOM)',
    email: buildPreorderInternalEmail({
      kind: 'payment_failed',
      customerName: CUSTOMER,
      customerEmail: EMAIL,
      phone: '—',
      items: ITEMS,
      total: TOTAL,
      zone: 'fr · home',
      address: '3 allée des Flamboyants, 97200 Fort-de-France, FR',
      paymentUrl: DASHBOARD,
      sessionId: 'cs_test_fake',
      domLeak: true,
    }),
  },
  {
    file: 'remboursement-total',
    group: 'Boutique (Stripe)',
    trigger: 'charge.refunded (total), client',
    email: buildRefundEmail({
      firstName: FIRST,
      amount: TOTAL,
      full: true,
      totalPaid: TOTAL,
      totalRefunded: TOTAL,
    }),
  },
  {
    file: 'remboursement-partiel',
    group: 'Boutique (Stripe)',
    trigger: 'charge.refunded (partiel, deuxième remboursement), client',
    email: buildRefundEmail({
      firstName: FIRST,
      amount: '10,00 €',
      full: false,
      totalPaid: TOTAL,
      totalRefunded: '30,00 €',
    }),
  },
  {
    file: 'remboursement-interne',
    group: 'Boutique (Stripe)',
    trigger: 'charge.refunded, alerte interne',
    email: buildRefundInternalEmail({
      customerName: CUSTOMER,
      customerEmail: EMAIL,
      amount: TOTAL,
      full: true,
      totalPaid: TOTAL,
      totalRefunded: TOTAL,
      customerNotified: true,
      paymentUrl: DASHBOARD,
    }),
  },
  {
    file: 'colis-en-route',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → SHIPPED, client',
    email: buildShippedEmail(TRACKING),
  },
  {
    file: 'colis-point-relais',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → REACHED_DELIVERY_PICKUP_POINT, client',
    email: buildPickupPointEmail(TRACKING),
  },
  {
    file: 'colis-point-retrait-domicile',
    group: 'Colis (Boxtal)',
    trigger: 'Variante : commande à domicile, colis déposé en point de retrait par le transporteur',
    email: buildPickupPointEmail({ ...TRACKING, relay: null }),
  },
  {
    file: 'colis-livraison-manquee',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → FAILED_ATTEMPT, client',
    email: buildFailedAttemptEmail({ ...TRACKING, relay: null }),
  },
  {
    file: 'colis-livre',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → DELIVERED, client',
    email: buildDeliveredEmail(TRACKING),
  },
  {
    file: 'colis-retourne',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → RETURNED, client',
    email: buildReturnedEmail(TRACKING),
  },
  {
    file: 'colis-retourne-interne',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → RETURNED, alerte interne',
    email: buildShippingAlertEmail({
      status: 'RETURNED',
      customerName: CUSTOMER,
      customerEmail: EMAIL,
      trackingNumber: TRACKING.trackingNumber,
      trackingUrl: TRACKING.trackingUrl,
      carrierMessage: 'Colis non réclamé, retour à l’expéditeur',
      shippingOrderId: 'bxt_order_fake_123',
      customerNotified: true,
      paymentUrl: DASHBOARD,
    }),
  },
  {
    file: 'colis-incident-interne',
    group: 'Colis (Boxtal)',
    trigger: 'TRACKING_CHANGED → EXCEPTION, alerte interne seule',
    email: buildShippingAlertEmail({
      status: 'EXCEPTION',
      customerName: CUSTOMER,
      customerEmail: EMAIL,
      trackingNumber: TRACKING.trackingNumber,
      trackingUrl: TRACKING.trackingUrl,
      carrierMessage: 'Colis endommagé en transit',
      shippingOrderId: 'bxt_order_fake_123',
      customerNotified: false,
      paymentUrl: DASHBOARD,
    }),
  },
  {
    file: 'coach-demande-interne',
    group: 'Formulaires',
    trigger: 'POST /api/coach-lead accepté par Brevo, alerte interne (COACH_NOTIFY_TO), formulaire complet',
    email: buildCoachLeadInternalEmail({
      email: EMAIL,
      name: FIRST,
      structure: 'Club Vertical Bidart',
      profil: 'Club',
      phone: '06 12 34 56 78',
    }),
  },
  {
    file: 'coach-demande-accuse',
    group: 'Formulaires',
    trigger: 'Même demande, accusé de réception au prospect',
    email: buildCoachLeadAckEmail({ firstName: FIRST, calendlyUrl: 'https://calendly.com/julien-weareclimbers/45min' }),
  },
  {
    file: 'coach-demande-interne-email-seul',
    group: 'Formulaires',
    trigger: 'Formulaire court « Pas disponible maintenant ? » : e-mail seul, alerte interne',
    email: buildCoachLeadInternalEmail({ email: EMAIL }),
  },
  {
    file: 'coach-demande-accuse-email-seul',
    group: 'Formulaires',
    trigger: 'Formulaire court, e-mail seul : accusé sans prénom (« Salut, »)',
    email: buildCoachLeadAckEmail({ firstName: '', calendlyUrl: 'https://calendly.com/julien-weareclimbers/45min' }),
  },
  {
    file: 'contact-interne',
    group: 'Formulaires',
    trigger: 'POST /api/contact valide, e-mail interne (CONTACT_NOTIFY_TO)',
    email: buildContactInternalEmail({
      name: CUSTOMER,
      email: EMAIL,
      replyEmail: EMAIL,
      subjectLabel: 'Bracelets connectés',
      message:
        'Bonjour,\n\nEst-ce que le bracelet fonctionne aussi en falaise, loin du téléphone ?\nEt <b>peut-on</b> le porter à la cheville ?\n\nMerci !',
    }),
  },
  {
    file: 'contact-accuse',
    group: 'Formulaires',
    trigger: 'Même message, accusé de réception au visiteur',
    email: buildContactAckEmail({ firstName: FIRST }),
  },
]

// ── Écriture ────────────────────────────────────────────────────────────────

const dir = resolve(outDir)
mkdirSync(dir, { recursive: true })

for (const p of previews) {
  writeFileSync(join(dir, `${p.file}.html`), p.email.html, 'utf8')
  writeFileSync(join(dir, `${p.file}.txt`), `Objet : ${p.email.subject}\n\n${p.email.text}\n`, 'utf8')
}

const groups = Array.from(new Set(previews.map((p) => p.group)))
const index = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>E-mails du site</title>
<style>
  body { margin:0; padding:24px 16px 48px; background:#E6D5C7; color:#265335; font:400 15px/1.5 Roboto, Arial, sans-serif; }
  main { max-width:860px; margin:0 auto; }
  h1 { font:700 26px/1.1 Syne, Arial, sans-serif; text-transform:uppercase; margin:0 0 4px; }
  h2 { font:700 15px/1.2 Syne, Arial, sans-serif; text-transform:uppercase; letter-spacing:.04em; margin:28px 0 8px; }
  p.lead { margin:0 0 8px; color:#62806B; }
  ul { list-style:none; margin:0; padding:0; }
  li { background:#F5ECE5; margin:0 0 8px; padding:12px 16px; border-left:4px solid #D85A1A; }
  a { color:#265335; font-weight:700; }
  .meta { display:block; font-size:13px; color:#62806B; }
</style></head>
<body><main>
<h1>E-mails du site</h1>
<p class="lead">${previews.length} e-mails, gabarit ${escapeHtml(WAC_EMAIL_VERSION)}, données fictives (Camille, commande fictive). Rien n'a été envoyé.</p>
${groups
  .map(
    (g) => `<h2>${escapeHtml(g)}</h2><ul>${previews
      .filter((p) => p.group === g)
      .map(
        (p) =>
          `<li><a href="${p.file}.html">${escapeHtml(p.email.subject)}</a> · <a href="${p.file}.txt">texte</a><span class="meta">${escapeHtml(p.trigger)}</span></li>`,
      )
      .join('')}</ul>`,
  )
  .join('\n')}
</main></body></html>`

writeFileSync(join(dir, 'index.html'), index, 'utf8')
console.log(`${previews.length} e-mails écrits dans ${dir}`)
console.log(`Index : ${join(dir, 'index.html')}`)

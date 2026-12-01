import {
  button,
  callout,
  facts,
  link,
  note,
  paragraph,
  renderEmail,
  type EmailBlock,
  type RenderedEmail,
} from '../wacEmail'
import { greeting } from './common'

/**
 * E-mails de suivi de colis (webhook Boxtal) : fonctions PURES. Un e-mail client
 * par jalon utile, plus une alerte interne pour les colis retournés et les incidents.
 */

export interface ShippingNoticeData {
  /** Prénom déjà validé (safeFirstName) ou chaîne vide. */
  firstName: string
  trackingNumber?: string | null
  trackingUrl?: string | null
  /** Point relais choisi à la commande (metadata de la session Stripe). */
  relay?: { name: string; place: string } | null
}

const QUESTION = note('Une question ? Réponds simplement à cet e-mail.')

function trackingFacts(d: ShippingNoticeData, withRelay: boolean): EmailBlock[] {
  const rows = [
    ...(withRelay && d.relay ? [{ label: 'Point relais', value: d.relay.name, detail: d.relay.place }] : []),
    ...(d.trackingNumber ? [{ label: 'Numéro de suivi', value: d.trackingNumber }] : []),
  ]
  return rows.length ? [facts(rows)] : []
}

function trackButton(d: ShippingNoticeData): EmailBlock[] {
  return d.trackingUrl ? [button('Suivre mon colis', d.trackingUrl)] : []
}

function shippingEmail(opts: {
  subject: string
  preheader: string
  title: string
  blocks: EmailBlock[]
}): RenderedEmail {
  return renderEmail({ audience: 'acheteur', eyebrow: 'Ta commande', ...opts })
}

/** SHIPPED : pris en charge par le transporteur. */
export function buildShippedEmail(d: ShippingNoticeData): RenderedEmail {
  return shippingEmail({
    subject: 'Ton colis We Are Climbers est en route',
    preheader: 'Ton bracelet vient d’être pris en charge par le transporteur.',
    title: 'Ton colis est en route',
    blocks: [
      greeting(d.firstName),
      paragraph('Bonne nouvelle : ton bracelet vient d’être pris en charge par le transporteur.'),
      ...trackingFacts(d, true),
      ...trackButton(d),
      QUESTION,
    ],
  })
}

/** DELIVERED : remis au client (à domicile ou retiré au point relais). */
export function buildDeliveredEmail(d: ShippingNoticeData): RenderedEmail {
  return shippingEmail({
    subject: 'Ton colis We Are Climbers est livré',
    preheader: 'Ton bracelet est arrivé. On espère que tu vas l’adorer.',
    title: 'Ton colis est livré',
    blocks: [
      greeting(d.firstName),
      paragraph('Ton bracelet est arrivé ! On espère que tu vas l’adorer.'),
      ...trackingFacts(d, false),
      ...trackButton(d),
      QUESTION,
    ],
  })
}

/**
 * REACHED_DELIVERY_PICKUP_POINT : disponible en point de retrait. Soit le point
 * relais choisi à la commande, soit (livraison à domicile manquée) un point
 * choisi par le transporteur : l'adresse exacte est alors sur la page de suivi.
 */
export function buildPickupPointEmail(d: ShippingNoticeData): RenderedEmail {
  return shippingEmail({
    subject: 'Ton colis We Are Climbers t’attend en point de retrait',
    preheader: 'Ton bracelet t’attend, tu peux passer le chercher.',
    title: 'Ton colis t’attend',
    blocks: [
      greeting(d.firstName),
      paragraph(
        d.relay
          ? 'Ton bracelet est arrivé au point relais que tu as choisi : tu peux passer le récupérer.'
          : 'Ton bracelet t’attend dans un point de retrait. Son adresse est indiquée sur la page de suivi.',
      ),
      ...trackingFacts(d, true),
      paragraph(
        'Pense à prendre une pièce d’identité, et le code de retrait si le transporteur t’en a envoyé un. Le point relais ne garde les colis que quelques jours : passe dès que tu peux.',
      ),
      ...trackButton(d),
      QUESTION,
    ],
  })
}

/** FAILED_ATTEMPT : le transporteur est passé sans pouvoir livrer. */
export function buildFailedAttemptEmail(d: ShippingNoticeData): RenderedEmail {
  return shippingEmail({
    subject: 'Ton colis We Are Climbers n’a pas pu être livré',
    preheader: 'Le transporteur est passé sans pouvoir te remettre ton colis.',
    title: 'Livraison manquée',
    blocks: [
      greeting(d.firstName),
      paragraph('Le transporteur est passé, mais n’a pas pu te remettre ton colis.'),
      paragraph(
        'En général, il repasse ou dépose le colis dans un point de retrait proche. La page de suivi te dit quoi faire.',
      ),
      ...trackingFacts(d, false),
      ...trackButton(d),
      note('Si rien ne bouge d’ici quelques jours, réponds à cet e-mail : on s’en occupe avec le transporteur.'),
    ],
  })
}

/** RETURNED : le colis repart vers nous. On rassure, Julien recontacte à la main. */
export function buildReturnedEmail(d: ShippingNoticeData): RenderedEmail {
  return shippingEmail({
    subject: 'Ton colis We Are Climbers nous revient, on s’en occupe',
    preheader: 'Pas d’inquiétude : on s’en occupe et on te recontacte.',
    title: 'Ton colis nous revient',
    blocks: [
      greeting(d.firstName),
      paragraph('Ton colis n’a pas pu t’être remis : le transporteur nous le renvoie.'),
      paragraph('Pas d’inquiétude, **on s’en occupe et on te recontacte** très vite pour te le faire parvenir.'),
      ...trackingFacts(d, false),
      note('Ton adresse a changé, ou tu préfères un autre point relais ? Réponds simplement à cet e-mail.'),
      ...(d.trackingUrl ? [link('Voir le suivi du colis', d.trackingUrl)] : []),
    ],
  })
}

// ── Alerte interne (colis retourné, incident) ───────────────────────────────

export interface ShippingAlertData {
  status: 'RETURNED' | 'EXCEPTION'
  customerName: string
  customerEmail: string
  trackingNumber?: string | null
  trackingUrl?: string | null
  /** Message brut du transporteur transmis par Boxtal. */
  carrierMessage?: string | null
  shippingOrderId?: string | null
  /** Vrai si un e-mail est parti chez le client pour ce statut. */
  customerNotified: boolean
  paymentUrl?: string | null
}

export function buildShippingAlertEmail(d: ShippingAlertData): RenderedEmail {
  const returned = d.status === 'RETURNED'
  const name = d.customerName || 'Client inconnu'
  const ref = d.trackingNumber ? ` (${d.trackingNumber})` : ''

  const advice = returned
    ? d.customerNotified
      ? 'Le client a reçu « Ton colis nous revient, on s’en occupe » : il attend que tu le recontactes.'
      : 'Le client n’a pas pu être prévenu automatiquement : contacte-le.'
    : 'Le client n’a pas été prévenu : regarde le suivi et contacte-le si besoin.'

  return renderEmail({
    audience: 'interne',
    subject: returned ? `Colis retourné — ${name}${ref}` : `Incident colis — ${name}${ref}`,
    preheader: d.carrierMessage || (returned ? 'Le colis repart vers l’expéditeur.' : 'Incident signalé par le transporteur.'),
    eyebrow: 'Suivi Boxtal',
    title: returned ? 'Colis retourné' : 'Incident de livraison',
    blocks: [
      callout(advice, 'À faire'),
      facts([
        { label: 'Client', value: d.customerName || '—' },
        { label: 'E-mail', value: d.customerEmail || '—' },
        { label: 'Statut Boxtal', value: d.status },
        ...(d.carrierMessage ? [{ label: 'Message transporteur', value: d.carrierMessage }] : []),
        { label: 'Numéro de suivi', value: d.trackingNumber || '—' },
        ...(d.shippingOrderId ? [{ label: 'Commande Boxtal', value: d.shippingOrderId }] : []),
      ]),
      ...(d.trackingUrl ? [button('Voir le suivi du colis', d.trackingUrl)] : []),
      ...(d.paymentUrl ? [link('Ouvrir le paiement dans Stripe', d.paymentUrl)] : []),
    ],
  })
}

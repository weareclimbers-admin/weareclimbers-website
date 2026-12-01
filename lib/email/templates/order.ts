import {
  WAC_SITE_URL,
  bigValue,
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
 * E-mails de la boutique (précommande du bracelet) : fonctions PURES, sans
 * Stripe ni variable d'env. Les routes leur passent des données déjà mises en
 * forme (montants en euros, adresse en une ligne…).
 */

type FactRow = { label: string; value: string; detail?: string }

// ── Commande confirmée (client) ─────────────────────────────────────────────

export interface OrderConfirmationData {
  /** Prénom déjà validé (safeFirstName) ou chaîne vide. */
  firstName: string
  /** Adresse du paiement : c'est elle qui active l'offre premium dans l'app. */
  customerEmail: string
  /** « 1 × Prévente — Bracelet + App WAC » ; vide si les articles sont illisibles. */
  items: string
  /** Total payé, ex. « 179,00 € ». */
  total: string
  /** Lieu de livraison : point relais choisi ou adresse. */
  delivery: { value: string; detail?: string }
  /** Délai annoncé à l'achat (CGV §4.2), absent hors vente datée. */
  schedule?: FactRow | null
  /** Facture Stripe (PDF de préférence). */
  invoiceUrl?: string | null
  /** Mois premium offerts (achat via créateur partenaire), sinon null. */
  premiumMonths?: number | null
}

export function buildOrderConfirmationEmail(d: OrderConfirmationData): RenderedEmail {
  const rows: FactRow[] = [
    { label: 'Total payé', value: d.total, ...(d.items ? { detail: d.items } : {}) },
    { label: 'Livraison', value: d.delivery.value, ...(d.delivery.detail ? { detail: d.delivery.detail } : {}) },
    ...(d.schedule ? [d.schedule] : []),
  ]

  const blocks: EmailBlock[] = [
    greeting(d.firstName),
    paragraph(
      'Merci de faire partie de la cordée ! Ta commande est bien enregistrée et ton paiement confirmé. Voici le récapitulatif :',
    ),
    facts(rows),
  ]

  // Achat via créateur partenaire : l'octroi premium (Cloud Functions app)
  // s'apparie par E-MAIL. Si le compte app utilise une autre adresse, l'offre se
  // perd en silence : ce bloc dit à l'acheteur QUELLE adresse utiliser.
  if (d.premiumMonths) {
    blocks.push(
      callout(
        `Crée ton compte We Are Climbers dans l'app avec cette adresse : **${d.customerEmail}**. Tes ${d.premiumMonths} mois s'activeront automatiquement à la connexion.`,
        `${d.premiumMonths} mois d'abonnement premium offerts`,
      ),
      note(
        "C'est un cadeau ? Transmets cet e-mail à la personne qui utilisera le bracelet. Si son compte app utilise une autre adresse, il lui suffit de répondre à cet e-mail pour activer l'offre.",
      ),
    )
  }

  if (d.invoiceUrl) blocks.push(button('Télécharger ma facture (PDF)', d.invoiceUrl))

  blocks.push(
    paragraph("On te tiendra au courant de chaque étape, jusqu'à l'expédition de ton bracelet."),
    note('Une question ? Réponds simplement à cet e-mail.'),
    note('Tu peux te rétracter pendant 14 jours après réception, comme le prévoient nos conditions générales de vente.'),
    link('Conditions générales de vente', `${WAC_SITE_URL}/cgv`),
  )

  return renderEmail({
    audience: 'acheteur',
    subject: 'Ta commande We Are Climbers est confirmée',
    preheader: 'Merci de faire partie de la cordée. Ton récapitulatif et ta facture sont dedans.',
    eyebrow: 'Ta commande',
    title: 'Ta commande est confirmée',
    blocks,
  })
}

// ── Nouvelle prévente / paiement échoué (interne) ───────────────────────────

export interface PreorderInternalData {
  /** 'paid' : nouvelle commande payée ; 'payment_failed' : paiement asynchrone échoué. */
  kind: 'paid' | 'payment_failed'
  customerName: string
  customerEmail: string
  phone: string
  items: string
  total: string
  partnerOffer?: string | null
  priceLabel?: string | null
  zone: string
  relay?: string | null
  address: string
  invoiceUrl?: string | null
  /** Lien du paiement dans le tableau de bord Stripe ; sinon l'id de session est affiché. */
  paymentUrl?: string | null
  sessionId: string
  /** Code postal 97x/98x avec la zone « France métropolitaine ». */
  domLeak: boolean
}

export function buildPreorderInternalEmail(d: PreorderInternalData): RenderedEmail {
  const failed = d.kind === 'payment_failed'
  const name = d.customerName || 'Client'

  const blocks: EmailBlock[] = []
  if (failed) {
    blocks.push(callout('Commande **non payée** : ne pas expédier.', 'Paiement asynchrone échoué'))
  }
  if (d.domLeak) {
    blocks.push(
      callout(
        'Code postal 97x/98x avec la zone « France métropolitaine » : TVA et port métropole appliqués à tort. À régulariser à la main.',
        'À vérifier',
      ),
    )
  }

  const rows: FactRow[] = [
    { label: 'Client', value: d.customerName || '—' },
    { label: 'E-mail', value: d.customerEmail || '—' },
    { label: 'Téléphone', value: d.phone || '—' },
    { label: 'Commande', value: d.items || '—' },
    { label: failed ? 'Montant' : 'Total payé', value: d.total },
    ...(d.partnerOffer ? [{ label: 'Offre partenaire', value: d.partnerOffer }] : []),
    ...(d.priceLabel ? [{ label: 'Prix', value: d.priceLabel }] : []),
    { label: 'Zone', value: d.zone },
    ...(d.relay ? [{ label: 'Point relais', value: d.relay }] : []),
    { label: 'Adresse', value: d.address },
    ...(d.paymentUrl ? [] : [{ label: 'Session', value: d.sessionId }]),
  ]
  blocks.push(facts(rows))

  if (d.paymentUrl) blocks.push(button('Ouvrir le paiement dans Stripe', d.paymentUrl))
  if (d.invoiceUrl) blocks.push(link('Voir la facture', d.invoiceUrl))

  return renderEmail({
    audience: 'interne',
    subject: failed ? `Paiement échoué — ${name} (${d.total})` : `Prévente — ${name} (${d.total})`,
    preheader: [d.items, d.total, d.zone].filter(Boolean).join(' · '),
    eyebrow: 'Boutique WAC',
    title: failed ? 'Paiement échoué' : 'Nouvelle prévente',
    blocks,
  })
}

// ── Paiement asynchrone échoué (client) ─────────────────────────────────────

export interface PaymentFailedData {
  firstName: string
  items: string
  total: string
}

export function buildPaymentFailedEmail(d: PaymentFailedData): RenderedEmail {
  const rows: FactRow[] = [
    ...(d.items ? [{ label: 'Commande', value: d.items }] : []),
    { label: 'Montant', value: d.total },
  ]
  return renderEmail({
    audience: 'acheteur',
    subject: "Ton paiement We Are Climbers n'a pas abouti",
    preheader: "Ta commande n'est pas validée et rien n'a été encaissé. Tu peux la repasser sur la boutique.",
    eyebrow: 'Ta commande',
    title: 'Paiement non abouti',
    blocks: [
      greeting(d.firstName),
      paragraph(
        "Le paiement de ta commande n'a pas pu être finalisé. Ta commande n'est donc **pas validée**, et nous n'avons rien encaissé.",
      ),
      facts(rows),
      paragraph('Si tu veux toujours ton bracelet, tu peux repasser commande sur la boutique, avec le même moyen de paiement ou un autre.'),
      button('Retourner à la boutique', `${WAC_SITE_URL}/boutique`),
      note("Un souci, une question ? Réponds simplement à cet e-mail, on t'aide à finaliser."),
    ],
  })
}

// ── Remboursement (client + interne) ────────────────────────────────────────

export interface RefundData {
  firstName: string
  /** Montant de CE remboursement. */
  amount: string
  /** Vrai si la commande est remboursée en totalité. */
  full: boolean
  totalPaid: string
  /** Cumul remboursé à ce jour (affiché s'il diffère du montant de ce remboursement). */
  totalRefunded: string
}

export function buildRefundEmail(d: RefundData): RenderedEmail {
  const blocks: EmailBlock[] = [
    greeting(d.firstName),
    paragraph(
      d.full
        ? 'On vient de te rembourser ta commande We Are Climbers.'
        : 'On vient de faire un remboursement partiel sur ta commande We Are Climbers.',
    ),
    bigValue({
      label: 'Montant remboursé',
      value: d.amount,
      ...(d.full ? {} : { note: `Sur un total payé de ${d.totalPaid}.` }),
    }),
  ]
  if (d.totalRefunded !== d.amount) {
    blocks.push(
      facts([
        { label: 'Total payé', value: d.totalPaid },
        { label: 'Total remboursé à ce jour', value: d.totalRefunded },
      ]),
    )
  }
  blocks.push(
    paragraph(
      'Le remboursement part sur le moyen de paiement utilisé pour ta commande. Selon ta banque, il apparaît sur ton compte sous 5 à 10 jours ouvrés.',
    ),
    note('Une question sur ce remboursement ? Réponds simplement à cet e-mail.'),
  )

  return renderEmail({
    audience: 'acheteur',
    subject: d.full
      ? 'Ta commande We Are Climbers est remboursée'
      : 'Remboursement partiel de ta commande We Are Climbers',
    preheader: `${d.amount} remboursés sur ton moyen de paiement.`,
    eyebrow: 'Ta commande',
    title: d.full ? 'Commande remboursée' : 'Remboursement partiel',
    blocks,
  })
}

export interface RefundInternalData {
  customerName: string
  customerEmail: string
  amount: string
  full: boolean
  totalPaid: string
  totalRefunded: string
  /** Vrai si l'e-mail de remboursement est parti chez le client. */
  customerNotified: boolean
  paymentUrl?: string | null
}

export function buildRefundInternalEmail(d: RefundInternalData): RenderedEmail {
  const name = d.customerName || 'Client'
  const blocks: EmailBlock[] = []
  if (d.full) {
    blocks.push(
      callout("Commande remboursée en totalité : vérifie que le colis n'est pas parti, ou que l'expédition Boxtal est annulée.", 'À vérifier'),
    )
  }
  blocks.push(
    facts([
      { label: 'Client', value: d.customerName || '—' },
      { label: 'E-mail', value: d.customerEmail || '—' },
      { label: 'Montant remboursé', value: d.amount },
      { label: 'Total remboursé', value: d.totalRefunded },
      { label: 'Total payé', value: d.totalPaid },
      { label: 'Client prévenu', value: d.customerNotified ? 'Oui, par e-mail' : 'Non' },
    ]),
  )
  if (d.paymentUrl) blocks.push(button('Ouvrir le paiement dans Stripe', d.paymentUrl))

  return renderEmail({
    audience: 'interne',
    subject: `Remboursement — ${name} (${d.amount})`,
    preheader: `${d.full ? 'Remboursement total' : 'Remboursement partiel'} · ${d.amount}`,
    eyebrow: 'Boutique WAC',
    title: d.full ? 'Remboursement total' : 'Remboursement partiel',
    blocks,
  })
}

import { createHash } from 'node:crypto'
import { Resend } from 'resend'
import type { RenderedEmail } from './wacEmail'

/**
 * Point d'envoi UNIQUE des e-mails du site (Resend), pour les webhooks Stripe et
 * Boxtal comme pour les formulaires (contact, démo coach).
 *
 * Env : RESEND_API_KEY (obligatoire pour envoyer), EMAIL_FROM (facultatif,
 * « Nom <adresse> » ; défaut ci-dessous, domaine déjà vérifié chez Resend pour
 * les Cloud Functions coach).
 *
 * Ne lève JAMAIS : un échec est journalisé et renvoyé dans le résultat. Chaque
 * appelant décide s'il est bloquant (le formulaire de contact l'est, les
 * webhooks jamais : la commande est déjà payée, le colis déjà en route).
 */

export const DEFAULT_EMAIL_FROM = 'We Are Climbers <contact@weareclimbers.fr>'

let client: Resend | null = null

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  if (!client) client = new Resend(key)
  return client
}

/** Vrai si l'envoi est possible (clé Resend présente). */
export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

/** Contrôle simple d'adresse e-mail (une seule adresse, avec domaine et extension). */
export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/.test(value)
  )
}

/**
 * Clé d'idempotence par destinataire : au plus UN e-mail de ce type par adresse
 * et par 24 h (fenêtre Resend). Sert aux accusés de réception des formulaires :
 * un robot qui soumet 50 fois la même adresse ne déclenche qu'un seul envoi.
 */
export function recipientIdempotencyKey(scope: string, email: string): string {
  const hash = createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)
  return `${scope}/${hash}`
}

/** Adresse seule d'un expéditeur « Nom <adresse> ». */
function senderAddress(from: string): string {
  const match = from.match(/<([^>]+)>/)
  return (match ? match[1] : from).trim()
}

/** Expéditeur : EMAIL_FROM, avec un nom affiché propre si `fromName` est fourni. */
function buildFrom(fromName?: string): string {
  const from = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM
  if (!fromName) return from
  const name = fromName
    .replace(/["<>\\\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return name ? `"${name}" <${senderAddress(from)}>` : from
}

export interface SendEmailOptions {
  /** Préfixe des journaux, ex. « stripe-webhook/confirmation ». */
  tag: string
  /** Destinataire ; une liste séparée par des virgules est acceptée (variables *_NOTIFY_TO). */
  to: string
  email: RenderedEmail
  /** Ignoré (et journalisé) s'il n'a pas la forme d'une adresse : l'envoi part quand même. */
  replyTo?: string | null
  /** Nom affiché de l'expéditeur ; l'adresse reste celle de EMAIL_FROM. */
  fromName?: string
  /** Clé d'idempotence Resend (24 h) : un même envoi rejoué ne part qu'une fois. */
  idempotencyKey?: string
}

export type SendEmailResult =
  | { ok: true; id: string | null }
  | { ok: false; reason: 'not_configured' | 'no_recipient' | 'failed' }

export async function sendEmail(opts: SendEmailOptions): Promise<SendEmailResult> {
  const resend = getClient()
  if (!resend) {
    console.error(`${opts.tag}: RESEND_API_KEY absente, e-mail non envoyé`)
    return { ok: false, reason: 'not_configured' }
  }

  const to = opts.to
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!to.length) {
    console.error(`${opts.tag}: aucun destinataire, e-mail non envoyé`)
    return { ok: false, reason: 'no_recipient' }
  }

  let replyTo: string | undefined
  if (opts.replyTo) {
    if (isValidEmail(opts.replyTo)) replyTo = opts.replyTo
    else console.warn(`${opts.tag}: adresse de réponse invalide ignorée`)
  }

  try {
    const { data, error } = await resend.emails.send(
      {
        from: buildFrom(opts.fromName),
        to,
        subject: opts.email.subject.replace(/[\r\n]+/g, ' ').trim(),
        html: opts.email.html,
        text: opts.email.text,
        ...(replyTo ? { replyTo } : {}),
      },
      opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : undefined,
    )
    if (error) {
      console.error(`${opts.tag}: Resend a refusé l'e-mail`, error.name, error.message)
      return { ok: false, reason: 'failed' }
    }
    return { ok: true, id: data?.id ?? null }
  } catch (err) {
    console.error(`${opts.tag}: échec d'envoi`, err)
    return { ok: false, reason: 'failed' }
  }
}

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

const DEFAULT_EMAIL_FROM = 'We Are Climbers <contact@weareclimbers.fr>'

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

/**
 * Contrôle strict d'adresse e-mail : une seule adresse, caractères courants
 * seulement (rien qui puisse détourner un lien mailto: ou un en-tête).
 */
export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(value)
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

/** Attente avant chaque nouvel essai (+ 0 à 400 ms d'aléa pour étaler une rafale). */
const RETRY_DELAYS_MS = [800, 2000]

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

  const payload = {
    from: buildFrom(opts.fromName),
    to,
    subject: opts.email.subject.replace(/[\r\n]+/g, ' ').trim(),
    html: opts.email.html,
    text: opts.email.text,
    ...(replyTo ? { replyTo } : {}),
  }
  const requestOptions = opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : undefined

  // Les webhooks ont déjà répondu 200 : personne ne rejouera un envoi raté. On
  // réessaie donc ici. 429 : jamais traité côté Resend, toujours sûr. 5xx et
  // erreur réseau : seulement avec une clé d'idempotence (sinon risque de doublon).
  for (let attempt = 0; ; attempt++) {
    let failure: { name: string; message: string }
    try {
      const { data, error } = await resend.emails.send(payload, requestOptions)
      if (!error) return { ok: true, id: data?.id ?? null }
      failure = error
    } catch (err) {
      failure = { name: 'application_error', message: err instanceof Error ? err.message : String(err) }
    }

    // Même clé déjà utilisée (envoi rejoué avec un contenu un peu différent, ou en
    // cours ailleurs) : l'e-mail est déjà parti ou part, ce n'est pas un échec.
    if (failure.name === 'invalid_idempotent_request' || failure.name === 'concurrent_idempotent_requests') {
      console.log(`${opts.tag}: déjà envoyé (clé d'idempotence), pas de second envoi`)
      return { ok: true, id: null }
    }

    const retryable =
      failure.name === 'rate_limit_exceeded' ||
      (Boolean(opts.idempotencyKey) &&
        (failure.name === 'internal_server_error' || failure.name === 'application_error'))
    if (!retryable || attempt >= RETRY_DELAYS_MS.length) {
      console.error(`${opts.tag}: Resend a refusé l'e-mail`, failure.name, failure.message)
      return { ok: false, reason: 'failed' }
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt] + Math.random() * 400))
  }
}

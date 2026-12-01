import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'

/**
 * Mémoire des e-mails déjà envoyés pour une commande, rangée dans la metadata du
 * PaymentIntent Stripe (le site n'a pas de base pour les commandes ; le webhook
 * Boxtal retrouve la commande par ce PaymentIntent, son shipmentExternalId).
 *
 * Clé `wac_emails` : jetons séparés par des virgules, ex. « track:SHIPPED,refund:17900 ».
 *
 * Au mieux, sans bloquer : si Stripe ne répond pas, ou si la clé restreinte du
 * site n'a pas le droit PaymentIntents (lecture/écriture), l'e-mail part quand même
 * et l'erreur est journalisée. Les doublons rapprochés (même webhook rejoué dans
 * les 24 h) sont aussi couverts par la clé d'idempotence Resend.
 */

export const NOTIFIED_METADATA_KEY = 'wac_emails'

/** Stripe limite une valeur de metadata à 500 caractères. */
const MAX_VALUE_LENGTH = 500

export function notifiedTokens(metadata?: Stripe.Metadata | null): string[] {
  return (metadata?.[NOTIFIED_METADATA_KEY] ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Jetons déjà notifiés pour ce PaymentIntent ; null si illisibles (on enverra quand même). */
export async function readNotified(paymentIntentId: string): Promise<string[] | null> {
  try {
    const pi = await getStripe().paymentIntents.retrieve(paymentIntentId)
    return notifiedTokens(pi.metadata)
  } catch (err) {
    console.error('notified: lecture du PaymentIntent impossible, pas de dédoublonnage', err)
    return null
  }
}

/** Ajoute un jeton à la mémoire du PaymentIntent (relu juste avant, pour ne rien écraser). */
export async function markNotified(paymentIntentId: string, token: string): Promise<void> {
  try {
    const stripe = getStripe()
    const pi = await stripe.paymentIntents.retrieve(paymentIntentId)
    const tokens = notifiedTokens(pi.metadata)
    if (tokens.includes(token)) return
    tokens.push(token)
    while (tokens.join(',').length > MAX_VALUE_LENGTH && tokens.length > 1) tokens.shift()
    await stripe.paymentIntents.update(paymentIntentId, {
      metadata: { [NOTIFIED_METADATA_KEY]: tokens.join(',') },
    })
  } catch (err) {
    console.error(`notified: impossible de mémoriser « ${token} » sur le PaymentIntent`, err)
  }
}

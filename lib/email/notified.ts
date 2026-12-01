import { getStripe } from '@/lib/stripe'

/**
 * Mémoire des e-mails déjà envoyés pour une commande, rangée dans la metadata du
 * PaymentIntent Stripe (le site n'a pas de base pour les commandes ; le webhook
 * Boxtal retrouve la commande par ce PaymentIntent, son shipmentExternalId).
 *
 * Une clé par e-mail envoyé : `wac_mail_<jeton>` = date d'envoi (AAAA-MM-JJ),
 * ex. `wac_mail_track_shipped`, `wac_mail_refund_17900_int`. Stripe FUSIONNE les
 * clés à la mise à jour : pas de relecture-réécriture, donc ni deux événements
 * simultanés ni un script qui réécrit une ancienne copie de la metadata
 * (scripts/create-boxtal-shipments.mjs) ne peuvent effacer un jeton.
 * Limites Stripe : 50 clés, 40 caractères par clé.
 *
 * Au mieux, sans bloquer : si Stripe ne répond pas, ou si la clé restreinte du
 * site n'a pas le droit PaymentIntents (lecture/écriture), l'e-mail part quand même
 * et l'erreur est journalisée. Les doublons rapprochés (même webhook rejoué dans
 * les 24 h) sont aussi couverts par la clé d'idempotence Resend.
 */

const KEY_PREFIX = 'wac_mail_'

function metadataKey(token: string): string {
  return `${KEY_PREFIX}${token}`.slice(0, 40)
}

/** Jetons déjà notifiés pour ce PaymentIntent ; null si illisibles (on enverra quand même). */
export async function readNotified(paymentIntentId: string): Promise<string[] | null> {
  try {
    const pi = await getStripe().paymentIntents.retrieve(paymentIntentId)
    return Object.keys(pi.metadata ?? {})
      .filter((k) => k.startsWith(KEY_PREFIX))
      .map((k) => k.slice(KEY_PREFIX.length))
  } catch (err) {
    console.error('notified: lecture du PaymentIntent impossible, pas de dédoublonnage', err)
    return null
  }
}

/** Mémorise des jetons sur le PaymentIntent (une seule écriture, ne lève jamais). */
export async function markNotified(paymentIntentId: string, tokens: string[]): Promise<void> {
  if (!tokens.length) return
  const today = new Date().toISOString().slice(0, 10)
  try {
    await getStripe().paymentIntents.update(paymentIntentId, {
      metadata: Object.fromEntries(tokens.map((t) => [metadataKey(t), today])),
    })
  } catch (err) {
    console.error(`notified: impossible de mémoriser ${tokens.join(', ')} sur le PaymentIntent`, err)
  }
}

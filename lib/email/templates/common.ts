import { paragraph, type EmailBlock } from '../wacEmail'

/**
 * Prénom utilisable dans un e-mail : premier mot, 30 caractères au plus, lettres
 * (accents compris), apostrophe et trait d'union seulement. Sinon chaîne vide
 * (l'e-mail dit alors « Salut, »).
 *
 * Garde-fou anti-spam des réponses automatiques : un robot qui glisse une phrase
 * ou un lien dans le champ « prénom » ne la retrouve jamais dans l'e-mail envoyé.
 */
export function safeFirstName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const first = raw.trim().split(/\s+/)[0] ?? ''
  if (first.length > 30) return ''
  return /^[A-Za-zÀ-ÖØ-öø-ÿ](?:[A-Za-zÀ-ÖØ-öø-ÿ'’-]*[A-Za-zÀ-ÖØ-öø-ÿ])?$/.test(first) ? first : ''
}

/** « Salut Camille, » ou « Salut, ». Le prénom doit être passé par safeFirstName. */
export function greeting(firstName: string): EmailBlock {
  return paragraph(firstName ? `Salut ${firstName},` : 'Salut,')
}

/** Première lettre en majuscule (« entre le 11… » devient « Entre le 11… »). */
export function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

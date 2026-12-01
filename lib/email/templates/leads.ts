import {
  button,
  facts,
  heading,
  link,
  note,
  paragraph,
  renderEmail,
  type EmailBlock,
  type RenderedEmail,
} from '../wacEmail'
import { greeting } from './common'

/**
 * E-mails des formulaires du site (démo WAC Coach, contact) : fonctions PURES.
 *
 * Anti-spam des accusés de réception : ils ne reprennent AUCUN texte libre saisi
 * (ni message, ni sujet, ni structure). Seul le prénom passe, après safeFirstName.
 * Un robot qui utilise le formulaire pour écrire à un tiers n'y glisse donc rien.
 */

// ── Demande de démo WAC Coach ───────────────────────────────────────────────

export interface CoachLeadInternalData {
  email: string
  name?: string
  structure?: string
  profil?: string
  phone?: string
}

export function buildCoachLeadInternalEmail(d: CoachLeadInternalData): RenderedEmail {
  return renderEmail({
    audience: 'interne',
    subject: `Demande de démo — ${d.name || 'Coach'}${d.structure ? ` (${d.structure})` : ''}`,
    preheader: [d.profil, d.structure, d.email].filter(Boolean).join(' · '),
    eyebrow: 'WAC Coach',
    title: 'Demande de démo',
    blocks: [
      facts([
        { label: 'Prénom', value: d.name || '—' },
        { label: 'Structure', value: d.structure || '—' },
        { label: 'Profil', value: d.profil || '—' },
        { label: 'Téléphone', value: d.phone || '—' },
        { label: 'E-mail', value: d.email },
      ]),
      note('Ce contact a été ajouté à la liste Brevo « Coachs ». Pense à le recontacter.'),
    ],
  })
}

export interface CoachLeadAckData {
  /** Prénom déjà validé (safeFirstName) ou chaîne vide. */
  firstName: string
  /** Page de réservation Calendly de la démo. */
  calendlyUrl: string
}

export function buildCoachLeadAckEmail(d: CoachLeadAckData): RenderedEmail {
  return renderEmail({
    audience: 'prospect',
    subject: 'Ta demande de démo WAC Coach est bien reçue',
    preheader: 'Je te recontacte sous 48 h. Tu peux déjà choisir ton créneau.',
    eyebrow: 'WAC Coach',
    title: 'Demande bien reçue',
    blocks: [
      greeting(d.firstName),
      paragraph('Merci pour ta demande de démo de WAC Coach, je l’ai bien reçue. **Je te recontacte sous 48 h.**'),
      paragraph('Si tu n’as pas encore choisi ton créneau, tu peux le réserver dès maintenant :'),
      button('Choisir mon créneau', d.calendlyUrl, 'Démo de 45 minutes.'),
      note('Tu as déjà réservé ? Alors c’est tout bon, la confirmation de Calendly suffit.'),
    ],
  })
}

// ── Formulaire de contact ───────────────────────────────────────────────────

export interface ContactInternalData {
  name: string
  /** Adresse saisie, telle quelle (affichée échappée). */
  email: string
  /** Même adresse si elle est valide (isValidEmail) : lien « Répondre ». Sinon null. */
  replyEmail: string | null
  subjectLabel: string
  message: string
}

export function buildContactInternalEmail(d: ContactInternalData): RenderedEmail {
  // Le gabarit n'a pas de bloc multiligne : un paragraphe par ligne non vide.
  const lines: EmailBlock[] = d.message
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => paragraph(l))

  return renderEmail({
    audience: 'interne',
    subject: `[WAC Contact] ${d.subjectLabel} - ${d.name}`,
    preheader: d.message.replace(/\s+/g, ' ').trim().slice(0, 140),
    eyebrow: 'Formulaire de contact',
    title: 'Nouveau message',
    blocks: [
      facts([
        { label: 'Nom', value: d.name },
        { label: 'E-mail', value: d.email },
        { label: 'Sujet', value: d.subjectLabel },
      ]),
      heading('Message'),
      ...lines,
      ...(d.replyEmail ? [link(`Répondre à ${d.replyEmail}`, `mailto:${d.replyEmail}`)] : []),
    ],
  })
}

export interface ContactAckData {
  /** Prénom déjà validé (safeFirstName) ou chaîne vide. */
  firstName: string
}

export function buildContactAckEmail(d: ContactAckData): RenderedEmail {
  return renderEmail({
    audience: 'prospect',
    subject: 'Ton message à We Are Climbers est bien reçu',
    preheader: 'On te répond sous 48 h ouvrées.',
    eyebrow: 'Contact',
    title: 'Message bien reçu',
    blocks: [
      greeting(d.firstName),
      paragraph('Merci pour ton message, on l’a bien reçu. **On te répond sous 48 h ouvrées.**'),
      note('Tu n’as rien d’autre à faire. Pour ajouter une précision, réponds simplement à cet e-mail.'),
    ],
  })
}

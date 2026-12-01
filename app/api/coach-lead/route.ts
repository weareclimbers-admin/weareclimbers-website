import { NextRequest, NextResponse } from 'next/server'
import { CALENDLY_DEMO_URL } from '@/lib/calendly'
import { isValidEmail, recipientIdempotencyKey, sendEmail } from '@/lib/email/send'
import { WAC_CONTACT_EMAIL } from '@/lib/email/wacEmail'
import { safeFirstName } from '@/lib/email/templates/common'
import { buildCoachLeadAckEmail, buildCoachLeadInternalEmail } from '@/lib/email/templates/leads'

// Lead B2B "WAC Coach" → Brevo (liste dédiée coachs, distincte de la liste B2C).
// Nécessite les variables d'env : BREVO_API_KEY + BREVO_COACH_LIST_ID.
// Notifie aussi l'équipe par e-mail (Resend, lib/email/send.ts) — destinataire
// configurable via COACH_NOTIFY_TO — et envoie un accusé de réception au coach.
// Best-effort : un e-mail raté n'échoue jamais la demande.

interface CoachLead {
  email: string
  name?: string
  structure?: string
  profil?: string
  phone?: string
}

/**
 * Notification interne "nouvelle demande de démo coach" puis accusé de réception
 * au prospect. Ne lève jamais : le lead est déjà enregistré dans Brevo.
 *
 * L'accusé ne part qu'APRÈS les contrôles du formulaire et l'inscription Brevo,
 * et ne reprend aucun texte libre (anti-spam) : prénom validé + lien Calendly.
 */
async function notifyNewCoachLead(lead: CoachLead) {
  // Destinataire par défaut (surchargeable via COACH_NOTIFY_TO sans redéploiement)
  const notifyTo = process.env.COACH_NOTIFY_TO || 'julien@weareclimbers.fr'

  try {
    await sendEmail({
      tag: 'coach-lead/interne',
      to: notifyTo,
      email: buildCoachLeadInternalEmail(lead),
      replyTo: lead.email,
      fromName: 'WAC Coach',
    })

    if (isValidEmail(lead.email)) {
      await sendEmail({
        tag: 'coach-lead/accuse',
        to: lead.email,
        email: buildCoachLeadAckEmail({ firstName: safeFirstName(lead.name), calendlyUrl: CALENDLY_DEMO_URL }),
        replyTo: WAC_CONTACT_EMAIL,
        idempotencyKey: recipientIdempotencyKey('coach-lead-ack', lead.email),
      })
    }
  } catch (err) {
    console.error('coach-lead: échec envoi notification email', err)
  }
}

/** Champ texte facultatif : chaîne nettoyée, sinon undefined. */
function optionalText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export async function POST(request: NextRequest) {
  try {
    const { email, name, structure, profil, phone } = await request.json()

    if (typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'Email invalide' }, { status: 400 })
    }

    const apiKey = process.env.BREVO_API_KEY
    const listId = process.env.BREVO_COACH_LIST_ID

    if (!apiKey || !listId) {
      console.error('Missing BREVO_API_KEY or BREVO_COACH_LIST_ID in environment variables')
      return NextResponse.json({ error: 'Configuration serveur manquante' }, { status: 500 })
    }

    const lead: CoachLead = {
      email: email.toLowerCase().trim(),
      name: optionalText(name),
      structure: optionalText(structure),
      profil: optionalText(profil),
      phone: optionalText(phone),
    }

    const contactData = {
      email: lead.email,
      attributes: {
        PRENOM: name || '',
        STRUCTURE: structure || '',
        PROFIL_COACH: profil || '', // "Coach indépendant" | "Club"
        TELEPHONE: phone || '', // attribut texte (pas le champ natif SMS : pas de validation de format)
      },
      listIds: [parseInt(listId)],
      updateEnabled: true, // un coach qui redemande une démo met à jour son contact
    }

    const response = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(contactData),
    })

    if (response.ok || response.status === 204) {
      await notifyNewCoachLead(lead)
      return NextResponse.json(
        { success: true, message: 'Ta demande est enregistrée. Choisis ton créneau pour la démo.' },
        { status: 200 },
      )
    }

    let data: { code?: string; message?: string } = {}
    try {
      const text = await response.text()
      if (text) data = JSON.parse(text)
    } catch {
      /* réponse vide */
    }

    // Avec updateEnabled:true, un doublon renvoie normalement un 2xx. On ne traite
    // donc en "déjà inscrit" QUE les codes explicitement liés au doublon — tout
    // autre 400 (ex. attribut STRUCTURE/PROFIL_COACH manquant) doit remonter,
    // pas être masqué en faux succès.
    const isDuplicate =
      data.code === 'duplicate_parameter' ||
      (data.message ?? '').toLowerCase().includes('already exist')

    if (isDuplicate) {
      await notifyNewCoachLead(lead)
      return NextResponse.json(
        { success: true, message: 'Ta demande est déjà enregistrée. Choisis ton créneau pour la démo.' },
        { status: 200 },
      )
    }

    console.error('Brevo coach-lead error:', { status: response.status, code: data.code, message: data.message })
    return NextResponse.json(
      { error: 'Une erreur est survenue. Réessaye dans quelques instants.' },
      { status: response.status },
    )
  } catch (error) {
    console.error('coach-lead API error:', error)
    return NextResponse.json({ error: 'Erreur serveur. Réessaye dans quelques instants.' }, { status: 500 })
  }
}

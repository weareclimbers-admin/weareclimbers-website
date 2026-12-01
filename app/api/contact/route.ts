import { NextRequest, NextResponse } from 'next/server'
import { isValidEmail, recipientIdempotencyKey, sendEmail } from '@/lib/email/send'
import { WAC_CONTACT_EMAIL } from '@/lib/email/wacEmail'
import { safeFirstName } from '@/lib/email/templates/common'
import { buildContactAckEmail, buildContactInternalEmail } from '@/lib/email/templates/leads'

// Formulaire de contact : e-mail interne (Resend, lib/email/send.ts) vers
// CONTACT_NOTIFY_TO (repli : SMTP_TO historique, puis contact@weareclimbers.fr),
// réponse directe au visiteur via reply-to, puis accusé de réception au visiteur.

/** Libellés lisibles des sujets du formulaire. */
const SUBJECT_LABELS: Record<string, string> = {
  general: 'Question générale',
  support: 'Support technique',
  bracelet: 'Bracelets connectés',
  partnership: 'Partenariat',
  press: 'Presse',
  other: 'Autre',
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, subject, message } = await request.json()

    // Validation des données
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof subject !== 'string' ||
      typeof message !== 'string' ||
      !name ||
      !email ||
      !subject ||
      !message
    ) {
      return NextResponse.json(
        { error: 'Tous les champs sont obligatoires' },
        { status: 400 }
      )
    }

    if (!email.includes('@') || email.length < 5) {
      return NextResponse.json(
        { error: 'Email invalide' },
        { status: 400 }
      )
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Le message est trop court' },
        { status: 400 }
      )
    }

    const subjectLabel = SUBJECT_LABELS[subject] || subject

    // E-mail interne : c'est lui qui compte. S'il ne part pas, le visiteur doit le savoir.
    const sent = await sendEmail({
      tag: 'contact/interne',
      to: process.env.CONTACT_NOTIFY_TO || process.env.SMTP_TO || WAC_CONTACT_EMAIL,
      email: buildContactInternalEmail({
        name,
        email,
        replyEmail: isValidEmail(email) ? email : null,
        subjectLabel,
        message,
      }),
      replyTo: email, // Répondre = écrire directement au visiteur (ignoré si l'adresse est invalide)
      fromName: `${name.slice(0, 40)} (via We Are Climbers)`,
    })

    if (!sent.ok) {
      return NextResponse.json(
        {
          error:
            sent.reason === 'not_configured'
              ? 'Configuration serveur manquante. Contacte-nous directement à contact@weareclimbers.fr'
              : 'Erreur lors de l\'envoi du message. Contacte-nous directement à contact@weareclimbers.fr',
        },
        { status: 500 }
      )
    }

    // Accusé de réception : seulement après les contrôles ci-dessus et l'envoi
    // interne réussi. Aucun texte libre repris (anti-spam) : prénom validé seul,
    // et au plus un accusé par adresse et par 24 h. Jamais bloquant.
    if (isValidEmail(email)) {
      await sendEmail({
        tag: 'contact/accuse',
        to: email,
        email: buildContactAckEmail({ firstName: safeFirstName(name) }),
        replyTo: WAC_CONTACT_EMAIL,
        idempotencyKey: recipientIdempotencyKey('contact-ack', email),
      })
    }

    // Succès
    return NextResponse.json(
      {
        success: true,
        message: 'Message envoyé avec succès ! Nous te répondrons dans les plus brefs délais.',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Contact API error:', error)

    // Erreur détaillée en développement, générique en production
    const errorMessage =
      process.env.NODE_ENV === 'development'
        ? `Erreur serveur : ${error instanceof Error ? error.message : 'Unknown error'}`
        : 'Erreur lors de l\'envoi du message. Contacte-nous directement à contact@weareclimbers.fr'

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

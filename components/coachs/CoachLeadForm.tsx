'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { rappel } from '@/content/coachs-accompagnement'

const MOT_INSECABLE = 'e-mail'

/**
 * Formulaire court « on te recontacte », sous l'appel final de /coachs.
 * POST → /api/coach-lead → Brevo (liste des prospects coachs) + notification interne.
 * L'API n'exige que l'e-mail ; le prénom est facultatif (attribut Brevo PRENOM).
 * Après l'envoi : simple message de confirmation, aucune redirection.
 * Umami : `coachs-recontact` à l'envoi réussi.
 */
export default function CoachLeadForm() {
  const id = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')
  const confirmationRef = useRef<HTMLParagraphElement>(null)

  // Le formulaire disparaît après l'envoi : le focus passe sur la confirmation (sinon il retombe sur <body>).
  useEffect(() => {
    if (status === 'success') confirmationRef.current?.focus()
  }, [status])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/coach-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      })
      if (res.ok) {
        window.umami?.track('coachs-recontact')
        setStatus('success')
        return
      }
      // On n'affiche pas les messages de l'API : son succès parle encore de créneau de démo,
      // et ses erreurs serveur sont techniques (« Configuration serveur manquante »). 400 = e-mail refusé.
      setStatus('error')
      setError(
        res.status === 400
          ? 'Cette adresse e-mail ne semble pas valide. Vérifie-la et réessaye.'
          : 'Oups, une erreur est survenue. Réessaye.',
      )
    } catch {
      setStatus('error')
      setError('Erreur de connexion. Réessaye dans un instant.')
    }
  }

  const labelStyle = { fontFamily: 'var(--font-roboto)', color: 'var(--color-primary-beige)' } as const
  const inputClass =
    // outline-solid explicite : sinon `focus:outline-none` impose outline-style none au focus clavier
    'w-full min-h-[52px] px-4 py-3 focus:outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-beige'
  const inputStyle = {
    fontFamily: 'var(--font-roboto)',
    backgroundColor: 'var(--color-primary-beige)',
    color: 'var(--color-primary-green)',
    border: '2px solid var(--color-primary-beige)',
  } as const

  // « e-mail » insécable : le titre ne se coupe pas au trait d'union (« E- / MAIL »).
  // Si le mot disparaît du texte, le titre s'affiche tel quel.
  const coupure = rappel.titre.indexOf(MOT_INSECABLE)

  return (
    <div>
      <h3
        className="text-lg md:text-2xl mb-8"
        style={{ fontFamily: 'var(--font-syne)', fontWeight: 700, color: 'var(--color-primary-beige)', lineHeight: '1.25' }}
      >
        {coupure === -1 ? (
          rappel.titre
        ) : (
          <>
            {rappel.titre.slice(0, coupure)}
            {/* fontFamily inherit : la règle de base `span { Roboto }` passerait sinon devant la Syne du titre */}
            <span className="whitespace-nowrap" style={{ fontFamily: 'inherit' }}>
              {MOT_INSECABLE}
            </span>
            {rappel.titre.slice(coupure + MOT_INSECABLE.length)}
          </>
        )}
      </h3>

      {status !== 'success' && (
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end text-left">
          <div>
            <label htmlFor={`${id}-prenom`} className="block text-sm mb-2" style={labelStyle}>
              Prénom (facultatif)
            </label>
            <input
              id={`${id}-prenom`}
              type="text"
              autoComplete="given-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor={`${id}-email`} className="block text-sm mb-2" style={labelStyle}>
              E-mail
            </label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className="btn-beige min-h-[52px] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-beige"
          >
            {status === 'loading' ? 'Envoi…' : 'Envoyer'}
          </button>
        </form>
      )}

      {/* Zone d'annonce toujours présente : les lecteurs d'écran lisent la confirmation */}
      <p
        ref={confirmationRef}
        role="status"
        tabIndex={-1}
        className="text-lg focus:outline-none"
        style={{ ...labelStyle, fontWeight: 700 }}
      >
        {status === 'success' ? 'C’est noté, on te recontacte.' : ''}
      </p>

      {status === 'error' && (
        <p role="alert" className="mt-4 text-sm font-bold" style={labelStyle}>
          {error}
        </p>
      )}
    </div>
  )
}

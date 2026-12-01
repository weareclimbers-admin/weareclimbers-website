'use client'

import type { CSSProperties } from 'react'
import { Reveal } from '@/components/Reveal'
import TopoLines from '@/components/TopoLines'
import Magnetic from '@/components/Magnetic'
import FAQItem from '@/components/FAQItem'
import CoachLeadForm from './CoachLeadForm'
import { etapes, livrables, publics, confiance, faq, appelFinal } from '@/content/coachs-accompagnement'

/* Sections de la démarche d'accompagnement de /coachs (après les démos et les logos).
   Textes : content/coachs-accompagnement.ts. Style : design system du site
   (variables CSS, .btn-*, coins droits, surtitres Syne orange comme le reste de la page). */

const SURTITRE_CLASS = 'text-sm uppercase tracking-[0.22em] font-bold mb-5'
const SURTITRE_STYLE: CSSProperties = { fontFamily: 'var(--font-syne)', color: 'var(--color-secondary-orange)' }

const H2_STYLE: CSSProperties = {
  fontFamily: 'var(--font-syne)',
  fontWeight: 700,
  textTransform: 'uppercase',
  color: 'var(--color-primary-green)',
  lineHeight: '1.15',
}

const H3_STYLE: CSSProperties = {
  fontFamily: 'var(--font-syne)',
  fontWeight: 700,
  color: 'var(--color-primary-green)',
  lineHeight: '1.2',
}

const TEXTE_STYLE: CSSProperties = {
  fontFamily: 'var(--font-roboto)',
  color: 'var(--color-primary-green)',
  lineHeight: '1.6',
}

/** Mention pour les lecteurs d'écran sur les liens qui ouvrent un nouvel onglet. */
export function NouvelOnglet() {
  return <span className="sr-only"> (nouvel onglet)</span>
}

/* ───────────── §4 TU NE DÉMARRES PAS SEUL (4 étapes) ───────────── */
export function Etapes() {
  return (
    <section aria-labelledby="etapes-titre" className="py-20 md:py-28">
      <div className="container-custom">
        <div className="max-w-6xl mx-auto mb-12 md:mb-16">
          <Reveal>
            <p className={SURTITRE_CLASS} style={SURTITRE_STYLE}>
              {etapes.surtitre}
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 id="etapes-titre" className="text-3xl md:text-5xl mb-6" style={H2_STYLE}>
              {etapes.titre}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-lg md:text-xl max-w-3xl" style={TEXTE_STYLE}>
              {etapes.intro}
            </p>
          </Reveal>
        </div>

        <ol role="list" className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
          {etapes.items.map((e, i) => {
            const enAvant = 'enAvant' in e && e.enAvant
            return (
              <li key={e.num} className="h-full">
                <Reveal delay={i * 0.08} className="h-full">
                  {/* Étape mise en avant (pilote) : fond clair + bordure orange 3 px ; les autres
                      gardent une bordure transparente de même épaisseur pour aligner les contenus. */}
                  <div
                    className="h-full flex flex-col p-6 md:p-7"
                    style={{
                      backgroundColor: enAvant ? 'var(--color-primary-beige)' : 'var(--color-secondary-beige-light)',
                      border: `3px solid ${enAvant ? 'var(--color-secondary-orange)' : 'transparent'}`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="block text-5xl md:text-6xl leading-none mb-5"
                      style={{
                        fontFamily: 'var(--font-syne)',
                        fontWeight: 700,
                        color: enAvant ? 'var(--color-secondary-orange)' : 'var(--color-primary-green)',
                      }}
                    >
                      {e.num}
                    </span>
                    <h3 className="text-xl md:text-2xl mb-3" style={H3_STYLE}>
                      {e.titre}
                    </h3>
                    <p className="text-base md:text-lg" style={TEXTE_STYLE}>
                      {e.texte}
                    </p>
                    {'badge' in e && e.badge ? (
                      <span
                        className="mt-5 self-start inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em]"
                        style={{
                          fontFamily: 'var(--font-syne)',
                          backgroundColor: 'var(--color-secondary-orange)',
                          color: 'var(--color-primary-beige)',
                        }}
                      >
                        <span aria-hidden="true" className="w-1.5 h-1.5" style={{ backgroundColor: 'var(--color-primary-beige)' }} />
                        {e.badge}
                      </span>
                    ) : null}
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/* ───────────── §5 CE QUE TU OBTIENS ───────────── */
export function Livrables() {
  return (
    <section aria-labelledby="livrables-titre" className="pb-20 md:pb-28">
      <div className="container-custom">
        <Reveal>
          <h2 id="livrables-titre" className="text-3xl md:text-5xl mb-12 md:mb-16 max-w-6xl mx-auto" style={H2_STYLE}>
            {livrables.titre}
          </h2>
        </Reveal>
        <ul role="list" className="grid gap-10 md:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
          {livrables.items.map((l, i) => {
            const accent = 'accent' in l && l.accent
            return (
              <li key={l.titre}>
                <Reveal delay={i * 0.08}>
                  <div
                    className="pt-5"
                    style={{ borderTop: `3px solid ${accent ? 'var(--color-secondary-orange)' : 'var(--color-primary-green)'}` }}
                  >
                    <h3 className="text-lg md:text-xl mb-3" style={H3_STYLE}>
                      {l.titre}
                    </h3>
                    <p className="text-base md:text-lg" style={TEXTE_STYLE}>
                      {l.texte}
                    </p>
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ───────────── §6 CLUBS / COACHS INDÉPENDANTS ───────────── */
export function Publics() {
  return (
    <section className="py-20 md:py-28" style={{ backgroundColor: 'var(--color-secondary-beige-light)' }}>
      <div className="container-custom">
        <div className="grid gap-6 md:gap-8 md:grid-cols-2 max-w-6xl mx-auto">
          {publics.map((p, i) => {
            const externe = p.cta.href.startsWith('http')
            return (
              <Reveal key={p.surtitre} delay={i * 0.1} className="h-full">
                <article
                  className="h-full flex flex-col p-7 md:p-10"
                  style={{ backgroundColor: 'var(--color-primary-beige)', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' }}
                >
                  <p className={SURTITRE_CLASS} style={SURTITRE_STYLE}>
                    {p.surtitre}
                  </p>
                  <h2 className="text-2xl md:text-3xl mb-5" style={H2_STYLE}>
                    {p.titre}
                  </h2>
                  <p className="text-lg mb-8" style={TEXTE_STYLE}>
                    {p.texte}
                  </p>
                  <div className="mt-auto">
                    <Magnetic>
                      <a
                        href={p.cta.href}
                        className="btn-primary inline-block"
                        data-umami-event={p.cta.umami}
                        {...(externe ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {p.cta.label}
                        {externe && <NouvelOnglet />}
                      </a>
                    </Magnetic>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ───────────── §7 DONNÉES PROTÉGÉES + QUESTIONS FRÉQUENTES ───────────── */
export function ConfianceEtFaq() {
  return (
    <section className="py-20 md:py-28">
      <div className="container-custom">
        <div className="grid gap-14 lg:gap-20 lg:grid-cols-2 max-w-6xl mx-auto items-start">
          <div>
            <Reveal>
              <h2 className="text-3xl md:text-4xl mb-6" style={H2_STYLE}>
                {confiance.titre}
              </h2>
            </Reveal>
            <Reveal delay={0.05}>
              <p className="text-lg md:text-xl mb-8" style={TEXTE_STYLE}>
                {confiance.texte}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <p
                className="relative inline-block px-6 py-5 text-lg md:text-xl"
                style={{ backgroundColor: 'var(--color-secondary-beige-light)', fontFamily: 'var(--font-syne)', fontWeight: 700, color: 'var(--color-primary-green)', lineHeight: '1.35' }}
              >
                <span aria-hidden="true" className="absolute top-0 right-0 w-3 h-3" style={{ backgroundColor: 'var(--color-secondary-orange)' }} />
                {confiance.encart}
              </p>
            </Reveal>
          </div>

          <div>
            <Reveal>
              <h2 className="text-3xl md:text-4xl mb-4" style={H2_STYLE}>
                Questions fréquentes
              </h2>
            </Reveal>
            {/* Accordéon du site (bouton + aria-expanded), le même que la FAQ de l'accueil */}
            <div>
              {faq.map((f, i) => (
                <FAQItem key={f.q} item={{ id: `coachs-${i + 1}`, question: f.q, answer: f.r }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────────── §8 APPEL FINAL AU DIAGNOSTIC (+ formulaire court) ───────────── */
export function AppelFinal() {
  return (
    <section
      id="diagnostic"
      aria-labelledby="diagnostic-titre"
      className="relative overflow-hidden py-20 md:py-28 scroll-mt-24"
      style={{ backgroundColor: 'var(--color-primary-green)' }}
    >
      <TopoLines opacity={0.1} />
      <div className="container-custom relative z-10">
        <div className="max-w-6xl mx-auto">
        <Reveal>
          <h2
            id="diagnostic-titre"
            className="text-3xl md:text-5xl mb-5 max-w-4xl"
            style={{ ...H2_STYLE, color: 'var(--color-primary-beige)' }}
          >
            {appelFinal.titre}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-lg md:text-xl mb-10" style={{ ...TEXTE_STYLE, color: 'var(--color-primary-beige)' }}>
            {appelFinal.texte}
          </p>
        </Reveal>
        <Reveal delay={0.14}>
          <Magnetic>
            <a
              href={appelFinal.cta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-block"
              data-umami-event={appelFinal.cta.umami}
            >
              {appelFinal.cta.label}
              <NouvelOnglet />
            </a>
          </Magnetic>
        </Reveal>

        {/* Repli : formulaire court (e-mail) vers la liste Brevo des prospects coachs */}
        <Reveal delay={0.2}>
          <div className="mt-16 md:mt-20 pt-12 md:pt-14 max-w-2xl" style={{ borderTop: '1px solid color-mix(in srgb, var(--color-primary-beige) 25%, transparent)' }}>
            <CoachLeadForm />
          </div>
        </Reveal>
        </div>
      </div>
    </section>
  )
}

'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { Reveal, TitleReveal } from '@/components/Reveal'
import TopoLines from '@/components/TopoLines'
import Magnetic from '@/components/Magnetic'
import PhoneShot from '@/components/PhoneShot'
import StoreButtons from '@/components/StoreButtons'
import ReadyGauge from '@/components/home/ReadyGauge'
import { getPrimaryCta } from '@/lib/campaign'

/**
 * Landing /l-app — preuve logicielle.
 * Objectif : démontrer l'intelligence de l'app.
 * SEO : « app entraînement escalade », « suivi charge escalade ».
 * Chaque feature est illustrée par une capture réelle (PhoneShot) —
 * les placeholders attendent les visuels de Julien dans /public/images/app/.
 */

/** Les 5 piliers du score État de Forme (3.8.0 : « Profil cardiaque » réunit l'ancienne
 *  récupération cardiaque et le système nerveux) */
const PILIERS = [
  { t: 'Récupération temporelle', d: 'Le temps écoulé depuis ta dernière séance.' },
  { t: 'Profil cardiaque', d: 'Ta variabilité cardiaque et ta respiration des 7 dernières nuits, ta dernière nuit et ta FC de repos.' },
  { t: 'Charge récente', d: "Ta charge d'entraînement des derniers jours." },
  { t: 'Ressenti', d: 'Ton ressenti du matin : comment tu te sens vraiment.' },
  { t: 'Phase du cycle', d: 'Pour les grimpeuses : la phase de ton cycle, si tu la suis.' },
]

/** Sections features — captures réelles de l'app (vidéos rognées/compressées, un tableau = lecture en chaîne).
 *  `badge` = petite étiquette sous le texte (fonctions réservées à Premium). */
const FEATURES: {
  kicker: string
  title: string
  desc: string
  src?: string | string[]
  placeholder: string
  badge?: string
}[] = [
  {
    kicker: 'Après chaque session',
    title: "Ton résumé de séance : l'essentiel d'abord.",
    desc: "Tu grimpes avec ton bracelet, l'app enregistre ta séance. À la fin, l'essentiel en premier : tes tops, ton niveau et la charge de la séance, comparée à tes séances du même type. Tu notes ta salle et la difficulté en quelques secondes, avec les couleurs ou les cotations de ta salle. Zones d'effort, récupération et analyse du mouvement complètent le tableau.",
    src: '/videos/app/seance.mp4',
    placeholder: 'Résumé de séance',
  },
  {
    kicker: 'Optimise tes performances',
    title: 'Grimpe quand toutes les conditions sont réunies.',
    desc: "Note ton niveau max à chaque séance et suis son évolution, salle par salle. L'app retrouve tes conditions de performance : le repos, la nuit et le ressenti avec lesquels tu grimpes le mieux. Chaque matin, « Ta journée » te dit ce que ta forme permet, et l'Analyse approfondie te donne des pistes pour ta prochaine séance. Le tout à partir de tes propres données.",
    src: ['/videos/app/perf-journee.mp4', '/videos/app/perf-niveau.mp4', '/videos/app/perf-conditions.mp4', '/videos/app/perf-analyse.mp4'],
    placeholder: 'Progression, conditions de performance et Ta journée',
    badge: 'Analyse approfondie et une partie de Ta journée : Premium',
  },
  {
    kicker: 'Tes tableaux de bord',
    title: 'Performances. Vitalité.',
    desc: "Deux tableaux de bord complémentaires : Performances suit tes séances, ta charge et ta progression ; Vitalité suit tes nuits, ta FC de repos, ta variabilité cardiaque et tes bilans de fatigue. Tu vois les tendances que ton ressenti ne capte pas.",
    src: ['/videos/app/dashboard-1.mp4', '/videos/app/dashboard-2.mp4'],
    placeholder: 'Tableaux de bord Performances et Vitalité',
  },
  {
    kicker: 'Chaque semaine, chaque mois',
    title: 'Ta fatigue, en quatre jauges.',
    desc: 'Chaque semaine, un bilan en quatre jauges. Chaque mois, un bilan plus complet avec un court questionnaire. Tu choisis de les montrer à ton coach : tes réponses détaillées restent privées.',
    src: '/videos/app/bilan-semaine.mp4',
    placeholder: 'Bilan de fatigue de la semaine',
  },
  {
    kicker: 'En option, et privé',
    title: 'Ton cycle, pris en compte.',
    desc: "Si tu le souhaites, tu renseignes ton cycle menstruel dans l'app. WAC met tes performances et tes indicateurs de récupération en regard des phases de ton cycle, dans des graphiques dédiés. 100 % optionnel, chiffré, jamais partagé.",
    src: '/videos/app/cycle-app.mp4',
    placeholder: 'Suivi du cycle menstruel',
  },
  {
    kicker: 'Chaque nuit compte',
    title: 'Ton sommeil et ta récupération, analysés.',
    desc: "Pendant que tu dors, WAC mesure ta récupération : durée et qualité du sommeil, variabilité cardiaque nocturne. Glisse le doigt sur ta nuit pour la parcourir phase par phase. C'est ce qui nourrit ton État de Forme du matin — et ce qui te dit si ton corps a vraiment encaissé la séance d'hier.",
    src: '/videos/app/nuit-phases.mp4',
    placeholder: 'Analyse du sommeil et de la récupération',
  },
]

export default function AppLanding() {
  return (
    <main style={{ backgroundColor: 'var(--color-primary-beige)' }}>
      {/* ───────────── HERO — ce que ton corps te dit aujourd'hui ───────────── */}
      <section className="relative overflow-hidden pt-36 pb-16 md:pt-44 md:pb-24" style={{ backgroundColor: 'var(--color-primary-green)' }}>
        <TopoLines opacity={0.12} drift={false} />
        <div className="container-custom relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <motion.p
                className="text-sm md:text-base mb-5 font-bold uppercase tracking-[0.15em]"
                style={{ fontFamily: 'var(--font-syne)', color: 'var(--color-secondary-orange)' }}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              >
                L'app We Are Climbers
              </motion.p>

              <TitleReveal
                lines={['Ce que ton corps', "te dit, aujourd'hui."]}
                as="h1"
                className="text-4xl md:text-5xl lg:text-6xl mb-7"
                style={{
                  fontFamily: 'var(--font-syne)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--color-primary-beige)',
                  lineHeight: '1.08',
                }}
              />

              <motion.p
                className="text-lg md:text-xl mb-9 max-w-xl"
                style={{ fontFamily: 'var(--font-roboto)', color: 'var(--color-primary-beige)', opacity: 0.9, lineHeight: '1.6' }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.25 }}
              >
                Chaque matin, ton État de Forme résume ce que ton corps a vécu — et te dit si aujourd'hui, c'est grosse séance ou récup. Calculé à partir de cinq piliers, dont des signaux que ton ressenti seul ne capte pas.
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.35 }}
              >
                <Magnetic>
                  <Link href={getPrimaryCta().href ?? '/boutique'} className="btn-secondary inline-block">
                    {getPrimaryCta().label} →
                  </Link>
                </Magnetic>
                <Magnetic>
                  <Link href="/le-bracelet" className="btn-beige inline-block">
                    Le bracelet qui va avec
                  </Link>
                </Magnetic>
              </motion.div>
            </div>

            {/* Jauge en carte glass */}
            <motion.div
              className="flex justify-center"
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 100, damping: 18, delay: 0.4 }}
            >
              <div className="glass-card w-full max-w-sm p-7 md:p-8">
                <ReadyGauge value={82} />
              </div>
            </motion.div>
          </div>

          {/* Les 5 piliers du score */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-16">
            {PILIERS.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.08}>
                <div className="h-full p-5 rounded-[16px]" style={{ border: '1px solid rgba(245,236,229,0.2)' }}>
                  <div className="w-8 h-1 mb-3" style={{ backgroundColor: 'var(--color-secondary-orange)' }} />
                  <h3 className="text-base md:text-lg mb-1.5" style={{ fontFamily: 'var(--font-syne)', fontWeight: 700, color: 'var(--color-primary-beige)' }}>
                    {p.t}
                  </h3>
                  <p className="text-xs md:text-sm" style={{ fontFamily: 'var(--font-roboto)', color: 'var(--color-primary-beige)', opacity: 0.75, lineHeight: '1.5' }}>
                    {p.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── FEATURES — chaque bloc = capture réelle ───────────── */}
      {FEATURES.map((f, i) => (
        <section
          key={f.title}
          className="py-20 md:py-24"
          style={{ backgroundColor: i % 2 === 1 ? 'var(--color-secondary-beige-light)' : 'var(--color-primary-beige)' }}
        >
          <div className="container-custom">
            <div className="grid lg:grid-cols-2 gap-12 items-center max-w-5xl mx-auto">
              <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                <Reveal>
                  <p className="text-sm font-bold uppercase tracking-[0.16em] mb-4" style={{ fontFamily: 'var(--font-syne)', color: 'var(--color-secondary-orange)' }}>
                    {f.kicker}
                  </p>
                  <h2
                    className="text-2xl md:text-4xl mb-5"
                    style={{ fontFamily: 'var(--font-syne)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-primary-green)', lineHeight: '1.15' }}
                  >
                    {f.title}
                  </h2>
                  <p className="text-lg leading-relaxed" style={{ fontFamily: 'var(--font-roboto)', color: 'var(--color-primary-green)', lineHeight: '1.65' }}>
                    {f.desc}
                  </p>
                  {f.badge && (
                    <span
                      className="inline-flex items-center gap-2 mt-5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em]"
                      style={{ fontFamily: 'var(--font-syne)', color: 'var(--color-secondary-orange)', border: '1px solid var(--color-secondary-orange)' }}
                    >
                      <span className="w-1.5 h-1.5" style={{ backgroundColor: 'var(--color-secondary-orange)' }} />
                      {f.badge}
                    </span>
                  )}
                </Reveal>
              </div>
              <div className={i % 2 === 1 ? 'lg:order-1' : ''}>
                <PhoneShot src={f.src} alt={f.title} placeholder={f.placeholder} width={250} />
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* ───────────── CTA — TÉLÉCHARGE L'APP ───────────── */}
      <section className="py-20" style={{ backgroundColor: 'var(--color-secondary-beige-light)' }}>
        <div className="container-custom text-center" data-aos="fade-up">
          <h2
            className="text-3xl md:text-5xl mb-6"
            style={{ fontFamily: 'var(--font-syne)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-primary-green)' }}
          >
            L'app est gratuite.
          </h2>
          <p
            className="text-lg md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed"
            style={{ fontFamily: 'var(--font-roboto)', color: 'var(--color-primary-green)', lineHeight: '1.6' }}
          >
            Disponible sur iOS et Android. Télécharge We Are Climbers, crée ton compte et connecte ton bracelet.
          </p>
          <StoreButtons className="max-w-md mx-auto justify-center" />
        </div>
      </section>
    </main>
  )
}

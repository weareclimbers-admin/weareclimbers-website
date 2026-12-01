import type { ReactNode } from 'react'

/**
 * Marquee — défilement horizontal lent infini (logos, mentions).
 * Purement CSS (keyframes `wac-marquee` dans globals.css) : GPU only, fluide,
 * pause au survol, désactivé si prefers-reduced-motion.
 * Le contenu est dupliqué pour un défilement sans couture.
 */
export default function Marquee({
  children,
  className,
  ariaLabel,
}: {
  children: ReactNode
  className?: string
  ariaLabel?: string
}) {
  // Chaque copie couvre au moins la largeur de l'écran (min-w-[100vw]) : sinon, sur un écran plus large
  // qu'une copie, un vide apparaît à droite en fin de cycle. justify-around garde un pas régulier,
  // y compris à la jonction entre les deux copies.
  return (
    <div className={`overflow-hidden ${className ?? ''}`} role="marquee" aria-label={ariaLabel}>
      <div className="marquee-track">
        <div className="flex items-center justify-around shrink-0 min-w-[100vw]">{children}</div>
        <div className="flex items-center justify-around shrink-0 min-w-[100vw]" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  )
}

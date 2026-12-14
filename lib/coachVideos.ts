/**
 * Démos vidéo de la page Coachs — source unique de vérité.
 *
 * Ce sont les tutos « Prise en main » de la webapp coach (MP4 1920×1080, sous-titres
 * incrustés, données fictives), hébergés sur Vercel Blob. Source des URL et durées :
 * le media.json de la branche main du repo coach (clé = id), lu avec
 *   git -C ../weareclimbers-coach show main:lib/academy/generated/tutos/media.json
 * Une vidéo refaite ou ré-encodée change d'URL (empreinte du contenu) : recopier `src`
 * ET `durationSec`, et régénérer l'image fixe. Les anciens fichiers sont supprimés du
 * stockage après déploiement : ne garder aucune ancienne URL.
 *
 * Chaque vidéo = carte titre (0 → 3 s) + app en action + carte de fin (3 dernières s).
 * Le site ne lit que la plage utile [start, end] (cf. ScreenFrame), ou un extrait.
 *
 * Image fixe (affiche + repli mouvement réduit / Save-Data) : `public/images/coachs/tuto-<id>.webp`,
 * extraite à 3,2 s — jamais le poster Blob, qui montre la carte titre :
 *   ffmpeg -ss 3.2 -i <src> -frames:v 1 -c:v libwebp -quality 80 tuto-<id>.webp
 */

export type CoachVideoId = 'tour-rapide' | 'programmation' | 'scenarios' | 'exercices-modeles' | 'mes-graphiques'

export interface CoachVideo {
  /** MP4 hébergé (Vercel Blob) */
  src: string
  /** Début de la plage utile, en secondes (fin du fondu de la carte titre) */
  start: number
  /** Fin de la plage utile, en secondes (début de la carte de fin, ou fin de l'extrait) */
  end: number
  /** Image fixe locale (première image de la plage utile) */
  poster: string
  /** Description pour les lecteurs d'écran */
  alt: string
}

/** Carte titre (2,5 s + fondu 0,5 s) et carte de fin (3 s) des tutos Remotion */
const TITLE_CARD_SEC = 3
const END_CARD_SEC = 3

/** `end` : fin d'un extrait ; par défaut, toute la partie utile (jusqu'à la carte de fin). */
function tuto(id: CoachVideoId, src: string, durationSec: number, alt: string, end?: number): CoachVideo {
  return { src, start: TITLE_CARD_SEC, end: end ?? durationSec - END_CARD_SEC, poster: `/images/coachs/tuto-${id}.webp`, alt }
}

const BLOB = 'https://ujzgtdngjnoysxji.public.blob.vercel-storage.com/academy/tutos'

/** Une vidéo absente (pas encore publiée) : le bloc garde son visuel de repli. */
export const COACH_VIDEOS: Partial<Record<CoachVideoId, CoachVideo>> = {
  // Extrait « suivre son groupe » : du tableau de bord jusqu'à l'onglet Charges de la fiche.
  // Fin = fin de la phrase « Charges » (2,5 s d'intro + 59,99 s + 3,91 s de voix = 66,4 s),
  // avant l'étape « Comprendre » (66,78 s) ; la suite du tour doublonne les blocs 02 à 05.
  'tour-rapide': tuto(
    'tour-rapide',
    `${BLOB}/tour-rapide-0498de5fe3b5.mp4`,
    115.9,
    "Démo WAC Coach : le tableau de bord résume les nuits du groupe et les élèves à regarder en priorité, puis la fiche d'un élève : l'essentiel, ce qu'il faut surveiller, ses nuits et sa charge.",
    66.7,
  ),
  programmation: tuto(
    'programmation',
    `${BLOB}/programmation-cb60839affa4.mp4`,
    95.1,
    "Démo WAC Coach : le coach programme une séance de bloc et de renfo à une élève depuis le calendrier, puis compare le prévu et le réalisé.",
  ),
  scenarios: tuto(
    'scenarios',
    `${BLOB}/scenarios-c7184c85a0a2.mp4`,
    87.8,
    "Démo WAC Coach : deux plans de préparation à une compétition comparés, avec la forme projetée le jour J, puis envoyés à l'élève.",
  ),
  'exercices-modeles': tuto(
    'exercices-modeles',
    `${BLOB}/exercices-modeles-1d04bc3d226e.mp4`,
    92.8,
    "Démo WAC Coach : création d'un exercice personnalisé, puis d'un modèle de séance réutilisable.",
  ),
  'mes-graphiques': tuto(
    'mes-graphiques',
    `${BLOB}/mes-graphiques-4034e3578cd3.mp4`,
    71.6,
    "Démo WAC Coach : construction d'un graphique personnalisé, qui s'affiche ensuite sur la fiche d'une élève.",
  ),
}

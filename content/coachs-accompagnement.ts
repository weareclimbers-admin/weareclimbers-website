/**
 * Page /coachs : contenu de la démarche d'accompagnement (diagnostic → pilote →
 * lancement → suivi de saison). Textes validés par Julien, repris mot pour mot ;
 * typographie du site : apostrophes ’, espace insécable ( ) avant : ? ! et
 * à l'intérieur des guillemets « ».
 *
 * Utilisé par components/coachs/Accompagnement.tsx (sections), CoachLanding.tsx
 * (hero, relais) et app/coachs/page.tsx (JSON-LD FAQPage).
 */

export const CALENDLY_URL = 'https://calendly.com/julien-weareclimbers/45min'
// Insécable entre le nombre et l'unité : « 45 minutes » ne se coupe jamais en fin de ligne.
export const DIAGNOSTIC_DUREE = '45 minutes'
export const TARIFS_URL = 'https://coach.weareclimbers.fr/tarifs'
export const ESPACE_COACH_URL = 'https://coach.weareclimbers.fr'

export const etapes = {
  surtitre: 'Comment on démarre',
  titre: 'Tu ne démarres pas seul',
  intro:
    'Pas de logiciel à apprendre seul dans ton coin : on avance par étapes, et on ne passe à la suivante que si la précédente a fait ses preuves.',
  items: [
    {
      num: 1,
      titre: 'Diagnostic',
      texte: `${DIAGNOSTIC_DUREE} pour faire le point sur tes groupes, tes objectifs de saison et tes outils actuels.`,
    },
    {
      num: 2,
      titre: 'Pilote de 6 semaines',
      texte: 'On prête les bracelets à 4 à 6 grimpeurs. Tu testes sur ton groupe, sans engagement.',
      badge: 'Bracelets prêtés',
      enAvant: true,
    },
    {
      num: 3,
      titre: 'Lancement',
      texte: 'On vient former tes coachs, puis tes grimpeurs et leurs parents. Le club repart configuré.',
    },
    {
      num: 4,
      titre: 'Suivi de saison',
      texte: '3 points d’étape, dont un avant les compétitions, et un bilan de fin de saison.',
    },
  ],
} as const

export const livrables = {
  titre: 'Ce que tu obtiens',
  items: [
    { titre: 'Un bilan de pilote', texte: 'Les signaux repérés, les décisions prises, ce qu’en disent tes grimpeurs.' },
    { titre: 'Un club prêt à l’emploi', texte: 'Groupes configurés, coachs autonomes, rituel du lundi en place.' },
    { titre: 'Un kit pour les parents', texte: 'Une FAQ, le consentement parental et une charte de données claire.' },
    {
      titre: 'Un bilan de saison',
      texte: 'À présenter à ton bureau, à la ligue, à tes partenaires et dans tes dossiers de subvention.',
      accent: true,
    },
  ],
} as const

export const publics = [
  {
    surtitre: 'Pour les clubs',
    titre: 'Un programme santé-performance pour ton groupe compétition',
    texte:
      'Pour l’entraîneur, le bureau et les parents : un suivi de la forme sur toute la saison, avec un bilan qui valorise le club.',
    cta: { label: 'Réserver un diagnostic', href: '#diagnostic', umami: 'coachs-cta-club' },
  },
  {
    surtitre: 'Pour les coachs indépendants',
    titre: 'Un coaching plus complet, qui se voit et se vend',
    texte:
      'Premier mois offert sur toutes les offres payantes, et un bootcamp de 4 semaines en petit groupe pour bien démarrer.',
    cta: { label: 'Voir les formules', href: TARIFS_URL, umami: 'coachs-cta-independant' },
  },
] as const

export const confiance = {
  titre: 'Les données de tes jeunes, protégées',
  texte:
    'Consentement parental pour les mineurs, charte de données remise au club, chiffrement sur l’appareil. Les parents savent ce qui est suivi, et pourquoi.',
  encart: 'Nous accompagnons 4 clubs par trimestre.',
} as const

export const faq = [
  {
    q: 'Mes grimpeurs doivent-ils acheter un bracelet tout de suite ?',
    r: 'Non. Pendant le pilote, on leur prête les bracelets. Ils décident ensuite.',
  },
  {
    q: 'Combien de temps ça me prend chaque semaine ?',
    r: '5 minutes le lundi pour lire « À voir », puis un coup d’œil avant les séances des grimpeurs signalés.',
  },
  {
    q: 'Je ne suis pas à l’aise avec les données.',
    r: 'C’est pour ça qu’on t’accompagne. WAC te donne une phrase à lire, pas des graphiques à interpréter.',
  },
  {
    q: 'Et si le pilote ne nous convainc pas ?',
    r: 'Tu rends les bracelets, et tu gardes le bilan du pilote.',
  },
] as const

export const appelFinal = {
  titre: 'Prêt à voir ce que la forme de tes grimpeurs raconte ?',
  texte: `Un diagnostic gratuit de ${DIAGNOSTIC_DUREE}, en visio.`,
  cta: { label: 'Réserver mon diagnostic', href: CALENDLY_URL, umami: 'coachs-cta-final' },
} as const

/** Formulaire court sous l'appel final (liste Brevo des prospects coachs, POST /api/coach-lead). */
export const rappel = {
  titre: 'Pas disponible maintenant ? Laisse-nous ton e-mail, on te recontacte.',
} as const

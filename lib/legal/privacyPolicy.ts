import type { LegalDocument } from './types';

/**
 * Politique de Confidentialité WeAreClimbers — document unifié (site vitrine +
 * app mobile grimpeur + webapp coach), servi sur le SITE VITRINE weareclimbers.fr.
 *
 * ⚠️ §8 (sous-traitants) et §9 (cookies) DIVERGENT VOLONTAIREMENT du miroir coach :
 * ils décrivent les sous-traitants réels du SITE VITRINE (Brevo, Resend, Umami
 * Cloud EU, Meta Pixel, Vercel), et NON la stack de monitoring de la webapp coach
 * (Sentry / PostHog / Vercel Analytics), hors périmètre des visiteurs du site.
 * NE PAS resynchroniser aveuglément §8/§9 avec le repo coach.
 *
 * v1.0 (2026-05-19) : miroir initial coach.
 * v1.1 (2026-07-22) : §8 réécrit avec les sous-traitants réels du site vitrine ;
 *   §9 aligné sur la Politique Cookies du site (Umami opt-in + Meta Pixel opt-in).
 * v1.2 (2026-08-14) : §5 — chemin in-app exact (Réglages → Confidentialité &
 *   Sécurité) + renvoi vers la page dédiée /supprimer-compte (exigence Google
 *   Play « URL de suppression de compte »). Clarification sans nouveau traitement.
 * v1.3 (2026-10-26, en vigueur le 2026-11-30) : §2.5 — le coach voit aussi le
 *   planning de renfo si l'élève partage ses séances à venir (même sens que le
 *   §4.6 de la politique de l'app 1.1). La 1.2 reste en ligne sur /privacy/1-2.
 * v1.4 (2026-12-01, en vigueur le jour même) : §8 — les e-mails transactionnels
 *   du site passent d'OVHcloud (SMTP) à Resend (envoi depuis l'Irlande, société
 *   américaine) ; « demandes de démo coach » devient « demandes de contact des
 *   coachs ». Changement de prestataire sans nouvelle finalité ni nouvelle
 *   donnée : pas de ré-acceptation. La 1.3 reste en ligne sur /privacy/1-3.
 */
export const PRIVACY_POLICY_EFFECTIVE_DATE = '2026-12-01';

export const PRIVACY_POLICY: LegalDocument = {
  key: 'privacy',
  title: 'Politique de Confidentialité',
  subtitle: 'RGPD — Traitement de vos données personnelles',
  version: '1.4',
  lastUpdated: '2026-12-01',
  preamble: `WeAreClimbers SAS attache une grande importance à la protection de vos données personnelles. La présente politique décrit les données collectées, les finalités, les bases légales, les durées de conservation, vos droits, et les modalités d'exercice de ces droits, conformément au Règlement (UE) 2016/679 (RGPD) et à la loi n° 78-17 dite « Informatique et Libertés ».`,
  sections: [
    {
      id: '1',
      title: '1. Responsable du traitement',
      content: `WeAreClimbers SAS, SIRET 98923006500017, dont le siège social est situé 97 Allée Théodore Monod, 64210 Bidart, France.

DPO (Délégué à la Protection des Données) : Julien Salvadori (fonction assurée en interne).
Contact : dpo@weareclimbers.fr.`,
    },
    {
      id: '2',
      title: '2. Données collectées',
      subsections: [
        {
          id: '2.1',
          title: '2.1 Données d\'identification',
          content: `Email, mot de passe (haché), nom et prénom, date de naissance (chiffrée AES-256 côté client), photo de profil optionnelle.

Pour les coachs : également le numéro de carte professionnelle d'éducateur sportif, type de diplôme, photo de la carte (stockage chiffré côté Firebase Storage avec accès admin restreint).`,
        },
        {
          id: '2.2',
          title: "2.2 Données d'usage",
          content: `Identifiants techniques (UID Firebase), historique de connexions, préférences utilisateur, paramètres de partage, identifiants des relations coach↔élève.`,
        },
        {
          id: '2.3',
          title: "2.3 Données d'entraînement (sessions)",
          content: `Date et heure des séances, durée totale et durée d'effort, type de séance (escalade bloc/voie/renfo), nombre de mouvements et de tentatives, RPE (Rate of Perceived Exertion), zones et localisations (optionnelles), photos optionnelles.

Indicateurs dérivés : Foster Score, monotonie, contraintes, TSB, État de forme (« Ready to Climb »), densité d'effort, sollicitation avant-bras.`,
        },
        {
          id: '2.4',
          title: '2.4 Données de santé — catégorie particulière (art. 9 RGPD)',
          content: `Si vous connectez un bracelet Polar : fréquence cardiaque, variabilité cardiaque (HRV), zones d'effort, sommeil nocturne, recharge nocturne. Ces données sont qualifiées de catégorie particulière au sens de l'article 9 du RGPD et nécessitent votre consentement explicite préalable.

Si vous activez le suivi du cycle menstruel : phase actuelle, jour du cycle, longueur du cycle. La date des dernières règles est chiffrée AES-256 côté client et n'est pas accessible aux serveurs WeAreClimbers en clair.

Indicateurs Hooper : sensation de fatigue, sommeil, courbatures, stress (échelles auto-déclarées).`,
        },
        {
          id: '2.5',
          title: "2.5 Données partagées coach↔élève",
          content: `Si vous êtes élève et acceptez une invitation coach, vous choisissez via des toggles granulaires quelles données partager avec votre coach :
- Séances futures (par défaut : oui)
- Historique des séances passées (par défaut : non, configurable à 1 mois / 3 mois / illimité)
- Données de cycle menstruel (par défaut : non)

Si vous partagez vos séances à venir avec votre coach, il voit aussi votre planning de renfo : les séances que vous programmez vous-même, à venir et déjà passées dans ce programme (date, nom, durée estimée, exercices, faite ou passée), et l'heure de votre rappel. Il ne peut pas le modifier.

Vous pouvez modifier ces choix ou révoquer entièrement l'accès à tout moment depuis l'application mobile (Paramètres → Mon Coach).`,
        },
      ],
    },
    {
      id: '3',
      title: '3. Finalités et bases légales',
      content: `- Fournir le service (création de compte, accès aux fonctionnalités) : exécution du contrat (art. 6.1.b RGPD)
- Données de santé (Polar, cycle) : consentement explicite (art. 6.1.a + 9.2.a RGPD)
- Partage coach↔élève : consentement explicite révocable de l'élève (art. 6.1.a + 9.2.a RGPD)
- Communications de service (email transactionnel, notifications) : exécution du contrat
- Sécurité du service, prévention de la fraude, modération : intérêt légitime (art. 6.1.f RGPD)
- Recherche scientifique anonymisée future (optionnel) : consentement séparé`,
    },
    {
      id: '4',
      title: '4. Durée de conservation',
      content: `- Compte actif : tant que le compte existe
- Après suppression : suppression effective à l'issue d'un délai de rétractation (7 jours pour les comptes grimpeur, 30 jours pour les comptes coach)
- Logs techniques : 12 mois
- Données comptables et de facturation (post-bêta) : 10 ans (obligation légale)
- Données de coaching liées à un mineur : suppression alignée sur le compte du mineur, avec possibilité pour le représentant légal de demander une suppression anticipée`,
    },
    {
      id: '5',
      title: '5. Vos droits',
      content: `Conformément au RGPD, vous disposez des droits suivants :
- Droit d'accès à vos données
- Droit de rectification
- Droit à l'effacement (« droit à l'oubli »)
- Droit à la limitation du traitement
- Droit à la portabilité (export de vos données dans un format structuré)
- Droit d'opposition
- Droit de retirer votre consentement à tout moment (sans effet rétroactif)
- Droit de déposer une plainte auprès de la CNIL (https://www.cnil.fr/fr/plaintes)

Exercice de vos droits :
- Application mobile : Réglages → Confidentialité & Sécurité (« Exporter mes données », « Supprimer mon compte »)
- Webapp coach : Paramètres → Mes données
- Email : dpo@weareclimbers.fr

Suppression de compte : la procédure détaillée (étapes dans l'application, demande par e-mail, données supprimées et conservées, délais) est décrite sur la page dédiée https://www.weareclimbers.fr/supprimer-compte.

Délai de réponse : 30 jours maximum (1 mois RGPD).`,
    },
    {
      id: '6',
      title: '6. Mineurs',
      content: `Conformément à l'article 45 de la loi Informatique et Libertés :
- Mineurs de moins de 15 ans : consentement parental obligatoire, recueilli par email lors de l'inscription via un lien de confirmation envoyé au représentant légal. Le compte est créé mais l'accès est bloqué tant que le consentement n'est pas confirmé. Le parent peut révoquer ce consentement à tout moment, ce qui entraîne la suspension immédiate du compte.
- Mineurs de 15 à 17 ans : consentement donné par le mineur lui-même. Certaines fonctionnalités sociales peuvent être restreintes par défaut.

Information du représentant légal : pour les mineurs sous coaching, l'information sur les données partagées avec le coach est délivrée tant au mineur qu'à son représentant légal.`,
    },
    {
      id: '7',
      title: '7. Sécurité',
      content: `- Chiffrement des communications (HTTPS/TLS)
- Authentification sécurisée via Firebase Authentication
- Chiffrement AES-256 côté client pour les données sensibles (cycle menstruel, date de naissance)
- Règles d'accès Firestore strictes (rules versionnées et auditées)
- Sauvegardes régulières
- Monitoring de sécurité 24/7

En cas de violation de données : notification CNIL sous 72h et notification utilisateurs concernés si risque élevé.`,
    },
    {
      id: '8',
      title: '8. Sous-traitants et transferts hors UE',
      content: `Nous faisons appel aux sous-traitants suivants.

Site vitrine weareclimbers.fr :
- Vercel Inc. (hébergement du site vitrine) — région Europe
- Brevo / Sendinblue SAS (France) — gestion des inscriptions à la liste d'attente et des demandes de contact des coachs, envoi d'emails associés ; données hébergées dans l'Union Européenne
- Resend, Inc. (États-Unis) — envoi des emails transactionnels du site (confirmation et suivi de commande, remboursement, formulaire de contact, notifications internes) ; envoi depuis l'Union Européenne (Irlande), peut impliquer un transfert vers les États-Unis
- Umami Cloud EU — mesure d'audience du site, sans cookie tiers, activée uniquement sur consentement ; données hébergées dans l'Union Européenne
- Meta Platforms, Inc. (Meta Pixel / Facebook) — mesure de nos campagnes publicitaires, activée uniquement sur consentement marketing (opt-in) ; peut impliquer un transfert vers les États-Unis

Application mobile grimpeur et webapp coach :
- Google LLC (Firebase Auth, Firestore, Storage, Cloud Functions) — données stockées en europe-west9 (Paris, France), pas de transfert hors UE en production
- Polar Electro Oy (SDK bracelets) — données traitées localement sur votre appareil, pas de transfert serveur Polar par défaut

Lorsque des transferts hors UE sont nécessaires (États-Unis, notamment pour le Meta Pixel et l'envoi des emails par Resend), ils sont encadrés par les Clauses Contractuelles Types de la Commission Européenne et/ou par le Data Privacy Framework UE–États-Unis.`,
    },
    {
      id: '9',
      title: '9. Cookies',
      content: `Le site vitrine utilise des cookies et traceurs strictement nécessaires à son fonctionnement (mémorisation du consentement, sécurité des formulaires). Avec votre consentement (opt-in, catégories indépendantes dans le bandeau de cookies) : une mesure d'audience sans cookie tiers (Umami Cloud EU) et un traceur publicitaire (Meta Pixel) peuvent être activés. Aucun de ces traceurs optionnels n'est chargé sans votre accord. Voir la Politique Cookies pour le détail.`,
    },
    {
      id: '10',
      title: '10. Modifications de la présente politique',
      content: `Toute modification substantielle vous sera notifiée par email et/ou bandeau dans l'application/webapp, et vous serez invité à la ré-accepter au prochain login.

Dernière mise à jour : 1er décembre 2026 — Version 1.4 — En vigueur à partir du 1er décembre 2026`,
    },
  ],
};

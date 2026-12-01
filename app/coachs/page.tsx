import Header from '@/components/Header'
import Footer from '@/components/Footer'
import CoachLanding from '@/components/coachs/CoachLanding'
import { faq } from '@/content/coachs-accompagnement'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: "WAC Coach — suis et programme l'entraînement de tes grimpeurs | We Are Climbers",
  description:
    "Vois la forme réelle de tes grimpeurs, programme en conséquence et teste tes plans avant la compète. Le logiciel des coachs et clubs d'escalade.",
  openGraph: {
    title: "WAC Coach — suis et programme l'entraînement de tes grimpeurs",
    description:
      "Du ressenti à la donnée, de la donnée à la séance. Le logiciel des coachs et clubs d'escalade. Réserve ta démo ou essaie-le gratuitement.",
    url: 'https://www.weareclimbers.fr/coachs',
  },
}

export default function CoachsPage() {
  const softwareSchema = {
    '@type': 'SoftwareApplication',
    name: 'WAC Coach',
    applicationCategory: 'SportsApplication',
    operatingSystem: 'Web',
    description:
      "Espace coach de We Are Climbers : suivi physiologique des grimpeurs (sommeil, récupération, charge d'entraînement), état de forme et tableau de bord de groupe, programmation de séances envoyées dans l'app de l'élève, scénarios d'entraînement comparés avant une compétition, bibliothèque d'exercices et de modèles de séance, graphiques personnalisés. Pour coachs et clubs d'escalade.",
    offers: {
      '@type': 'Offer',
      category: 'B2B',
    },
    publisher: {
      '@type': 'Organization',
      name: 'We Are Climbers',
    },
  }

  // Questions fréquentes de la page (mêmes textes que la section affichée)
  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.r },
    })),
  }

  // Un seul script JSON-LD pour la page : logiciel + FAQ dans un @graph
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [softwareSchema, faqSchema],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Header />
      <CoachLanding />
      <Footer />
    </>
  )
}

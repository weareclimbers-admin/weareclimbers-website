import Header from '@/components/Header'
import Footer from '@/components/Footer'
import AppLanding from '@/components/lapp/AppLanding'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: "L'app d'entraînement escalade — analyse physiologique | We Are Climbers",
  description:
    "État de Forme quotidien, suivi de ton niveau et de tes conditions de performance, charge, récupération, bilans de fatigue et cycle menstruel. Gratuite, sur iOS et Android.",
  keywords: ['app entraînement escalade', 'suivi charge escalade', 'application escalade', 'app grimpe analyse', 'suivi récupération escalade'],
  openGraph: {
    title: "L'app d'entraînement escalade — We Are Climbers",
    description:
      "État de Forme quotidien, suivi de ton niveau et de tes conditions de performance, charge et récupération, cycle menstruel en option : l'app qui analyse tes séances.",
    url: 'https://www.weareclimbers.fr/l-app',
  },
}

export default function LAppPage() {
  const appSchema = {
    '@context': 'https://schema.org',
    '@type': 'MobileApplication',
    name: 'We Are Climbers',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'iOS 15.1+, Android 13+',
    description:
      "App d'analyse physiologique pour l'escalade : score État de Forme quotidien (récupération, sommeil, charge, ressenti, cycle), résumé de séance, suivi du niveau et des conditions de performance, bilans de fatigue, suivi de la charge et de la récupération.",
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    publisher: { '@type': 'Organization', name: 'We Are Climbers' },
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://www.weareclimbers.fr' },
      { '@type': 'ListItem', position: 2, name: "L'app", item: 'https://www.weareclimbers.fr/l-app' },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Header />
      <AppLanding />
      <Footer />
    </>
  )
}

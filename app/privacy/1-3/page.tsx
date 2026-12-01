import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import LegalDocumentRenderer from '@/components/LegalDocumentRenderer'
import { PRIVACY_POLICY_V1_3 } from '@/lib/legal/privacyPolicy_v1_3'

/**
 * Archive de la Politique de Confidentialité 1.3 (URL stable). noindex : seule
 * la version en vigueur (/privacy) doit ressortir dans les moteurs de recherche.
 */
export const metadata: Metadata = {
  title: 'Politique de Confidentialité, version 1.3 — WeAreClimbers',
  description:
    'Version 1.3 (26 octobre 2026) de la Politique de Confidentialité WeAreClimbers, applicable jusqu’au 30 novembre 2026.',
  robots: { index: false, follow: true },
}

export default function PrivacyPolicyV13Page() {
  return (
    <>
      <Header />
      <LegalDocumentRenderer
        doc={PRIVACY_POLICY_V1_3}
        notice="Cette version s'applique jusqu'au 30 novembre 2026."
        links={[
          { href: '/privacy', label: 'Nouvelle version (1.4), en vigueur à partir du 1er décembre 2026' },
          { href: '/privacy/1-2', label: 'Version précédente (1.2)' },
        ]}
      />
      <Footer />
    </>
  )
}

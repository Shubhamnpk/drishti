import Link from 'next/link'
import { LocalizedText } from '@/components/language-provider'

const links = [
  { href: '/places', en: 'Provinces, districts & local governments', ne: 'प्रदेश, जिल्ला र स्थानीय तह' },
  { href: '/projects', en: 'Infrastructure projects', ne: 'पूर्वाधार आयोजना' },
  { href: '/environment', en: 'Weather, rivers & air quality', ne: 'मौसम, नदी र वायु गुणस्तर' },
  { href: '/disasters', en: 'Earthquakes & disasters', ne: 'भूकम्प र विपद्' },
  { href: '/datasets', en: 'Data sources & downloads', ne: 'तथ्याङ्क स्रोत र डाउनलोड' },
]

function AtlasDescription() {
  return (
    <>
      <p><LocalizedText message={{
        en: "Explore Nepal in 2D or 3D. Find provinces, districts, municipalities and mapped wards, compare Census 2021 and agriculture data, and explore highways, hydropower, weather and hazards. The map's Data and Layers controls offer detailed views.",
        ne: "नेपाललाई द्विआयामिक वा त्रिआयामिक नक्सामा हेर्नुहोस्। प्रदेश, जिल्ला, पालिका र नक्साङ्कित वडा खोज्नुहोस्, जनगणना २०७८ र कृषिका तथ्याङ्क तुलना गर्नुहोस् तथा राजमार्ग, जलविद्युत्, मौसम र जोखिमबारे बुझ्नुहोस्। नक्साको तथ्याङ्क र तह विकल्पबाट विस्तृत विवरण हेर्न सकिन्छ।",
      }} /></p>
      <nav aria-label="Explore Nepal public data">
        {links.map(({ href, en, ne }) => (
          <Link key={href} href={href}><LocalizedText message={{ en, ne }} /></Link>
        ))}
      </nav>
    </>
  )
}

const title = { en: 'Nepal interactive map and national atlas', ne: 'नेपालको अन्तरक्रियात्मक नक्सा र राष्ट्रिय एटलस' }

/** The initial HTML is useful even when WebGL or JavaScript is unavailable. */
export function AtlasEntryFallback() {
  return (
    <section className="atlas-entry-fallback" aria-labelledby="atlas-entry-title">
      <h1 id="atlas-entry-title"><LocalizedText message={title} /></h1>
      <AtlasDescription />
      <p className="atlas-entry-note"><LocalizedText message={{
        en: 'The interactive atlas needs JavaScript. If it is still loading, you can open any of the public data pages above.',
        ne: 'अन्तरक्रियात्मक नक्सा चलाउन JavaScript चाहिन्छ। नक्सा लोड हुँदै छ भने माथिका सार्वजनिक तथ्याङ्क पृष्ठ खोल्न सक्नुहुन्छ।',
      }} /></p>
    </section>
  )
}

/** The same information remains available from the interactive map itself. */
export function AtlasOverview() {
  return (
    <details className="atlas-overview">
      <summary><h1><LocalizedText message={{ en: 'Nepal Atlas', ne: 'नेपाल एटलस' }} /></h1></summary>
      <div className="atlas-overview-body">
        <h2><LocalizedText message={title} /></h2>
        <AtlasDescription />
      </div>
    </details>
  )
}

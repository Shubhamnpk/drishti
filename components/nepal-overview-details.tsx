'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeMessage } from '@/lib/place-locale'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight, Banknote, Beef, Bird, Clock3, Compass, Flag, Flower2, Languages, MapPin, Music2, Palette, Phone,
  Shield, Trophy, X, type LucideIcon,
} from 'lucide-react'
import { NPR_CODE } from '@/lib/currency'
import { NepalFlag } from '@/components/language-flags'
import { constitutionHref } from '@/lib/constitution'

const POCKET_BOOK_URL = 'https://giwmscdnone.gov.np/media/pdf_upload/Statistical%20Pocket%20book%20-%20Nepal%202024-compressed_cdxhdwp.pdf#page=25'

type Detail = {
  label: string
  value: string
  description: string
  source: string
  href: string
  sections?: { heading: string; body: string; source?: string; href?: string }[]
  image?: { src: string; alt: string; credit: string; href: string }
  lyrics?: {
    nepali: { title: string; lines: string[] }[]
    romanized: { title: string; lines: string[] }[]
  }
  palette?: { label: string; className: string }[]
  interactiveHref?: string
  icon?: LucideIcon
  flag?: boolean
}

const BASICS: Detail[] = [
  {
    label: 'Official language', value: 'Nepali', icon: Languages,
    description: 'Nepali, written in Devanagari, is Nepal’s official language. The Constitution also recognizes the mother tongues spoken in Nepal as languages of the nation.',
    source: 'Constitution of Nepal · Article 7', href: constitutionHref('article', 7),
    sections: [
      { heading: 'One official language, many national languages', body: 'Nepali in Devanagari is the official language for federal government use. The Constitution also recognizes all mother tongues spoken in Nepal as languages of the nation. Provinces may designate additional official languages by provincial law.' },
      { heading: 'What the 2021 Census recorded', body: 'Nepali was the mother tongue of 44.9% of the population counted in Census 2021. The census recorded 124 mother tongues, showing why “official language” and “language of the nation” are different categories.', source: 'National Statistics Office · Language in Nepal, Census 2021', href: 'https://censusnepal.cbs.gov.np/results/files/result-folder/Language%20in%20Nepal.pdf#page=12' },
    ],
  },
  {
    label: 'Currency', value: `Nepalese rupee · ${NPR_CODE}`, icon: Banknote,
    description: 'The Nepalese rupee is Nepal’s currency. NPR is its international currency code.',
    source: 'Nepal Rastra Bank · Sixty Years of NRB', href: 'https://www.nrb.org.np/contents/uploads/2020/11/Special_Publications-Sixty_Years_Of_Nepal_Rastra_Bank-new.pdf#page=186',
    sections: [
      { heading: 'How to read the code', body: 'NPR is the ISO currency code used for the Nepalese rupee in banking, exchange-rate tables and financial data. The rupee is divided into 100 paisa.' },
      { heading: 'A short currency history', body: 'Nepal’s first paper notes were issued in 1945 through the Central Treasury Office. Nepal Rastra Bank later took over note issuance after it was established, and worked to expand use of Nepalese currency nationwide.', source: 'Nepal Rastra Bank · Sixty Years of NRB', href: 'https://www.nrb.org.np/contents/uploads/2020/11/Special_Publications-Sixty_Years_Of_Nepal_Rastra_Bank-new.pdf#page=186' },
    ],
  },
  {
    label: 'Time zone', value: 'Nepal Time · UTC+05:45', icon: Clock3,
    description: 'Nepal follows one national time zone, Nepal Time. Its offset is five hours and forty-five minutes ahead of UTC.',
    source: 'IANA Time Zone Database · Asia/Kathmandu', href: 'https://www.iana.org/time-zones',
    sections: [
      { heading: 'What UTC+05:45 means', body: 'Nepal Time is 5 hours and 45 minutes ahead of Coordinated Universal Time. The same national time is used across Nepal, including Kathmandu, Pokhara and the eastern and western regions.' },
      { heading: 'Calendar and daylight saving', body: 'Nepal uses the Bikram Sambat calendar for many public and cultural dates while international scheduling commonly uses the Gregorian calendar. Nepal currently observes no daylight-saving clock changes.' },
    ],
  },
  {
    label: 'Calling code', value: '+977', icon: Phone,
    description: 'Use +977 as the international calling code when calling a phone number in Nepal.',
    source: 'International Telecommunication Union · country calling codes', href: 'https://www.itu.int/oth/T0202.aspx?lang=en',
    sections: [
      { heading: 'How to dial', body: 'From abroad, enter your international exit prefix, then +977, then the Nepali number without its domestic leading zero when the numbering plan uses one. Mobile and fixed-line numbers can have different formats, so check the recipient’s current number.' },
      { heading: 'Where the code comes from', body: 'The ITU assigns country calling codes under the international public telecommunication numbering plan. +977 identifies Nepal for international calls.' },
    ],
  },
  {
    label: 'National map', value: '7 provinces · 77 districts', icon: MapPin,
    description: 'Nepal’s current political and administrative map brings together the federal structure and the national boundary map issued by the Government of Nepal.',
    source: 'Department of Survey · Map of Nepal', href: 'https://dos.gov.np/pages/map-of-nepal/',
    interactiveHref: '/map?lat=28.3&lon=84.2&zoom=6.8&view=3d',
    image: { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Map%20of%20Nepal%20(Political%20and%20Administrative).jpg?width=1200', alt: 'Political and administrative map of Nepal published by the Department of Survey in 2020', credit: 'Department of Survey, Government of Nepal · public-domain map', href: 'https://commons.wikimedia.org/wiki/File:Map_of_Nepal_(Political_and_Administrative).jpg' },
    sections: [
      { heading: 'Federal Nepal on the map', body: 'The 2015 Constitution established Nepal’s federal structure. The administrative map used today shows seven provinces, 77 districts and 753 local levels, with boundaries and names that help people locate public services and local government.' },
      { heading: 'The 2020 map update', body: 'On 20 May 2020, the Department of Survey published a revised political and administrative map based on historical documents and evidence. Parliament later amended Schedule 3 of the Constitution, updating the map shown in the national emblem. The amendment was authenticated on 18 June 2020.', source: 'Department of Survey · Journal on Geo-informatics, Nepal 2020', href: 'https://dos.gov.np/download/download/journal-on-geoinformatics-nepal-vol-19/downloads#page=13' },
      { heading: 'A note on the north-west boundary', body: 'This page presents Nepal’s official map. The north-western areas shown on it are subject to competing claims, so the map should be read as Nepal’s official position rather than as a settled agreement between the countries.' },
    ],
  },
]

const SYMBOLS: Detail[] = [
  {
    label: 'National flag', value: 'Crimson double-pennon', flag: true,
    description: 'The flag is made from two connected triangular pennons. Its crimson field has a deep blue border, with a white crescent moon in the upper pennon and a white sun in the lower one.',
    source: 'Constitution of Nepal · Schedule 1', href: constitutionHref('schedule', 1),
    sections: [
      { heading: 'What the design specifies', body: 'The Constitution calls for eight visible rays of the sixteen-ray moon and a twelve-rayed sun. Schedule 1 gives the construction method for the flag’s proportions and geometry.' },
      { heading: 'Constitutional history', body: 'Nepal’s 1990 Constitution described the two-pennon flag as one handed down by tradition. The Constitution published in 2015 retained the design and set out its construction in Schedule 1.', source: 'Constitution of the Kingdom of Nepal · 1990', href: 'https://constitutionnet.org/sites/default/files/1990_constitution_english.pdf#page=4' },
      { heading: 'Meaning of the sun and moon', body: 'The Constitution defines their placement and form, but does not give an official interpretation of what they symbolize.' },
    ],
  },
  {
    label: 'National anthem', value: 'Sayaun Thunga Phool Ka', icon: Music2,
    description: '“Sayaun Thunga Phool Ka” is Nepal’s national anthem. Its official designation and complete text are recorded in Schedule 2 of the Constitution.',
    source: 'Constitution of Nepal · Schedule 2', href: constitutionHref('schedule', 2),
    lyrics: {
      nepali: [
        { title: 'अन्तरा १', lines: [
          'सयौ थुङ्गा फूलका हामी एउटै माला नेपाली',
          'सार्वभौम भै फैलिएका मेची-महाकाली',
          'सयौ थुङ्गा फूलका हामी एउटै माला नेपाली',
          'सार्वभौम भै फैलिएका मेची-महाकाली',
        ] },
        { title: 'अन्तरा २', lines: [
          'प्रकृतिका कोटी-कोटी सम्पदाको आंचल',
          'बिरहरूका रगतले स्वतन्त्र र अटल',
          'ज्ञान भुमी, शान्ति भुमी, तराई, पहाड, हिमाल',
          'अखण्ड यो प्यारो हाम्रो मातृ भुमी नेपाल',
          'बहुल जाति भाषाधर्म सस्कृति छन् विशाल',
          'अग्रगामी राष्ट्र हाम्रो जय-जय नेपाल',
        ] },
      ],
      romanized: [
        { title: 'Verse 1', lines: [
          'Sayau thunga phoolka hami eutai mala Nepali',
          'Sarvabhaum bhai phailieka Mechi-Mahakali',
          'Sayau thunga phoolka hami eutai mala Nepali',
          'Sarvabhaum bhai phailieka Mechi-Mahakali',
        ] },
        { title: 'Verse 2', lines: [
          'Prakritika koti-koti sampadako aanchal',
          'Birharuka ragatle swatantra ra atal',
          'Gyan bhumi, shanti bhumi, Tarai, pahad, Himal',
          'Akhand yo pyaro hamro matribhumi Nepal',
          'Bahul jati bhashadharma sanskriti chhan bishal',
          'Agragami rastra hamro jai-jai Nepal',
        ] },
      ],
    },
    sections: [
      { heading: 'How it became the anthem', body: '“Sayaun Thunga Phool Ka” was adopted in 2007, during Nepal’s transition away from monarchy. Byakul Maila wrote the words and Amber Gurung composed the music. Its image of many flowers gathered into one garland speaks to a country made up of many communities.', source: 'Film Development Board Nepal · National Anthem', href: 'https://film.gov.np/media/filmgov/uploads/Filming_in_Nepal_final_low_res-2020_ZVpSwKxP.pdf#page=203' },
      { heading: 'Read the complete official text', body: 'The Constitution prints the full anthem in Schedule 2. Open the constitutional source to read the complete Nepali text.' },
    ],
  },
  {
    label: 'National emblem', value: 'Coat of arms of Nepal', icon: Shield,
    description: 'Nepal’s national emblem is the country’s coat of arms. The Constitution includes its official design in Schedule 3.',
    source: 'Constitution of Nepal · Schedule 3', href: constitutionHref('schedule', 3),
    image: { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coat%20of%20arms%20of%20Nepal.svg?width=900', alt: 'The national emblem of Nepal, with the flag above a Himalayan landscape surrounded by a rhododendron wreath', credit: 'Wikimedia Commons · CC BY-SA 4.0', href: 'https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Nepal.svg' },
    sections: [
      { heading: 'What appears in the emblem', body: 'The constitutional emblem brings together the national flag, a map of Nepal, Himalayan and hill landscapes, clasped hands, a wreath of rhododendron and a red scroll bearing the national motto. Its design places geographic, civic and national symbols in one composition.' },
      { heading: 'The 2020 constitutional update', body: 'Parliament amended Schedule 3 in June 2020 so the map shown in the national emblem matched Nepal’s newly issued political and administrative map. The amendment was authenticated on 18 June 2020.', source: 'Kathmandu Post · Constitution amendment and emblem update', href: 'https://kathmandupost.com/politics/2020/06/18/national-assembly-endorses-the-constitution-amendment-bill-to-update-nepal-s-new-map' },
    ],
  },
  {
    label: 'National animal', value: 'Cow', icon: Beef,
    description: 'The cow is Nepal’s national animal, as listed in the Constitution’s schedule of national symbols.',
    source: 'Constitution of Nepal · Article 9', href: constitutionHref('article', 9),
    image: { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cattle%20(Bos%20taurus)%20in%20morang%20district-2543.jpg?width=1000', alt: 'A cow photographed in Morang District, Nepal', credit: 'Photo by Bijay Chaurasia · CC0, Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Cattle_(Bos_taurus)_in_morang_district-2543.jpg' },
    sections: [
      { heading: 'Constitutional recognition', body: 'Article 9(3) names the cow as Nepal’s national animal. This is the legal source for the designation.' },
      { heading: 'A familiar part of rural life', body: 'Cattle are kept across Nepal for milk, manure and household livelihoods. The image shown here is a real cow photographed in Morang District, rather than a generic illustration.', source: 'Wikimedia Commons · Cow photographed in Morang District', href: 'https://commons.wikimedia.org/wiki/File:Cattle_(Bos_taurus)_in_morang_district-2543.jpg' },
    ],
  },
  {
    label: 'National bird', value: 'Danphe · Himalayan monal', icon: Bird,
    description: 'Danphe, the Himalayan monal (Lophophorus impejanus), is Nepal’s national bird. The male’s iridescent plumage is especially vivid.',
    source: 'Constitution of Nepal · Article 9', href: constitutionHref('article', 9),
    image: { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Himalayan%20Monal%20at%20Sagarmatha%20National%20Park%2C%20Nepal.jpg?width=1000', alt: 'Himalayan monal photographed in Sagarmatha National Park, Nepal', credit: 'Photo by Pratap Gurung · Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Himalayan_Monal_at_Sagarmatha_National_Park,_Nepal.jpg' },
    sections: [
      { heading: 'Recognizing a danphe', body: 'The Himalayan monal is a pheasant native to the Himalayan region. Adult males have a metallic, multicoloured crest and plumage, while females are more cryptically patterned. The photograph is from Sagarmatha National Park.', source: 'Wikimedia Commons · Himalayan Monal in Sagarmatha National Park', href: 'https://commons.wikimedia.org/wiki/File:Himalayan_Monal_at_Sagarmatha_National_Park,_Nepal.jpg' },
      { heading: 'National status', body: 'Nepal’s Constitution names the danphe as its national bird. The National Statistics Office also records it among the national symbols.' },
    ],
  },
  {
    label: 'National flower', value: 'Rhododendron · Lali Gurans', icon: Flower2,
    description: 'Lali Gurans (Rhododendron arboreum) is Nepal’s national flower. Its red blooms are a familiar sight on hillsides in season.',
    source: 'Statistical Pocket Book, Nepal 2024', href: POCKET_BOOK_URL,
    image: { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rhododendron%20arboreum%20at%20Phoolbari%2C%20Nepal.jpg?width=1000', alt: 'Rhododendron arboreum growing at Phoolbari, Nepal', credit: 'Photo by Nirmal Dulal · CC BY-SA 4.0, Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Rhododendron_arboreum_at_Phoolbari,_Nepal.jpg' },
    sections: [
      { heading: 'The tree and its flowers', body: 'Rhododendron arboreum is an evergreen tree with clusters of bell-shaped flowers. In Nepal the flower is commonly called Lali Gurans. The species occurs across Himalayan forests, with flowering varying by altitude and season.' },
      { heading: 'A symbol used in public life', body: 'The Constitution names Lali Gurans as the national flower. Rhododendron blossoms also form the floral wreath around the national emblem.' },
    ],
  },
  {
    label: 'National colour', value: 'Crimson', icon: Palette,
    description: 'Crimson (simrik) is Nepal’s national colour and the field colour of the national flag.',
    source: 'Statistical Pocket Book, Nepal 2024', href: POCKET_BOOK_URL,
    palette: [
      { label: 'Crimson · simrik', className: 'bg-[#DC143C]' },
      { label: 'Deep blue', className: 'bg-[#003893]' },
      { label: 'White', className: 'bg-white' },
    ],
    sections: [
      { heading: 'Where you see it', body: 'Article 9 names simrik as the national colour. It fills the two pennons of the flag and appears throughout public celebrations, from festival decorations to sports colours.' },
      { heading: 'A screen colour is only a guide', body: 'The Constitution names simrik and describes the flag’s colours, but it does not prescribe a hex value for screens. The swatch here is a visual approximation. The national flag’s deep-blue border and white moon and sun are specified separately in Schedule 1.' },
    ],
  },
  {
    label: 'National sport', value: 'Volleyball', icon: Trophy,
    description: 'Volleyball is Nepal’s national sport. Nepal’s Constitution identifies it in Article 9(3).',
    source: 'Statistical Pocket Book, Nepal 2024', href: POCKET_BOOK_URL,
    sections: [
      { heading: 'National designation', body: 'Article 9(3) of the Constitution names volleyball as Nepal’s national sport. The designation gives the sport national-symbol status.' },
      { heading: 'How to explore the sport', body: 'Volleyball is played in indoor and outdoor settings across Nepal. Follow national-team fixtures and results through the Nepal Volleyball Association and event organizers, since schedules and rosters change over time.', source: 'Nepal Volleyball Association', href: 'https://www.facebook.com/NepalVolleyballAssociation/' },
    ],
  },
]

export function NepalOverviewDetails() {
  const { locale, t } = useLanguage()
  const [selected, setSelected] = useState<Detail | null>(null)
  const [anthemScript, setAnthemScript] = useState<'nepali' | 'romanized'>('nepali')
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!selected) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      triggerRef.current?.focus()
    }
  }, [selected])

  const open = (item: Detail, event: MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = event.currentTarget
    setAnthemScript('nepali')
    setSelected(item)
  }

  const close = () => setSelected(null)
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
    if (event.key !== 'Tab') return
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')]
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const itemButton = (item: Detail) => {
    const Icon = item.icon
    return <button
      key={item.label}
      type="button"
      aria-haspopup="dialog"
      onClick={event => open(item, event)}
      className="group flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border border-transparent px-2 py-2 text-left transition hover:border-border-light hover:bg-bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="flex min-w-0 items-center gap-2">
        {item.flag ? <NepalFlag size={18} /> : Icon ? <Icon size={15} className="shrink-0 text-accent" aria-hidden="true" /> : null}
        <span className="min-w-0">
          <span className="block truncate text-type-caption font-semibold uppercase tracking-[0.07em] text-text-tertiary">{t(placeMessage(item.label))}</span>
          <span className="mt-0.5 block truncate text-xs font-semibold text-text">{t(placeMessage(item.value))}</span>
        </span>
      </span>
      <ArrowUpRight size={14} className="shrink-0 text-text-tertiary transition group-hover:text-accent" aria-hidden="true" />
    </button>
  }

  return <>
    <section aria-label={t(placeMessages["Nepal at a glance and national symbols"])} className="mb-3 rounded-xl border border-border-light bg-bg-elevated p-3 shadow-sm sm:p-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr] lg:gap-0">
        <div className="lg:pr-5">
          <h2 className="mb-1 flex items-center gap-2 px-2 text-sm font-semibold tracking-tight text-text">
            <Compass size={15} className="text-accent" aria-hidden="true" /> {t(placeMessages["Nepal at a glance"])}
          </h2>
          <div className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-1">{BASICS.map(itemButton)}</div>
        </div>
        <div className="border-t border-border-light pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <h2 className="mb-1 flex items-center gap-2 px-2 text-sm font-semibold tracking-tight text-text">
            <Flag size={15} className="text-accent" aria-hidden="true" /> {t(placeMessages["National symbols"])}
          </h2>
          <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">{SYMBOLS.map(itemButton)}</div>
        </div>
      </div>
      <p className="mt-2 px-2 text-type-caption text-muted-foreground">{t(placeMessages["Select any item for more detail and its reference source."])}</p>
    </section>

    {selected && <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-5"
      onClick={close}
      onKeyDown={keyDown}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-lg overflow-hidden rounded-2xl border border-border-light bg-bg-elevated shadow-2xl" onClick={event => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-border-light px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-type-caption font-semibold uppercase tracking-[0.1em] text-accent">{t(placeMessages["Nepal · quick facts"])}</p>
            <h2 id={titleId} className="mt-1 text-lg font-semibold text-text">{t(placeMessage(selected.label))}</h2>
          </div>
          <button ref={closeRef} type="button" onClick={close} aria-label={t(placeMessages["Close details"])} className="grid size-8 shrink-0 place-items-center rounded-lg border border-border-light text-text-secondary transition hover:bg-bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[min(76dvh,42rem)] overflow-y-auto px-4 py-4 sm:px-5">
          {selected.flag && <figure className="mb-4 rounded-xl border border-border-light bg-bg-sunken p-4">
            {/* Official geometry is supplied as a public-domain SVG. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://upload.wikimedia.org/wikipedia/commons/9/9b/Flag_of_Nepal.svg" alt="Nepal’s national flag with two connected crimson pennons, a blue border, a white moon and a white sun" className="mx-auto h-48 w-auto max-w-full object-contain sm:h-56" />
            <figcaption className="mt-2 text-center text-type-caption text-text-tertiary">{t(placeMessages["National flag of Nepal · Wikimedia Commons, public-domain SVG"])}</figcaption>
          </figure>}
          {selected.image && <figure className="mb-4 overflow-hidden rounded-xl border border-border-light bg-bg-sunken">
            {/* Remote Commons files are credited and linked to their file pages below. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selected.image.src} alt={selected.image.alt} className="mx-auto max-h-64 w-full object-contain p-3" loading="lazy" />
            <figcaption className="border-t border-border-light px-3 py-2 text-center text-type-caption text-text-tertiary"><a href={selected.image.href} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">{selected.image.credit}</a></figcaption>
          </figure>}
          {selected.palette && <figure className="mb-4 overflow-hidden rounded-xl border border-border-light bg-bg-sunken p-3.5 sm:p-4">
            <figcaption className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-type-caption font-semibold uppercase tracking-[0.08em] text-text-tertiary">{t(placeMessages["Flag colour palette"])}</span>
              <span className="text-type-caption text-text-tertiary">{t(placeMessages["screen approximations"])}</span>
            </figcaption>
            <div className="h-14 rounded-lg border border-black/10 bg-[#DC143C] shadow-inner sm:h-16" aria-label={t(placeMessages["Crimson national colour"])} />
            <div className="mt-2 grid grid-cols-3 gap-2">
              {selected.palette.map((colour, index) => <div key={colour.label} className="min-w-0">
                <div aria-hidden="true" className={`h-7 rounded-md border border-black/10 ${colour.className}`} />
                <p className={`mt-1 truncate text-type-caption ${index === 0 ? 'font-semibold text-text' : 'text-text-tertiary'}`}>{colour.label}</p>
              </div>)}
            </div>
          </figure>}
          <div className="flex items-center gap-3 rounded-xl bg-bg-sunken p-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-border-light bg-bg-elevated text-accent">
              {selected.flag ? <NepalFlag size={34} /> : selected.icon ? <selected.icon size={22} aria-hidden="true" /> : null}
            </span>
            <div className="min-w-0">
              <span className="block text-type-caption font-semibold uppercase tracking-wide text-text-tertiary">{selected.label}</span>
              <strong className="mt-0.5 block text-base leading-snug text-text">{t(placeMessage(selected.value))}</strong>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-text-secondary">{selected.description}</p>
          {selected.interactiveHref && <Link href={selected.interactiveHref} className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-accent px-3.5 py-3 text-sm font-semibold text-white transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
            <span className="flex items-center gap-2"><MapPin size={15} aria-hidden="true" /> {t(placeMessages["Explore Nepal on the interactive map"])}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>}
          {selected.lyrics && <section className="mt-4 overflow-hidden rounded-xl border border-border-light" aria-label={t(placeMessages["National anthem lyrics"])}>
            <div className="flex items-center justify-between gap-3 border-b border-border-light bg-bg-sunken px-3.5 py-3">
              <div>
                <h3 className="text-xs font-semibold text-text">{t(placeMessages["National anthem"])}</h3>
                <p className="mt-0.5 text-type-caption text-text-tertiary">{t(placeMessages["Full text · two verses"])}</p>
              </div>
              <div role="group" aria-label={t(placeMessages["Anthem script"])} className="flex shrink-0 rounded-lg border border-border-light bg-bg-elevated p-0.5">
                <button type="button" aria-pressed={anthemScript === 'nepali'} onClick={() => setAnthemScript('nepali')} className={`rounded-md px-2.5 py-1.5 text-type-caption font-semibold transition ${anthemScript === 'nepali' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text'}`}>नेपाली</button>
                <button type="button" aria-pressed={anthemScript === 'romanized'} onClick={() => setAnthemScript('romanized')} className={`rounded-md px-2.5 py-1.5 text-type-caption font-semibold transition ${anthemScript === 'romanized' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text'}`}>{t(placeMessages["Romanized"])}</button>
              </div>
            </div>
            <div aria-live="polite" lang={anthemScript === 'nepali' ? 'ne' : 'ne-Latn'} className="space-y-3 p-3.5 sm:p-4">
              {selected.lyrics[anthemScript].map((verse, index) => <div key={verse.title} className={index ? 'border-t border-border-light pt-3' : ''}>
                <h4 className="mb-1.5 text-type-caption font-semibold uppercase tracking-[0.08em] text-accent">{verse.title}</h4>
                <div className={`space-y-1 text-type-support leading-6 text-text ${anthemScript === 'nepali' ? 'font-medium' : 'font-normal'}`}>
                  {verse.lines.map((line, lineIndex) => <p key={`${lineIndex}-${line}`}>{line}</p>)}
                </div>
              </div>)}
            </div>
            <div className="border-t border-border-light px-3.5 py-2.5 sm:px-4">
              <Link href={constitutionHref('schedule', 2)} className="inline-flex items-center gap-1 text-type-caption font-semibold text-accent hover:underline">{t(placeMessages["Compare with Schedule 2 of the Constitution"])} <ArrowUpRight size={12} aria-hidden="true" /></Link>
            </div>
          </section>}
          {selected.sections?.map(section => <section key={section.heading} className="mt-3 rounded-xl border border-border-light p-3.5">
            <h3 className="text-xs font-semibold text-text">{section.heading}</h3>
            <p className="mt-1.5 text-xs leading-5 text-text-secondary">{section.body}</p>
            {section.source && section.href && <a href={section.href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-type-caption font-medium text-accent hover:underline">{section.source}<ArrowUpRight size={12} aria-hidden="true" /></a>}
          </section>)}
          <Link href={selected.href} target={selected.href.startsWith('/') ? undefined : '_blank'} rel="noreferrer" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border-light px-3 py-3 text-xs font-medium text-text-secondary transition hover:bg-bg-sunken hover:text-accent">
            <span><span className="block text-type-caption uppercase tracking-wide text-text-tertiary">{t(placeMessages["Reference source"])}</span><span className="mt-0.5 block">{selected.source}</span></span>
            <ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>}
  </>
}

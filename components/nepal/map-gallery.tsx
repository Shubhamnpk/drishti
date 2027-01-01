'use client'

import { Expand, History, ArrowUpRight } from 'lucide-react'
import { useLanguage } from '@/components/language-provider'
import type { GalleryImage } from '@/components/gallery-lightbox'
import { localizeDigits } from '@/lib/i18n'
import { CURRENT_NEPAL_MAP, HISTORICAL_NEPAL_MAPS, HISTORICAL_NEPAL_FLAGS, type NepalArchiveImage } from '@/lib/nepal-map-images'

export type OpenArchiveImage = (image: GalleryImage) => void

function ArchiveImage({ map, featured = false, flag = false, onOpen }: { map: NepalArchiveImage; featured?: boolean; flag?: boolean; onOpen: OpenArchiveImage }) {
  const { t, locale } = useLanguage()
  const title = t(map.title)
  const alt = t(map.alt)
  const year = localizeDigits(map.year, locale)

  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-border-light bg-bg-elevated">
      <button
        type="button"
        onClick={() => onOpen({ src: map.src, preview: map.preview, alt, caption: year + " · " + title, metadata: map.credit + " · Wikimedia Commons", sourceUrl: map.sourceUrl, license: map.license, licenseUrl: map.licenseUrl })}
        aria-haspopup="dialog"
        aria-label={t({ en: 'Enlarge {title}, {year}', ne: '{year} को {title} ठूलो पारेर हेर्नुहोस्' }, { title, year })}
        className="group relative block w-full cursor-zoom-in rounded-t-xl bg-white text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={map.preview}
          alt={alt}
          width={map.previewWidth}
          height={map.previewHeight}
          className={featured ? 'mx-auto h-auto max-h-56 w-full object-contain p-2' : flag ? 'h-36 w-full object-contain p-3 sm:h-40' : 'h-auto w-full aspect-[16/10] object-contain p-2'}
          loading="lazy"
          decoding="async"
        />
        <span aria-hidden="true" className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-md bg-black/70 text-white transition group-hover:bg-black">
          <Expand size={14} />
        </span>
      </button>
      <figcaption className="border-t border-border-light px-3 py-2.5">
        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <time className="rounded bg-accent-light px-1.5 py-0.5 text-type-caption font-bold text-accent" dateTime={map.year}>{year}</time>
          <h4 className="m-0 text-xs font-semibold leading-snug text-text">{title}</h4>
        </div>
        <p className="m-0 text-type-caption leading-relaxed text-text-secondary">{t(map.description)}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-type-caption leading-snug text-text-tertiary">
          <a href={map.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 break-words hover:text-accent hover:underline">
            {map.credit} · Wikimedia Commons <ArrowUpRight size={10} className="shrink-0" aria-hidden="true" />
          </a>
          <span aria-hidden="true">·</span>
          <a href={map.licenseUrl} target="_blank" rel="noreferrer" className="font-medium hover:text-accent hover:underline">
            {map.license}
          </a>
        </div>
        <p className="m-0 mt-1 text-type-micro text-text-tertiary">{t({ en: 'Resized and converted to WebP; image content unchanged.', ne: 'वेबपीमा रूपान्तरण र आकार समायोजन मात्र; तस्बिरको विषयवस्तु जस्ताको तस्तै।' })}</p>
      </figcaption>
    </figure>
  )
}

export function NepalCurrentMapImage({ onOpen }: { onOpen: OpenArchiveImage }) {
  return <div className="mb-4"><ArchiveImage map={CURRENT_NEPAL_MAP} onOpen={onOpen} featured /></div>
}

export function NepalHistoricalMapGallery({ onOpen }: { onOpen: OpenArchiveImage }) {
  const { t } = useLanguage()
  return (
    <section className="mt-4 border-t border-border-light pt-4" aria-labelledby="nepal-historical-maps">
      <div className="mb-3">
        <h3 id="nepal-historical-maps" className="m-0 flex items-center gap-2 text-sm font-semibold text-text">
          <History size={16} className="shrink-0 text-accent" aria-hidden="true" />
          {t({ en: 'Nepal through historical maps', ne: 'ऐतिहासिक नक्सामा नेपाल' })}
        </h3>
        <p className="mt-1 text-type-caption leading-relaxed text-text-secondary">
          {t({ en: 'Explore earlier depictions of Nepal and its administrative divisions. These show historic interpretations, not present-day boundaries. Select a map to inspect it at full size.', ne: 'नेपालका पुराना नक्सा र प्रशासनिक विभाजन हेर्नुहोस्। यी ऐतिहासिक चित्रण हुन्, वर्तमान सीमा होइनन्। ठूलो आकारमा हेर्न नक्सा छान्नुहोस्।' })}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {HISTORICAL_NEPAL_MAPS.map(map => <ArchiveImage key={map.year} map={map} onOpen={onOpen} />)}
      </div>
    </section>
  )
}

export function NepalHistoricalFlagGallery({ onOpen }: { onOpen: OpenArchiveImage }) {
  const { t } = useLanguage()
  return (
    <section className="mt-4 border-t border-border-light pt-4" aria-labelledby="nepal-historical-flags">
      <div className="mb-3">
        <h3 id="nepal-historical-flags" className="m-0 flex items-center gap-2 text-sm font-semibold text-text">
          <History size={16} className="shrink-0 text-accent" aria-hidden="true" />
          {t({ en: 'Historical flags', ne: 'ऐतिहासिक झन्डाहरू' })}
        </h3>
        <p className="mt-1 text-type-caption leading-relaxed text-text-secondary">
          {t({ en: 'These reconstructions illustrate documented earlier forms, not an exact chronology of official adoptions. Select either flag to inspect it at full size.', ne: 'यी पुनर्निर्माणले अभिलेखित पुराना स्वरूप देखाउँछन्, आधिकारिक प्रचलनको ठ्याक्कै कालक्रम होइनन्। ठूलो आकारमा हेर्न कुनै झन्डा छान्नुहोस्।' })}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {HISTORICAL_NEPAL_FLAGS.map(map => <ArchiveImage key={map.year} map={map} onOpen={onOpen} flag />)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-type-caption text-accent">
        <a href="https://fiav.org/wp-content/uploads/2021/06/ICV23-14-Kelly-DragonsTraditionsEmperorsandRevolutionsReduced.pdf#page=9" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
          {t({ en: 'Historical flag research · FIAV', ne: 'ऐतिहासिक झन्डाको अध्ययन · FIAV' })} <ArrowUpRight size={12} aria-hidden="true" />
        </a>
        <a href="https://constitutionnet.org/sites/default/files/constitution_1962.pdf#page=1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
          {t({ en: '1962 Constitution · Article 5', ne: 'सन् १९६२ को संविधान · धारा ५' })} <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}

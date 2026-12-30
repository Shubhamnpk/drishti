'use client'

import Link from 'next/link'
import map from '@/lib/home-province-map-data.json'
import { provinceNameNe } from '@/lib/province-names-ne'
import { useLanguage } from '@/components/language-provider'
import { localizeDigits } from '@/lib/i18n'
import { homeMessages as m } from '@/lib/i18n-home'

const populationFormat = new Intl.NumberFormat('en-IN')
const districtCount = map.regions.reduce((total, province) => total + province.districtCount, 0)
const localUnitCount = map.regions.reduce((total, province) => total + province.localUnitCount, 0)

// The static, simplified SVG remains in the initial HTML; localization only
// changes its accessible names, not geometry or network loading.
export function HomeProvinceMap() {
  const { locale, t } = useLanguage()
  const n = (value: string | number) => localizeDigits(value, locale)
  return (
    <div className="home-map-sheet home-province-sheet">
      <div className="home-map-caption home-province-caption">
        <div>
          <span>{t(m['NEPAL · PROVINCE MAP'])}</span>
          <strong>{t(m['{count} provinces'], { count: n(map.regions.length) })} <i /> {t(m['{count} districts'], { count: n(districtCount) })} <i /> {t(m['{count} local units'], { count: n(localUnitCount) })}</strong>
        </div>
        <small><span className="w-[6px] h-[6px] rounded-[50%] bg-accent [box-shadow:0_0_0_3px_color-mix(in_srgb,_var(--accent)_12%,_transparent)]" /> {t(m['SELECT A PROVINCE'])}</small>
      </div>

      <div className="grid min-h-[184px] place-items-center overflow-hidden [margin:.25rem_-.25rem_0] rounded-[9px] [background:radial-gradient(ellipse_at_50%_52%,_color-mix(in_srgb,_var(--accent)_8%,_var(--bg))_0,_var(--bg)_70%)]">
        <svg
          className="home-province-map"
          viewBox={`0 0 ${map.width} ${map.height}`}
          role="group"
          aria-label={t(m["Interactive map of Nepal's seven provinces"])}
        >
          {map.regions.map(({ slug, d, name, population: totalPopulation, districtCount, localUnitCount }) => {
            const localizedName = locale === 'ne' ? provinceNameNe(slug) ?? name : name
            const province = t(m['{name} Province'], { name: localizedName })
            const population = totalPopulation == null
              ? t(m['Population unavailable'])
              : t(m['Population {count} (2021 census)'], { count: n(populationFormat.format(totalPopulation)) })
            const description = t(m['{province}: {population}, {districts}, {localUnits}. Open province profile.'], {
              province, population,
              districts: t(m['{count} districts'], { count: n(districtCount) }),
              localUnits: t(m['{count} local units'], { count: n(localUnitCount) }),
            })
            return (
              <Link
                key={slug}
                href={`/provinces/${slug}`}
                prefetch={false}
                className="home-province-region"
                aria-label={description}
                title={description}
              >
                <path d={d} className="home-province-shape" fillRule="evenodd" />
                <title>{province}</title>
              </Link>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

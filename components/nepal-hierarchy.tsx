'use client'

import Link from 'next/link'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { PROVINCES } from '@/lib/geo-constants'
import { PROVINCE_INFO } from '@/lib/province-info'
import { districtsOfProvince, palikasOfDistrict, KIND_LABEL } from '@/lib/places'
import { placeMessages, placeMessage, placeNameMessage, placeDigits } from '@/lib/place-locale'
import { useLanguage, LocalizedText } from '@/components/language-provider'

/** Keep the 753-place hierarchy in one localized component, not hundreds of RSC leaves. */
export function NepalHierarchy() {
  const { locale, t } = useLanguage()
  return <>
      {(() => {
        const rows = []
        const provinces = PROVINCES
        for (let i = 0; i < provinces.length; i += 2) {
          const rowProvinces = provinces.slice(i, i + 2)
          rows.push(rowProvinces)
        }
        return rows.map((rowProvs, rowIndex) => (
          <div key={rowIndex} className="nepal-provinces-row grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {rowProvs.map(province => {
              const districts = districtsOfProvince(province.name)
              const info = PROVINCE_INFO[province.name]
              const unitCount = districts.reduce((sum, d) => sum + palikasOfDistrict(d.name).length, 0)
              return (
                <section key={province.slug} className="panel nepal-province" aria-labelledby={`nepal-${province.slug}`}>
                  <div className="panel-head flex-wrap">
                    <h2 id={`nepal-${province.slug}`}>
                      <Link href={`/provinces/${province.slug}`} className="rep-name-link">
                        {t(placeNameMessage(province.name, "province"))} {t(placeMessages["Province"])}
                      </Link>
                    </h2>
                    <span className="place-tag">
                      {info ? `Capital ${info.capital}` : 'Nepal'} · {districts.length} {t(placeMessages["districts ·"])} {unitCount} {t(placeMessages["local units"])}
                    </span>
                  </div>

                  <details className="place-fold place-fold-inner">
                    <summary className="py-2">
                      <span className="place-fold-title place-fold-title-sm">{districts.length} {t(placeMessages["districts"])}</span>
                      <ChevronDown size={14} className="place-fold-chevron" />
                    </summary>
                    <div className="grid grid-cols-[repeat(auto-fill,_minmax(min(260px,_100%),_1fr))] gap-[.5rem] mt-[.65rem]">
                    {districts.map(district => {
                      const palikas = palikasOfDistrict(district.name)
                      return (
                        <article key={district.slug} className="bg-sunken [border:1px_solid_var(--border-light)] rounded-[var(--radius-md)] [padding:.55rem_.7rem_.45rem]">
                          <div className="nepal-district-head flex-wrap">
                            <Link href={`/districts/${district.slug}`} className="rep-name-link">
                              <strong>{t(placeNameMessage(district.name, "district"))}</strong>
                            </Link>
                            <span>
                              {t({en:palikas.length+" local unit"+(palikas.length===1?"":"s"),ne:placeDigits(palikas.length,"ne")+" स्थानीय तह"})}
                            </span>
                          </div>
                          <details className="nepal-palikas">
                            <summary>{t(placeMessages["Show palikas"])}</summary>
                            <ul>
                              {palikas.map(unit => (
                                <li key={unit.slug}>
                                  <Link href={`/districts/${district.slug}/${unit.slug}`}>
                                    {t(placeNameMessage(unit.name, "palika", unit.district))}
                                    <small> · {t(placeMessage(KIND_LABEL[unit.kind]))}</small>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </details>
                        </article>
                      )
                    })}
                    </div>
                  </details>
                </section>
              )
            })}
          </div>
        ))
      })()}


  </>
}

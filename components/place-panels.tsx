'use client'

import { useLanguage } from '@/components/language-provider'
import { placeMessages, placeMessage, placeDigits } from '@/lib/place-locale'

import type { ReactNode } from 'react'
import { BookOpen, Cloud, ExternalLink } from 'lucide-react'
import { WeatherIcon } from '@/components/weather-icon'
import { skyKind } from '@/lib/condition'
import type { CurrentWeather } from '@/lib/meteo'
import { wmoText, type DailyForecast } from '@/lib/places'

export type PlaceWikiLike = {
  extract: string
  url: string
}

export type PlacePmBand = {
  cls: string
  label: string
}

export function PlaceAboutPanel({
  title,
  wiki,
  emptyText,
  summary,
}: {
  title: string
  summary?: ReactNode
  wiki: PlaceWikiLike | null | undefined
  emptyText: string
}) {
  const { locale, t } = useLanguage()
  return (
    <section className="panel place-about">
      <div className="panel-head">
        <h3><BookOpen size={16} /> {t(placeMessage(title))}</h3>
      </div>
      {summary && <p className="text-text-secondary text-type-support leading-[1.65]">{summary}</p>}
      {wiki ? (
        <>
          {locale === "ne" && <small className="muted">{t(placeMessages["Source text (English)"])}</small>}
          <p lang="en" className="[margin:.7rem_0_.5rem] text-text-secondary text-type-support leading-[1.65]">{wiki.extract}</p>
          <a href={wiki.url} target="_blank" rel="noreferrer" className="text-button">
            {t(placeMessages["Read on Wikipedia"])} <ExternalLink size={13} />
          </a>
        </>
      ) : summary ? null : (
        <p className="muted">{t(placeMessage(emptyText))}</p>
      )}
    </section>
  )
}

export function PlaceWeatherPanel({
  title,
  subtitle,
  weather,
  condition,
  pm25,
  pmBand,
  daily,
  emptyText,
  children,
}: {
  title: string
  subtitle?: string
  weather: CurrentWeather | null | undefined
  condition: string
  pm25: number | null | undefined
  pmBand: PlacePmBand | null | undefined
  daily: DailyForecast[]
  emptyText: string
  children?: ReactNode
}) {
  const { locale, t } = useLanguage()
  return (
    <section className="panel place-weather">
      <div className="panel-head">
        <h3><Cloud size={16} /> {t(placeMessage(title))}</h3>
        {subtitle && <span className="muted">{t(placeMessage(subtitle))}</span>}
      </div>
      {weather ? (
        <>
          <div className="place-wx-now">
            <span className="wx-halo"><WeatherIcon kind={skyKind(condition)} size={42} /></span>
            <div>
              <strong>{weather.temperature_2m != null ? `${Math.round(weather.temperature_2m)}°C` : t(placeMessages["N/A"])}</strong>
              <span>{t(placeMessage(condition))}</span>
              <small>
                {weather.relative_humidity_2m != null ? `${Math.round(weather.relative_humidity_2m)}% humidity` : ''}
                {pm25 != null ? ` · PM2.5 ${pm25.toFixed(1)} µg/m³` : ''}
              </small>
            </div>
            {pmBand && <span className={`status-badge ${pmBand.cls}`}><span className="status-dot" />{t(placeMessage(pmBand.label))}</span>}
          </div>
          {daily.length > 0 && (
            <div className="forecast-row">
              {daily.map((day, index) => (
                <div key={day.date} className="forecast-day">
                  <span>{index === 0 ? t(placeMessages["Today"]) : new Date(day.date).toLocaleDateString(locale === 'ne' ? 'ne-NP' : 'en-GB', { weekday: 'short', timeZone:'Asia/Kathmandu' })}</span>
                  <WeatherIcon kind={skyKind(wmoText(day.code))} size={26} />
                  <b>{day.max != null ? `${Math.round(day.max)}°` : t(placeMessages["N/A"])}</b>
                  <small>{day.min != null ? `${Math.round(day.min)}°` : t(placeMessages["N/A"])}</small>
                  {day.rainChance != null && <small>{placeDigits(day.rainChance,locale)} {t(placeMessages["% rain"])}</small>}
                </div>
              ))}
            </div>
          )}
          {children}
        </>
      ) : (
        <p className="muted">{t(placeMessage(emptyText))}</p>
      )}
    </section>
  )
}

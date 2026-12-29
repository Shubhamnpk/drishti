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
}: {
  title: string
  wiki: PlaceWikiLike | null | undefined
  emptyText: string
}) {
  return (
    <section className="panel place-about">
      <div className="panel-head">
        <h3><BookOpen size={16} /> {title}</h3>
      </div>
      {wiki ? (
        <>
          <p className="[margin:.7rem_0_.5rem] text-text-secondary text-[.8rem] leading-[1.65]">{wiki.extract}</p>
          <a href={wiki.url} target="_blank" rel="noreferrer" className="text-button">
            Read on Wikipedia <ExternalLink size={13} />
          </a>
        </>
      ) : (
        <p className="muted">{emptyText}</p>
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
  return (
    <section className="panel place-weather">
      <div className="panel-head">
        <h3><Cloud size={16} /> {title}</h3>
        {subtitle && <span className="muted">{subtitle}</span>}
      </div>
      {weather ? (
        <>
          <div className="place-wx-now">
            <span className="wx-halo"><WeatherIcon kind={skyKind(condition)} size={42} /></span>
            <div>
              <strong>{weather.temperature_2m != null ? `${Math.round(weather.temperature_2m)}°C` : 'N/A'}</strong>
              <span>{condition}</span>
              <small>
                {weather.relative_humidity_2m != null ? `${Math.round(weather.relative_humidity_2m)}% humidity` : ''}
                {pm25 != null ? ` · PM2.5 ${pm25.toFixed(1)} µg/m³` : ''}
              </small>
            </div>
            {pmBand && <span className={`status-badge ${pmBand.cls}`}><span className="status-dot" />{pmBand.label}</span>}
          </div>
          {daily.length > 0 && (
            <div className="forecast-row">
              {daily.map((day, index) => (
                <div key={day.date} className="forecast-day">
                  <span>{index === 0 ? 'Today' : new Date(day.date).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                  <WeatherIcon kind={skyKind(wmoText(day.code))} size={26} />
                  <b>{day.max != null ? `${Math.round(day.max)}°` : 'N/A'}</b>
                  <small>{day.min != null ? `${Math.round(day.min)}°` : 'N/A'}</small>
                  {day.rainChance != null && <small>{day.rainChance}% rain</small>}
                </div>
              ))}
            </div>
          )}
          {children}
        </>
      ) : (
        <p className="muted">{emptyText}</p>
      )}
    </section>
  )
}

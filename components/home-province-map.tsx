import Link from 'next/link'
import map from '@/lib/home-province-map-data.json'

const populationFormat = new Intl.NumberFormat('en-IN')
const districtCount = map.regions.reduce((total, province) => total + province.districtCount, 0)
const localUnitCount = map.regions.reduce((total, province) => total + province.localUnitCount, 0)

// The static, simplified SVG is available in the initial HTML. Build-time
// projection avoids seven delayed GeoJSON fetches and work on the main thread.
export function HomeProvinceMap() {
  return (
    <div className="home-map-sheet home-province-sheet">
      <div className="home-map-caption home-province-caption">
        <div>
          <span>NEPAL · PROVINCE MAP</span>
          <strong>{map.regions.length} provinces <i /> {districtCount} districts <i /> {localUnitCount} local units</strong>
        </div>
        <small><span className="w-[6px] h-[6px] rounded-[50%] bg-accent [box-shadow:0_0_0_3px_color-mix(in_srgb,_var(--accent)_12%,_transparent)]" /> SELECT A PROVINCE</small>
      </div>

      <div className="grid min-h-[184px] place-items-center overflow-hidden [margin:.25rem_-.25rem_0] rounded-[9px] [background:radial-gradient(ellipse_at_50%_52%,_color-mix(in_srgb,_var(--accent)_8%,_var(--bg))_0,_var(--bg)_70%)]">
        <svg
          className="home-province-map"
          viewBox={`0 0 ${map.width} ${map.height}`}
          role="group"
          aria-label="Interactive map of Nepal's seven provinces"
        >
          {map.regions.map(({ slug, d, name, population: totalPopulation, districtCount, localUnitCount }) => {
            const population = totalPopulation == null
              ? 'Population unavailable'
              : `Population ${populationFormat.format(totalPopulation)} (2021 census)`
            const description = `${name} Province: ${population}, ${districtCount} districts, ${localUnitCount} local units. Open province profile.`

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
                <title>{`${name} Province`}</title>
              </Link>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

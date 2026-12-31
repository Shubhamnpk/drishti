/**
 * Hand-written district introductions, with census totals derived from the
 * canonical official NSO snapshot. Social sharing and search previews must
 * agree with the district/province profile, including institutional residents.
 */
import { districtFacts, provinceFacts } from '@/lib/district-facts'
import { DISTRICTS, LOCAL_UNITS, PROVINCES, type DistrictDef, type LocalUnitDef } from '@/lib/geo-constants'
import { PROVINCE_INFO } from '@/lib/province-info'
import { KIND_LABEL, bundledPlaceAreas, palikaKey } from '@/lib/places'
import { palikaPostalCode } from '@/lib/postal-codes'
import { localCensusFacts } from '@/lib/palika-census'

const DISTRICT_INTRO: Record<string, string> = {
  'achham': 'Mangalsen, the Budhiganga valley and far-western hills.',
  'arghakhanchi': 'Sandhikharka, the Mahabharat ridges and terraced farms.',
  'baglung': 'Baglung Bazaar, the Kali Gandaki suspension bridge and Dhaulagiri views.',
  'baitadi': 'Dasharathchand, the Mahakali hills and far-western ridges.',
  'bajhang': 'Chainpur, the Seti river and the Saipal Himal.',
  'bajura': 'Martadi, the Badimalika trail and remote far-western hills.',
  'banke': 'Nepalgunj, Bageshwori temple and the western trade corridor.',
  'bara': 'Kalaiya, the Pathlaiya junction and the Birgunj corridor.',
  'bardiya': 'Bardia National Park, tigers and the Karnali floodplain.',
  'bhaktapur': 'Newar brickwork, pottery and the car-free Bhaktapur Durbar Square.',
  'bhojpur': 'Bhojpur bazaar, kukri craft and the Arun valley.',
  'chitawan': 'Chitwan National Park, one-horned rhinos and the Narayani floodplain.',
  'dadeldhura': 'Amargadhi, the Mahabharat ridge and the far-west highway.',
  'dailekh': 'Dailekh Bazaar, Masto temples and the Karnali hills.',
  'dang': 'Ghorahi, Tulsipur and the broad Dang valley.',
  'darchula': 'Darchula, the Mahakali border and Api Nampa.',
  'dhading': 'The Prithvi Highway, Trishuli river and Ganesh Himal foothills.',
  'dhankuta': 'Dhankuta bazaar, citrus orchards and the eastern hills.',
  'dhanusa': 'Janakpur, Janaki Mandir and the Mithila heartland.',
  'dolakha': 'Kalinchok, Jiri and the Bhote Koshi road toward Tibet.',
  'dolpa': 'Phoksundo lake, Shey Phoksundo park and the trans-Himalaya.',
  'doti': 'Dipayal, the Seti valley and the old Doti kingdom.',
  'gorkha': 'Gorkha Durbar, ancestral seat of the Shah kings.',
  'gulmi': 'Tamghas, coffee farms and the Mahabharat ridges.',
  'humla': 'Simikot, the Limi valley and the old Kailash route.',
  'ilam': 'Ilam tea gardens, Mai Pokhari and the Mechi hills.',
  'jajarkot': 'Khalanga, the Bheri river and the 2023 earthquake epicentre.',
  'jhapa': 'Bhadrapur, tea estates and the eastern Terai plain.',
  'jumla': 'Jumla bazaar, apple orchards and Chandannath temple.',
  'kailali': 'Dhangadhi, Ghodaghodi lake and the far-western Terai.',
  'kalikot': 'Manma, the Karnali gorge and remote hill villages.',
  'kanchanpur': 'Bhimdatta, Shuklaphanta park and the Mahakali border.',
  'kapilbastu': 'Tilaurakot, the Shakya capital and the Lumbini plain.',
  'kaski': 'Pokhara, Phewa lake and the Annapurna trailhead.',
  'kathmandu': 'Nepal\'s capital, from Singha Durbar to Pashupatinath.',
  'kavrepalanchok': 'Dhulikhel, Banepa and the old Arniko Highway to the valley rim.',
  'khotang': 'Diktel, Halesi Mahadev cave and the Dudh Koshi hills.',
  'lalitpur': 'Patan Durbar Square, Godavari and the southern Kathmandu Valley.',
  'lamjung': 'Besisahar, the traditional start of the Annapurna Circuit.',
  'mahottari': 'Jaleshwar, old Mithila towns and Terai farmland.',
  'makwanpur': 'Hetauda, Indra Sarobar and the East-West Highway gateway.',
  'manang': 'Chame, Thorong La and the high Annapurna route.',
  'morang': 'Biratnagar, Nepal\'s industrial belt and the Koshi plain.',
  'mugu': 'Rara lake, Gamgadhi and the remotest Karnali valleys.',
  'mustang': 'Jomsom, Muktinath and the Kali Gandaki gorge.',
  'myagdi': 'Beni, Dhaulagiri base camps and the Myagdi Khola.',
  'nawalparasi-east': 'Kawasoti, Gaindakot and the Narayani riverbank.',
  'nawalparasi-west': 'Parasi, the Gandaki border and the Mahendra Highway.',
  'nuwakot': 'Bidur, the Trishuli river and the seven-storey Nuwakot Durbar.',
  'okhaldhunga': 'Siddhicharan, the Rumjatar plateau and Everest views.',
  'palpa': 'Tansen, the hill bazaar and Rani Mahal.',
  'panchthar': 'Phidim, the Tamor river and the Tinjure rhododendron ridge.',
  'parbat': 'Kusma, the Modi river and Annapurna south views.',
  'parsa': 'Birgunj, the dry port and Nepal\'s southern trade gate.',
  'pyuthan': 'Pyuthan bazaar, the Jhimruk valley and Magar villages.',
  'ramechhap': 'Manthali airport, the winter runway for Lukla flights.',
  'rasuwa': 'Langtang valley, Dhunche and the Kodari road to the border.',
  'rautahat': 'Gaur, the Bagmati plain and dense Terai settlements.',
  'rolpa': 'Liwang, the Thabang trail and the Rolpa hills.',
  'rukum-east': 'Rukumkot, the Sisma and high Magar country.',
  'rukum-west': 'Musikot, the Bheri corridor and Magar hill country.',
  'rupandehi': 'Lumbini, Butwal and the Siddharthanagar industrial belt.',
  'salyan': 'Salyan bazaar, the Bheri and Sharada rivers.',
  'sankhuwasabha': 'Khandbari, Makalu and the Arun valley hydro projects.',
  'saptari': 'Rajbiraj, the Koshi floodplain and Mithila culture.',
  'sarlahi': 'Malangwa, the Bagmati plain and the East-West Highway.',
  'sindhuli': 'Sindhuli Gadhi, the Bardiwas road and the Kamala valley.',
  'sindhupalchok': 'Chautara, Tatopani and the upper Bhote Koshi valley.',
  'siraha': 'Siraha, the Kamala river and the central Terai.',
  'solukhumbu': 'Everest, Khumbu and the Sagarmatha National Park.',
  'sunsari': 'Itahari, the Koshi barrage and the eastern industrial corridor.',
  'surkhet': 'Birendranagar, Bulbule lake and the Karnali highway junction.',
  'syangja': 'Putalibazar, Waling and orange orchards on the ridges.',
  'tanahu': 'Damauli, Bandipur and the Marsyangdi river.',
  'taplejung': 'Kanchenjunga, Pathibhara and the Tamor headwaters.',
  'terhathum': 'Myanglung, cardamom terraces and the Tamor hills.',
  'udayapur': 'Triyuga, the Inner Terai and the Koshi hills.',
}

const number = new Intl.NumberFormat('en-US')

export const DISTRICT_SEO: Record<string, string> = Object.fromEntries(
  DISTRICTS.map(district => {
    const intro = DISTRICT_INTRO[district.slug] ?? `${district.name} District, Nepal.`
    const facts = districtFacts(district.name)
    const units = LOCAL_UNITS.filter(unit => unit.district === district.name).length
    const census = facts?.population != null && facts.censusYear
      ? `Census ${facts.censusYear}: ${number.format(facts.population)} people in ${units} local units, with weather, maps and local profiles.`
      : `Explore ${units} local units, weather, maps and local profiles.`
    return [district.slug, `${intro} ${census}`]
  }),
)

export const PROVINCE_SEO: Record<string, string> = Object.fromEntries(
  PROVINCES.map(province => {
    const facts = provinceFacts(province.name)
    const districts = DISTRICTS.filter(district => district.province === province.name).length
    const units = LOCAL_UNITS.filter(unit => unit.province === province.name).length
    const census = facts?.population != null
      ? `, ${number.format(facts.population)} people at the 2021 census`
      : ''
    const capital = PROVINCE_INFO[province.name]?.capital
    return [province.slug, `${province.name} Province: ${districts} districts, ${units} local units${census}${capital ? `. Capital: ${capital}.` : '.'} District profiles and maps.`]
  }),
)

// Preserve the legacy spelling for consumers of this description map.
PROVINCE_SEO['sudur-paschim'] = PROVINCE_SEO.sudurpashchim

export function palikaSeoTitle(district: DistrictDef, palika: LocalUnitDef): string {
  const kind = KIND_LABEL[palika.kind]
  const name = `${palika.name} ${kind}`
  const facts = localCensusFacts(district.slug, palika.slug)
  const area = bundledPlaceAreas().palikas[palikaKey(district.name, palika.slug)]
  const code = palikaPostalCode(district.name, palika.name)
  const detail = [facts && 'Population', area?.lat != null && area?.lon != null && 'Map', code && !code.isDistrictFallback && 'Postal Code'].filter(Boolean).join(', ')
  return `${name}, ${district.name}${detail ? `: ${detail}` : ''}`
}

export function palikaSeoDescription(district: DistrictDef, palika: LocalUnitDef): string {
  const facts = localCensusFacts(district.slug, palika.slug)
  const area = bundledPlaceAreas().palikas[palikaKey(district.name, palika.slug)]
  const code = palikaPostalCode(district.name, palika.name)
  const intro = `${palika.name} ${KIND_LABEL[palika.kind]} in ${district.name}, ${district.province}.`
  const census = facts ? `Census 2021: ${number.format(facts.population)} people, ${number.format(facts.households)} households.` : ''
  const geography = [area?.areaSqKm != null && `${number.format(area.areaSqKm)} km²`, code && !code.isDistrictFallback && `postal code ${code.code}`].filter(Boolean).join(', ')
  return [intro, census, geography && `${geography}.`].filter(Boolean).join(' ')
}

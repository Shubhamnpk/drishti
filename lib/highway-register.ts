
/** Cabinet-approved NH register (DoR Newsletter vol. 25, pp. 10–12).
 * Route descriptions are distinct from proper names; never infer Hxx = NHxx.
 * Live DoR/BIPAD route titles take precedence for a particular reported segment.
 */
export const HIGHWAY_REGISTER_SOURCE = 'https://dor.gov.np/home/publication/dor-news-letters/force/dor-newsetter-vol-25#page=10'
export const HIGHWAY_LIVE_SOURCE = 'https://navigate.dor.gov.np/app/road-closure-history'
export type HighwayMetadata = { ref: string; name: string | null; route: string | null; aliases: string[]; sourceUrl: string }
const rows: [number, string | null, string | null, string[]?, string?][] = [
  [1,'East-West Highway (Mahendra Highway)',null,['Mahendra Rajmarg','महेंद्र राजमार्ग','महेन्द्र राजमार्ग','पूर्व पश्चिम राजमार्ग','East West Highway']],
  [2,'Mechi Highway','Kechna-Chandragadhi-Charaali-Ilam-Fidim, Ganeshchowk-Taplejung-Olangchungola',['Mechi Rajmarg','मेची राजमार्ग']],
  [3,'Pushpalal Mid Hill Highway',null,['Mid-Hill Highway','Pushpa Lal Highway','मध्यपहाडी राजमार्ग','पुष्पलाल राजमार्ग']],
  [4,null,'Birtamod-Chandragadhi-Bhadrapur-Mechi bridge'],
  [5,'Postal Highway',null,['Hulaki Rajmarg','Hulaki Highway','हुलाकी राजमार्ग']],
  [6,'Tamor Corridor','Chatara-Mulghat-Majhitar-Amarapurdanda-Ganeshchowk',['तमोर कोरिडोर']],
  [7,null,'Pakli-New Koshipul-Rupnagar, Pakli-Nadaha-Koshipul-Chatra'],
  [8,'Koshi Highway','Rani-Biratnagar-Itahari-Dharan-Dhankuta-Hile, Leghuwaghat-Tumlingtar-Khandwari-Num-Kimathanka',['Koshi Rajmarg','कोशी राजमार्ग','कोसी राजमार्ग']],
  [9,'Madan Bhandari Highway','Bahundangi-Shantinagar-Dharan-Chatraa-Gaighat-Katari-Sindhulimadi-Hetauda, Gaindakot-Rampur-Ramdi-Ridi-Balkot-Sandhikharka-Bijuwar-Sitalpati-Surkhet, Baddichaur-Sahajpur-Budar-Jogbudha-Rupal',['मदन भण्डारी राजमार्ग']],
  [10,null,'Deurali-Mudhe-Chainpur-Bohratar'],[11,null,'Fikal-Shriantu-Chhabise Ilam'],[12,null,'Ghurmi-Chatara-Udaipur'],
  [13,'B.P. Highway','Bardibas-Sindhuli-Khurkot-Dhulikhel',['BP Highway','B.P. Rajmarg','बीपी राजमार्ग','बि.पि. राजमार्ग']],
  [14,null,'Gaighat-Maahuli Khola-Rupani-Kunauli-Rajbiraj-Chhinnamasta Niur, Kunauli Rajbiraj Kanchanpur Barrier-Fatehchaur-Basaha Udaypur'],
  [15,null,'Gwarko-Lubhu-Lakuribhanjyang-Kushadevi-Panauti-Dahaltar'],[16,null,'Thandi-Bhagwanpur-Lahan, Kadmahchok-Gaighat-Mahure-Kharpa-Solu'],
  [17,'Prithvi Highway','Naubise-Muglin-Pokhara',['Prithvi Rajmarg','Naubise-Mugling-Pokhara','पृथ्वी राजमार्ग'],HIGHWAY_LIVE_SOURCE],
  // Existing OSM name and DoR's section-specific names are search aliases, not proof of a whole-corridor proper name.
  [18,null,'Balaju-Trishuli-Dhunche-Syaphrubeshi',['Pasang Lhamu Highway','पासाङ ल्हामु राजमार्ग']],
  [19,null,'Ridi-Balkot-Hanspur-Pyuthan, Pyuthan-Surkhet road'],[20,null,'Madar-Chaurahawa, Golbazar Siraha Sanghure Udaipur, Mirchaiya-Katari-Ghurmi, Hilepani-Okhaldhunga-Salleri',['Siddhicharan Rajmarg','Siddhicharan Highway','सिद्धिचरण राजमार्ग']],
  [21,null,'Sitapaila-dharke'],[22,null,'Dhalkewar-Janakpur-Jatahi, Ghorghans-Nimchaur-Thalahighat-Akaraharghat'],[23,null,'Diktel-Solu-Junbensi-Khahare-Jiri Bazar-Tamakoshi-Charikot-Khadichaur'],
  [24,null,'Lalgad-Ranibaas (R. T. O. Road)-Bishmat-Bahunmara-B.P. Highway'],[25,null,'Dumre-Beshisahar-Chame'],[26,null,'Jamuniwas-Bateshwar-Santipur-Kurtha-Janakpur'],
  [27,null,'Sitalpati Salyan Kubhinde Baluwa Sangrahi'],[28,null,'Bhittamod-Jaleshwar-Bardivas, Khurkot-Manthali-Tamakoshi-Singti-Lamabagar-Lapchegaun'],
  [29,null,'Kanchanban-Janaki Medical College-Mithileshwar Sabaila-Siraha-Naktajhij-Ramlaxmanchowk-Healthpost Mahendra Highway'],
  [30,null,'Janakpur (Mujelia)-Dhanushadham-Dharapani Ramayana Circuit, Tarapatti-Pathara M.R.M. Pushpalpur'],
  [31,null,'Dolalghat Chautara'],[32,null,'Nawalpur-Malangwa-Shonvarsha'],
  [33,'Kathmandu–Terai Fast Track','Nijgadh-Kathmandu',['Fast Track','Expressway','काठमाडौं तराई द्रुतमार्ग'],'https://www.dor.gov.np/home/publication/road-register-roadwise-feder-road/force/road-register-roadwise-feder-road#page=24'],
  [34,'Arniko Highway','Kathmandu-Dhulikhel-Dolalghat-Khadichaur-Kodari',['Araniko Highway','Arniko Rajmarg','अरनिको राजमार्ग']],
  [35,null,'Piluhawa-Manamat-Kalaiya-Martihwa'],[36,null,'Chandranigahpur Gaur'],
  [37,'Kanti Highway','Hetauda-Bagmati-Tikabhairav-Bhaisepati-Ekantakuna',['Kanti Rajpath','Kanti Rajmarg','कान्ति राजमार्ग']],
  [38,'Kathmandu Outer Ring Road',null,['Kathmandu Outer Ringroad'],'https://dor.gov.np/uploads/ckfiles/files/SNH%202020-21.pdf#page=11'],
  [39,'Kathmandu Ring Road',null,['काठमाडौं चक्रपथ']],
  [40,null,'Samakhushi-Tokha-Gurje-Bidur'],[41,'Tribhuvan Highway','Sirsiya-Pathlaiya, Hetauda-Bhaise-Palung-Naubise-Kathmandu',['Tribhuvan Rajpath','त्रिभुवन राजपथ'],'https://www.dor.gov.np/home/publication/dor-news-letters/force/dor-insight-volume#page=30'],
  [42,null,'Thori-Bhandara-Malekhu, Galchi-Trishuli-Betrawati-Mailung-Syaphrubesi-Rasuwagadhi',['Trishuli Corridor']],
  [43,null,'Malekhu Dhading Salyantar'],[44,null,'Thori-Bharatpur-Mugling, Aabukhaireni-Gorkha-Ghyampesal, Arughat-Sirdiwas-Roila Bhanjyang'],
  [45,null,'Khairanitar Bhimaad Kawasoti'],[46,null,'Bhumhi-parasi'],
  [47,'Siddhartha Highway','Belahiya-Bhairahawa-Butwal-bhartung-Ramdi-Syangja-Pokhara',['Siddharth Rajmarg','सिद्धार्थ राजमार्ग']],
  [48,null,'Tansen-Ridi-Korla'],[49,null,'Bartung Tansen Reidi Vamitaksar Kharwang'],[50,null,'Jitpur-Toulihawa-Khunuwa'],
  [51,null,'Taulihawa Gorusinge Sandhikharka'],[52,null,'Kakrahawa (India border)-Rudrapur, Saljandi-Sandhikharka-Devisthan, Burtivang-Dhorpatan'],[53,null,'Bhaluwang Liwang Rolpa Madichaur Daarbot'],
  [54,'Shahid Marg','Koilabas-Lamahi, Arjunkhola-Ghorahi-Holeri-Ghartigaun-Thawang-Lukum',['Sahid Marg','शहिद मार्ग','शहीद मार्ग']],
  [55,'Rapti Highway','Amelia-Tulsipur-Shitalpati-Tharmare-Musikot',['Rapti Rajmarg','राप्ती राजमार्ग']],
  [56,'Rara Highway','Tharmare-Chaurajahari-Jajarkot Khalanga-Jumla Kundari-Mugu Rara',['रारा राजमार्ग']],
  [57,'Bheri Corridor','Chhinchu-Kudu-Jajarkot-Dunai-Dho-Tinje-Marim',['भेरी कोरिडोर']],
  [58,'Karnali Highway','Jamunaha-Nepalganj-Kohalpur-Surkhet-Khulalu-Hilsa',['Karnali Rajmarg','कर्णाली राजमार्ग']],
  [59,null,'Murtiya (Indian border)-Gulariya-Bhurigaon-Telpani-Surkhet-Upper Dungeshwar-Bank-Bayuli Nagma Road'],
  [60,null,'Surkhet-Dailekh-Mahabulekh-Galje, Nagma-Gamgadhi-Nakchelagna'],[61,null,'Surkhet Tallo Dungeshwar-Satkhamba-Dullu-Pipalkot-Khulalu-Manma-Nagma-Jumla Road'],
  [62,null,'Khakraula-Tikapur-Lamki-Lodeghat-Bayalpata, Sanfebagar-Chainpur'],[63,null,'Sanfebagar-Martadi-Kolti'],[64,'Jayaprithvi Highway','Khodpe-Chainpur (Bajhang)',['Jaya Prithvi Bahadur Singh Highway','Jay Prithivi Bahadur Singh Marg','जयपृथ्वी राजमार्ग','जयपृथ्वी बहादुर सिंह मार्ग'],'https://dor.gov.np/baitadi/tender/ifb-077-78-02'],
  [65,null,'Khutiya-Dipayal-Chainpur-Urai Bhanjyang'],[66,'Mahakali Highway','Dhangadhi-Sahajpur-Budar-Syaule, Satbanjh-Thaktoli-Darchula-Tinker',['Mahakali Rajmarg','महाकाली राजमार्ग'],'https://www.dor.gov.np/index.php/baitadi/notice/bid-doc-rdbtd-337310113-2083-84-15'],[67,null,'Chandni-Bhimdatta-Brahmadev-Pancheshwar-Jhulaghat'],
  [68,null,'Bhimad-Rampur-Mityal-Arung River'],[69,null,'Jagat Bhanjyang-Mandalithan-Kebre Bhanjyang-Barikuna-Kisan-Chapakot-Gajarkot Road, Syanja'],
  [70,null,'Seti Dobhan-Bejang-Panchmul-Aruchaur Ghante Deurali, Syanja'],[71,null,'Bhaluwang-Nuwakot-Khandaha-Kharwang'],[72,null,'Dumkibas Bahuvan Tribeni'],
  [73,null,'Surunga-Sarnamati-Tangandubba-Via-Lasungunj, Jhapa'],[74,null,'Ilam (Biplate)-Maipokhari-Sandakpur, Ilam'],
  [75,'Golden Everest Great Ring Road','Okhaldhunga-Solu-Salleri-Khotang-Diktel-Okhaldhunga',['Sworna Sagarmatha Ringroad','स्वर्ण सगरमाथा चक्रपथ']],
  [76,null,'Damak-Chisapani-Rabi'],[77,'Bharatpur Metropolitan Great Ring Road',null,['Bharatpur Ring Road']], [78,'Damak Municipality Ring Road',null,['Damak Ring Road']],
  [79,null,'Godar (Dhanusha) Chisapani-Mainawati-Kalapani-Dudhauli-Sindhuli'],[80,null,'Mahendra Rajmarg Bastipur chowk (Siraha)-B.P. Cancer Hospital-Belsot-Katari, Udayapur',[],'https://dor.gov.np/uploads/ckfiles/files/SNH%202020-21.pdf#page=12'],
]
export const highwayRegister: HighwayMetadata[] = rows.map(([n,name,route,aliases=[],url])=>({
  ref:'NH'+String(n).padStart(2,'0'), name, route, aliases,
  sourceUrl:url ?? HIGHWAY_REGISTER_SOURCE.replace(/page=10$/, 'page='+ (n<=8?10:n<=50?11:12))
}))
export function highwayMetadata(ref?: string | null) {
  const match = /^NH[-\s]?0*(\d+)$/i.exec(ref?.trim() ?? '')
  if (!match) return undefined
  return highwayRegister[Number(match[1])-1]
}
export function highwayPresentation(ref: string, reportTitle?: string | null, mappedName?: string | null) {
  const metadata = highwayMetadata(ref)
  const name = metadata ? metadata.name : mappedName ?? null
  const route = reportTitle?.trim() || metadata?.route || null
  return { name, route: route === name ? null : route, metadata,
    title: name ?? route ?? mappedName ?? (ref ? 'Highway '+ref : 'Road') }
}
// Overview uses the official corridor, not a closure report's local segment.
export function highwayListTitle(ref: string, reportTitle?: string | null, mappedName?: string | null) {
  const metadata = highwayMetadata(ref)
  return metadata?.name ?? metadata?.route ?? highwayPresentation(ref, reportTitle, mappedName).title
}
const norm = (v:string) => v.toLowerCase().replace(/[\s.\-–—()]+/g,'')
export function matchesHighway(query:string, ref:string, reportTitle?:string|null, mappedName?:string|null) {
  const q=norm(query.trim()); if (!q) return true
  const queryCode=highwayMetadata(query)
  if (queryCode) return queryCode.ref === highwayMetadata(ref)?.ref
  const data=highwayPresentation(ref,reportTitle,mappedName)
  return [ref, data.name, data.route, mappedName, data.metadata?.route, ...(data.metadata?.aliases??[])]
    .some(v=>v && norm(v).includes(q)) || (data.metadata && norm(data.metadata.ref.replace(/^NH0*/, 'NH')).includes(q))
}
export function highwayMapHref(ref:string) {
  const match=highwayMetadata(ref)
  return match ? '/map?highway='+encodeURIComponent(match.ref) : null
}


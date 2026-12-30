import type { Locale, Message } from '@/lib/i18n'
import { localizeDigits } from '@/lib/i18n'
import { provinceNameNe, districtNameNe, palikaNameNe } from '@/lib/place-names-ne'

/** UI-only labels for elected representatives and parties. Source records remain original. */
const nepali = {
  "People in office": "निर्वाचित प्रतिनिधिहरू",
  "Leadership": "नेतृत्व",
  "Everyone elected to office in Nepal, from the House of Representatives and the National Assembly down to ward members. Pick a level of government below, then search by name, party, symbol or place.": "प्रतिनिधिसभा र राष्ट्रिय सभादेखि वडा सदस्यसम्म नेपालका सबै निर्वाचित प्रतिनिधि। सरकारको तह छानेर नाम, दल, चुनाव चिह्न वा स्थानबाट खोज्नुहोस्।",
  "Organogram: from the President to ward offices": "सङ्गठन संरचना: राष्ट्रपतिदेखि वडा कार्यालयसम्म",
  "federal leaders in both houses": "दुवै सदनका सङ्घीय प्रतिनिधि",
  "MPs in the House": "प्रतिनिधिसभा सदस्य",
  "National Assembly members": "राष्ट्रिय सभा सदस्य",
  "provincial members (2079)": "प्रदेशसभा सदस्य (२०७९)",
  "local leaders": "स्थानीय प्रतिनिधि",
  "parties in office": "प्रतिनिधित्व गर्ने दल",
  "local seats now vacant": "हाल रिक्त स्थानीय पद",
  "Level of government": "सरकारको तह",
  "Chamber": "सदन",
  "Seat type": "सिटको प्रकार",
  "Office": "पद",
  "Province": "प्रदेश",
  "Filter by province": "प्रदेशअनुसार छान्नुहोस्",
  "All provinces": "सबै प्रदेश",
  "Party": "दल",
  "Filter by party": "दलअनुसार छान्नुहोस्",
  "All parties": "सबै दल",
  "Gender": "लिङ्ग",
  "Filter by gender": "लिङ्गअनुसार छान्नुहोस्",
  "Everyone": "सबै",
  "Female": "महिला",
  "Male": "पुरुष",
  "Sort": "क्रमबद्ध गर्नुहोस्",
  "Sort leaders": "प्रतिनिधि क्रमबद्ध गर्नुहोस्",
  "Default order": "पूर्वनिर्धारित क्रम",
  "Search": "खोज्नुहोस्",
  "Clear filters": "छनोट हटाउनुहोस्",
  "leaders": "प्रतिनिधि",
  "No leaders found": "कुनै प्रतिनिधि भेटिएनन्",
  "Try a different spelling, or clear the search and filters above.": "अर्को हिज्जे प्रयास गर्नुहोस् वा माथिका खोजी र छनोट हटाउनुहोस्।",
  "Leader pages": "प्रतिनिधि सूचीका पृष्ठहरू",
  "Previous": "अघिल्लो",
  "Page": "पृष्ठ",
  "of": "मध्ये",
  "Next": "अर्को",
  "Federal": "सङ्घीय",
  "House of Representatives and National Assembly": "प्रतिनिधिसभा र राष्ट्रिय सभा",
  "Provincial": "प्रदेश",
  "Provincial assembly members": "प्रदेशसभा सदस्य",
  "Local": "स्थानीय",
  "Mayors, deputies, ward chairs and members": "प्रमुख, उपप्रमुख, अध्यक्ष तथा वडा सदस्य",
  "National Assembly": "राष्ट्रिय सभा",
  "House of Representatives": "प्रतिनिधिसभा",
  "Mayors, deputies and chairs": "प्रमुख, उपप्रमुख र अध्यक्ष",
  "Ward chairpersons": "वडाध्यक्ष",
  "Ward members": "वडा सदस्य",
  "Both houses": "दुवै सदन",
  "All seats": "सबै सिट",
  "First-past-the-post": "प्रत्यक्ष निर्वाचन",
  "Proportional": "समानुपातिक",
  "All offices": "सबै पद",
  "Name, A to Z": "नाम (वर्णानुक्रम)",
  "Youngest first": "कम उमेर पहिले",
  "Oldest first": "बढी उमेर पहिले",
  "Most votes": "सबैभन्दा धेरै मत",
  "Party, A to Z": "दलको नामअनुसार",
  "Breadcrumb": "स्थान मार्ग",
  "All leaders": "सबै प्रतिनिधि",
  "Nominated member": "मनोनीत सदस्य",
  "Symbol:": "चुनाव चिह्न:",
  "Won unopposed": "निर्विरोध निर्वाचित",
  "Seat vacant · now MP": "पद रिक्त · हाल सांसद",
  "Former": "पूर्व",
  "Party page": "दलको विवरण",
  "district": "जिल्ला",
  "council page": "पालिका विवरण",
  "This seat is vacant.": "यो पद रिक्त छ।",
  "Result": "नतिजा",
  "Unopposed": "निर्विरोध",
  "Votes won": "प्राप्त मत",
  "n/a": "उपलब्ध छैन",
  "Winning margin": "मतान्तर",
  "Runner-up": "निकटतम प्रतिद्वन्द्वी",
  "None": "कुनै छैन",
  "Council": "पालिका",
  "Qualification": "शैक्षिक योग्यता",
  "About this office": "पदबारे",
  "Open party page": "दलको विवरण खोल्नुहोस्",
  "Represents": "प्रतिनिधित्व",
  "Previously": "यसअघि",
  "Contact": "सम्पर्क",
  "local unit": "स्थानीय तह",
  "Election record": "निर्वाचन अभिलेख",
  "Source:": "स्रोत:",
  "Status": "स्थिति",
  "Seat vacant, holder now in parliament": "पद रिक्त, पदाधिकारी हाल संसद्‌मा",
  "Nominated, no party": "मनोनीत, दल छैन",
  "Symbol used": "प्रयोग भएको चुनाव चिह्न",
  "Nominated": "मनोनीत",
  "Nominated member, no party": "मनोनीत सदस्य, दल छैन",
  "Term ends": "कार्यकालको अन्त्य",
  "Born (BS)": "जन्म (वि.सं.)",
  "Age": "उमेर",
  "Address on nomination": "उम्मेदवारीका बेलाको ठेगाना",
  "Elected in": "निर्वाचित भएको निर्वाचन",
  "Election Commission record": "निर्वाचन आयोगको अभिलेख",
  "Official member record": "आधिकारिक सदस्य अभिलेख",
  "Not published in the commission result feed.": "निर्वाचन आयोगको नतिजामा प्रकाशित छैन।",
  "Not published in the member registry.": "सदस्य अभिलेखमा प्रकाशित छैन।",
  "ECN result portal": "निर्वाचन आयोग नतिजा पोर्टल",
  "Source record": "स्रोत अभिलेख",
  "Parties": "राजनीतिक दल",
  "Parties in office": "निर्वाचित दलहरू",
  "Political parties": "राजनीतिक दलहरू",
  "parties and groupings currently hold elected office in Nepal, from the House of Representatives and the National Assembly down to ward committees. Counts cover every elected leader in the directory, so bigger parties are mostly decided at local level. Open a party to see its members by house, province and office.": "दल तथा समूह नेपालमा प्रतिनिधिसभा र राष्ट्रिय सभादेखि वडा समितिसम्म निर्वाचित पदमा छन्। सूचीमा सबै निर्वाचित प्रतिनिधिको सङ्ख्या समेटिएको हुनाले ठूलो दलको सङ्ख्या मुख्यतः स्थानीय तहबाट तय हुन्छ। सदन, प्रदेश र पदअनुसार सदस्य हेर्न दल खोल्नुहोस्।",
  "elected leaders counted": "गणना गरिएका निर्वाचित प्रतिनिधि",
  "Browse leaders": "प्रतिनिधि हेर्नुहोस्",
  "Search parties by name or symbol": "नाम वा चुनाव चिह्नबाट दल खोज्नुहोस्",
  "Search parties": "दल खोज्नुहोस्",
  "Holds seats in": "प्रतिनिधित्व भएको तह",
  "Filter by tier": "तहअनुसार छान्नुहोस्",
  "Every tier": "सबै तह",
  "Sort parties": "दल क्रमबद्ध गर्नुहोस्",
  "Most leaders": "सबैभन्दा धेरै प्रतिनिधि",
  "Most in the House": "प्रतिनिधिसभामा सबैभन्दा धेरै",
  "Most in the National Assembly": "राष्ट्रिय सभामा सबैभन्दा धेरै",
  "Most provincial leaders": "प्रदेशमा सबैभन्दा धेरै प्रतिनिधि",
  "Most local leaders": "स्थानीय तहमा सबैभन्दा धेरै प्रतिनिधि",
  "parties and groupings": "दल तथा समूह",
  "No parties found": "कुनै दल भेटिएन",
  "Not parties": "गैरदलीय प्रतिनिधिहरू",
  "Independents won their seats without a party ticket, and the two nominated National Assembly members were appointed by the President on the government recommendation. They are listed here so the counts add up.": "स्वतन्त्र उम्मेदवार दलको टिकटबिना निर्वाचित भएका हुन्। राष्ट्रिय सभाका दुई मनोनीत सदस्य सरकारको सिफारिसमा राष्ट्रपतिबाट नियुक्त भएका हुन्। कुल सङ्ख्या पूरा देखाउन उनीहरू पनि सूचीकृत छन्।",
  "House seats": "प्रतिनिधिसभा सिट",
  "provincial assembly members": "प्रदेशसभा सदस्य",
  "Coloured by each province’s largest National Assembly party.": "हरेक प्रदेशमा राष्ट्रिय सभाको सबैभन्दा ठूलो दलअनुसार रङ।",
  "Coloured by each district’s largest provincial party.": "हरेक जिल्लाको सबैभन्दा ठूलो प्रदेश दलअनुसार रङ।",
  "Coloured by each district’s largest local party.": "हरेक जिल्लाको सबैभन्दा ठूलो स्थानीय दलअनुसार रङ।",
  "Coloured by the party leading across all tiers combined.": "सबै तहको कुल सङ्ख्यामा अग्रणी दलअनुसार रङ।",
  "Coloured by the party that won each district’s House seat(s).": "जिल्लामा प्रतिनिधिसभा सिट जितेको दलअनुसार रङ।",
  "elected leaders ·": "निर्वाचित प्रतिनिधि ·",
  "of all leaders": "कुल प्रतिनिधिमध्ये",
  "Party colour": "दलको रङ",
  "Search this party in the directory": "निर्देशिकामा यस दलका प्रतिनिधि खोज्नुहोस्",
  "Where its leaders sit": "प्रतिनिधित्वको तह",
  "of this party": "यस दलमध्ये",
  "By province": "प्रदेशअनुसार",
  "No province is recorded for these leaders.": "यी प्रतिनिधिको प्रदेश उल्लेख गरिएको छैन।",
  "Top offices": "मुख्य पदहरू",
  "No office is recorded for these leaders.": "यी प्रतिनिधिको पद उल्लेख गरिएको छैन।",
  "Election symbols used": "प्रयोग भएका चुनाव चिह्न",
  "The symbol this party contested on, from commission records. Counts show how many of its current office holders were recorded with that symbol; spelling variants across elections stay separate.": "निर्वाचन आयोगको अभिलेखअनुसार दलले प्रयोग गरेको चुनाव चिह्न। हालका कति पदाधिकारी सो चिह्नमा अभिलेखित छन् भन्ने सङ्ख्या देखाइएको छ; फरक निर्वाचनका हिज्जे अलग राखिएका छन्।",
  "Leaders": "प्रतिनिधि",
  "Tier": "तह",
  "All tiers": "सबै तह",
  "See all": "सबै हेर्नुहोस्",
  "in the leadership directory": "नेतृत्व निर्देशिकामा",
  "Biggest parties:": "ठूला दलहरू:",
  "Grouping in office": "पदमा रहेको समूह",
  "Party in office": "निर्वाचित दल",
  "Leaders by party": "दलअनुसार प्रतिनिधि",
  "House": "प्रतिनिधिसभा",
  "Symbol": "चुनाव चिह्न",
  "Other parties": "अन्य दल",
  "Independent": "स्वतन्त्र",
  "Independents": "स्वतन्त्र",
  "hover a party, click for its page": "दल छुनुहोस् र विवरण खोल्न थिच्नुहोस्",
  "click for the party page": "दलको विवरण खोल्नुहोस्",
  "open party page": "दलको विवरण खोल्नुहोस्",
  "Dot map of Nepal coloured by the leading party under the current filter": "हालको छनोटमा अग्रणी दलअनुसार रङ भरिएको नेपालको नक्सा",
  "No party leader counted here under the current filter.": "हालको छनोटमा यहाँ कुनै दलका प्रतिनिधि छैनन्।",
  "Member of Parliament": "प्रतिनिधिसभा सदस्य",
  "Member of Parliament (Proportional)": "प्रतिनिधिसभा सदस्य (समानुपातिक)",
  "Member of Provincial Assembly": "प्रदेशसभा सदस्य",
  "Member of Provincial Assembly (Proportional)": "प्रदेशसभा सदस्य (समानुपातिक)",
  "Member of National Assembly": "राष्ट्रिय सभा सदस्य",
  "National Assembly Member": "राष्ट्रिय सभा सदस्य",
  "Ward Chairperson": "वडाध्यक्ष",
  "Ward Chair": "वडाध्यक्ष",
  "Ward Member": "वडा सदस्य",
  "Female Ward Member": "महिला वडा सदस्य",
  "Dalit Female Ward Member": "दलित महिला वडा सदस्य",
  "Mayor": "नगर प्रमुख",
  "Deputy Mayor": "उपप्रमुख",
  "Chairperson": "अध्यक्ष",
  "Vice Chairperson": "उपाध्यक्ष",
  "Deputy Chairperson": "उपाध्यक्ष",
  "Federal election 2082": "सङ्घीय निर्वाचन २०८२",
  "Provincial election 2079": "प्रदेश निर्वाचन २०७९",
  "Local election 2079": "स्थानीय निर्वाचन २०७९",
  "Local election 2079 BS": "स्थानीय निर्वाचन वि.सं. २०७९",
  "National Assembly (staggered terms)": "राष्ट्रिय सभा (फरक कार्यकाल)",
  "votes": "मत",
  "no contest": "प्रतिस्पर्धा भएन",
  "no record": "अभिलेख छैन",
  "Could not load": "लोड गर्न सकिएन",
  "Loading council record": "पालिकाको अभिलेख लोड हुँदैछ",
  "Loading leaders": "प्रतिनिधिहरू लोड हुँदैछन्",
  "Now a member of parliament": "हाल संसद् सदस्य",
  "Leaders from": "यहाँका प्रतिनिधि:",
  "No elected council record on file for this local unit.": "यस स्थानीय तहको निर्वाचित पालिका अभिलेख उपलब्ध छैन।",
  "wards": "वडा",
  "Ward": "वडा",
  "Runner-up:": "निकटतम प्रतिद्वन्द्वी:",
  "candidates elected": "उम्मेदवार निर्वाचित",
  "Chair seat vacant": "अध्यक्ष पद रिक्त",
  "Members": "सदस्य",
  "Female member": "महिला सदस्य",
  "Dalit female": "दलित महिला सदस्य",
  "Seat vacant": "पद रिक्त",
  "See more": "थप हेर्नुहोस्",
  "Federal 2082 · Provincial/local 2079": "सङ्घीय २०८२ · प्रदेश/स्थानीय २०७९",
  "House seats by party (2082)": "दलअनुसार प्रतिनिधिसभा सिट (२०८२)",
  "Provincial assembly": "प्रदेशसभा",
  "Local leaders": "स्थानीय प्रतिनिधि",
  "View": "हेर्नुहोस्",
  "OFFICIAL PORTRAIT": "आधिकारिक तस्बिर",
  "Close portrait": "तस्बिर बन्द गर्नुहोस्",
  "Press Esc or click outside to close": "बन्द गर्न Esc थिच्नुहोस् वा बाहिर थिच्नुहोस्",
  "N/A": "उपलब्ध छैन",
  "province": "प्रदेश",
  "provinces": "प्रदेश",
  "largest National Assembly party in the province": "प्रदेशको राष्ट्रिय सभामा सबैभन्दा ठूलो दल",
  "Unknown": "अज्ञात"
} satisfies Record<string,string>

export function politicalMessage(en: string, explicitNepali?: string | null): Message {
  if (explicitNepali) return { en, ne: explicitNepali }
  const labels = nepali as Record<string,string>
  const count = en.match(/^(.*) \(([0-9,]+)\)$/)
  if (count && labels[count[1]]) return { en, ne: labels[count[1]] + ' (' + localizeDigits(count[2], 'ne') + ')' }
  if (/^Search .+ leaders by name, (?:party, )?symbol or place$/.test(en)) return { en, ne: 'नाम, दल, चुनाव चिह्न वा स्थानबाट प्रतिनिधि खोज्नुहोस्' }
  if (/^Search .+ leaders$/.test(en)) return { en, ne: 'प्रतिनिधि खोज्नुहोस्' }
  if (/^Search leaders by name, symbol or place$/.test(en)) return { en, ne: 'नाम, चुनाव चिह्न वा स्थानबाट प्रतिनिधि खोज्नुहोस्' }
  return { en, ne: labels[en] ?? labels[en.replace(/\u2019/g, "'")] ?? en }
}
export function politicalDisplay(value: string): Message {
  return { en:value, ne:localizeDigits(politicalMessage(value).ne, 'ne') }
}

export function politicalNumber(value: string | number): Message {
  return { en: String(value), ne: localizeDigits(value, 'ne') }
}
export function politicalPlace(en: string, district?: string | null): Message {
  const ward = en.match(/^(.*) Ward (\d+)$/)
  if (ward && district) {
    const base = palikaNameNe(district, ward[1])
    if (base) return { en, ne: base + ' वडा ' + localizeDigits(ward[2],'ne') }
  }
  const ne = (district ? palikaNameNe(district, en) : undefined) ?? districtNameNe(en) ?? provinceNameNe(en)
  return { en, ne: ne ?? en }
}


/** Localize result metadata while keeping stable sorting and filter URL values. */
export function partyResultSummary(shown: string, total: string, query: string, tierLabel?: string, sortLabel?: string): Message {
  const en = shown + ' of ' + total + ' parties and groupings'
    + (query ? ' matching "' + query + '"' : '')
    + (tierLabel ? ' with ' + tierLabel.toLowerCase() + ' leaders' : '')
    + (sortLabel ? ' · sorted by ' + sortLabel.toLowerCase() : '')
  const ne = (query ? '"' + query + '" सँग मिल्ने ' : '')
    + (tierLabel ? politicalMessage(tierLabel).ne + ' मा प्रतिनिधित्व भएका ' : '')
    + localizeDigits(total, 'ne') + ' मध्ये ' + localizeDigits(shown, 'ne') + ' दल तथा समूह'
    + (sortLabel ? ' · क्रमबद्ध: ' + politicalMessage(sortLabel).ne : '')
  return { en, ne }
}
export function partyMapCount(top: string, total: string, noun: string, percent: number): Message {
  return {
    en: top + ' of ' + total + ' ' + noun + ' (' + percent + '%)',
    ne: localizeDigits(total, 'ne') + ' मध्ये ' + localizeDigits(top, 'ne') + ' ' + politicalMessage(noun).ne
      + ' (' + localizeDigits(percent, 'ne') + '%)',
  }
}

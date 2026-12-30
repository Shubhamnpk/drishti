import { localizeDigits, type Message } from '@/lib/i18n'
import { formatAdDate } from '@/lib/bill-labels'

/** UI copy for this feature only. Raw official records are not translated. */
export const billsMessages = {
  "origin": {
    "en": "origin",
    "ne": "बाट उत्पत्ति"
  },
  "Now": {
    "en": "Now",
    "ne": "हाल"
  },
  "Updated": {
    "en": "Updated",
    "ne": "अद्यावधिक"
  },
  "· reg": {
    "en": "· reg",
    "ne": "· दर्ता"
  },
  "Registered": {
    "en": "Registered",
    "ne": "दर्ता"
  },
  "Journey →": {
    "en": "Journey →",
    "ne": "विधायी यात्रा →"
  },
  "Top bill presenters": {
    "en": "Top bill presenters",
    "ne": "प्रमुख विधेयक प्रस्तुतकर्ता"
  },
  "Clear:": {
    "en": "Clear:",
    "ne": "हटाउनुहोस्:"
  },
  "certified": {
    "en": "certified",
    "ne": "प्रमाणीकरण"
  },
  "in progress": {
    "en": "in progress",
    "ne": "प्रक्रियामा"
  },
  "FEDERAL PARLIAMENT · LEGISLATIVE TRACKER": {
    "en": "FEDERAL PARLIAMENT · LEGISLATIVE TRACKER",
    "ne": "संघीय संसद · विधेयक अनुगमन"
  },
  "Every bill, from registration to certification.": {
    "en": "Every bill, from registration to certification.",
    "ne": "दर्तादेखि प्रमाणीकरणसम्म हरेक विधेयक।"
  },
  "Both houses, with the record behind every stage.": {
    "en": "Both houses, with the record behind every stage.",
    "ne": "दुवै सदनका हरेक चरणको आधिकारिक अभिलेख।"
  },
  "How to find a bill and its official documents": {
    "en": "How to find a bill and its official documents",
    "ne": "विधेयक र आधिकारिक कागजात कसरी खोज्ने"
  },
  "Bills tracked": {
    "en": "Bills tracked",
    "ne": "कुल विधेयक"
  },
  "In progress": {
    "en": "In progress",
    "ne": "प्रक्रियामा"
  },
  "In committee": {
    "en": "In committee",
    "ne": "समितिमा"
  },
  "Certified": {
    "en": "Certified",
    "ne": "प्रमाणीकृत"
  },
  "Completed": {
    "en": "Completed",
    "ne": "सम्पन्न"
  },
  "Latest activity, in progress": {
    "en": "Latest activity, in progress",
    "ne": "प्रक्रियामा रहेका पछिल्ला गतिविधि"
  },
  "No bills in progress right now.": {
    "en": "No bills in progress right now.",
    "ne": "अहिले कुनै विधेयक प्रक्रियामा छैन।"
  },
  "Source ·": {
    "en": "Source ·",
    "ne": "स्रोत ·"
  },
  "Refreshed hourly": {
    "en": "Refreshed hourly",
    "ne": "प्रति घण्टा अद्यावधिक"
  },
  "BILL DIRECTORY": {
    "en": "BILL DIRECTORY",
    "ne": "विधेयक निर्देशिका"
  },
  "of": {
    "en": "of",
    "ne": "मध्ये"
  },
  "bills": {
    "en": "bills",
    "ne": "विधेयक"
  },
  "bill": {
    "en": "bill",
    "ne": "विधेयक"
  },
  "Latest updated": {
    "en": "Latest updated",
    "ne": "पछिल्लो अद्यावधिक"
  },
  "No bills match this filter.": {
    "en": "No bills match this filter.",
    "ne": "यो छनोटसँग कुनै विधेयक मेल खाएन।"
  },
  "Change a filter or try another search term to see more bills.": {
    "en": "Change a filter or try another search term to see more bills.",
    "ne": "अन्य विधेयक हेर्न छनोट परिवर्तन गर्नुहोस् वा अर्को शब्द खोज्नुहोस्।"
  },
  "Bill titles, ministries and presenter names are published in Nepali by the Parliament portal and shown as-is. Registration dates and stage labels are shown in English. Numbers repeat across houses and sessions (each bill&apos;s permanent id is its own record page).": {
    "en": "Bill titles, ministries and presenter names are published in Nepali by the Parliament portal and shown as-is. Registration dates and stage labels are shown in English. Numbers repeat across houses and sessions (each bill's permanent id is its own record page).",
    "ne": "विधेयकका शीर्षक, मन्त्रालय र प्रस्तुतकर्ताका नाम संसद् पोर्टलमा प्रकाशित मूल नेपालीमै देखाइएका छन्। दर्ता मिति र चरणका विवरण उपलब्ध अभिलेखमा आधारित छन्। दुवै सदन र अधिवेशनमा दर्ता नम्बर दोहोरिन सक्छन् (हरेक विधेयकको छुट्टै स्थायी अभिलेख पृष्ठ छ)।"
  },
  "Registration number": {
    "en": "Registration number",
    "ne": "दर्ता नम्बर"
  },
  "Registration not recorded": {
    "en": "Registration not recorded",
    "ne": "दर्ता विवरण अभिलेखमा छैन"
  },
  "Bill presenter rankings": {
    "en": "Bill presenter rankings",
    "ne": "विधेयक प्रस्तुतकर्ताको क्रम"
  },
  "Bill totals": {
    "en": "Bill totals",
    "ne": "विधेयकको कुल संख्या"
  },
  "Most recent activity on bills in progress": {
    "en": "Most recent activity on bills in progress",
    "ne": "प्रक्रियामा रहेका विधेयकका पछिल्ला गतिविधि"
  },
  "Date not recorded": {
    "en": "Date not recorded",
    "ne": "मिति अभिलेखमा छैन"
  },
  "Bill directory": {
    "en": "Bill directory",
    "ne": "विधेयक निर्देशिका"
  },
  "Search bill titles, ministries, presenters, stages or sessions": {
    "en": "Search bill titles, ministries, presenters, stages or sessions",
    "ne": "विधेयक शीर्षक, मन्त्रालय, प्रस्तुतकर्ता, चरण वा अधिवेशन खोज्नुहोस्"
  },
  "Origin house": {
    "en": "Origin house",
    "ne": "उत्पत्ति भएको सदन"
  },
  "Both houses": {
    "en": "Both houses",
    "ne": "दुवै सदन"
  },
  "All categories": {
    "en": "All categories",
    "ne": "सबै वर्ग"
  },
  "Ordinary Bill": {
    "en": "Ordinary Bill",
    "ne": "साधारण विधेयक"
  },
  "Finance Bill": {
    "en": "Finance Bill",
    "ne": "अर्थ विधेयक"
  },
  "Original & amendment": {
    "en": "Original & amendment",
    "ne": "मूल र संशोधन"
  },
  "Original Bill": {
    "en": "Original Bill",
    "ne": "मूल विधेयक"
  },
  "Amendment Bill": {
    "en": "Amendment Bill",
    "ne": "संशोधन विधेयक"
  },
  "Original": {
    "en": "Original",
    "ne": "मूल"
  },
  "Amendment": {
    "en": "Amendment",
    "ne": "संशोधन"
  },
  "Newest registered": {
    "en": "Newest registered",
    "ne": "नयाँ दर्ता पहिले"
  },
  "Oldest registered": {
    "en": "Oldest registered",
    "ne": "पुरानो दर्ता पहिले"
  },
  "Furthest progressed": {
    "en": "Furthest progressed",
    "ne": "बढी अगाडि बढेका"
  },
  "Title A–Z": {
    "en": "Title A–Z",
    "ne": "शीर्षक वर्णानुक्रममा"
  },
  "Filter bills by status and update": {
    "en": "Filter bills by status and update",
    "ne": "अवस्था र अद्यावधिक अनुसार विधेयक छान्नुहोस्"
  },
  "All bills": {
    "en": "All bills",
    "ne": "सबै विधेयक"
  },
  "Show dated legislative updates first; bills without a confirmed update follow": {
    "en": "Show dated legislative updates first; bills without a confirmed update follow",
    "ne": "मिति पुष्टि भएका विधायी गतिविधि पहिले; बाँकी पछि"
  },
  "Organization": {
    "en": "Organization",
    "ne": "संस्था"
  },
  "Category": {
    "en": "Category",
    "ne": "वर्ग"
  },
  "Kind": {
    "en": "Kind",
    "ne": "किसिम"
  },
  "Sort": {
    "en": "Sort",
    "ne": "क्रम"
  },
  "Latest": {
    "en": "Latest",
    "ne": "नवीनतम"
  },
  "NA": {
    "en": "NA",
    "ne": "रा.स."
  },
  "HoR": {
    "en": "HoR",
    "ne": "प्र.स."
  },
  "House of Representatives": {
    "en": "House of Representatives",
    "ne": "प्रतिनिधि सभा"
  },
  "National Assembly": {
    "en": "National Assembly",
    "ne": "राष्ट्रिय सभा"
  },
  "All organizations": {
    "en": "All organizations",
    "ne": "सबै संस्था"
  },
  "Unspecified": {
    "en": "Unspecified",
    "ne": "नखुलाइएको"
  },
  "Date": {
    "en": "Date",
    "ne": "मिति"
  },
  "Federal Parliament": {
    "en": "Federal Parliament",
    "ne": "संघीय संसद"
  },
  "Origin": {
    "en": "Origin",
    "ne": "उत्पत्ति"
  },
  "Type": {
    "en": "Type",
    "ne": "प्रकार"
  },
  "Days in process": {
    "en": "Days in process",
    "ne": "प्रक्रियामा बितेका दिन"
  },
  "Steps on record": {
    "en": "Steps on record",
    "ne": "अभिलेखमा रहेका चरण"
  },
  "Bill document (PDF)": {
    "en": "Bill document (PDF)",
    "ne": "विधेयक कागजात (PDF)"
  },
  "Official record at Parliament": {
    "en": "Official record at Parliament",
    "ne": "संसद्को आधिकारिक अभिलेख"
  },
  "Legislative journey": {
    "en": "Legislative journey",
    "ne": "विधायी यात्रा"
  },
  "How it made its way through Parliament": {
    "en": "How it made its way through Parliament",
    "ne": "संसद्मा अघि बढेको प्रक्रिया"
  },
  "steps are on the official record so far. Select a phase — or its stretch of the channel — to unfold its steps.": {
    "en": "steps are on the official record so far. Select a phase — or its stretch of the channel — to unfold its steps.",
    "ne": "चरण हालसम्म आधिकारिक अभिलेखमा छन्। चरणको विवरण खोल्न खण्ड वा सम्बन्धित पट्टी छान्नुहोस्।"
  },
  "* Some steps still show as upcoming with no date, even where later steps are complete. The portal only dates a step when that proceeding happened under that name — debate held in committee, for instance, can leave the house step blank. The bill has not gone backwards.": {
    "en": "* Some steps still show as upcoming with no date, even where later steps are complete. The portal only dates a step when that proceeding happened under that name — debate held in committee, for instance, can leave the house step blank. The bill has not gone backwards.",
    "ne": "* पछिल्ला चरण पूरा भए पनि केही चरणमा मिति नराखी आगामी देखाइन्छ। पोर्टलले सोही नामको प्रक्रिया भएको अवस्थामा मात्र मिति राख्छ। समिति छलफलले सदनको चरण रिक्त हुन सक्छ। विधेयक पछाडि फर्किएको होइन।"
  },
  "Summary": {
    "en": "Summary",
    "ne": "सारांश"
  },
  "What the bill proposes": {
    "en": "What the bill proposes",
    "ne": "विधेयकले के प्रस्ताव गर्छ"
  },
  "Published by the Federal Parliament portal, in English. The authoritative text is in the PDF documents.": {
    "en": "Published by the Federal Parliament portal, in English. The authoritative text is in the PDF documents.",
    "ne": "संघीय संसद् पोर्टलले अङ्ग्रेजीमा प्रकाशित गरेको विवरण। आधिकारिक पाठ PDF कागजातमा छ।"
  },
  "The record": {
    "en": "The record",
    "ne": "अभिलेख"
  },
  "Registration no.": {
    "en": "Registration no.",
    "ne": "दर्ता नं."
  },
  "Session": {
    "en": "Session",
    "ne": "अधिवेशन"
  },
  "Government Bill ·": {
    "en": "Government Bill ·",
    "ne": "सरकारी विधेयक ·"
  },
  "Bill": {
    "en": "Bill",
    "ne": "विधेयक"
  },
  "Ministry": {
    "en": "Ministry",
    "ne": "मन्त्रालय"
  },
  "Presented by": {
    "en": "Presented by",
    "ne": "प्रस्तुतकर्ता"
  },
  "Documents": {
    "en": "Documents",
    "ne": "कागजात"
  },
  "Recorded from the Federal Parliament digital portal; documents open on Parliament&apos;s own file server. Drishti refreshes this file hourly and never alters the official text.": {
    "en": "Recorded from the Federal Parliament digital portal; documents open on Parliament's own file server. Drishti refreshes this file hourly and never alters the official text.",
    "ne": "संघीय संसद्को डिजिटल पोर्टलबाट लिइएको अभिलेख। कागजात संसद्कै फाइल सर्भरमा खुल्छन्। दृष्टिले हरेक घण्टा अद्यावधिक गर्छ र आधिकारिक पाठ परिवर्तन गर्दैन।"
  },
  "View the original": {
    "en": "View the original",
    "ne": "मूल अभिलेख हेर्नुहोस्"
  },
  "More from the directory": {
    "en": "More from the directory",
    "ne": "निर्देशिकाका थप विधेयक"
  },
  "Full directory": {
    "en": "Full directory",
    "ne": "सम्पूर्ण निर्देशिका"
  },
  "Bill summary": {
    "en": "Bill summary",
    "ne": "विधेयक सारांश"
  },
  "Bill details": {
    "en": "Bill details",
    "ne": "विधेयक विवरण"
  },
  "Related bills": {
    "en": "Related bills",
    "ne": "सम्बन्धित विधेयक"
  },
  "underway": {
    "en": "underway",
    "ne": "प्रक्रियामा"
  },
  "now": {
    "en": "now",
    "ne": "हाल"
  },
  "steps": {
    "en": "steps",
    "ne": "चरण"
  },
  "Underway": {
    "en": "Underway",
    "ne": "प्रक्रियामा"
  },
  "Yet to come": {
    "en": "Yet to come",
    "ne": "आगामी"
  },
  "Journey progress by phase": {
    "en": "Journey progress by phase",
    "ne": "खण्ड अनुसार विधायी प्रगति"
  },
  "Showing steps below.": {
    "en": "Showing steps below.",
    "ne": "चरणहरू तल देखाइएका छन्।"
  },
  "Show steps below.": {
    "en": "Show steps below.",
    "ne": "चरणहरू तल देखाउनुहोस्।"
  },
  "Ministry legislative profile": {
    "en": "Ministry legislative profile",
    "ne": "मन्त्रालयको विधायी विवरण"
  },
  "Includes": {
    "en": "Includes",
    "ne": "समावेश"
  },
  "merged portal spelling": {
    "en": "merged portal spelling",
    "ne": "पोर्टलका फरक हिज्जे एकीकृत"
  },
  "Total bills": {
    "en": "Total bills",
    "ne": "कुल विधेयक"
  },
  "% certified into law": {
    "en": "% certified into law",
    "ne": "% कानूनका रूपमा प्रमाणीकृत"
  },
  "HoR origin:": {
    "en": "HoR origin:",
    "ne": "प्रतिनिधि सभा उत्पत्ति:"
  },
  "NA origin:": {
    "en": "NA origin:",
    "ne": "राष्ट्रिय सभा उत्पत्ति:"
  },
  "Finance:": {
    "en": "Finance:",
    "ne": "अर्थ:"
  },
  "Amendments:": {
    "en": "Amendments:",
    "ne": "संशोधन:"
  },
  "Agency record": {
    "en": "Agency record",
    "ne": "निकायको अभिलेख"
  },
  "Official site": {
    "en": "Official site",
    "ne": "आधिकारिक वेबसाइट"
  },
  "Open in Agencies directory": {
    "en": "Open in Agencies directory",
    "ne": "निकाय निर्देशिकामा खोल्नुहोस्"
  },
  "Bills &amp; laws (": {
    "en": "Bills & laws (",
    "ne": "विधेयक र कानून ("
  },
  "Stage:": {
    "en": "Stage:",
    "ne": "चरण:"
  },
  "View journey →": {
    "en": "View journey →",
    "ne": "विधायी यात्रा हेर्नुहोस् →"
  },
  "Filter directory to this ministry": {
    "en": "Filter directory to this ministry",
    "ne": "यस मन्त्रालयका विधेयक छान्नुहोस्"
  },
  "Close": {
    "en": "Close",
    "ne": "बन्द गर्नुहोस्"
  },
  "Close ministry details": {
    "en": "Close ministry details",
    "ne": "मन्त्रालय विवरण बन्द गर्नुहोस्"
  },
  "No activity date": {
    "en": "No activity date",
    "ne": "गतिविधिको मिति छैन"
  },
  "Filter this ministry's bills...": {
    "en": "Filter this ministry's bills...",
    "ne": "यस मन्त्रालयका विधेयक खोज्नुहोस्..."
  },
  "Filter this ministry's bills": {
    "en": "Filter this ministry's bills",
    "ne": "यस मन्त्रालयका विधेयक छान्नुहोस्"
  },
  "Clear filter": {
    "en": "Clear filter",
    "ne": "छनोट हटाउनुहोस्"
  },
  "No reg.": {
    "en": "No reg.",
    "ne": "दर्ता छैन"
  },
  "Not recorded": {
    "en": "Not recorded",
    "ne": "अभिलेखमा छैन"
  },
  "Update": {
    "en": "Update",
    "ne": "अद्यावधिक"
  },
  "· actual updates first": {
    "en": "· actual updates first",
    "ne": "· पुष्टि भएका अद्यावधिक पहिले"
  },
  "View {org} details and bills": {
    "en": "View {org} details and bills",
    "ne": "{org} का विवरण र विधेयक हेर्नुहोस्"
  },
  "Legislative progress: {done} of {total} stages complete": {
    "en": "Legislative progress: {done} of {total} stages complete",
    "ne": "विधायी प्रगति: {total} मध्ये {done} चरण पूरा"
  },
  "All {count} bills on record": {
    "en": "All {count} bills on record",
    "ne": "अभिलेखमा रहेका सबै {count} विधेयक"
  },
  "All organizations ({count})": {
    "en": "All organizations ({count})",
    "ne": "सबै संस्था ({count})"
  },
  "{count} in progress · {certified} certified": {
    "en": "{count} in progress · {certified} certified",
    "ne": "{count} प्रक्रियामा · {certified} प्रमाणीकृत"
  },
  "{count} of {total} bills": {
    "en": "{count} of {total} bills",
    "ne": "{total} मध्ये {count} विधेयक"
  },
  "{count} of {total} steps": {
    "en": "{count} of {total} steps",
    "ne": "{total} मध्ये {count} चरण"
  }
,
  "Bill Distribution": {
    "en": "Bill Distribution",
    "ne": "विधेयक वितरण"
  },
  "Discussion": {
    "en": "Discussion",
    "ne": "छलफल"
  },
  "Committee Discussion": {
    "en": "Committee Discussion",
    "ne": "समिति छलफल"
  },
  "Registration": {
    "en": "Registration",
    "ne": "दर्ता"
  },
  "Certification": {
    "en": "Certification",
    "ne": "प्रमाणीकरण"
  },
  "Authentication": {
    "en": "Authentication",
    "ne": "प्रमाणीकरण"
  },
  "Bill Registration": {
    "en": "Bill Registration",
    "ne": "विधेयक दर्ता"
  },
  "Bill Presentation": {
    "en": "Bill Presentation",
    "ne": "विधेयक प्रस्तुति"
  },
  "Consideration": {
    "en": "Consideration",
    "ne": "विचार"
  },
  "General Discussion": {
    "en": "General Discussion",
    "ne": "सामान्य छलफल"
  },
  "Committee Stage": {
    "en": "Committee Stage",
    "ne": "समिति चरण"
  },
  "Passed": {
    "en": "Passed",
    "ne": "पारित"
  },
  "Passed by the House": {
    "en": "Passed by the House",
    "ne": "सदनबाट पारित"
  },
  "Latest activity": {
    "en": "Latest activity",
    "ne": "पछिल्लो गतिविधि"
  },
  "Reg.": {
    "en": "Reg.",
    "ne": "दर्ता"
  },
  "Document": {
    "en": "Document",
    "ne": "कागजात"
  }
} as const satisfies Record<string, Message>

/** Known display labels are localized; unknown official values are retained. */
export function billsMessage(label: string): Message {
  return (billsMessages as Record<string, Message>)[label] ?? { en: label, ne: label }
}

/** Gregorian registration dates: retain the exact day without timezone shifting. */
export function billDateMessage(iso: string | null): Message {
  const en = formatAdDate(iso)
  if (!iso) return billsMessages['Not recorded']
  const match=iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const valid = match && Number(match[2]) >= 1 && Number(match[2]) <= 12 && Number(match[3]) >= 1 && Number(match[3]) <= 31
  return { en, ne: valid ? localizeDigits(match[3] + '/' + match[2] + '/' + match[1], 'ne') : iso }
}

export function billAgeMessage(age: string): Message {
  if (age === 'Registered today') return {en:age, ne:'आज दर्ता भएको'}
  const days = age.match(/Registered (\d+) day(?:s)? ago/)
  return {en:age, ne:days ? localizeDigits(days[1], 'ne') + ' दिनअघि दर्ता' : age}
}

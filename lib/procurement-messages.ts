import { formatLocaleDate, formatLocaleNumber, type Message } from '@/lib/i18n'
import { formatNepalDate } from '@/lib/time'

/** UI copy for this feature only. Raw official records are not translated. */
export const procurementMessages = {
  "PUBLIC PROCUREMENT / NEPAL": {
    "en": "PUBLIC PROCUREMENT / NEPAL",
    "ne": "सार्वजनिक खरिद / नेपाल"
  },
  "Government tenders": {
    "en": "Government tenders",
    "ne": "सरकारी बोलपत्र"
  },
  "Explore current notices from the PPMO e-GP portal, follow deadlines and amendments, and inspect tender documents and schedules.": {
    "en": "Explore current notices from the PPMO e-GP portal, follow deadlines and amendments, and inspect tender documents and schedules.",
    "ne": "PPMO को e-GP पोर्टलका हालका सूचना हेर्नुहोस्, समयसीमा र संशोधन पछ्याउनुहोस्, बोलपत्रका कागजात तथा तालिका हेर्नुहोस्।"
  },
  "Open official e-GP": {
    "en": "Open official e-GP",
    "ne": "आधिकारिक e-GP खोल्नुहोस्"
  },
  "Live e-GP overview": {
    "en": "Live e-GP overview",
    "ne": "प्रत्यक्ष e-GP को सारांश"
  },
  "Notices in portal": {
    "en": "Notices in portal",
    "ne": "पोर्टलका सूचनाहरू"
  },
  "All statuses": {
    "en": "All statuses",
    "ne": "सबै अवस्था"
  },
  "Open notices": {
    "en": "Open notices",
    "ne": "खुला सूचना"
  },
  "Accepting bids": {
    "en": "Accepting bids",
    "ne": "बोलपत्र स्वीकार हुँदै"
  },
  "Published opportunities": {
    "en": "Published opportunities",
    "ne": "प्रकाशित अवसर"
  },
  "Procurement network": {
    "en": "Procurement network",
    "ne": "खरिद सञ्जाल"
  },
  "The live e-GP feed is temporarily unavailable.": {
    "en": "The live e-GP feed is temporarily unavailable.",
    "ne": "प्रत्यक्ष e-GP विवरण हाल अस्थायी रूपमा अनुपलब्ध छ।"
  },
  "The historical archive below remains available when its source can be reached.": {
    "en": "The historical archive below remains available when its source can be reached.",
    "ne": "स्रोत उपलब्ध हुँदा तलको ऐतिहासिक अभिलेख हेर्न सकिन्छ।"
  },
  "CURRENT E-GP NOTICES": {
    "en": "CURRENT E-GP NOTICES",
    "ne": "हालका e-GP सूचना"
  },
  "Search live tenders": {
    "en": "Search live tenders",
    "ne": "हालका बोलपत्र खोज्नुहोस्"
  },
  "Official e-GP portal": {
    "en": "Official e-GP portal",
    "ne": "आधिकारिक e-GP पोर्टल"
  },
  "Historical OCDS archive (2016-2018)": {
    "en": "Historical OCDS archive (2016-2018)",
    "ne": "ऐतिहासिक OCDS अभिलेख (२०१६–२०१८)"
  },
  "processes": {
    "en": "processes",
    "ne": "प्रक्रिया"
  },
  "This Open Contracting Partnership dataset is a historical snapshot and is not updated with current tenders. Its dates and totals are kept separate from the live e-GP feed.": {
    "en": "This Open Contracting Partnership dataset is a historical snapshot and is not updated with current tenders. Its dates and totals are kept separate from the live e-GP feed.",
    "ne": "यो Open Contracting Partnership तथ्याङ्क ऐतिहासिक अभिलेख हो र हालका बोलपत्रले अद्यावधिक गर्दैन। यसका मिति र कुल सङ्ख्या प्रत्यक्ष e-GP विवरणबाट छुट्टै राखिएका छन्।"
  },
  "ARCHIVED PROCESSES BY YEAR": {
    "en": "ARCHIVED PROCESSES BY YEAR",
    "ne": "वर्ष अनुसार अभिलेखित प्रक्रिया"
  },
  "MOST ACTIVE BUYERS IN ARCHIVE": {
    "en": "MOST ACTIVE BUYERS IN ARCHIVE",
    "ne": "अभिलेखका सबैभन्दा सक्रिय खरिदकर्ता"
  },
  "Open historical source": {
    "en": "Open historical source",
    "ne": "ऐतिहासिक स्रोत खोल्नुहोस्"
  },
  "The historical archive could not be reached.": {
    "en": "The historical archive could not be reached.",
    "ne": "ऐतिहासिक अभिलेखमा पहुँच हुन सकेन।"
  },
  "Sources: PPMO e-GP and Open Contracting Partnership": {
    "en": "Sources: PPMO e-GP and Open Contracting Partnership",
    "ne": "स्रोत: PPMO e-GP र Open Contracting Partnership"
  },
  "Live listing and dates from the official portal; archived OCDS releases cover 2016-2018. Currency values are shown only when the source provides them.": {
    "en": "Live listing and dates from the official portal; archived OCDS releases cover 2016-2018. Currency values are shown only when the source provides them.",
    "ne": "हालका सूची र मिति आधिकारिक पोर्टलबाट लिइएका हुन्; ऐतिहासिक OCDS प्रकाशनमा २०१६–२०१८ समेटिएका छन्। स्रोतमा उल्लेख भए मात्र रकम देखाइन्छ।"
  },
  "All sources": {
    "en": "All sources",
    "ne": "सबै स्रोत"
  },
  "Live source data is cached for up to 30 minutes. Deadlines display in Nepal time (NPT). Amounts are not included in the live listing endpoint.": {
    "en": "Live source data is cached for up to 30 minutes. Deadlines display in Nepal time (NPT). Amounts are not included in the live listing endpoint.",
    "ne": "प्रत्यक्ष स्रोतको सूचना बढीमा ३० मिनेटसम्म भण्डारण गरिन्छ। समयसीमा नेपाल समय (NPT) मा देखाइन्छ। प्रत्यक्ष सूचीमा रकम समावेश छैन।"
  },
  "TOP PROCURING AGENCIES · CLICK TO FILTER OR VISIT PROFILE": {
    "en": "TOP PROCURING AGENCIES · CLICK TO FILTER OR VISIT PROFILE",
    "ne": "प्रमुख खरिद निकाय · छान्न वा विवरण हेर्न थिच्नुहोस्"
  },
  "Clear agency filter": {
    "en": "Clear agency filter",
    "ne": "निकाय छनोट हटाउनुहोस्"
  },
  "notices": {
    "en": "notices",
    "ne": "सूचना"
  },
  "notice": {
    "en": "notice",
    "ne": "सूचना"
  },
  "Profile": {
    "en": "Profile",
    "ne": "विवरण"
  },
  "All categories": {
    "en": "All categories",
    "ne": "सबै वर्ग"
  },
  "Works (": {
    "en": "Works (",
    "ne": "निर्माण कार्य ("
  },
  "Goods (": {
    "en": "Goods (",
    "ne": "मालसामान ("
  },
  "Consultancy (": {
    "en": "Consultancy (",
    "ne": "परामर्श सेवा ("
  },
  "Others (": {
    "en": "Others (",
    "ne": "अन्य ("
  },
  "Any deadline": {
    "en": "Any deadline",
    "ne": "सबै समयसीमा"
  },
  "Within 7 days (": {
    "en": "Within 7 days (",
    "ne": "७ दिनभित्र ("
  },
  "Within 30 days (": {
    "en": "Within 30 days (",
    "ne": "३० दिनभित्र ("
  },
  "Newest first": {
    "en": "Newest first",
    "ne": "नयाँ पहिले"
  },
  "Deadline soonest": {
    "en": "Deadline soonest",
    "ne": "छिटो समयसीमा पहिले"
  },
  "Title A-Z": {
    "en": "Title A-Z",
    "ne": "शीर्षक वर्णानुक्रममा"
  },
  "Publishing office:": {
    "en": "Publishing office:",
    "ne": "प्रकाशन गर्ने कार्यालय:"
  },
  "Clear filters": {
    "en": "Clear filters",
    "ne": "छनोट हटाउनुहोस्"
  },
  "Showing": {
    "en": "Showing",
    "ne": "देखाइँदै"
  },
  "of": {
    "en": "of",
    "ne": "मध्ये"
  },
  "matches ·": {
    "en": "matches ·",
    "ne": "मिल्ने नतिजा ·"
  },
  "Last refreshed:": {
    "en": "Last refreshed:",
    "ne": "पछिल्लो अद्यावधिक:"
  },
  "No live notices match your current filters.": {
    "en": "No live notices match your current filters.",
    "ne": "हालका छनोटसँग कुनै प्रत्यक्ष सूचना मेल खाएन।"
  },
  "Try clearing filters or using a broader keyword.": {
    "en": "Try clearing filters or using a broader keyword.",
    "ne": "छनोट हटाउनुहोस् वा सामान्य खोज शब्द प्रयोग गर्नुहोस्।"
  },
  "Reset filters": {
    "en": "Reset filters",
    "ne": "छनोट पुनः मिलाउनुहोस्"
  },
  "Ref": {
    "en": "Ref",
    "ne": "सन्दर्भ"
  },
  "Show more (": {
    "en": "Show more (",
    "ne": "थप हेर्नुहोस् ("
  },
  "remaining)": {
    "en": "remaining)",
    "ne": "बाँकी)"
  },
  "Loading the full tender record...": {
    "en": "Loading the full tender record...",
    "ne": "बोलपत्रको पूर्ण अभिलेख लोड हुँदैछ..."
  },
  "E-GP RECORD": {
    "en": "E-GP RECORD",
    "ne": "E-GP अभिलेख"
  },
  "Tender details unavailable": {
    "en": "Tender details unavailable",
    "ne": "बोलपत्र विवरण अनुपलब्ध"
  },
  "The detail service did not return a record. You can still open the official e-GP page.": {
    "en": "The detail service did not return a record. You can still open the official e-GP page.",
    "ne": "विवरण सेवाबाट अभिलेख प्राप्त भएन। आधिकारिक e-GP पृष्ठ खोल्न सक्नुहुन्छ।"
  },
  "Open official record": {
    "en": "Open official record",
    "ne": "आधिकारिक अभिलेख खोल्नुहोस्"
  },
  "LIVE E-GP TENDER RECORD": {
    "en": "LIVE E-GP TENDER RECORD",
    "ne": "प्रत्यक्ष E-GP बोलपत्र अभिलेख"
  },
  "Open official e-GP record": {
    "en": "Open official e-GP record",
    "ne": "आधिकारिक e-GP अभिलेख खोल्नुहोस्"
  },
  "Tender information": {
    "en": "Tender information",
    "ne": "बोलपत्र जानकारी"
  },
  "Description": {
    "en": "Description",
    "ne": "विवरण"
  },
  "Price schedule / bill of quantities": {
    "en": "Price schedule / bill of quantities",
    "ne": "मूल्य तालिका / परिमाण सूची"
  },
  "Amendments (": {
    "en": "Amendments (",
    "ne": "संशोधन ("
  },
  "Cancellation notice": {
    "en": "Cancellation notice",
    "ne": "रद्द सूचना"
  },
  "Documents (": {
    "en": "Documents (",
    "ne": "कागजात ("
  },
  "No public documents were listed in the detail record.": {
    "en": "No public documents were listed in the detail record.",
    "ne": "विवरण अभिलेखमा सार्वजनिक कागजात सूचीबद्ध छैनन्।"
  },
  "Official e-GP data. Dates are displayed in Nepal time (NPT); the e-GP record is authoritative.": {
    "en": "Official e-GP data. Dates are displayed in Nepal time (NPT); the e-GP record is authoritative.",
    "ne": "आधिकारिक e-GP तथ्याङ्क। मिति नेपाल समय (NPT) मा देखाइन्छ; e-GP अभिलेख नै आधिकारिक हो।"
  },
  "Reason:": {
    "en": "Reason:",
    "ne": "कारण:"
  },
  "File link not provided by the e-GP source": {
    "en": "File link not provided by the e-GP source",
    "ne": "e-GP स्रोतमा फाइल लिङ्क दिइएको छैन"
  },
  "Search and filter live notices": {
    "en": "Search and filter live notices",
    "ne": "हालका सूचना खोज्नुहोस् र छान्नुहोस्"
  },
  "Search live procurement notices": {
    "en": "Search live procurement notices",
    "ne": "हालका खरिद सूचना खोज्नुहोस्"
  },
  "Search work, office, location, or reference": {
    "en": "Search work, office, location, or reference",
    "ne": "काम, कार्यालय, स्थान वा सन्दर्भ खोज्नुहोस्"
  },
  "Clear search": {
    "en": "Clear search",
    "ne": "खोज हटाउनुहोस्"
  },
  "Filter notices by category": {
    "en": "Filter notices by category",
    "ne": "वर्ग अनुसार सूचना छान्नुहोस्"
  },
  "Filter notices by deadline": {
    "en": "Filter notices by deadline",
    "ne": "समयसीमा अनुसार सूचना छान्नुहोस्"
  },
  "Filter notices by status": {
    "en": "Filter notices by status",
    "ne": "अवस्था अनुसार सूचना छान्नुहोस्"
  },
  "Sort live procurement notices": {
    "en": "Sort live procurement notices",
    "ne": "हालका खरिद सूचनाको क्रम मिलाउनुहोस्"
  },
  "Filters applied": {
    "en": "Filters applied",
    "ne": "छनोट लागू गरिएको छ"
  },
  "Refresh procurement data": {
    "en": "Refresh procurement data",
    "ne": "खरिद सूचना अद्यावधिक गर्नुहोस्"
  },
  "Close tender details": {
    "en": "Close tender details",
    "ne": "बोलपत्र विवरण बन्द गर्नुहोस्"
  },
  "Procuring entity": {
    "en": "Procuring entity",
    "ne": "खरिद गर्ने निकाय"
  },
  "Entity address": {
    "en": "Entity address",
    "ne": "निकायको ठेगाना"
  },
  "Reference number": {
    "en": "Reference number",
    "ne": "सन्दर्भ नम्बर"
  },
  "Procurement method": {
    "en": "Procurement method",
    "ne": "खरिद विधि"
  },
  "Contract type": {
    "en": "Contract type",
    "ne": "सम्झौता प्रकार"
  },
  "Fiscal year": {
    "en": "Fiscal year",
    "ne": "आर्थिक वर्ष"
  },
  "Project type": {
    "en": "Project type",
    "ne": "आयोजनाको प्रकार"
  },
  "Submission format": {
    "en": "Submission format",
    "ne": "पेस गर्ने ढाँचा"
  },
  "Current status": {
    "en": "Current status",
    "ne": "हालको अवस्था"
  },
  "Opening stage": {
    "en": "Opening stage",
    "ne": "खोल्ने चरण"
  },
  "Pre-bid meeting": {
    "en": "Pre-bid meeting",
    "ne": "पूर्व-बोलपत्र बैठक"
  },
  "Bid submission deadline": {
    "en": "Bid submission deadline",
    "ne": "बोलपत्र पेस गर्ने अन्तिम मिति"
  },
  "Bid opening": {
    "en": "Bid opening",
    "ne": "बोलपत्र खोल्ने"
  },
  "Financial opening": {
    "en": "Financial opening",
    "ne": "आर्थिक प्रस्ताव खोल्ने"
  },
  "Procurement document": {
    "en": "Procurement document",
    "ne": "खरिद कागजात"
  },
  "UPCOMING DEADLINES AND OPENINGS": {
    "en": "UPCOMING DEADLINES AND OPENINGS",
    "ne": "आगामी समयसीमा र बोलपत्र खोल्ने मिति"
  },
  "No upcoming dates were returned by e-GP.": {
    "en": "No upcoming dates were returned by e-GP.",
    "ne": "e-GP बाट आगामी मिति प्राप्त भएनन्।"
  },
  "RECENT ADDENDA AND NOTICES": {
    "en": "RECENT ADDENDA AND NOTICES",
    "ne": "पछिल्ला थप विवरण र सूचना"
  },
  "No recent notices were returned by e-GP.": {
    "en": "No recent notices were returned by e-GP.",
    "ne": "e-GP बाट पछिल्ला सूचना प्राप्त भएनन्।"
  },
  "LIVE E-GP · PUBLISHER RANKING": {
    "en": "LIVE E-GP · PUBLISHER RANKING",
    "ne": "प्रत्यक्ष e-GP · प्रकाशक क्रम"
  },
  "Top tender publishers": {
    "en": "Top tender publishers",
    "ne": "प्रमुख बोलपत्र प्रकाशक"
  },
  "Ranked across": {
    "en": "Ranked across",
    "ne": "क्रममा समावेश"
  },
  "the fetched": {
    "en": "the fetched",
    "ne": "प्राप्त"
  },
  "notices returned by the e-GP register.": {
    "en": "notices returned by the e-GP register.",
    "ne": "e-GP अभिलेखबाट प्राप्त सूचना।"
  },
  "Publisher rankings will appear when live e-GP notices are available.": {
    "en": "Publisher rankings will appear when live e-GP notices are available.",
    "ne": "प्रत्यक्ष e-GP सूचना उपलब्ध हुँदा प्रकाशक क्रम देखाइनेछ।"
  },
  "offices with notices": {
    "en": "offices with notices",
    "ne": "सूचना जारी गर्ने कार्यालय"
  },
  "Portal total:": {
    "en": "Portal total:",
    "ne": "पोर्टलको कुल:"
  },
  "Clear": {
    "en": "Clear",
    "ne": "हटाउनुहोस्"
  },
  "shown": {
    "en": "shown",
    "ne": "देखाइएका"
  },
  "No tenders match this search.": {
    "en": "No tenders match this search.",
    "ne": "खोजसँग कुनै बोलपत्र मेल खाएन।"
  },
  "Try a road office, work type, or shorter keyword.": {
    "en": "Try a road office, work type, or shorter keyword.",
    "ne": "सडक कार्यालय, कामको प्रकार वा छोटो खोज शब्द प्रयोग गर्नुहोस्।"
  },
  "Estimate": {
    "en": "Estimate",
    "ne": "अनुमानित रकम"
  },
  "Bid window": {
    "en": "Bid window",
    "ne": "बोलपत्र अवधि"
  },
  "Status": {
    "en": "Status",
    "ne": "अवस्था"
  },
  "Search tenders": {
    "en": "Search tenders",
    "ne": "बोलपत्र खोज्नुहोस्"
  },
  "Search by work, office, or OCID.": {
    "en": "Search by work, office, or OCID.",
    "ne": "काम, कार्यालय वा OCID खोज्नुहोस्।"
  },
  "Not disclosed": {
    "en": "Not disclosed",
    "ne": "खुलाइएको छैन"
  },
  "Category": {
    "en": "Category",
    "ne": "वर्ग"
  },
  "Deadline": {
    "en": "Deadline",
    "ne": "समयसीमा"
  },
  "Sort": {
    "en": "Sort",
    "ne": "क्रम"
  },
  "Refreshing": {
    "en": "Refreshing",
    "ne": "अद्यावधिक हुँदै"
  },
  "Refresh": {
    "en": "Refresh",
    "ne": "अद्यावधिक"
  },
  "Works": {
    "en": "Works",
    "ne": "निर्माण कार्य"
  },
  "Goods": {
    "en": "Goods",
    "ne": "मालसामान"
  },
  "Consultancy": {
    "en": "Consultancy",
    "ne": "परामर्श सेवा"
  },
  "Others": {
    "en": "Others",
    "ne": "अन्य"
  },
  "Cancelled": {
    "en": "Cancelled",
    "ne": "रद्द"
  },
  "Published": {
    "en": "Published",
    "ne": "प्रकाशित"
  },
  "Open": {
    "en": "Open",
    "ne": "खुला"
  },
  "Closed": {
    "en": "Closed",
    "ne": "बन्द"
  },
  "Completed": {
    "en": "Completed",
    "ne": "सम्पन्न"
  },
  "No deadline": {
    "en": "No deadline",
    "ne": "समयसीमा छैन"
  },
  "Expired": {
    "en": "Expired",
    "ne": "समयसीमा सकिएको"
  },
  "All procurement": {
    "en": "All procurement",
    "ne": "सबै खरिद सूचना"
  },
  "Agencies": {
    "en": "Agencies",
    "ne": "निकाय"
  },
  "Verified e-GP Procuring Entity": {
    "en": "Verified e-GP Procuring Entity",
    "ne": "प्रमाणित e-GP खरिद निकाय"
  },
  "Procuring Volume Nationwide": {
    "en": "Procuring Volume Nationwide",
    "ne": "देशव्यापी खरिद परिमाण"
  },
  "active": {
    "en": "active",
    "ne": "सक्रिय"
  },
  "Official e-GP Portal": {
    "en": "Official e-GP Portal",
    "ne": "आधिकारिक e-GP पोर्टल"
  },
  "Active tenders": {
    "en": "Active tenders",
    "ne": "सक्रिय बोलपत्र"
  },
  "Open on e-GP": {
    "en": "Open on e-GP",
    "ne": "e-GP मा खोल्नुहोस्"
  },
  "Civil works share": {
    "en": "Civil works share",
    "ne": "निर्माण कार्यको हिस्सा"
  },
  "works notices": {
    "en": "works notices",
    "ne": "निर्माण कार्य सूचना"
  },
  "Urgent deadlines": {
    "en": "Urgent deadlines",
    "ne": "नजिकिँदो समयसीमा"
  },
  "Closing in &lt;7 days": {
    "en": "Closing in <7 days",
    "ne": "७ दिनभन्दा कममा बन्द हुने"
  },
  "Lead procedure": {
    "en": "Lead procedure",
    "ne": "प्रमुख प्रक्रिया"
  },
  "Imminent Bid Submissions": {
    "en": "Imminent Bid Submissions",
    "ne": "नजिकिँदै गरेका बोलपत्र पेस गर्ने मिति"
  },
  "Closing soonest": {
    "en": "Closing soonest",
    "ne": "छिटो बन्द हुने"
  },
  "Ref:": {
    "en": "Ref:",
    "ne": "सन्दर्भ:"
  },
  "days left": {
    "en": "days left",
    "ne": "दिन बाँकी"
  },
  "TENDER DIRECTORY": {
    "en": "TENDER DIRECTORY",
    "ne": "बोलपत्र निर्देशिका"
  },
  "All notices by": {
    "en": "All notices by",
    "ne": "सबै सूचना"
  },
  "total loaded": {
    "en": "total loaded",
    "ne": "कुल लोड भएका"
  },
  "Historical OCDS records (": {
    "en": "Historical OCDS records (",
    "ne": "ऐतिहासिक OCDS अभिलेख ("
  },
  "Archived 2016-2018": {
    "en": "Archived 2016-2018",
    "ne": "अभिलेखित २०१६–२०१८"
  },
  "Archived procurement records matched from the Open Contracting Partnership dataset.": {
    "en": "Archived procurement records matched from the Open Contracting Partnership dataset.",
    "ne": "Open Contracting Partnership तथ्याङ्कमा मेल खाने ऐतिहासिक खरिद अभिलेख।"
  },
  "· Buyer:": {
    "en": "· Buyer:",
    "ne": "· खरिदकर्ता:"
  },
  "Procuring Entity Profile": {
    "en": "Procuring Entity Profile",
    "ne": "खरिद निकायको विवरण"
  },
  "Official Name": {
    "en": "Official Name",
    "ne": "आधिकारिक नाम"
  },
  "Portal Status": {
    "en": "Portal Status",
    "ne": "पोर्टल अवस्था"
  },
  "Active Publisher on e-GP": {
    "en": "Active Publisher on e-GP",
    "ne": "e-GP मा सक्रिय प्रकाशक"
  },
  "Oversight Authority": {
    "en": "Oversight Authority",
    "ne": "नियमन गर्ने निकाय"
  },
  "Public Procurement Monitoring Office (PPMO)": {
    "en": "Public Procurement Monitoring Office (PPMO)",
    "ne": "सार्वजनिक खरिद अनुगमन कार्यालय (PPMO)"
  },
  "Official Portal Source": {
    "en": "Official Portal Source",
    "ne": "आधिकारिक पोर्टल स्रोत"
  },
  "Open bolpatra.gov.np": {
    "en": "Open bolpatra.gov.np",
    "ne": "bolpatra.gov.np खोल्नुहोस्"
  },
  "Procurement Portfolio Mix": {
    "en": "Procurement Portfolio Mix",
    "ne": "खरिदका वर्ग"
  },
  "Operational Locations": {
    "en": "Operational Locations",
    "ne": "कार्यस्थल"
  },
  "Procurement Methods": {
    "en": "Procurement Methods",
    "ne": "खरिद विधिहरू"
  },
  "Legal Framework": {
    "en": "Legal Framework",
    "ne": "कानुनी संरचना"
  },
  "All notices published under the Public Procurement Act, 2063 (2007) and Public Procurement Rules, 2064. Bid submission and tender document access remain strictly with the official PPMO portal.": {
    "en": "All notices published under the Public Procurement Act, 2063 (2007) and Public Procurement Rules, 2064. Bid submission and tender document access remain strictly with the official PPMO portal.",
    "ne": "सबै सूचना सार्वजनिक खरिद ऐन, २०६३ (२००७) र सार्वजनिक खरिद नियमावली, २०६४ अन्तर्गत प्रकाशित छन्। बोलपत्र पेस र कागजात पहुँच आधिकारिक PPMO पोर्टलबाट मात्र हुन्छ।"
  },
  "Back to all procurement notices": {
    "en": "Back to all procurement notices",
    "ne": "सबै खरिद सूचनामा फर्कनुहोस्"
  },
  "Official sources": {
    "en": "Official sources",
    "ne": "आधिकारिक स्रोतहरू"
  },
  "Location unlisted": {
    "en": "Location unlisted",
    "ne": "स्थान खुलाइएको छैन"
  },
  "Untitled contract": {
    "en": "Untitled contract",
    "ne": "शीर्षक नभएको सम्झौता"
  },
  "{goods} goods / {works} works": {
    "en": "{goods} goods / {works} works",
    "ne": "{goods} मालसामान / {works} निर्माण कार्य"
  },
  "{count} approved bidders": {
    "en": "{count} approved bidders",
    "ne": "{count} स्वीकृत बोलपत्रदाता"
  },
  "{count} processes": {
    "en": "{count} processes",
    "ne": "{count} प्रक्रिया"
  },
  "{shown} of {total} shown": {
    "en": "{shown} of {total} shown",
    "ne": "{total} मध्ये {shown} देखाइएका"
  },
  "Show more ({count} remaining)": {
    "en": "Show more ({count} remaining)",
    "ne": "थप हेर्नुहोस् ({count} बाँकी)"
  },
  "Showing {shown} of {total} matches": {
    "en": "Showing {shown} of {total} matches",
    "ne": "{total} मिल्ने नतिजामध्ये {shown} देखाइँदै"
  },
  "all {count} e-GP notices loaded": {
    "en": "all {count} e-GP notices loaded",
    "ne": "सबै {count} e-GP सूचना लोड भएका"
  },
  "{shown} of {total} e-GP notices loaded": {
    "en": "{shown} of {total} e-GP notices loaded",
    "ne": "{total} मध्ये {shown} e-GP सूचना लोड भएका"
  },
  "Open tender details: {title}": {
    "en": "Open tender details: {title}",
    "ne": "बोलपत्र विवरण खोल्नुहोस्: {title}"
  },
  "{count}d - Urgent": {
    "en": "{count}d - Urgent",
    "ne": "{count} दिन – अत्यावश्यक"
  },
  "{count}d": {
    "en": "{count}d",
    "ne": "{count} दिन"
  }
,
  "Date not listed": {
    "en": "Date not listed",
    "ne": "मिति उल्लेख छैन"
  },
  "Item": {
    "en": "Item",
    "ne": "वस्तु"
  },
  "Quantity": {
    "en": "Quantity",
    "ne": "परिमाण"
  },
  "Unit": {
    "en": "Unit",
    "ne": "एकाइ"
  },
  "Rate": {
    "en": "Rate",
    "ne": "दर"
  },
  "Schedule": {
    "en": "Schedule",
    "ne": "तालिका"
  },
  "Amendment": {
    "en": "Amendment",
    "ne": "संशोधन"
  },
  "Awarded": {
    "en": "Awarded",
    "ne": "ठेक्का प्रदान गरिएको"
  },
  "Withdrawn": {
    "en": "Withdrawn",
    "ne": "फिर्ता लिइएको"
  },
  "Canceled": {
    "en": "Canceled",
    "ne": "रद्द"
  },
  "{count} notices": {
    "en": "{count} notices",
    "ne": "{count} सूचना"
  },
  "{count} offices with notices": {
    "en": "{count} offices with notices",
    "ne": "सूचना जारी गर्ने {count} कार्यालय"
  }
,
  "Unsuccessful": {
    "en": "Unsuccessful",
    "ne": "असफल"
  },
  "Ranked across {count} notices returned by the e-GP register.": {
    "en": "Ranked across {count} notices returned by the e-GP register.",
    "ne": "e-GP अभिलेखका सबै {count} सूचनाका आधारमा क्रम।"
  },
  "Ranked across the fetched {count} notices returned by the e-GP register.": {
    "en": "Ranked across the fetched {count} notices returned by the e-GP register.",
    "ne": "e-GP अभिलेखबाट प्राप्त {count} सूचनाका आधारमा क्रम।"
  },
  "{count} active notices": {
    "en": "{count} active notices",
    "ne": "{count} सक्रिय सूचना"
  },
  "{count} active notice": {
    "en": "{count} active notice",
    "ne": "{count} सक्रिय सूचना"
  }
} as const satisfies Record<string, Message>

/** Known display labels are localized; unknown official values are retained. */
export function procurementMessage(label: string): Message {
  return (procurementMessages as Record<string, Message>)[label] ?? { en: label, ne: label }
}

export function procurementNumberMessage(value:number):Message {
  return {en:value.toLocaleString(),ne:formatLocaleNumber(value,'ne')}
}
export function procurementDateMessage(value:string|null|undefined):Message {
  const en=formatNepalDate(value)
  if (!value) return procurementMessages['Date not listed']
  const date=new Date(value)
  if (!Number.isFinite(date.getTime())) return procurementMessages['Date not listed']
  return {en,ne:formatLocaleDate(date,'ne',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}
}
export function procurementStatusMessage(value:string):Message {
  const display=value.toLowerCase().replace(/\b\w/g,char=>char.toUpperCase())
  return procurementMessage(display)
}

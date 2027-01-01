import type { Message } from '../i18n'

export type CompanyDescription = Message & { detail: Message; sources: { label: string; url: string }[] }

export const companyDescriptions: Record<string, CompanyDescription> = {
  "Nepal Electricity Authority": {
    "en": "Nepal’s public electricity utility, responsible for generation, transmission and distribution.",
    "ne": "विद्युत् उत्पादन, प्रसारण र वितरण गर्ने नेपालको सार्वजनिक विद्युत् संस्था।",
    "detail": {
      "en": "Established in August 1985 under the Nepal Electricity Authority Act, it integrated the former government electricity department, corporation and related development boards. It develops power infrastructure, supplies electricity to customers and advises the government on power-sector planning.",
      "ne": "नेपाल विद्युत् प्राधिकरण ऐनअन्तर्गत सन् १९८५ अगस्टमा तत्कालीन विद्युत् विभाग, विद्युत् निगम र सम्बन्धित विकास समितिहरूलाई एकीकृत गरी प्राधिकरण स्थापना गरिएको हो। यसले विद्युत् पूर्वाधार विकास, उपभोक्तालाई विद्युत् आपूर्ति तथा ऊर्जा क्षेत्रको नीति र योजना तर्जुमामा सरकारलाई सुझाव दिने काम गर्छ।"
    },
    "sources": [
      {
        "label": "NEA — About us",
        "url": "https://www.nea.org.np/en/pages/about-us"
      }
    ]
  },
  "Nepal Telecom": {
    "en": "A majority state-owned telecommunications provider offering mobile, fixed-line and internet services.",
    "ne": "मोबाइल, ल्यान्डलाइन र इन्टरनेट सेवा प्रदान गर्ने सरकारी बहुमत स्वामित्वको दूरसञ्चार कम्पनी।",
    "detail": {
      "en": "Its predecessor, Nepal Telecommunications Corporation, was established under the Communications Corporation Act, 2028 BS. On 1 Baisakh 2061 BS (2004), it became Nepal Doorsanchar Company Limited, serving customers in a competitive telecommunications market; the company’s history records the introduction of internet and fibre connections as part of its expanding network.",
      "ne": "यसको पूर्ववर्ती नेपाल दूरसञ्चार संस्थान सञ्चार संस्थान ऐन, २०२८ अन्तर्गत स्थापना भएको थियो। वि.सं. २०६१ वैशाख १ गते यसलाई नेपाल दूरसञ्चार कम्पनी लिमिटेडमा रूपान्तरण गरिएको हो। कम्पनीले समयक्रममा इन्टरनेट, अप्टिकल फाइबर र अन्य दूरसञ्चार सेवा विस्तार गरेको छ।"
    },
    "sources": [
      {
        "label": "Nepal Telecom — Corporate history",
        "url": "https://www.ntc.net.np/about-us/nepal-telecom-in-brief"
      },
      {
        "label": "Nepal Telecom — Milestones",
        "url": "https://www.ntc.net.np/about-us/milestones"
      }
    ]
  },
  "Citizen Investment Trust": {
    "en": "A public financial institution that mobilizes savings and manages retirement and investment schemes.",
    "ne": "बचत परिचालन, अवकाश कोष र लगानी योजना सञ्चालन गर्ने सार्वजनिक वित्तीय संस्था।",
    "detail": {
      "en": "Established in March 1991 under the Citizen Investment Trust Act, it formally began operations in January 1992. It manages employee retirement funds, insurance funds, citizen pensions and investment schemes; pooled savings are invested to support long-term financial security and capital-market development.",
      "ne": "नागरिक लगानी कोष ऐन, २०४७ अन्तर्गत सन् १९९१ मार्चमा स्थापना भएको कोषले सन् १९९२ जनवरीदेखि औपचारिक कारोबार सुरु गरेको हो। यसले कर्मचारी अवकाश कोष, बीमा कोष, नागरिक पेन्सन तथा लगानी योजना सञ्चालन गरी दीर्घकालीन वित्तीय सुरक्षा र पुँजीबजार विकासमा सहयोग गर्छ।"
    },
    "sources": [
      {
        "label": "Nepal Rastra Bank — Financial Stability Report 2022/23",
        "url": "https://www.nrb.org.np/contents/uploads/2024/06/FSR-2022_23-2.pdf#page=68"
      },
      {
        "label": "CIT — Citizen pension scheme",
        "url": "https://www.nlk.org.np/program/citizen-pension-scheme"
      }
    ]
  },
  "Rastriya Banijya Bank": {
    "en": "A government-majority commercial bank providing deposits, lending and other banking services.",
    "ne": "निक्षेप, कर्जा र अन्य बैंकिङ सेवा प्रदान गर्ने सरकारी बहुमत स्वामित्वको वाणिज्य बैंक।",
    "detail": {
      "en": "Established on 23 January 1966, Rastriya Banijya Bank was later registered as a public limited company. It operates as a Class A institution licensed by Nepal Rastra Bank under the Banks and Financial Institutions Act, serving households, businesses and other sectors through its nationwide banking network.",
      "ne": "सन् १९६६ जनवरी २३ मा स्थापना भएको राष्ट्रिय वाणिज्य बैंक पछि सार्वजनिक लिमिटेड कम्पनीका रूपमा दर्ता भएको हो। नेपाल राष्ट्र बैंकबाट ‘क’ वर्गको इजाजतपत्र प्राप्त बैंकले देशभरको बैंकिङ सञ्जालमार्फत सर्वसाधारण, व्यवसाय तथा अर्थतन्त्रका विभिन्न क्षेत्रलाई सेवा दिन्छ।"
    },
    "sources": [
      {
        "label": "RBB — Company introduction",
        "url": "https://rbb.com.np/public/content/introduction-rastriya-banijya-bank-limited-rbbl"
      }
    ]
  },
  "Nepal Oil Corporation": {
    "en": "A state-owned petroleum trader responsible for fuel imports, storage and distribution in Nepal.",
    "ne": "नेपालमा पेट्रोलियम पदार्थको आयात, भण्डारण र वितरण गर्ने सरकारी स्वामित्वको निगम।",
    "detail": {
      "en": "Established in 2027 BS as a private limited company and later converted to a public limited company, NOC operates a network of regional offices and fuel depots. Its financial statements also document the completion of the cross-border Motihari–Amlekhgunj petroleum pipeline, an important part of its supply infrastructure.",
      "ne": "वि.सं. २०२७ मा प्राइभेट लिमिटेड कम्पनीका रूपमा स्थापित नेपाल आयल निगम पछि पब्लिक लिमिटेड कम्पनीमा रूपान्तरण भयो। निगमले प्रादेशिक कार्यालय र इन्धन डिपो सञ्चालन गर्छ। यसको वित्तीय विवरणले मोतीहारी–अमलेखगन्ज अन्तरदेशीय पेट्रोलियम पाइपलाइन सम्पन्न भएको पनि उल्लेख गरेको छ।"
    },
    "sources": [
      {
        "label": "NOC — Financial statement, entity information",
        "url": "https://noc.org.np/publicView/fileData/1532#page=24"
      }
    ]
  },
  "Salt Trading Corporation": {
    "en": "A public–private trading company supplying salt and other essential commodities.",
    "ne": "नुन र अन्य अत्यावश्यक उपभोग्य वस्तु आपूर्ति गर्ने सार्वजनिक–निजी साझेदारीको व्यापारिक कम्पनी।",
    "detail": {
      "en": "Founded in 1963 to ensure nationwide access to iodized salt, it later expanded beyond salt into commodities including sugar, rice, wheat and cooking oil. Its purpose includes balancing essential-goods supply and helping reduce artificial shortages; its shareholder structure includes both government-linked institutions and public investors.",
      "ne": "आयोडिनयुक्त नुन देशभर उपलब्ध गराउने उद्देश्यले सन् १९६३ मा स्थापित कम्पनीले पछि चिनी, चामल, गहुँ र खानेतेललगायत वस्तुको कारोबार पनि विस्तार गर्‍यो। अत्यावश्यक वस्तुको आपूर्ति सन्तुलित राख्नु र कृत्रिम अभाव घटाउनु यसको उद्देश्य हो। यसमा सरकारी निकाय तथा सर्वसाधारणको लगानी छ।"
    },
    "sources": [
      {
        "label": "STC — About us",
        "url": "https://stcnepal.com/about-us/"
      },
      {
        "label": "STC — 59th Annual Report FY 2081/82",
        "url": "https://stcnepal.com/wp-content/uploads/2026/06/AAgm-Salt-2083-Jestha-for-website.pdf"
      }
    ]
  },
  "Deposit and Credit Guarantee Fund": {
    "en": "A statutory fund protecting qualifying bank deposits and guaranteeing eligible credit.",
    "ne": "योग्य बैंक निक्षेपको सुरक्षा र तोकिएको कर्जाको सुरक्षण गर्ने वैधानिक कोष।",
    "detail": {
      "en": "Its predecessor was established in September 1974, and deposit protection began in 2010. Under the Deposit and Credit Guarantee Fund Act, 2073 BS, it administers guarantees for member financial institutions; its published deposit protection limit is NPR 500,000 for individual depositors.",
      "ne": "यसको पूर्ववर्ती संस्था सन् १९७४ सेप्टेम्बरमा स्थापना भएको र निक्षेप सुरक्षण कार्यक्रम सन् २०१० मा सुरु भएको हो। निक्षेप तथा कर्जा सुरक्षण कोष ऐन, २०७३ अन्तर्गत सदस्य वित्तीय संस्थाका निक्षेप तथा कर्जा सुरक्षण सञ्चालन गर्छ। प्रकाशित व्यवस्थाअनुसार प्राकृतिक व्यक्तिको निक्षेप सुरक्षण सीमा रु. पाँच लाख छ।"
    },
    "sources": [
      {
        "label": "DCGF — Official FAQ",
        "url": "https://dcgf.gov.np/faq/nep"
      },
      {
        "label": "DCGF — Introduction",
        "url": "https://dcgf.gov.np/about_post/%E0%A4%AA%E0%A4%B0%E0%A4%BF%E0%A4%9A%E0%A4%AF/eng"
      }
    ]
  },
  "Civil Aviation Authority of Nepal": {
    "en": "Nepal’s civil aviation regulator and operator of air-navigation and airport services.",
    "ne": "नेपालको नागरिक उड्डयन नियमन तथा हवाई मार्ग निर्देशन र विमानस्थल सेवा सञ्चालन गर्ने प्राधिकरण।",
    "detail": {
      "en": "CAAN was established on 31 December 1998 under the Civil Aviation Authority Act, 1996. It holds the dual responsibility of regulating aviation safety and service standards, and providing air-navigation and aerodrome services across Nepal.",
      "ne": "नेपाल नागरिक उड्डयन प्राधिकरण ऐन, २०५३ (सन् १९९६) अन्तर्गत सन् १९९८ डिसेम्बर ३१ मा प्राधिकरण स्थापना भएको हो। यसले उड्डयन सुरक्षा र सेवाको मापदण्ड नियमन गर्नुका साथै हवाई मार्ग निर्देशन तथा विमानस्थल सेवा प्रदान गर्छ।"
    },
    "sources": [
      {
        "label": "CAAN — About CAAN",
        "url": "https://caanepal.gov.np/about"
      }
    ]
  },
  "Nepal Airlines Corporation": {
    "en": "Nepal’s national flag carrier, providing domestic and international air transport.",
    "ne": "आन्तरिक तथा अन्तर्राष्ट्रिय हवाई यातायात सेवा दिने नेपालको राष्ट्रिय ध्वजावाहक वायुसेवा।",
    "detail": {
      "en": "Founded as Royal Nepal Airlines Corporation in July 1958, it began with a single DC-3 aircraft and gradually extended routes within Nepal and abroad. Alongside flights, the corporation provides ground-handling services at Tribhuvan, Gautam Buddha and Pokhara international airports.",
      "ne": "सन् १९५८ जुलाईमा शाही नेपाल वायुसेवा निगमका रूपमा स्थापना भएको निगमले एउटा डीसी–३ विमानबाट सेवा सुरु गरी क्रमशः देशभित्र र विदेशमा उडान विस्तार गरेको हो। उडानसँगै त्रिभुवन, गौतम बुद्ध र पोखरा अन्तर्राष्ट्रिय विमानस्थलमा विमानको भूमिस्थ सेवा पनि प्रदान गर्छ।"
    },
    "sources": [
      {
        "label": "Nepal Airlines — Corporate overview",
        "url": "https://www.nepalairlines.com.np/about/corporate-overview"
      }
    ]
  },
  "Nepal Water Supply Corporation": {
    "en": "An autonomous public utility managing piped water supply in towns across Nepal.",
    "ne": "नेपालका विभिन्न सहरमा पाइपमार्फत खानेपानी आपूर्ति गर्ने स्वायत्त सार्वजनिक संस्था।",
    "detail": {
      "en": "Established under the Nepal Water Supply Corporation Act, 2046 BS, NWSC operates water systems in service towns beyond the Kathmandu Valley. Its work includes water production, treatment, storage and distribution, as well as network expansion to improve access; its 2079 BS annual report described service in 23 cities.",
      "ne": "नेपाल खानेपानी संस्थान ऐन, २०४६ अन्तर्गत गठित संस्थानले काठमाडौं उपत्यकाबाहिरका सेवाक्षेत्रमा खानेपानी प्रणाली सञ्चालन गर्छ। पानी उत्पादन, प्रशोधन, भण्डारण, वितरण र पाइप सञ्जाल विस्तार यसका मुख्य काम हुन्। वि.सं. २०७९ को वार्षिक प्रतिवेदनले २३ सहरमा सेवा सञ्चालन भएको उल्लेख गरेको छ।"
    },
    "sources": [
      {
        "label": "NWSC — Introduction",
        "url": "https://nwsc.gov.np/pages/introduction/"
      },
      {
        "label": "NWSC — Annual Report 2079",
        "url": "https://nwsc.gov.np/uploads/Download/1677223885.NWSC%2034th%20Annual%20Report.pdf#page=11"
      }
    ]
  },
  "Dairy Development Corporation": {
    "en": "A state-owned dairy enterprise connecting rural milk producers with urban consumers.",
    "ne": "ग्रामीण दुग्ध उत्पादक र सहरी उपभोक्तालाई जोड्ने सरकारी स्वामित्वको दुग्ध संस्था।",
    "detail": {
      "en": "DDC was formed to offer rural farmers a reliable market for milk at fair prices and provide consumers with pasteurized milk and dairy products. Its supply chain links milk cooperatives, collection and chilling centres, processing plants and sales outlets in different parts of Nepal.",
      "ne": "ग्रामीण किसानलाई उचित मूल्यमा दूधको भरपर्दो बजार उपलब्ध गराउन र उपभोक्तालाई प्रशोधित दूध तथा दुग्धजन्य पदार्थ पुर्‍याउन दुग्ध विकास संस्थान स्थापना गरिएको हो। यसले विभिन्न ठाउँका दुग्ध सहकारी, दूध सङ्कलन तथा चिस्यान केन्द्र, प्रशोधन कारखाना र बिक्री केन्द्रलाई जोड्ने आपूर्ति सञ्जाल सञ्चालन गर्छ।"
    },
    "sources": [
      {
        "label": "DDC — Introduction",
        "url": "https://www.ddc.gov.np/about/introduction"
      },
      {
        "label": "DDC — Objectives",
        "url": "https://www.ddc.gov.np/about/objectives"
      }
    ]
  },
  "Udayapur Cement Industries": {
    "en": "A state-owned cement producer in Jaljale, Udayapur, known for its Gaida brand.",
    "ne": "उदयपुरको जलजलेस्थित गैँडा ब्रान्डका लागि परिचित सरकारी स्वामित्वको सिमेन्ट उद्योग।",
    "detail": {
      "en": "Established in June 1987 with Japanese assistance, the industry uses local limestone and produces Gaida-brand cement. Its plant has a rated capacity of 800 tonnes per day, but as of 30 December 2026 Republica reported that production was suspended and the industry ministry had sought NPR 600 million to restart it; the request was not confirmation of a restart.",
      "ne": "जापानी सहयोगमा सन् १९८७ जुनमा स्थापित उद्योगले स्थानीय चुनढुङ्गा प्रयोग गरी गैँडा छाप सिमेन्ट उत्पादन गर्छ। कारखानाको जडित क्षमता दैनिक ८०० टन छ। तर ३० डिसेम्बर २०२६ सम्म रिपब्लिकाको समाचारअनुसार उत्पादन बन्द थियो र उद्योग मन्त्रालयले पुनः सञ्चालनका लागि रु. ६० करोड मागेको थियो; यसले पुनः उत्पादन सुरु भएको पुष्टि गर्दैन।"
    },
    "sources": [
      {
        "label": "UCIL — Introduction & history",
        "url": "https://www.ucil.org.np/page/3/about-udayapur-cement?lang=en"
      },
      {
        "label": "Republica — Revival efforts, 30 December 2026",
        "url": "https://myrepublica.nagariknetwork.com/news/govt-moves-to-revive-two-defunct-state-owned-industries-79-15.html"
      }
    ]
  },
  "Hetauda Cement Industry": {
    "en": "A public cement manufacturing enterprise at Lamsure, Hetauda, Makwanpur.",
    "ne": "मकवानपुरको हेटौँडास्थित लामसुरेमा रहेको सार्वजनिक सिमेन्ट उत्पादन उद्योग।",
    "detail": {
      "en": "Founded in 2033 BS, the industry began cement production in 2043 BS. Facing ageing machinery, shortages of raw materials and funding constraints, it experienced repeated disruption; The Rising Nepal reported on 1 December 2026 that production had been suspended for seven months, while management sought government intervention.",
      "ne": "वि.सं. २०३३ मा स्थापित उद्योगले वि.सं. २०४३ देखि सिमेन्ट उत्पादन सुरु गरेको हो। पुराना उपकरण, कच्चा पदार्थको अभाव र आर्थिक समस्याका कारण उत्पादन बारम्बार अवरुद्ध भएको छ। १ डिसेम्बर २०२६ को द राइजिङ नेपालको समाचारअनुसार उत्पादन सात महिनादेखि बन्द थियो र व्यवस्थापनले सरकारी सहयोग मागेको थियो।"
    },
    "sources": [
      {
        "label": "Radio Nepal — Industry history and revival discussion",
        "url": "https://radionepalonline.com/en/2026/05/24/430307.html"
      },
      {
        "label": "The Rising Nepal — Production suspension, 1 December 2026",
        "url": "https://risingnepaldaily.com/news/89213"
      }
    ]
  },
  "Nepal Metals Company": {
    "en": "A mining enterprise established to develop Nepal's Ganesh Himal lead–zinc deposit; currently closed.",
    "ne": "गणेश हिमालको सिसा–जस्ता खानी विकास गर्न स्थापित हाल बन्द अवस्थामा रहेको खानी कम्पनी।",
    "detail": {
      "en": "Created in 1975 to process ore and produce lead–zinc concentrate from the Ganesh Himal deposit, the company has long ceased commercial operations. In October 2026 the Ministry of Finance reported to Parliament that the due diligence assessment had been received as part of the process to evaluate possible revival of closed industries, not that production had resumed.",
      "ne": "गणेश हिमालको धाउ प्रशोधन गरी सिसा–जस्ताको सान्द्र पदार्थ उत्पादन गर्न सन् १९७५ मा स्थापना गरिएको कम्पनीको व्यावसायिक कारोबार लामो समयदेखि बन्द छ। अक्टोबर २०२६ मा अर्थ मन्त्रालयले संसद्लाई यस उद्योगको सम्पत्ति तथा दायित्व मूल्याङ्कन प्रतिवेदन प्राप्त भएको जानकारी दिएको थियो; यो उत्पादन पुनः सुरु भएको प्रमाण होइन।"
    },
    "sources": [
      {
        "label": "Investment Board minerals profile",
        "url": "https://ibn.gov.np/uploads/documents/full-reportmines-and-minerals4-june-2024pdf-6988-335-1752735688.pdf#page=26"
      },
      {
        "label": "Ministry's parliamentary reply",
        "url": "https://na.parliament.gov.np/uploads/attachments/dhiumyioosmoiogw.pdf#page=8"
      }
    ]
  },
  "Butwal Spinning Mill": {
    "en": "A closed state-backed yarn factory in Butwal, intended to support domestic textile production.",
    "ne": "स्वदेशी कपडा उत्पादनलाई टेवा दिन स्थापित बुटवलको हाल बन्द रहेको सरकारी लगानीको धागो कारखाना।",
    "detail": {
      "en": "Industrial construction began in 2039 BS and commercial production started in 2048 BS. The mill ceased operations after employees were released in 2066 BS. A Ministry of Finance reply in October 2026 said its asset and liability valuation was still underway as preparation for assessing revival options.",
      "ne": "वि.सं. २०३९ मा निर्माण सुरु भएको कारखानाले २०४८ मा व्यावसायिक उत्पादन थालेको थियो। २०६६ मा कर्मचारीलाई बिदा गरेपछि उद्योग बन्द भयो। पुनः सञ्चालनका विकल्प मूल्याङ्कन गर्न अक्टोबर २०२६ सम्म यसको सम्पत्ति तथा दायित्व मूल्याङ्कन भइरहेको अर्थ मन्त्रालयले जनाएको थियो।"
    },
    "sources": [
      {
        "label": "Kantipur reporting on mill revival",
        "url": "https://ekantipur.com/business/2026/09/16/butwal-yarn-factory-faces-slim-hopes-of-operation-21-28.html"
      },
      {
        "label": "Ministry's parliamentary reply",
        "url": "https://na.parliament.gov.np/uploads/attachments/dhiumyioosmoiogw.pdf#page=8"
      }
    ]
  },
  "Nepal Orind Magnesite Pvt Ltd": {
    "en": "A closed mineral-processing enterprise linked to the Kharidhunga magnesite and talc deposits.",
    "ne": "खरीढुङ्गाको म्याग्नेसाइट र टाल्क भण्डारसँग सम्बन्धित हाल बन्द खनिज प्रशोधन उद्योग।",
    "detail": {
      "en": "The plant at Lamosanghu, Sindhupalchok, was designed to process magnesite from Kharidhunga in Dolakha into dead-burnt magnesite and talc products. Technical difficulties prevented the dead-burnt magnesite plant from succeeding commercially. In October 2026 the Ministry of Finance said an asset and liability valuation was still underway.",
      "ne": "दोलखाको खरीढुङ्गाबाट प्राप्त म्याग्नेसाइट प्रशोधन गरी डेड बर्न्ट म्याग्नेसाइट र टाल्क उत्पादन गर्न सिन्धुपाल्चोकको लामोसाँघुमा उद्योग स्थापना गरिएको थियो। प्राविधिक कठिनाइका कारण डेड बर्न्ट म्याग्नेसाइटको व्यावसायिक उत्पादन सफल भएन। अक्टोबर २०२६ सम्म सम्पत्ति तथा दायित्व मूल्याङ्कन भइरहेको अर्थ मन्त्रालयले जनाएको थियो।"
    },
    "sources": [
      {
        "label": "Investment Board minerals profile",
        "url": "https://ibn.gov.np/uploads/documents/full-reportmines-and-minerals4-june-2024pdf-6988-335-1752735688.pdf#page=27"
      },
      {
        "label": "Ministry's parliamentary reply",
        "url": "https://na.parliament.gov.np/uploads/attachments/dhiumyioosmoiogw.pdf#page=8"
      }
    ]
  },
  "Dhaubadi Iron Company": {
    "en": "A public enterprise developing an iron-ore mining and processing project in eastern Nawalparasi.",
    "ne": "पूर्वी नवलपरासीमा फलाम धाउ खानी तथा प्रशोधन परियोजना विकास गरिरहेको सार्वजनिक संस्थान।",
    "detail": {
      "en": "Established in 2076 BS, the company aims to develop domestic iron and steel production from the Dhaubadi deposit in Hupsekot-5. Its work includes geological exploration, metallurgical testing and feasibility studies. A December 2026 procurement notice sought consulting services for a mining scheme; this does not establish that commercial extraction has begun.",
      "ne": "वि.सं. २०७६ मा स्थापना भएको कम्पनीले हुप्सेकोट–५ को धौवादी फलाम धाउ भण्डारबाट स्वदेशी फलाम तथा स्टिल उत्पादन गर्ने लक्ष्य राखेको छ। यसको काममा भूगर्भीय अन्वेषण, धातु प्रशोधन परीक्षण र सम्भाव्यता अध्ययन पर्छन्। डिसेम्बर २०२६ मा खानी योजना तयार गर्ने परामर्श सेवाका लागि आशयपत्र मागिएको थियो; व्यावसायिक उत्खनन सुरु भएको पुष्टि भने छैन।"
    },
    "sources": [
      {
        "label": "Official company profile",
        "url": "https://www.dicl.org.np/en/"
      },
      {
        "label": "Mining scheme expression of interest",
        "url": "https://dicl.org.np/noticefiles/EOI-for-Mining-Scheme-83-9-7-1797912312.pdf#page=7"
      }
    ]
  },
  "Krishi Samagri Company": {
    "en": "A public supplier of subsidised chemical fertiliser and improved agricultural seeds.",
    "ne": "अनुदानित रासायनिक मल र उन्नत बीउबिजन आपूर्ति गर्ने सार्वजनिक कम्पनी।",
    "detail": {
      "en": "The company procures fertiliser from international markets using government subsidy budgets and distributes it to farmers. Following the merger of National Seeds Company in 2076 BS, its work also covers seed procurement, processing, storage and distribution. Maintaining buffer stocks is one of its stated objectives.",
      "ne": "कम्पनीले सरकारी अनुदान बजेटबाट अन्तर्राष्ट्रिय बजारमा रासायनिक मल खरिद गरी किसानसम्म वितरण गर्छ। वि.सं. २०७६ मा राष्ट्रिय बीउबिजन कम्पनी गाभिएपछि बीउ खरिद, प्रशोधन, भण्डारण र वितरणको कामसमेत गर्दै आएको छ। सञ्चित मौज्दात राख्नु पनि यसको एउटा उद्देश्य हो।"
    },
    "sources": [
      {
        "label": "Official company introduction",
        "url": "https://kscl.gov.np/pages/introduction/"
      },
      {
        "label": "Official objectives",
        "url": "https://kscl.gov.np/pages/objectives/"
      }
    ]
  },
  "Agricultural Development Bank": {
    "en": "A commercial bank with a longstanding focus on agricultural finance and rural development.",
    "ne": "कृषि वित्त र ग्रामीण विकासमा विशेष ध्यान दिने वाणिज्य बैंक।",
    "detail": {
      "en": "Established in 1968 as the successor to the Cooperative Bank, it was initially tasked with providing agricultural credit. Since 2006, it has operated as a Class A bank offering comprehensive banking, while retaining its focus on agriculture, productive sectors and underserved communities. Its Kisan credit card supports farmers' purchases of agricultural inputs and equipment.",
      "ne": "सहकारी बैंकको उत्तराधिकारीका रूपमा सन् १९६८ मा कृषि कर्जा उपलब्ध गराउने उद्देश्यले स्थापना भएको हो। सन् २००६ देखि ‘क’ वर्गको बैंकका रूपमा व्यापक बैंकिङ सेवा दिँदै कृषि, उत्पादनशील क्षेत्र र सेवाबाट वञ्चित समुदायलाई प्राथमिकता दिँदै आएको छ। किसान क्रेडिट कार्डले कृषि सामग्री तथा उपकरण खरिदमा सहयोग पुर्‍याउँछ।"
    },
    "sources": [
      {
        "label": "Official bank profile",
        "url": "https://adbl.gov.np/en/about-us"
      },
      {
        "label": "Kisan credit card",
        "url": "https://kisan.adbl.gov.np/"
      }
    ]
  },
  "Nepal Bank Limited": {
    "en": "Nepal’s first commercial bank, providing deposits, lending and other banking services.",
    "ne": "नेपालको पहिलो वाणिज्य बैंक, जसले निक्षेप, कर्जा तथा अन्य बैंकिङ सेवा प्रदान गर्छ।",
    "detail": {
      "en": "Established on 15 November 1937 under the Nepal Bank Act, the bank pioneered formal commercial banking in Nepal. It is now a public company licensed as a Class A financial institution by Nepal Rastra Bank, serving customers through branches across the country.",
      "ne": "नेपाल बैंक ऐनअन्तर्गत १५ नोभेम्बर १९३७ मा स्थापना भएको यस बैंकले नेपालमा औपचारिक वाणिज्य बैंकिङको सुरुवात गरेको हो। हाल यो नेपाल राष्ट्र बैंकबाट ‘क’ वर्गको इजाजतप्राप्त पब्लिक कम्पनी हो, जसले देशभरका शाखामार्फत सेवा दिन्छ।"
    },
    "sources": [
      {
        "label": "Official bank introduction",
        "url": "https://www.nepalbank.com.np/institutional/introduction/nbl-in-brief"
      },
      {
        "label": "NRB bank supervision report 2024",
        "url": "https://www.nrb.org.np/contents/uploads/2025/03/Annual-Bank-Supervision-Report-2024-4.pdf#page=9"
      }
    ]
  },
  "Industrial District Management Limited": {
    "en": "Manages industrial estates and provides shared land, facilities and infrastructure for manufacturing businesses.",
    "ne": "औद्योगिक क्षेत्र व्यवस्थापन गर्दै उद्योगहरूलाई जग्गा, संरचना तथा साझा पूर्वाधार उपलब्ध गराउने कम्पनी।",
    "detail": {
      "en": "The company manages designated industrial estates across Nepal, offering developed land and buildings, access roads, water and electricity services. Its role is to make it easier for industries to operate within organised industrial areas, rather than manufacturing goods itself.",
      "ne": "कम्पनीले नेपालका तोकिएका औद्योगिक क्षेत्र व्यवस्थापन गरी विकसित जग्गा, भवन, पहुँचमार्ग, खानेपानी र विद्युत् सुविधा उपलब्ध गराउँछ। आफैँ वस्तु उत्पादन गर्नेभन्दा व्यवस्थित औद्योगिक क्षेत्रमा उद्योग सञ्चालन गर्न सहज बनाउनु यसको मुख्य भूमिका हो।"
    },
    "sources": [
      {
        "label": "Investment in Nepal handbook, industrial estates",
        "url": "https://www.indembkathmandu.gov.in/storage/pdfs/A%20Handbook%20for%20Indian%20Investors-%20Investing%20in%20Nepal%202024.pdf#page=73"
      },
      {
        "label": "Industrial energy study",
        "url": "https://www.ida.com.np/verify/download/82#page=39"
      }
    ]
  },
  "Herbs Production and Processing Company": {
    "en": "Processes Nepalese medicinal and aromatic plants into essential oils and herbal products.",
    "ne": "नेपाली जडीबुटी तथा सुगन्धित वनस्पति प्रशोधन गरी सुगन्धित तेल र हर्बल उत्पादन बनाउने कम्पनी।",
    "detail": {
      "en": "Its product range includes locally processed essential oils such as timur, wintergreen and chamomile, as well as blended products such as Sancho. The company’s processing activity adds value to Nepal's medicinal and aromatic plants instead of relying solely on raw-material sales.",
      "ne": "यसले टिमुर, धसिङ्ग्रे र क्यामोमाइलजस्ता वनस्पतिका सुगन्धित तेल तथा सञ्चोजस्ता मिश्रित उत्पादन बनाउँछ। जडीबुटीलाई कच्चा पदार्थकै रूपमा बिक्री गर्नुभन्दा स्वदेशमै प्रशोधन गरी मूल्य अभिवृद्धि गर्ने काम गर्छ।"
    },
    "sources": [
      {
        "label": "Official company profile",
        "url": "https://hppcl.com.np/herbs-production-processing-co-ltd/"
      },
      {
        "label": "Official product catalogue",
        "url": "https://hppcl.com.np/products/"
      }
    ]
  },
  "Nepal Aushadhi Limited": {
    "en": "A government pharmaceutical manufacturer focused on affordable essential medicines.",
    "ne": "सुपथ मूल्यमा अत्यावश्यक औषधि उत्पादन गर्ने सरकारी औषधि कम्पनी।",
    "detail": {
      "en": "Established in 1972 with British technical assistance, the company was formerly known as Royal Drugs Limited. It grew from the formulation unit of the Royal Drug Research Laboratory. Its stated objectives include manufacturing allopathic medicines, quality assurance and equitable supply; its product catalogue includes paracetamol tablets.",
      "ne": "बेलायतको प्राविधिक सहयोगमा सन् १९७२ मा स्थापना भएको यो कम्पनी पहिले शाही औषधि लिमिटेडका नामले चिनिन्थ्यो। शाही औषधि अनुसन्धान प्रयोगशालाको औषधि निर्माण एकाइबाट यसको विकास भएको हो। एलोपेथिक औषधि उत्पादन, गुणस्तर सुनिश्चितता र न्यायोचित आपूर्ति यसका उद्देश्य हुन्; उत्पादन सूचीमा पारासिटामोल चक्कीसमेत छ।"
    },
    "sources": [
      {
        "label": "Official company history",
        "url": "https://nal.com.np/about-nepal-aushadhi-limited-2/"
      },
      {
        "label": "Official objectives",
        "url": "https://nal.com.np/objectives/"
      }
    ]
  },
  "Food Management and Trading Company": {
    "en": "A public food supplier and buffer-stock manager supporting food security throughout Nepal.",
    "ne": "देशभर खाद्यान्न आपूर्ति र सञ्चित मौज्दात व्यवस्थापनमार्फत खाद्य सुरक्षामा सहयोग गर्ने सार्वजनिक कम्पनी।",
    "detail": {
      "en": "Formed in 2076 BS by merging Nepal Food Corporation and National Trading Limited, the company implements government food-supply policy through provincial offices, branches and depots. It maintains strategically located stocks for food crises and supplies essential commodities to consumers.",
      "ne": "वि.सं. २०७६ मा नेपाल खाद्य संस्थान र नेसनल ट्रेडिङ लिमिटेड गाभेर स्थापना गरिएको हो। प्रादेशिक कार्यालय, शाखा तथा डिपोमार्फत सरकारी खाद्यान्न आपूर्ति नीति कार्यान्वयन गर्छ। खाद्य सङ्कटको अवस्थामा प्रयोग गर्न रणनीतिक स्थानमा सञ्चित मौज्दात राख्ने र उपभोक्तालाई अत्यावश्यक खाद्य वस्तु उपलब्ध गराउने काम पनि गर्छ।"
    },
    "sources": [
      {
        "label": "Official introduction and objectives",
        "url": "https://www.fmtc.org.np/introduction"
      },
      {
        "label": "Food security",
        "url": "https://fmtc.org.np/food-security"
      }
    ]
  },
  "Nepal Ban Nigam": {
    "en": "A public forestry enterprise responsible for collecting, processing and supplying timber and firewood.",
    "ne": "काठ तथा दाउरा सङ्कलन, प्रशोधन र वितरण गर्ने सार्वजनिक वन कम्पनी।",
    "detail": {
      "en": "Under approved forest management plans, it collects or purchases timber from eligible forest sources and distributes it to households and organisations at designated prices. Its mandate includes wood preservation and management of wood-based industries, subject to forest conservation requirements.",
      "ne": "स्वीकृत वन व्यवस्थापन कार्ययोजनाअनुसार तोकिएका वन स्रोतबाट काठ तथा दाउरा सङ्कलन वा खरिद गरी निर्धारित मूल्यमा घरपरिवार र संस्थाहरूलाई वितरण गर्छ। वन संरक्षणका सर्त पालना गर्दै काठ टिकाउ बनाउने र काठमा आधारित उद्योग व्यवस्थापन गर्ने जिम्मेवारीसमेत छ।"
    },
    "sources": [
      {
        "label": "MoF 2083 public enterprise review",
        "url": "https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B8%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B5%E0%A4%9C%E0%A4%A8%E0%A4%BF%E0%A4%95%20%E0%A4%B8%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%A5%E0%A4%BE%E0%A4%A8%E0%A4%95%E0%A5%8B%20%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%95%20%E0%A4%B8%E0%A5%8D%E0%A4%A5%E0%A4%BF%E0%A4%A4%E0%A4%BF%20%E0%A4%B8%E0%A4%AE%E0%A5%80%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A9_jrzz0ip.pdf#page=131"
      },
      {
        "label": "Forest Regulation 2022",
        "url": "https://sis.redd.gov.np/documents/Forest_Regulation_2022.pdf#page=25"
      }
    ]
  },
  "Nepal Transport and Warehouse Management Company": {
    "en": "A state-owned transit and warehousing enterprise facilitating Nepal's trade with overseas markets.",
    "ne": "नेपालको वैदेशिक व्यापारलाई सहज बनाउने सरकारी पारवहन तथा गोदाम व्यवस्थापन कम्पनी।",
    "detail": {
      "en": "Established on 15 September 1971 under the Nepal–India Transit Treaty, it operates in Nepal and India. It provides warehousing, clearing and forwarding services for Nepalese cargo through transit points including Kolkata and Haldia, as well as cargo facilities in Nepal.",
      "ne": "नेपाल–भारत पारवहन सन्धिअन्तर्गत १५ सेप्टेम्बर १९७१ मा स्थापना भएको कम्पनी नेपाल र भारत दुवै देशमा सञ्चालनमा छ। यसले कोलकाता र हल्दियालगायत पारवहन बिन्दुमा नेपाली मालसामानका लागि गोदाम, भन्सार निकासी तथा ढुवानी सहजीकरण सेवा प्रदान गर्छ र नेपालमा पनि मालसामान व्यवस्थापन सुविधा सञ्चालन गर्छ।"
    },
    "sources": [
      {
        "label": "Official company introduction",
        "url": "https://nepaltransit.gov.np/introductions"
      },
      {
        "label": "Kolkata branch services",
        "url": "https://www.nepaltransit.gov.np/branches/kolkata"
      }
    ]
  },
  "Gorkhapatra Corporation": {
    "en": "A government-owned publisher with roots in Nepal’s earliest newspaper.",
    "ne": "नेपालको पुरानो समाचारपत्रसँग जोडिएको सरकारी प्रकाशन संस्था।",
    "detail": {
      "en": "Gorkhapatra started as a weekly in 1958 BS (1901). The institution publishes newspapers and magazines and has expanded into digital news.",
      "ne": "गोरखापत्र वि.सं. १९५८ मा साप्ताहिक समाचारपत्रका रूपमा सुरु भयो। संस्थानले पत्रपत्रिका प्रकाशन गर्दै डिजिटल समाचारसम्म सेवा विस्तार गरेको छ।"
    },
    "sources": [
      {
        "label": "Gorkhapatra – history",
        "url": "https://gorkhapatra.org.np/pages/about-us/"
      }
    ]
  },
  "Janak Education Materials Centre": {
    "en": "A government-owned producer and distributor of educational materials.",
    "ne": "शैक्षिक सामग्री उत्पादन र वितरण गर्ने सरकारी संस्था।",
    "detail": {
      "en": "Established in 2035 BS as a government holding company, the centre produces educational materials at reasonable prices. Its remit includes security printing of examination material and official documents.",
      "ne": "वि.सं. २०३५ मा सरकारी होल्डिङ कम्पनीका रूपमा स्थापित केन्द्रले उचित मूल्यमा शैक्षिक सामग्री उत्पादन गर्छ। परीक्षा सामग्री तथा आधिकारिक कागजातको सुरक्षण छपाइ पनि यसको कार्यक्षेत्र हो।"
    },
    "sources": [
      {
        "label": "Centre – objectives",
        "url": "https://janakedu.org.np/our-mission-detail/"
      },
      {
        "label": "Centre – history",
        "url": "https://janakedu.org.np/pages/introduction/"
      }
    ]
  },
  "Nepal Housing Company": {
    "en": "A public company for planned housing and settlement development.",
    "ne": "योजनाबद्ध आवास तथा बस्ती विकास गर्ने सार्वजनिक कम्पनी।",
    "detail": {
      "en": "Rastriya Aawas Company evolved from earlier resettlement programmes. Its mandate includes land pooling, planned settlements, affordable housing and arranging land or funds for displaced households under government direction.",
      "ne": "राष्ट्रिय आवास कम्पनी पहिलेका पुनर्वास कार्यक्रमबाट विकसित भएको हो। जग्गा एकीकरण, योजनाबद्ध बस्ती, कम लागतका आवास तथा सरकारी निर्देशनअनुसार आवासविहीन परिवारका लागि जग्गा वा आर्थिक स्रोतको व्यवस्था यसको कार्यक्षेत्र हो।"
    },
    "sources": [
      {
        "label": "Rastriya Aawas – mandate",
        "url": "https://www.rac.gov.np/our-mission-detail/"
      },
      {
        "label": "Rastriya Aawas – history",
        "url": "https://www.rac.gov.np/pages/71679807/"
      }
    ]
  },
  "Janakpur Cigarette Factory": {
    "en": "A former state-owned cigarette manufacturer in Janakpurdham.",
    "ne": "जनकपुरधामको पहिले सञ्चालनमा रहेको सरकारी चुरोट कारखाना।",
    "detail": {
      "en": "Established in 2021 BS with Soviet financial and technical assistance, the factory was a major industrial employer before closure. An October 2026 notice sought outstanding claims following due diligence; this did not establish that production had resumed.",
      "ne": "सोभियत संघको आर्थिक तथा प्राविधिक सहयोगमा वि.सं. २०२१ मा स्थापित कारखाना बन्द हुनुअघि ठूलो औद्योगिक रोजगारदाता थियो। अक्टोबर २०२६ मा सम्पत्ति तथा दायित्व मूल्याङ्कनपछि बाँकी दाबी मागिएको थियो; उत्पादन पुनः सुरु भएको पुष्टि होइन।"
    },
    "sources": [
      {
        "label": "Rising Nepal – history",
        "url": "https://risingnepaldaily.com/news/81257"
      },
      {
        "label": "Nepal Views – October 2026 claims notice",
        "url": "https://english.nepalviews.com/2026/10/12/janakpur-cigarette-factory-gives-stakeholders-21-days-to-submit-claims"
      }
    ]
  },
  "Public Service Broadcasting Nepal": {
    "en": "Nepal’s integrated public radio and television broadcaster.",
    "ne": "नेपालको संयुक्त सार्वजनिक रेडियो तथा टेलिभिजन प्रसारण संस्था।",
    "detail": {
      "en": "The Public Service Broadcasting Act, 2081 (2024), integrated Nepal Television and Radio Nepal. The institution provides public-interest programming and launched NTV World in November 2025.",
      "ne": "सार्वजनिक सेवा प्रसारण ऐन, २०८१ ले नेपाल टेलिभिजन र रेडियो नेपाललाई एउटै संस्थामा समेटेको हो। सार्वजनिक हितका कार्यक्रम प्रसारण गर्ने संस्थाले नोभेम्बर २०२५ मा एनटिभी वर्ल्ड सुरु गर्‍यो।"
    },
    "sources": [
      {
        "label": "PSB – merger and NTV World",
        "url": "https://radionepalonline.com/en/2025/11/09/419524.html"
      }
    ]
  },
  "Cultural Corporation": {
    "en": "A public institution preserving and promoting Nepali performing arts.",
    "ne": "नेपाली प्रदर्शन कलाको संरक्षण र प्रवर्द्धन गर्ने सार्वजनिक संस्था।",
    "detail": {
      "en": "Sanskritik Sansthan evolved from Rastriya Nachghar and was reorganised in 2029 BS. It presents folk music, dance and theatre, documents cultural traditions and helps pass them to future generations.",
      "ne": "राष्ट्रिय नाचघरबाट विकसित संस्था वि.सं. २०२९ मा सांस्कृतिक संस्थानका रूपमा पुनर्गठन भयो। लोकसङ्गीत, नृत्य र नाटकको प्रस्तुति, सांस्कृतिक परम्पराको अभिलेखीकरण र पुस्तान्तरण गर्छ।"
    },
    "sources": [
      {
        "label": "Sanskritik Sansthan – introduction",
        "url": "https://sanskritiksansthan.gov.np/pages/about-sanskritik-sansthan"
      }
    ]
  },
  "Nepal Purwadhar Nirman Company": {
    "en": "A government-owned infrastructure development and construction company.",
    "ne": "पूर्वाधार विकास तथा निर्माणका लागि स्थापित सरकारी कम्पनी।",
    "detail": {
      "en": "The Auditor General identifies the company as established under the Companies Act 2063 for infrastructure development, construction and consultancy. Its mandate is distinct from evidence of completed construction contracts.",
      "ne": "महालेखापरीक्षकको प्रतिवेदनअनुसार पूर्वाधार विकास, निर्माण तथा परामर्श कार्यका लागि कम्पनी ऐन, २०६३ अन्तर्गत स्थापना भएको हो। यसको कार्यक्षेत्रलाई सम्पन्न निर्माण ठेक्काको प्रमाण मान्न मिल्दैन।"
    },
    "sources": [
      {
        "label": "Auditor General – company mandate",
        "url": "https://oag.gov.np/site_uploads/mahalkhaparakashhakaka-bsatathaou-varashhaka-paratavathana-0-com-1853199838.pdf#page=758"
      }
    ]
  },
  "Employees Provident Fund (Karmachari Sanchaya Kosh)": {
    "en": "A statutory retirement savings and pension institution.",
    "ne": "अवकाश बचत तथा निवृत्तिभरण व्यवस्थापन गर्ने वैधानिक संस्था।",
    "detail": {
      "en": "Established under the Employees Provident Fund Act, 2019 BS (1962), it manages employee contributions and investment returns. The fund also administers contributory pensions for eligible federal government and public-sector employees under the Pension Fund Act, 2075.",
      "ne": "कर्मचारी सञ्चय कोष ऐन, २०१९ अन्तर्गत स्थापित कोषले कर्मचारीको सञ्चय रकम र लगानी प्रतिफल व्यवस्थापन गर्छ। निवृत्तिभरण कोष ऐन, २०७५ अनुसार योग्य सरकारी तथा सार्वजनिक क्षेत्रका कर्मचारीका लागि योगदानमा आधारित निवृत्तिभरण योजना पनि सञ्चालन गर्छ।"
    },
    "sources": [
      {
        "label": "EPF – institutional profile",
        "url": "https://epf.org.np/about-us/"
      },
      {
        "label": "EPF – pension scheme",
        "url": "https://epf.org.np/service/contributory-pension/"
      }
    ]
  },
  "Health Insurance Board (HIB)": {
    "en": "The statutory administrator of Nepal’s public health insurance programme.",
    "ne": "नेपालको सार्वजनिक स्वास्थ्य बीमा कार्यक्रम सञ्चालन गर्ने वैधानिक बोर्ड।",
    "detail": {
      "en": "The Health Insurance Act, 2074 provides the programme’s legal framework and the board aims to advance universal health coverage. It oversees member enrolment and renewal, covered benefits and payments to participating health providers.",
      "ne": "स्वास्थ्य बीमा ऐन, २०७४ अन्तर्गत सञ्चालित कार्यक्रमले स्वास्थ्य सेवामा सर्वव्यापी पहुँच बढाउने लक्ष्य राखेको छ। बोर्डले सदस्यको आबद्धता र नवीकरण, बीमा सुविधा तथा सूचीकृत स्वास्थ्य सेवा प्रदायकको भुक्तानी व्यवस्थापन गर्छ।"
    },
    "sources": [
      {
        "label": "HIB – programme introduction",
        "url": "https://hib.gov.np/pages/introduction/"
      },
      {
        "label": "HIB – acts and rules",
        "url": "https://hib.gov.np/category/acts-and-rules/"
      }
    ]
  },
  "Social Security Fund (SSF)": {
    "en": "A contribution-based social protection fund for workers.",
    "ne": "श्रमिकका लागि योगदानमा आधारित सामाजिक सुरक्षा कोष।",
    "detail": {
      "en": "Established in 2067 BS, the fund operates under the Contribution-Based Social Security Act, 2074. It registers employers and workers, collects contributions and administers benefits covering health and maternity, accident and disability, old age and dependent-family protection.",
      "ne": "वि.सं. २०६७ मा स्थापित कोष योगदानमा आधारित सामाजिक सुरक्षा ऐन, २०७४ अन्तर्गत सञ्चालन हुन्छ। रोजगारदाता र श्रमिकको सूचीकरण, योगदान सङ्कलन तथा स्वास्थ्य र मातृत्व, दुर्घटना र अशक्तता, वृद्धावस्था र आश्रित परिवार सुरक्षाको व्यवस्था गर्छ।"
    },
    "sources": [
      {
        "label": "SSF – official introduction",
        "url": "https://ssf.gov.np/pages/introduction"
      }
    ]
  },
  "Nepal Stock Exchange (NEPSE)": {
    "en": "Nepal’s securities exchange for secondary-market trading.",
    "ne": "धितोपत्रको दोस्रो बजार कारोबार सञ्चालन गर्ने नेपालको स्टक एक्सचेन्ज।",
    "detail": {
      "en": "NEPSE provides a marketplace where buyers and sellers trade listed securities through brokers. Its exchange role is separate from SEBON’s regulation and CDSC’s post-trade settlement; investors use broker-provided trading accounts.",
      "ne": "नेप्सेले ब्रोकरमार्फत सूचीकृत धितोपत्रको खरिदबिक्री हुने बजार उपलब्ध गराउँछ। यसको भूमिका धितोपत्र बोर्डको नियमन तथा सीडीएससीको कारोबारपछिको फर्छ्योट सेवाभन्दा फरक छ; लगानीकर्ताले ब्रोकरमार्फत कारोबार खाता प्रयोग गर्छन्।"
    },
    "sources": [
      {
        "label": "Nepal Economic Forum – exchange background",
        "url": "https://nepaleconomicforum.org/the-nepal-stock-exchange-backgrounds-and-trends/"
      },
      {
        "label": "CDSC – settlement responsibilities",
        "url": "https://cdsc.com.np/introduction"
      }
    ]
  },
  "CDS and Clearing Limited (CDSC)": {
    "en": "Nepal’s central securities depository and settlement company.",
    "ne": "नेपालको केन्द्रीय धितोपत्र निक्षेप तथा फर्छ्योट सेवा कम्पनी।",
    "detail": {
      "en": "Established in 2010 by NEPSE, CDSC maintains electronic records of shares, bonds and warrants. It safeguards holdings, transfers ownership and clears and settles securities transactions.",
      "ne": "सन् २०१० मा नेप्सेबाट स्थापित सीडीएससीले सेयर, ऋणपत्र र वारेन्टको विद्युतीय अभिलेख राख्छ। धितोपत्रको सुरक्षा, स्वामित्व हस्तान्तरण तथा कारोबारको राफसाफ र फर्छ्योट गर्छ।"
    },
    "sources": [
      {
        "label": "CDSC – official introduction",
        "url": "https://cdsc.com.np/introduction"
      }
    ]
  },
  "Securities Board of Nepal (SEBON)": {
    "en": "Nepal’s statutory securities-market regulator.",
    "ne": "नेपालको धितोपत्र बजार नियमन गर्ने वैधानिक निकाय।",
    "detail": {
      "en": "Formed in June 1993, SEBON regulates the market under the Securities Act, 2063. It registers public securities, licenses exchanges and securities businesses, supervises market conduct and collective investment schemes, and acts against market offences to protect investors.",
      "ne": "जुन १९९३ मा स्थापित बोर्ड धितोपत्रसम्बन्धी ऐन, २०६३ अन्तर्गत बजार नियमन गर्छ। सार्वजनिक धितोपत्र दर्ता, स्टक एक्सचेन्ज र धितोपत्र व्यवसायलाई इजाजतपत्र, बजार र सामूहिक लगानी योजनाको सुपरिवेक्षण तथा बजारसम्बन्धी कसुर नियन्त्रणमार्फत लगानीकर्ताको हित संरक्षण गर्छ।"
    },
    "sources": [
      {
        "label": "SEBON – official mandate and functions",
        "url": "https://www.sebon.gov.np/index.php/about-sebon"
      }
    ]
  }
}

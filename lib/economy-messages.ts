import { translate, localizeDigits, type Locale, type Message, type MessageValues } from '@/lib/i18n'

export const economyMessages = {
  "% vs prev year": {
    "en": "% vs prev year",
    "ne": "% अघिल्लो वर्षभन्दा"
  },
  "Data unavailable": {
    "en": "Data unavailable",
    "ne": "तथ्याङ्क उपलब्ध छैन"
  },
  "Loading headline economy figures": {
    "en": "Loading headline economy figures",
    "ne": "अर्थतन्त्रका मुख्य तथ्याङ्क लोड हुँदैछन्"
  },
  "Loading NEPSE snapshot": {
    "en": "Loading NEPSE snapshot",
    "ne": "नेप्सेको विवरण लोड हुँदैछ"
  },
  "NEPAL ECONOMY · LIVE DATA": {
    "en": "NEPAL ECONOMY · LIVE DATA",
    "ne": "नेपालको अर्थतन्त्र · प्रत्यक्ष तथ्याङ्क"
  },
  "Gross Domestic Product ·": {
    "en": "Gross Domestic Product ·",
    "ne": "कुल गार्हस्थ्य उत्पादन ·"
  },
  "estimate ·": {
    "en": "estimate ·",
    "ne": "को अनुमान ·"
  },
  "Live NRB fixing today:": {
    "en": "Live NRB fixing today:",
    "ne": "आजको नेपाल राष्ट्र बैंकको विनिमय दर:"
  },
  "Nominal GDP · current US$": {
    "en": "Nominal GDP · current US$",
    "ne": "चालु अमेरिकी डलरमा कुल गार्हस्थ्य उत्पादन"
  },
  "World Bank actuals": {
    "en": "World Bank actuals",
    "ne": "विश्व बैंकको वास्तविक तथ्याङ्क"
  },
  "Economy sections": {
    "en": "Economy sections",
    "ne": "अर्थतन्त्रका खण्डहरू"
  },
  "01 · Growth": {
    "en": "01 · Growth",
    "ne": "०१ · वृद्धि"
  },
  "02 · Prices & money": {
    "en": "02 · Prices & money",
    "ne": "०२ · मूल्य र मुद्रा"
  },
  "03 · People": {
    "en": "03 · People",
    "ne": "०३ · जनसङ्ख्या"
  },
  "04 · Structure": {
    "en": "04 · Structure",
    "ne": "०४ · आर्थिक संरचना"
  },
  "05 · Nepali market": {
    "en": "05 · Nepali market",
    "ne": "०५ · नेपाली बजार"
  },
  "06 · Everyday prices": {
    "en": "06 · Everyday prices",
    "ne": "०६ · दैनिक मूल्य"
  },
  "07 · World outlook": {
    "en": "07 · World outlook",
    "ne": "०७ · विश्व दृष्टिकोण"
  },
  "GDP growth": {
    "en": "GDP growth",
    "ne": "कुल गार्हस्थ्य उत्पादनको वृद्धि"
  },
  "Inflation (CPI)": {
    "en": "Inflation (CPI)",
    "ne": "मुद्रास्फीति (उपभोक्ता मूल्य सूचकाङ्क)"
  },
  "Exports": {
    "en": "Exports",
    "ne": "निर्यात"
  },
  "Unemployment": {
    "en": "Unemployment",
    "ne": "बेरोजगारी"
  },
  "01 · GROWTH": {
    "en": "01 · GROWTH",
    "ne": "०१ · वृद्धि"
  },
  "How fast Nepal grows": {
    "en": "How fast Nepal grows",
    "ne": "नेपालको आर्थिक वृद्धि"
  },
  "Annual growth, investment appetite, and what funds the state. Hover any chart for exact values.": {
    "en": "Annual growth, investment appetite, and what funds the state. Hover any chart for exact values.",
    "ne": "वार्षिक आर्थिक वृद्धि, लगानी र सरकारी आम्दानी। सही तथ्याङ्क हेर्न चार्टमा संकेत गर्नुहोस्।"
  },
  "Investment": {
    "en": "Investment",
    "ne": "लगानी"
  },
  "FDI": {
    "en": "FDI",
    "ne": "प्रत्यक्ष विदेशी लगानी"
  },
  "Education spend": {
    "en": "Education spend",
    "ne": "शिक्षा खर्च"
  },
  "Health spend": {
    "en": "Health spend",
    "ne": "स्वास्थ्य खर्च"
  },
  "SDG targets: 4–6% of GDP on education, 5% on health. FDI remains among the lowest in South Asia.": {
    "en": "SDG targets: 4–6% of GDP on education, 5% on health. FDI remains among the lowest in South Asia.",
    "ne": "दिगो विकासका लक्ष्य: शिक्षामा कुल गार्हस्थ्य उत्पादनको ४–६% र स्वास्थ्यमा ५%। दक्षिण एसियामा प्रत्यक्ष विदेशी लगानी सबैभन्दा कम हुने देशमध्ये नेपाल पर्छ।"
  },
  "02 · PRICES & MONEY": {
    "en": "02 · PRICES & MONEY",
    "ne": "०२ · मूल्य र मुद्रा"
  },
  "What money buys, and where it comes from": {
    "en": "What money buys, and where it comes from",
    "ne": "मूल्य, आय र मुद्रा"
  },
  "Inflation, the rupee, remittances that fund a third of the economy, and the trade gap they cover.": {
    "en": "Inflation, the rupee, remittances that fund a third of the economy, and the trade gap they cover.",
    "ne": "मुद्रास्फीति, रुपैयाँ, विप्रेषण र व्यापार घाटाको विवरण।"
  },
  "Inflation rate": {
    "en": "Inflation rate",
    "ne": "मुद्रास्फीति दर"
  },
  "annual %": {
    "en": "annual %",
    "ne": "वार्षिक %"
  },
  "Remittances": {
    "en": "Remittances",
    "ne": "विप्रेषण"
  },
  "Govt debt": {
    "en": "Govt debt",
    "ne": "सरकारी ऋण"
  },
  "Govt revenue": {
    "en": "Govt revenue",
    "ne": "सरकारी राजस्व"
  },
  "Exports (": {
    "en": "Exports (",
    "ne": "निर्यात ("
  },
  "Imports (": {
    "en": "Imports (",
    "ne": "आयात ("
  },
  "Trade balance": {
    "en": "Trade balance",
    "ne": "व्यापार सन्तुलन"
  },
  "EXPORTS VS IMPORTS": {
    "en": "EXPORTS VS IMPORTS",
    "ne": "निर्यात र आयात"
  },
  "Exports over time": {
    "en": "Exports over time",
    "ne": "समयअनुसार निर्यात"
  },
  "Imports over time": {
    "en": "Imports over time",
    "ne": "समयअनुसार आयात"
  },
  "PER US DOLLAR": {
    "en": "PER US DOLLAR",
    "ne": "प्रति अमेरिकी डलर"
  },
  "Exchange rate trend": {
    "en": "Exchange rate trend",
    "ne": "विनिमय दरको प्रवृत्ति"
  },
  "NRB live fixing today ·": {
    "en": "NRB live fixing today ·",
    "ne": "आजको नेपाल राष्ट्र बैंकको विनिमय दर ·"
  },
  "Exchange rate data unavailable.": {
    "en": "Exchange rate data unavailable.",
    "ne": "विनिमय दरको तथ्याङ्क उपलब्ध छैन।"
  },
  "Trade openness (% of GDP)": {
    "en": "Trade openness (% of GDP)",
    "ne": "व्यापार खुलापन (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "03 · PEOPLE": {
    "en": "03 · PEOPLE",
    "ne": "०३ · जनसङ्ख्या"
  },
  "Who the economy serves": {
    "en": "Who the economy serves",
    "ne": "जनसङ्ख्या र मानव विकास"
  },
  "Population, health, learning and work. Click any card for the full series.": {
    "en": "Population, health, learning and work. Click any card for the full series.",
    "ne": "जनसङ्ख्या, स्वास्थ्य, शिक्षा र रोजगारी। सम्पूर्ण तथ्याङ्कका लागि कुनै कार्ड खोल्नुहोस्।"
  },
  "POPULATION TREND": {
    "en": "POPULATION TREND",
    "ne": "जनसङ्ख्याको प्रवृत्ति"
  },
  "Population trend": {
    "en": "Population trend",
    "ne": "जनसङ्ख्याको प्रवृत्ति"
  },
  "Life expectancy": {
    "en": "Life expectancy",
    "ne": "औसत आयु"
  },
  "Infant mortality": {
    "en": "Infant mortality",
    "ne": "शिशु मृत्युदर"
  },
  "per 1,000 live births": {
    "en": "per 1,000 live births",
    "ne": "प्रति १,००० जीवित जन्म"
  },
  "Maternal mortality": {
    "en": "Maternal mortality",
    "ne": "मातृ मृत्युदर"
  },
  "Fertility rate": {
    "en": "Fertility rate",
    "ne": "प्रजनन दर"
  },
  "Literacy rate": {
    "en": "Literacy rate",
    "ne": "साक्षरता दर"
  },
  "of labor force": {
    "en": "of labor force",
    "ne": "श्रमशक्तिको"
  },
  "04 · STRUCTURE": {
    "en": "04 · STRUCTURE",
    "ne": "०४ · आर्थिक संरचना"
  },
  "What Nepal makes, and how it connects": {
    "en": "What Nepal makes, and how it connects",
    "ne": "उत्पादन र पूर्वाधार"
  },
  "Sector shares, fairness, energy and the digital leap.": {
    "en": "Sector shares, fairness, energy and the digital leap.",
    "ne": "क्षेत्रगत योगदान, असमानता, ऊर्जा र डिजिटल पहुँच।"
  },
  "Agriculture": {
    "en": "Agriculture",
    "ne": "कृषि"
  },
  "Industry": {
    "en": "Industry",
    "ne": "उद्योग"
  },
  "Services": {
    "en": "Services",
    "ne": "सेवा"
  },
  "GINI inequality": {
    "en": "GINI inequality",
    "ne": "जिनी असमानता"
  },
  "Poverty headcount": {
    "en": "Poverty headcount",
    "ne": "गरिबीको अनुपात"
  },
  "Urban population": {
    "en": "Urban population",
    "ne": "सहरी जनसङ्ख्या"
  },
  "Internet users": {
    "en": "Internet users",
    "ne": "इन्टरनेट प्रयोगकर्ता"
  },
  "Mobile subscriptions": {
    "en": "Mobile subscriptions",
    "ne": "मोबाइल सदस्यता"
  },
  "Primary enrollment": {
    "en": "Primary enrollment",
    "ne": "प्राथमिक विद्यालय भर्नादर"
  },
  "Electricity access": {
    "en": "Electricity access",
    "ne": "विद्युत् पहुँच"
  },
  "% of population": {
    "en": "% of population",
    "ne": "जनसङ्ख्याको %"
  },
  "Renewable energy": {
    "en": "Renewable energy",
    "ne": "नवीकरणीय ऊर्जा"
  },
  "% of total energy": {
    "en": "% of total energy",
    "ne": "कुल ऊर्जाको %"
  },
  "Forest area": {
    "en": "Forest area",
    "ne": "वन क्षेत्र"
  },
  "Energy use pc": {
    "en": "Energy use pc",
    "ne": "प्रतिव्यक्ति ऊर्जा खपत"
  },
  "05 · NEPALI MARKET": {
    "en": "05 · NEPALI MARKET",
    "ne": "०५ · नेपाली बजार"
  },
  "What the bourse is pricing": {
    "en": "What the bourse is pricing",
    "ne": "सेयर बजारको अवस्था"
  },
  "NEPSE close, traded value, market breadth and sector leadership from the latest session.": {
    "en": "NEPSE close, traded value, market breadth and sector leadership from the latest session.",
    "ne": "पछिल्लो कारोबार सत्रको नेप्से बन्द मूल्य, कारोबार रकम, बजारको व्यापकता र प्रमुख क्षेत्र।"
  },
  "Open market dashboard": {
    "en": "Open market dashboard",
    "ne": "सेयर बजार हेर्नुहोस्"
  },
  "NEPSE INDEX": {
    "en": "NEPSE INDEX",
    "ne": "नेप्से सूचकाङ्क"
  },
  "52W low": {
    "en": "52W low",
    "ne": "५२ हप्ताको न्यूनतम"
  },
  "high": {
    "en": "high",
    "ne": "अधिकतम"
  },
  "TURNOVER": {
    "en": "TURNOVER",
    "ne": "कारोबार रकम"
  },
  "MARKET CAP": {
    "en": "MARKET CAP",
    "ne": "बजार पूँजीकरण"
  },
  "BREADTH": {
    "en": "BREADTH",
    "ne": "बजारको व्यापकता"
  },
  "up": {
    "en": "up",
    "ne": "बढेका"
  },
  "down": {
    "en": "down",
    "ne": "घटेका"
  },
  "unchanged of": {
    "en": "unchanged of",
    "ne": "अपरिवर्तित /"
  },
  "securities": {
    "en": "securities",
    "ne": "धितोपत्र"
  },
  "SECTOR PULSE": {
    "en": "SECTOR PULSE",
    "ne": "क्षेत्रगत अवस्था"
  },
  "average move": {
    "en": "average move",
    "ne": "औसत परिवर्तन"
  },
  "Weakest:": {
    "en": "Weakest:",
    "ne": "सबैभन्दा कमजोर:"
  },
  "SESSION MOVERS": {
    "en": "SESSION MOVERS",
    "ne": "सत्रका प्रमुख परिवर्तन"
  },
  "Gainers": {
    "en": "Gainers",
    "ne": "बढेका"
  },
  "No gainers.": {
    "en": "No gainers.",
    "ne": "बढेका धितोपत्र छैनन्।"
  },
  "Losers": {
    "en": "Losers",
    "ne": "घटेका"
  },
  "No losers.": {
    "en": "No losers.",
    "ne": "घटेका धितोपत्र छैनन्।"
  },
  "Market snapshot unavailable right now. The full board is still live on the": {
    "en": "Market snapshot unavailable right now. The full board is still live on the",
    "ne": "बजारको विवरण हाल उपलब्ध छैन। पूर्ण विवरण हेर्नुहोस्:"
  },
  "market dashboard": {
    "en": "market dashboard",
    "ne": "सेयर बजार"
  },
  "06 · EVERYDAY PRICES": {
    "en": "06 · EVERYDAY PRICES",
    "ne": "०६ · दैनिक मूल्य"
  },
  "Gold, silver and fuel": {
    "en": "Gold, silver and fuel",
    "ne": "सुन, चाँदी र इन्धन"
  },
  "The rates a Nepali household actually pays, tracked over time. Gold and silver are the federation&apos;s daily published rate per tola; fuel is NOC&apos;s retail price in Kathmandu. Click any card to explore.": {
    "en": "The rates a Nepali household actually pays, tracked over time. Gold and silver are the federation's daily published rate per tola; fuel is NOC's retail price in Kathmandu. Click any card to explore.",
    "ne": "नेपाली परिवारले तिर्ने दैनिक मूल्यको विवरण। सुनचाँदीको प्रतितोला दर महासङ्घले प्रकाशित गर्छ र इन्धनको मूल्य नेपाल आयल निगमको काठमाडौंको खुद्रा दर हो। विवरणका लागि कार्ड खोल्नुहोस्।"
  },
  "07 · WORLD OUTLOOK": {
    "en": "07 · WORLD OUTLOOK",
    "ne": "०७ · विश्व दृष्टिकोण"
  },
  "What the world expects of Nepal": {
    "en": "What the world expects of Nepal",
    "ne": "नेपालको आर्थिक प्रक्षेपण"
  },
  "07 · WORLD OUTLOOK · IMF FORECASTS TO": {
    "en": "07 · WORLD OUTLOOK · IMF FORECASTS TO",
    "ne": "०७ · विश्व दृष्टिकोण · आईएमएफ प्रक्षेपण"
  },
  "IMF World Economic Outlook: history through": {
    "en": "IMF World Economic Outlook: history through",
    "ne": "आईएमएफ विश्व आर्थिक दृष्टिकोण: वास्तविक तथ्याङ्क"
  },
  ", projections": {
    "en": ", projections",
    "ne": "सम्म, प्रक्षेपण"
  },
  ". Solid = actual, dashed = forecast. Click any card to explore.": {
    "en": ". Solid = actual, dashed = forecast. Click any card to explore.",
    "ne": "। ठोस रेखा वास्तविक तथ्याङ्क र टुटेको रेखा प्रक्षेपण हो। विस्तृत विवरणका लागि कार्ड खोल्नुहोस्।"
  },
  "IMF World Economic Outlook projections are unavailable right now.": {
    "en": "IMF World Economic Outlook projections are unavailable right now.",
    "ne": "आईएमएफको आर्थिक प्रक्षेपण हाल उपलब्ध छैन।"
  },
  "Data sources: World Bank Open Data API · IMF World Economic Outlook · NRB fixing · NEPSE (yonepse) · FENEGOSIDA · Nepal Oil Corporation": {
    "en": "Data sources: World Bank Open Data API · IMF World Economic Outlook · NRB fixing · NEPSE (yonepse) · FENEGOSIDA · Nepal Oil Corporation",
    "ne": "तथ्याङ्कका स्रोत: World Bank Open Data API · IMF World Economic Outlook · नेपाल राष्ट्र बैंक · NEPSE (yonepse) · FENEGOSIDA · नेपाल आयल निगम"
  },
  "Historical data from api.worldbank.org, projections from the IMF World Economic Outlook (SDMX/DataMapper), today&apos;s rate from nrb.org.np, gold and silver from api.fenegosida.org, fuel from noc.org.np · Hover any chart for exact values": {
    "en": "Historical data from api.worldbank.org, projections from the IMF World Economic Outlook (SDMX/DataMapper), today's rate from nrb.org.np, gold and silver from api.fenegosida.org, fuel from noc.org.np · Hover any chart for exact values",
    "ne": "ऐतिहासिक तथ्याङ्क api.worldbank.org, प्रक्षेपण IMF World Economic Outlook (SDMX/DataMapper), आजको दर nrb.org.np, सुनचाँदी api.fenegosida.org, इन्धन noc.org.np बाट। सही तथ्याङ्क हेर्न चार्टमा संकेत गर्नुहोस्।"
  },
  "View on World Bank": {
    "en": "View on World Bank",
    "ne": "विश्व बैंकमा हेर्नुहोस्"
  },
  "IMF World Economic Outlook": {
    "en": "IMF World Economic Outlook",
    "ne": "आईएमएफ विश्व आर्थिक दृष्टिकोण"
  },
  "vs prev year": {
    "en": "vs prev year",
    "ne": "अघिल्लो वर्षभन्दा"
  },
  "over period": {
    "en": "over period",
    "ne": "अवधिभर"
  },
  "Real GDP growth": {
    "en": "Real GDP growth",
    "ne": "वास्तविक कुल गार्हस्थ्य उत्पादनको वृद्धि"
  },
  "GDP, nominal": {
    "en": "GDP, nominal",
    "ne": "चालु मूल्यमा कुल गार्हस्थ्य उत्पादन"
  },
  "US$ billions, current prices": {
    "en": "US$ billions, current prices",
    "ne": "चालु मूल्यमा अर्ब अमेरिकी डलर"
  },
  "GDP per capita": {
    "en": "GDP per capita",
    "ne": "प्रतिव्यक्ति कुल गार्हस्थ्य उत्पादन"
  },
  "US$ per person": {
    "en": "US$ per person",
    "ne": "प्रतिव्यक्ति अमेरिकी डलर"
  },
  "GDP (PPP)": {
    "en": "GDP (PPP)",
    "ne": "कुल गार्हस्थ्य उत्पादन (क्रयशक्ति समता)"
  },
  "international $, PPP": {
    "en": "international $, PPP",
    "ne": "अन्तर्राष्ट्रिय डलर, क्रयशक्ति समता"
  },
  "GDP per capita (PPP)": {
    "en": "GDP per capita (PPP)",
    "ne": "प्रतिव्यक्ति कुल गार्हस्थ्य उत्पादन (क्रयशक्ति समता)"
  },
  "int$ PPP per person": {
    "en": "int$ PPP per person",
    "ne": "प्रतिव्यक्ति अन्तर्राष्ट्रिय डलर (क्रयशक्ति समता)"
  },
  "Inflation": {
    "en": "Inflation",
    "ne": "मुद्रास्फीति"
  },
  "average consumer prices": {
    "en": "average consumer prices",
    "ne": "औसत उपभोक्ता मूल्य"
  },
  "% of labor force": {
    "en": "% of labor force",
    "ne": "श्रमशक्तिको %"
  },
  "Current account": {
    "en": "Current account",
    "ne": "चालु खाता"
  },
  "% of GDP": {
    "en": "% of GDP",
    "ne": "कुल गार्हस्थ्य उत्पादनको %"
  },
  "of GDP": {
    "en": "of GDP",
    "ne": "कुल गार्हस्थ्य उत्पादनको"
  },
  "Govt expenditure": {
    "en": "Govt expenditure",
    "ne": "सरकारी खर्च"
  },
  "Govt gross debt": {
    "en": "Govt gross debt",
    "ne": "कुल सरकारी ऋण"
  },
  "Govt net debt": {
    "en": "Govt net debt",
    "ne": "खुद सरकारी ऋण"
  },
  "Fiscal balance": {
    "en": "Fiscal balance",
    "ne": "राजकोषीय सन्तुलन"
  },
  "% of GDP (negative = deficit)": {
    "en": "% of GDP (negative = deficit)",
    "ne": "कुल गार्हस्थ्य उत्पादनको % (ऋणात्मक = घाटा)"
  },
  "N/A": {
    "en": "N/A",
    "ne": "उपलब्ध छैन"
  },
  "latest": {
    "en": "latest",
    "ne": "पछिल्लो"
  },
  "the latest year": {
    "en": "the latest year",
    "ne": "पछिल्लो वर्ष"
  },
  "today’s NRB rate": {
    "en": "today’s NRB rate",
    "ne": "आजको नेपाल राष्ट्र बैंकको दर"
  },
  "official rate": {
    "en": "official rate",
    "ne": "आधिकारिक दर"
  },
  "Growth": {
    "en": "Growth",
    "ne": "वृद्धि"
  },
  "Per capita": {
    "en": "Per capita",
    "ne": "प्रतिव्यक्ति"
  },
  "PPP per capita": {
    "en": "PPP per capita",
    "ne": "प्रतिव्यक्ति क्रयशक्ति समता"
  },
  "Loading IMF projections…": {
    "en": "Loading IMF projections…",
    "ne": "आईएमएफ प्रक्षेपण लोड हुँदैछ…"
  },
  "IMF projections unavailable": {
    "en": "IMF projections unavailable",
    "ne": "आईएमएफ प्रक्षेपण उपलब्ध छैन"
  },
  "Real GDP growth (IMF forecast)": {
    "en": "Real GDP growth (IMF forecast)",
    "ne": "वास्तविक आर्थिक वृद्धि (आईएमएफ प्रक्षेपण)"
  },
  "Investment (% of GDP)": {
    "en": "Investment (% of GDP)",
    "ne": "लगानी (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "gross capital formation": {
    "en": "gross capital formation",
    "ne": "कुल पूँजी निर्माण"
  },
  "FDI (% of GDP)": {
    "en": "FDI (% of GDP)",
    "ne": "प्रत्यक्ष विदेशी लगानी (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "Education spending": {
    "en": "Education spending",
    "ne": "शिक्षा खर्च"
  },
  "Health spending": {
    "en": "Health spending",
    "ne": "स्वास्थ्य खर्च"
  },
  "Govt debt (% GDP)": {
    "en": "Govt debt (% GDP)",
    "ne": "सरकारी ऋण (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "% of GDP, excl. grants": {
    "en": "% of GDP, excl. grants",
    "ne": "कुल गार्हस्थ्य उत्पादनको % (अनुदानबाहेक)"
  },
  "Per capita GDP": {
    "en": "Per capita GDP",
    "ne": "प्रतिव्यक्ति कुल गार्हस्थ्य उत्पादन"
  },
  "Per capita PPP": {
    "en": "Per capita PPP",
    "ne": "प्रतिव्यक्ति क्रयशक्ति समता"
  },
  "maternal deaths per 100,000 live births": {
    "en": "maternal deaths per 100,000 live births",
    "ne": "प्रति १,००,००० जीवित जन्ममा मातृ मृत्यु"
  },
  "total births per woman": {
    "en": "total births per woman",
    "ne": "प्रतिमहिला कुल जन्म"
  },
  "Agriculture (% of GDP)": {
    "en": "Agriculture (% of GDP)",
    "ne": "कृषि (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "Industry (% of GDP)": {
    "en": "Industry (% of GDP)",
    "ne": "उद्योग (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "Services (% of GDP)": {
    "en": "Services (% of GDP)",
    "ne": "सेवा (कुल गार्हस्थ्य उत्पादनको %)"
  },
  "GINI index": {
    "en": "GINI index",
    "ne": "जिनी सूचकाङ्क"
  },
  "0 = perfectly equal, 100 = unequal": {
    "en": "0 = perfectly equal, 100 = unequal",
    "ne": "० = पूर्ण समान, १०० = असमान"
  },
  "share under $2.15/day": {
    "en": "share under $2.15/day",
    "ne": "प्रतिदिन $२.१५ भन्दा कम आय हुनेको अनुपात"
  },
  "subscriptions per 100 people": {
    "en": "subscriptions per 100 people",
    "ne": "प्रति १०० व्यक्ति सदस्यता"
  },
  "% net enrollment rate, primary": {
    "en": "% net enrollment rate, primary",
    "ne": "प्राथमिक तहको खुद भर्नादर %"
  },
  "% of total energy consumption": {
    "en": "% of total energy consumption",
    "ne": "कुल ऊर्जा खपतको %"
  },
  "% of land area": {
    "en": "% of land area",
    "ne": "भूमि क्षेत्रको %"
  },
  "Energy use per capita": {
    "en": "Energy use per capita",
    "ne": "प्रतिव्यक्ति ऊर्जा खपत"
  },
  "kg of oil equivalent per person": {
    "en": "kg of oil equivalent per person",
    "ne": "प्रतिव्यक्ति तेल बराबर किलोग्राम"
  },
  "Awaiting session data": {
    "en": "Awaiting session data",
    "ne": "कारोबार सत्रको तथ्याङ्क पर्खिँदै"
  },
  "Listed equity value": {
    "en": "Listed equity value",
    "ne": "सूचीकृत सेयरको मूल्य"
  },
  "Latest session": {
    "en": "Latest session",
    "ne": "पछिल्लो सत्र"
  },
  "Market open": {
    "en": "Market open",
    "ne": "बजार खुला छ"
  },
  "Market closed": {
    "en": "Market closed",
    "ne": "बजार बन्द छ"
  },
  "Status unavailable": {
    "en": "Status unavailable",
    "ne": "अवस्था उपलब्ध छैन"
  },
  "forecast": {
    "en": "forecast",
    "ne": "प्रक्षेपण"
  },
  "actual": {
    "en": "actual",
    "ne": "वास्तविक"
  },
  "Gold, silver and fuel prices are unavailable right now.": {
    "en": "Gold, silver and fuel prices are unavailable right now.",
    "ne": "सुन, चाँदी र इन्धनको मूल्य हाल उपलब्ध छैन।"
  },
  "Loading everyday prices": {
    "en": "Loading everyday prices",
    "ne": "दैनिक मूल्य लोड हुँदैछ"
  },
  "History builds up as new rates are published.": {
    "en": "History builds up as new rates are published.",
    "ne": "नयाँ दर प्रकाशित हुँदै जाँदा इतिहास थपिन्छ।"
  },
  "Showing the last 1 month on each card · Click any card for 1W, 1M, 6M, and 1Y history.": {
    "en": "Showing the last 1 month on each card · Click any card for 1W, 1M, 6M, and 1Y history.",
    "ne": "प्रत्येक कार्डमा पछिल्लो एक महिनाको मूल्य · एक हप्ता, एक महिना, छ महिना वा एक वर्षको इतिहास हेर्न कार्ड खोल्नुहोस्।"
  },
  "Gold": {
    "en": "Gold",
    "ne": "सुन"
  },
  "Acid gold": {
    "en": "Acid gold",
    "ne": "तेजाबी सुन"
  },
  "Silver": {
    "en": "Silver",
    "ne": "चाँदी"
  },
  "Petrol": {
    "en": "Petrol",
    "ne": "पेट्रोल"
  },
  "Diesel": {
    "en": "Diesel",
    "ne": "डिजेल"
  },
  "Kerosene": {
    "en": "Kerosene",
    "ne": "मट्टितेल"
  },
  "LPG": {
    "en": "LPG",
    "ne": "एलपीजी ग्यास"
  },
  "per tola": {
    "en": "per tola",
    "ne": "प्रतितोला"
  },
  "per litre": {
    "en": "per litre",
    "ne": "प्रतिलिटर"
  },
  "per cylinder": {
    "en": "per cylinder",
    "ne": "प्रतिसिलिन्डर"
  },
  "Unchanged in 1M": {
    "en": "Unchanged in 1M",
    "ne": "एक महिनामा अपरिवर्तित"
  },
  "Latest published rate": {
    "en": "Latest published rate",
    "ne": "पछिल्लो प्रकाशित दर"
  },
  "Not published yet": {
    "en": "Not published yet",
    "ne": "अहिलेसम्म प्रकाशित भएको छैन"
  },
  "Loading": {
    "en": "Loading",
    "ne": "लोड हुँदैछ"
  },
  "Nepal grew {value}% in {year}.": {
    "en": "Nepal grew {value}% in {year}.",
    "ne": "{year} मा नेपालको अर्थतन्त्र {value}% बढ्यो।"
  },
  "Inflation eased to {value}%.": {
    "en": "Inflation eased to {value}%.",
    "ne": " मुद्रास्फीति घटेर {value}% पुग्यो।"
  },
  "Inflation stood at {value}%.": {
    "en": "Inflation stood at {value}%.",
    "ne": " मुद्रास्फीति {value}% रह्यो।"
  },
  "GDP per capita reached {value}.": {
    "en": "GDP per capita reached {value}.",
    "ne": " प्रतिव्यक्ति कुल गार्हस्थ्य उत्पादन {value} पुग्यो।"
  }
} as const satisfies Record<string, Message>

/** Display-only labels. Unknown names and official records are preserved verbatim. */
export function economyLabel(text: string, locale: Locale, values?: MessageValues): string {
  const message = (economyMessages as Record<string, Message>)[text]
  if (message) return translate(message, locale, values)
  if (locale === 'en') return text
  // Indicator labels and units may carry a year. Keep the source indicator value unchanged.
  if (text.includes(' · ')) return text.split(' · ').map(part => economyLabel(part, locale)).join(' · ')
  if (/^\d{4}$/.test(text)) return localizeDigits(text,locale)
  return text.replace(/\bGDP forecast\b/g, 'कुल गार्हस्थ्य उत्पादनको प्रक्षेपण').replace(/\bforecast\b/g, 'प्रक्षेपण').replace(/\bsolid = actual\b/g, 'ठोस रेखा = वास्तविक').replace(/\bdashed = forecast\b/g, 'टुटेको रेखा = प्रक्षेपण')
}

export { localizeDigits as economyNumber } from '@/lib/i18n'
export { localizeFinancialDate as economyDate } from '@/lib/financial-display'

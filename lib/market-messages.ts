import { translate, localizeDigits, type Locale, type Message, type MessageValues } from '@/lib/i18n'

export const marketMessages = {
  "BEARISH": {
    "en": "BEARISH",
    "ne": "मन्दी"
  },
  "NEUTRAL": {
    "en": "NEUTRAL",
    "ne": "तटस्थ"
  },
  "BULLISH": {
    "en": "BULLISH",
    "ne": "तेजी"
  },
  "Open-end fund: priced at NAV, not traded": {
    "en": "Open-end fund: priced at NAV, not traded",
    "ne": "खुलामुखी कोष: खुद सम्पत्ति मूल्यमा कारोबार, एक्सचेञ्जमा सूचीकृत छैन"
  },
  "NAV": {
    "en": "NAV",
    "ne": "खुद सम्पत्ति मूल्य"
  },
  "Not traded": {
    "en": "Not traded",
    "ne": "कारोबार हुँदैन"
  },
  "NEPSE &middot; Nepal Stock Exchange": {
    "en": "NEPSE · Nepal Stock Exchange",
    "ne": "नेप्से · नेपाल स्टक एक्सचेञ्ज"
  },
  "Market pulse": {
    "en": "Market pulse",
    "ne": "बजारको अवस्था"
  },
  "Refresh all market data": {
    "en": "Refresh all market data",
    "ne": "बजारका सबै तथ्याङ्क अद्यावधिक गर्नुहोस्"
  },
  "Refresh": {
    "en": "Refresh",
    "ne": "अद्यावधिक"
  },
  "NEPSE Index": {
    "en": "NEPSE Index",
    "ne": "नेप्से सूचकाङ्क"
  },
  "status checked": {
    "en": "status checked",
    "ne": "अवस्था जाँच गरिएको"
  },
  "52W low": {
    "en": "52W low",
    "ne": "५२ हप्ताको न्यूनतम"
  },
  "52W high": {
    "en": "52W high",
    "ne": "५२ हप्ताको अधिकतम"
  },
  "More index options": {
    "en": "More index options",
    "ne": "सूचकाङ्कका थप विकल्पहरू"
  },
  "More": {
    "en": "More",
    "ne": "थप"
  },
  "index": {
    "en": "index",
    "ne": "सूचकाङ्क"
  },
  "Loading full history…": {
    "en": "Loading full history…",
    "ne": "पूर्ण इतिहास लोड हुँदैछ…"
  },
  "sessions": {
    "en": "sessions",
    "ne": "कारोबार सत्र"
  },
  "Index history is unavailable right now.": {
    "en": "Index history is unavailable right now.",
    "ne": "सूचकाङ्कको इतिहास हाल उपलब्ध छैन।"
  },
  "Total turnover": {
    "en": "Total turnover",
    "ne": "कुल कारोबार रकम"
  },
  "Shares traded": {
    "en": "Shares traded",
    "ne": "कारोबार भएको कित्ता"
  },
  "securities with volume": {
    "en": "securities with volume",
    "ne": "कारोबार भएका धितोपत्र"
  },
  "Transactions": {
    "en": "Transactions",
    "ne": "कारोबार सङ्ख्या"
  },
  "Market capitalisation": {
    "en": "Market capitalisation",
    "ne": "बजार पूँजीकरण"
  },
  "up /": {
    "en": "up /",
    "ne": "बढेका /"
  },
  "down": {
    "en": "down",
    "ne": "घटेका"
  },
  "Turnover heatmap": {
    "en": "Turnover heatmap",
    "ne": "कारोबारको तापचित्र"
  },
  "Where the money moved": {
    "en": "Where the money moved",
    "ne": "कारोबार रकमको वितरण"
  },
  "By sector": {
    "en": "By sector",
    "ne": "क्षेत्रअनुसार"
  },
  "Mixed map": {
    "en": "Mixed map",
    "ne": "मिश्रित नक्सा"
  },
  "All sectors": {
    "en": "All sectors",
    "ne": "सबै क्षेत्र"
  },
  "open-end schemes are priced at NAV and are not traded on the exchange, so they have no session tiles. Use the open-end badge above for their NAV board.": {
    "en": "open-end schemes are priced at NAV and are not traded on the exchange, so they have no session tiles. Use the open-end badge above for their NAV board.",
    "ne": "खुलामुखी योजनाको मूल्य NAV अनुसार हुन्छ र एक्सचेञ्जमा कारोबार हुँदैन। त्यसैले यहाँ देखिँदैनन्। माथिको खुलामुखी विकल्पबाट NAV तालिका हेर्नुहोस्।"
  },
  "Open-end funds have no trading session to map.": {
    "en": "Open-end funds have no trading session to map.",
    "ne": "खुलामुखी कोषको कारोबार सत्र हुँदैन।"
  },
  "Open the NAV board": {
    "en": "Open the NAV board",
    "ne": "NAV तालिका खोल्नुहोस्"
  },
  "traded": {
    "en": "traded",
    "ne": "कारोबार भएको"
  },
  "Top gainers": {
    "en": "Top gainers",
    "ne": "सबैभन्दा बढी बढेका"
  },
  "Session leaders": {
    "en": "Session leaders",
    "ne": "सत्रका अग्रणी"
  },
  "Top losers": {
    "en": "Top losers",
    "ne": "सबैभन्दा बढी घटेका"
  },
  "Session laggards": {
    "en": "Session laggards",
    "ne": "सत्रमा सबैभन्दा कमजोर"
  },
  "Last": {
    "en": "Last",
    "ne": "पछिल्लो"
  },
  "Market activity": {
    "en": "Market activity",
    "ne": "बजार गतिविधि"
  },
  "Daily turnover,": {
    "en": "Daily turnover,",
    "ne": "दैनिक कारोबार रकम,"
  },
  "Average": {
    "en": "Average",
    "ne": "औसत"
  },
  "Sentiment": {
    "en": "Sentiment",
    "ne": "बजारको मनोभाव"
  },
  "Market mood": {
    "en": "Market mood",
    "ne": "बजारको मनोभाव"
  },
  "5-session move": {
    "en": "5-session move",
    "ne": "५ सत्रको परिवर्तन"
  },
  "Breadth": {
    "en": "Breadth",
    "ne": "बजारको व्यापकता"
  },
  "Advance / decline": {
    "en": "Advance / decline",
    "ne": "वृद्धि / गिरावट"
  },
  "listed securities tracked.": {
    "en": "listed securities tracked.",
    "ne": "सूचीकृत धितोपत्र समेटिएका।"
  },
  "A/D ratio": {
    "en": "A/D ratio",
    "ne": "वृद्धि/गिरावट अनुपात"
  },
  "Scrips traded": {
    "en": "Scrips traded",
    "ne": "कारोबार भएका धितोपत्र"
  },
  "Full board": {
    "en": "Full board",
    "ne": "सम्पूर्ण बजार सूची"
  },
  "All listed securities": {
    "en": "All listed securities",
    "ne": "सबै सूचीकृत धितोपत्र"
  },
  "Symbol or company": {
    "en": "Symbol or company",
    "ne": "सङ्केत वा कम्पनी"
  },
  "Search securities": {
    "en": "Search securities",
    "ne": "धितोपत्र खोज्नुहोस्"
  },
  "Filter by sector": {
    "en": "Filter by sector",
    "ne": "क्षेत्रअनुसार छान्नुहोस्"
  },
  "Primary market": {
    "en": "Primary market",
    "ne": "प्राथमिक बजार"
  },
  "IPO pipeline": {
    "en": "IPO pipeline",
    "ne": "आउँदै गरेका आईपीओ"
  },
  "Upcoming issues tracked by the mirror &mdash; dates are as announced.": {
    "en": "Upcoming issues tracked by the mirror — dates are as announced.",
    "ne": "मिररमा उपलब्ध आगामी निष्कासनहरू · मिति प्रकाशित सूचनाअनुसार।"
  },
  "Details": {
    "en": "Details",
    "ne": "विवरण"
  },
  "Source: YONepse mirror of the Nepal Stock Exchange, refreshed hourly. Session figures cover the latest trading day and may lag the official close by minutes. Market cap is the exchange feed's own figure. Informational only, not investment advice.": {
    "en": "Source: YONepse mirror of the Nepal Stock Exchange, refreshed hourly. Session figures cover the latest trading day and may lag the official close by minutes. Market cap is the exchange feed's own figure. Informational only, not investment advice.",
    "ne": "स्रोत: नेपाल स्टक एक्सचेञ्जको YONepse मिरर, प्रतिघण्टा अद्यावधिक। तथ्याङ्क पछिल्लो कारोबार दिनको हो र आधिकारिक बन्द हुने समयभन्दा केही मिनेट ढिलो हुन सक्छ। बजार पूँजीकरण एक्सचेञ्जको तथ्याङ्क हो। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "30-day turnover": {
    "en": "30-day turnover",
    "ne": "३० दिनको कारोबार"
  },
  "Top brokers": {
    "en": "Top brokers",
    "ne": "अग्रणी धितोपत्र दलाल"
  },
  "All": {
    "en": "All",
    "ne": "सबै"
  },
  "Broker rankings are unavailable.": {
    "en": "Broker rankings are unavailable.",
    "ne": "दलालको वरीयता उपलब्ध छैन।"
  },
  "% share": {
    "en": "% share",
    "ne": "हिस्सा %"
  },
  "View all": {
    "en": "View all",
    "ne": "सबै हेर्नुहोस्"
  },
  "brokers": {
    "en": "brokers",
    "ne": "दलाल"
  },
  "Top 10 of": {
    "en": "Top 10 of",
    "ne": "शीर्ष १० /"
  },
  "active members · ranked by reported 30-day turnover. Open any broker for its latest session flow.": {
    "en": "active members · ranked by reported 30-day turnover. Open any broker for its latest session flow.",
    "ne": "सक्रिय सदस्य · प्रकाशित ३० दिनको कारोबार रकमअनुसार क्रममा। पछिल्लो सत्रको विवरणका लागि दलाल खोल्नुहोस्।"
  },
  "No trades yet.": {
    "en": "No trades yet.",
    "ne": "अहिलेसम्म कारोबार छैन।"
  },
  "Symbol": {
    "en": "Symbol",
    "ne": "सङ्केत"
  },
  "Company": {
    "en": "Company",
    "ne": "कम्पनी"
  },
  "Sector": {
    "en": "Sector",
    "ne": "क्षेत्र"
  },
  "LTP / NAV": {
    "en": "LTP / NAV",
    "ne": "अन्तिम कारोबार मूल्य / NAV"
  },
  "Change": {
    "en": "Change",
    "ne": "परिवर्तन"
  },
  "Volume": {
    "en": "Volume",
    "ne": "कित्ता"
  },
  "N/A": {
    "en": "N/A",
    "ne": "उपलब्ध छैन"
  },
  "Turnover": {
    "en": "Turnover",
    "ne": "कारोबार रकम"
  },
  "Market cap": {
    "en": "Market cap",
    "ne": "बजार पूँजीकरण"
  },
  "Trades": {
    "en": "Trades",
    "ne": "कारोबार"
  },
  "Bullish": {
    "en": "Bullish",
    "ne": "तेजी"
  },
  "Leaning bullish": {
    "en": "Leaning bullish",
    "ne": "तेजीतर्फ"
  },
  "Neutral": {
    "en": "Neutral",
    "ne": "तटस्थ"
  },
  "Leaning bearish": {
    "en": "Leaning bearish",
    "ne": "मन्दीतर्फ"
  },
  "Bearish": {
    "en": "Bearish",
    "ne": "मन्दी"
  },
  "Advancers and decliners are evenly split.": {
    "en": "Advancers and decliners are evenly split.",
    "ne": "बढ्ने र घट्ने धितोपत्रको सङ्ख्या बराबर छ।"
  },
  "index level · daily close": {
    "en": "index level · daily close",
    "ne": "सूचकाङ्क · दैनिक बन्द"
  },
  "Open NEPSE index history": {
    "en": "Open NEPSE index history",
    "ne": "नेप्से सूचकाङ्कको इतिहास खोल्नुहोस्"
  },
  "Latest session": {
    "en": "Latest session",
    "ne": "पछिल्लो सत्र"
  },
  "Index data unavailable": {
    "en": "Index data unavailable",
    "ne": "सूचकाङ्कको तथ्याङ्क उपलब्ध छैन"
  },
  "Today's traded value": {
    "en": "Today's traded value",
    "ne": "आजको कारोबार रकम"
  },
  "Contracts matched": {
    "en": "Contracts matched",
    "ne": "मिलान भएका करार"
  },
  "traded value": {
    "en": "traded value",
    "ne": "कारोबार रकम"
  },
  "market capitalisation": {
    "en": "market capitalisation",
    "ne": "बजार पूँजीकरण"
  },
  "By turnover": {
    "en": "By turnover",
    "ne": "कारोबार रकमअनुसार"
  },
  "By market cap": {
    "en": "By market cap",
    "ne": "बजार पूँजीकरणअनुसार"
  },
  "Each sector gets its own map · click a tile for full detail": {
    "en": "Each sector gets its own map · click a tile for full detail",
    "ne": "हरेक क्षेत्रको छुट्टै नक्सा · पूरा विवरण हेर्न कुनै खण्ड खोल्नुहोस्"
  },
  "Hover a tile for detail · click for full stock detail": {
    "en": "Hover a tile for detail · click for full stock detail",
    "ne": "विवरण हेर्न खण्डमा संकेत गर्नुहोस् · विस्तृत विवरण खोल्न थिच्नुहोस्"
  },
  "No traded securities in this slice.": {
    "en": "No traded securities in this slice.",
    "ne": "यस समूहमा कारोबार भएका धितोपत्र छैनन्।"
  },
  "market cap": {
    "en": "market cap",
    "ne": "बजार पूँजीकरण"
  },
  "Advances": {
    "en": "Advances",
    "ne": "बढेका"
  },
  "Declines": {
    "en": "Declines",
    "ne": "घटेका"
  },
  "Unchanged": {
    "en": "Unchanged",
    "ne": "अपरिवर्तित"
  },
  "No securities match this filter.": {
    "en": "No securities match this filter.",
    "ne": "यो छनोटसँग मेल खाने धितोपत्र छैनन्।"
  },
  "Show first 60": {
    "en": "Show first 60",
    "ne": "पहिला ६० देखाउनुहोस्"
  },
  "Market status unavailable": {
    "en": "Market status unavailable",
    "ne": "बजारको अवस्था उपलब्ध छैन"
  },
  "Market open · Closes 3 PM NPT": {
    "en": "Market open · Closes 3 PM NPT",
    "ne": "बजार खुला छ · नेपाली समय दिउँसो ३ बजे बन्द हुन्छ"
  },
  "Market closed · Opening time unavailable": {
    "en": "Market closed · Opening time unavailable",
    "ne": "बजार बन्द छ · खुल्ने समय उपलब्ध छैन"
  },
  "Market closed · Opens {countdown}": {
    "en": "Market closed · Opens {countdown}",
    "ne": "बजार बन्द छ · {countdown} पछि खुल्छ"
  },
  "{value} min": {
    "en": "{value} min",
    "ne": "{value} मिनेट"
  },
  "{value} hours": {
    "en": "{value} hours",
    "ne": "{value} घण्टा"
  },
  "{value} days": {
    "en": "{value} days",
    "ne": "{value} दिन"
  },
  "Session {date}": {
    "en": "Session {date}",
    "ne": "कारोबार सत्र {date}"
  },
  "Showing {visible} of {total} securities": {
    "en": "Showing {visible} of {total} securities",
    "ne": "{total} मध्ये {visible} धितोपत्र देखाइँदै"
  },
  "Show all {total}": {
    "en": "Show all {total}",
    "ne": "सबै {total} देखाउनुहोस्"
  },
  "Tile area is": {
    "en": "Tile area is",
    "ne": "खण्डको आकार"
  },
  "; colour is the session move.": {
    "en": "; colour is the session move.",
    "ne": "; रङले सत्रको परिवर्तन देखाउँछ।"
  },
  "Open-end mutual funds": {
    "en": "Open-end mutual funds",
    "ne": "खुलामुखी म्युचुअल फन्ड"
  },
  "Corporate debentures": {
    "en": "Corporate debentures",
    "ne": "संस्थागत ऋणपत्र"
  },
  "Development banks": {
    "en": "Development banks",
    "ne": "विकास बैंक"
  },
  "Hotels & tourism": {
    "en": "Hotels & tourism",
    "ne": "होटल तथा पर्यटन"
  },
  "Life insurance": {
    "en": "Life insurance",
    "ne": "जीवन बीमा"
  },
  "Non-life insurance": {
    "en": "Non-life insurance",
    "ne": "निर्जीवन बीमा"
  },
  "Manufacturing": {
    "en": "Manufacturing",
    "ne": "उत्पादन"
  },
  "Mutual funds": {
    "en": "Mutual funds",
    "ne": "सामूहिक लगानी कोष"
  },
  "Promoter shares": {
    "en": "Promoter shares",
    "ne": "संस्थापक सेयर"
  },
  "Government bonds": {
    "en": "Government bonds",
    "ne": "सरकारी ऋणपत्र"
  },
  "Commercial banks": {
    "en": "Commercial banks",
    "ne": "वाणिज्य बैंक"
  },
  "Hydropower": {
    "en": "Hydropower",
    "ne": "जलविद्युत्"
  },
  "Trading": {
    "en": "Trading",
    "ne": "व्यापार"
  },
  "Investment": {
    "en": "Investment",
    "ne": "लगानी"
  },
  "Finance": {
    "en": "Finance",
    "ne": "वित्त"
  },
  "Others": {
    "en": "Others",
    "ne": "अन्य"
  },
  "Floor sheet": {
    "en": "Floor sheet",
    "ne": "फ्लोर सिट"
  },
  "NEPSE trading session": {
    "en": "NEPSE trading session",
    "ne": "नेप्से कारोबार सत्र"
  },
  "Traded value": {
    "en": "Traded value",
    "ne": "कारोबार रकम"
  },
  "Contracts": {
    "en": "Contracts",
    "ne": "करार"
  },
  "Shares": {
    "en": "Shares",
    "ne": "कित्ता"
  },
  "Average ticket": {
    "en": "Average ticket",
    "ne": "औसत करार रकम"
  },
  "Largest contract": {
    "en": "Largest contract",
    "ne": "सबैभन्दा ठूलो करार"
  },
  "Trading rhythm": {
    "en": "Trading rhythm",
    "ne": "कारोबारको समयगत वितरण"
  },
  "Contracts matched in each hour of the session.": {
    "en": "Contracts matched in each hour of the session.",
    "ne": "सत्रको प्रत्येक घण्टामा मिलान भएका करारहरू।"
  },
  "Open 11:00": {
    "en": "Open 11:00",
    "ne": "खुल्ने ११:००"
  },
  "Close 15:00": {
    "en": "Close 15:00",
    "ne": "बन्द १५:००"
  },
  "Most traded securities": {
    "en": "Most traded securities",
    "ne": "सबैभन्दा बढी कारोबार भएका धितोपत्र"
  },
  "trades": {
    "en": "trades",
    "ne": "कारोबार"
  },
  "Busiest members": {
    "en": "Busiest members",
    "ne": "सबैभन्दा सक्रिय सदस्य"
  },
  "Buy": {
    "en": "Buy",
    "ne": "खरिद"
  },
  "Sell": {
    "en": "Sell",
    "ne": "बिक्री"
  },
  "Contract explorer": {
    "en": "Contract explorer",
    "ne": "करार खोज"
  },
  "Every matched trade": {
    "en": "Every matched trade",
    "ne": "सबै मिलान भएका कारोबार"
  },
  "Filter by security, broker or ticket size. Amounts are the matched value of each contract.": {
    "en": "Filter by security, broker or ticket size. Amounts are the matched value of each contract.",
    "ne": "धितोपत्र, दलाल वा करार रकमअनुसार छान्नुहोस्। देखाइएको रकम प्रत्येक करारको मिलान मूल्य हो।"
  },
  "Clear filters": {
    "en": "Clear filters",
    "ne": "छनोट हटाउनुहोस्"
  },
  "Security": {
    "en": "Security",
    "ne": "धितोपत्र"
  },
  "e.g. NABIL": {
    "en": "e.g. NABIL",
    "ne": "जस्तै NABIL"
  },
  "Filter by security symbol": {
    "en": "Filter by security symbol",
    "ne": "धितोपत्र सङ्केतअनुसार छान्नुहोस्"
  },
  "Broker": {
    "en": "Broker",
    "ne": "दलाल"
  },
  "Filter by broker": {
    "en": "Filter by broker",
    "ne": "दलालअनुसार छान्नुहोस्"
  },
  "Any broker": {
    "en": "Any broker",
    "ne": "सबै दलाल"
  },
  "Ticket size": {
    "en": "Ticket size",
    "ne": "करार रकम"
  },
  "Filter by minimum contract value": {
    "en": "Filter by minimum contract value",
    "ne": "न्यूनतम करार रकमअनुसार छान्नुहोस्"
  },
  "Sort": {
    "en": "Sort",
    "ne": "क्रम"
  },
  "Sort contracts": {
    "en": "Sort contracts",
    "ne": "करारको क्रम मिलाउनुहोस्"
  },
  "Apply": {
    "en": "Apply",
    "ne": "लागू गर्नुहोस्"
  },
  "Time": {
    "en": "Time",
    "ne": "समय"
  },
  "Buyer": {
    "en": "Buyer",
    "ne": "क्रेता"
  },
  "Seller": {
    "en": "Seller",
    "ne": "विक्रेता"
  },
  "Quantity": {
    "en": "Quantity",
    "ne": "परिमाण"
  },
  "Rate": {
    "en": "Rate",
    "ne": "दर"
  },
  "Value": {
    "en": "Value",
    "ne": "मूल्य"
  },
  "No contracts match these filters. Try a different symbol, broker or ticket size.": {
    "en": "No contracts match these filters. Try a different symbol, broker or ticket size.",
    "ne": "यी छनोटसँग करार मिलेनन्। अर्को सङ्केत, दलाल वा रकम प्रयोग गर्नुहोस्।"
  },
  "Prev": {
    "en": "Prev",
    "ne": "अघिल्लो"
  },
  "Page": {
    "en": "Page",
    "ne": "पृष्ठ"
  },
  "of": {
    "en": "of",
    "ne": "मध्ये"
  },
  "Next": {
    "en": "Next",
    "ne": "अर्को"
  },
  "The floor sheet is unavailable right now. The mirror may still be publishing the session.": {
    "en": "The floor sheet is unavailable right now. The mirror may still be publishing the session.",
    "ne": "फ्लोर सिट हाल उपलब्ध छैन। मिररमा सत्रको तथ्याङ्क प्रकाशित हुँदै हुन सक्छ।"
  },
  "Follow the money": {
    "en": "Follow the money",
    "ne": "कारोबार रकमको विवरण"
  },
  "Read the session deeper": {
    "en": "Read the session deeper",
    "ne": "सत्रको विस्तृत विवरण"
  },
  "Source: YONepse mirror of NEPSE floor sheets, refreshed hourly. Covers the latest trading session only. A contract is one matched order; the same broker can appear on both sides of different contracts. Informational only, not investment advice.": {
    "en": "Source: YONepse mirror of NEPSE floor sheets, refreshed hourly. Covers the latest trading session only. A contract is one matched order; the same broker can appear on both sides of different contracts. Informational only, not investment advice.",
    "ne": "स्रोत: नेप्से फ्लोर सिटको YONepse मिरर, प्रतिघण्टा अद्यावधिक। पछिल्लो कारोबार सत्र मात्र। एउटै दलाल फरक करारको खरिद र बिक्री दुवैतर्फ हुन सक्छ। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "Back to market": {
    "en": "Back to market",
    "ne": "बजारमा फर्कनुहोस्"
  },
  "Market": {
    "en": "Market",
    "ne": "सेयर बजार"
  },
  "Brokers": {
    "en": "Brokers",
    "ne": "धितोपत्र दलाल"
  },
  "NEPSE member brokers": {
    "en": "NEPSE member brokers",
    "ne": "नेप्सेका सदस्य दलाल"
  },
  "Broker directory": {
    "en": "Broker directory",
    "ne": "दलाल निर्देशिका"
  },
  "30d spread": {
    "en": "30d spread",
    "ne": "३० दिनको अन्तर"
  },
  "Not listed": {
    "en": "Not listed",
    "ne": "सूचीकृत छैन"
  },
  "Latest session (gross)": {
    "en": "Latest session (gross)",
    "ne": "पछिल्लो सत्र (कुल)"
  },
  "Active brokers": {
    "en": "Active brokers",
    "ne": "सक्रिय दलाल"
  },
  "Dealers": {
    "en": "Dealers",
    "ne": "डिलर"
  },
  "Rated members": {
    "en": "Rated members",
    "ne": "मूल्याङ्कन भएका सदस्य"
  },
  "Broker podium": {
    "en": "Broker podium",
    "ne": "अग्रणी दलाल"
  },
  "Leading members": {
    "en": "Leading members",
    "ne": "प्रमुख सदस्य"
  },
  "Top three by": {
    "en": "Top three by",
    "ne": "शीर्ष तीन, आधार:"
  },
  "· switch the metric to re-rank the podium": {
    "en": "· switch the metric to re-rank the podium",
    "ne": "· सूचक परिवर्तन गरेर क्रम मिलाउनुहोस्"
  },
  "Podium metric": {
    "en": "Podium metric",
    "ne": "वरीयताको सूचक"
  },
  "Leaderboard": {
    "en": "Leaderboard",
    "ne": "वरीयता"
  },
  "All active member brokers": {
    "en": "All active member brokers",
    "ne": "सबै सक्रिय सदस्य दलाल"
  },
  "Ranked by reported 30-day turnover. Open any broker for its latest session buy and sell flow.": {
    "en": "Ranked by reported 30-day turnover. Open any broker for its latest session buy and sell flow.",
    "ne": "प्रकाशित ३० दिनको कारोबार रकमअनुसार क्रम मिलाइएको छ। खरिद र बिक्री विवरण हेर्न दलाल खोल्नुहोस्।"
  },
  "Name, code or district": {
    "en": "Name, code or district",
    "ne": "नाम, कोड वा जिल्ला"
  },
  "Search brokers": {
    "en": "Search brokers",
    "ne": "दलाल खोज्नुहोस्"
  },
  "Concentration": {
    "en": "Concentration",
    "ne": "कारोबारको केन्द्रीकरण"
  },
  "Top 5": {
    "en": "Top 5",
    "ne": "शीर्ष ५"
  },
  "Next 5": {
    "en": "Next 5",
    "ne": "पछिल्ला ५"
  },
  "Busiest member": {
    "en": "Busiest member",
    "ne": "सबैभन्दा सक्रिय सदस्य"
  },
  "Where members are based": {
    "en": "Where members are based",
    "ne": "सदस्यको स्थान"
  },
  "A member can operate in more than one district, so counts overlap.": {
    "en": "A member can operate in more than one district, so counts overlap.",
    "ne": "एउटै सदस्य एकभन्दा बढी जिल्लामा हुन सक्छ, त्यसैले सङ्ख्या दोहोरिन सक्छ।"
  },
  "Going deeper": {
    "en": "Going deeper",
    "ne": "थप विवरण"
  },
  "Browse by sector and security": {
    "en": "Browse by sector and security",
    "ne": "क्षेत्र र धितोपत्रअनुसार हेर्नुहोस्"
  },
  "Source: YONepse mirror of NEPSE and ShareHub member profiles, refreshed hourly. 30-day turnover and latest session figures are reported by the mirror and may lag the official close. Informational only, not investment advice.": {
    "en": "Source: YONepse mirror of NEPSE and ShareHub member profiles, refreshed hourly. 30-day turnover and latest session figures are reported by the mirror and may lag the official close. Informational only, not investment advice.",
    "ne": "स्रोत: नेप्सेको YONepse मिरर र ShareHub सदस्य विवरण, प्रतिघण्टा अद्यावधिक। प्रकाशित कारोबार रकम आधिकारिक तथ्याङ्कभन्दा ढिलो हुन सक्छ। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "Dealer": {
    "en": "Dealer",
    "ne": "डिलर"
  },
  "NEPSE member broker": {
    "en": "NEPSE member broker",
    "ne": "नेप्सेको सदस्य दलाल"
  },
  "Session market share": {
    "en": "Session market share",
    "ne": "सत्रको बजार हिस्सा"
  },
  "Buy and sell flow": {
    "en": "Buy and sell flow",
    "ne": "खरिद र बिक्री प्रवाह"
  },
  "Matched floor-sheet contracts on": {
    "en": "Matched floor-sheet contracts on",
    "ne": "मिलान भएका फ्लोर सिट करारहरू:"
  },
  "Bought": {
    "en": "Bought",
    "ne": "खरिद"
  },
  "Sold": {
    "en": "Sold",
    "ne": "बिक्री"
  },
  "Net": {
    "en": "Net",
    "ne": "खुद"
  },
  "The latest floor sheet has no matched contract for this broker. Turnover figures above still come from the mirror.": {
    "en": "The latest floor sheet has no matched contract for this broker. Turnover figures above still come from the mirror.",
    "ne": "पछिल्लो फ्लोर सिटमा यस दलालको मिलान भएको करार छैन। माथिको कारोबार रकम मिररबाट आएको हो।"
  },
  "Member": {
    "en": "Member",
    "ne": "सदस्य"
  },
  "Broker profile": {
    "en": "Broker profile",
    "ne": "दलालको परिचय"
  },
  "No community rating yet": {
    "en": "No community rating yet",
    "ne": "अझै सामुदायिक मूल्याङ्कन छैन"
  },
  "ShareHub member feedback": {
    "en": "ShareHub member feedback",
    "ne": "ShareHub सदस्यको प्रतिक्रिया"
  },
  "Trading terminal": {
    "en": "Trading terminal",
    "ne": "कारोबार टर्मिनल"
  },
  "Official NEPSE": {
    "en": "Official NEPSE",
    "ne": "आधिकारिक नेप्से"
  },
  "Bought most": {
    "en": "Bought most",
    "ne": "सबैभन्दा बढी खरिद"
  },
  "Top purchases": {
    "en": "Top purchases",
    "ne": "प्रमुख खरिद"
  },
  "Sold most": {
    "en": "Sold most",
    "ne": "सबैभन्दा बढी बिक्री"
  },
  "Top sales": {
    "en": "Top sales",
    "ne": "प्रमुख बिक्री"
  },
  "Biggest contracts": {
    "en": "Biggest contracts",
    "ne": "ठूला करार"
  },
  "Largest matched tickets": {
    "en": "Largest matched tickets",
    "ne": "सबैभन्दा ठूलो मिलान रकम"
  },
  "The broker's eight largest contracts on": {
    "en": "The broker's eight largest contracts on",
    "ne": "दलालका आठ सबैभन्दा ठूला करार:"
  },
  "Full floor sheet": {
    "en": "Full floor sheet",
    "ne": "पूर्ण फ्लोर सिट"
  },
  "Side": {
    "en": "Side",
    "ne": "पक्ष"
  },
  "Counterparty": {
    "en": "Counterparty",
    "ne": "अर्को पक्ष"
  },
  "Amount": {
    "en": "Amount",
    "ne": "रकम"
  },
  "Source: YONepse mirror of NEPSE (floor sheet, member list) and ShareHub member profiles, refreshed hourly. Buy and sell values are matched floor-sheet contracts for the latest trading day and can lag the official close. Informational only, not investment advice.": {
    "en": "Source: YONepse mirror of NEPSE (floor sheet, member list) and ShareHub member profiles, refreshed hourly. Buy and sell values are matched floor-sheet contracts for the latest trading day and can lag the official close. Informational only, not investment advice.",
    "ne": "स्रोत: नेप्सेको YONepse मिरर (फ्लोर सिट, सदस्य सूची) र ShareHub सदस्य विवरण, प्रतिघण्टा अद्यावधिक। खरिदबिक्री मूल्य पछिल्लो सत्रको फ्लोर सिटको हो र आधिकारिक तथ्याङ्कभन्दा ढिलो हुन सक्छ। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "NEPSE sector overview": {
    "en": "NEPSE sector overview",
    "ne": "नेप्सेको क्षेत्रगत विवरण"
  },
  "Average move": {
    "en": "Average move",
    "ne": "औसत परिवर्तन"
  },
  "This sector lists the closed-end mutual funds that trade on NEPSE. Open-end and SIP schemes are priced at NAV and bought from their managers instead, so they live on a separate board:": {
    "en": "This sector lists the closed-end mutual funds that trade on NEPSE. Open-end and SIP schemes are priced at NAV and bought from their managers instead, so they live on a separate board:",
    "ne": "यो क्षेत्रमा नेप्सेमा कारोबार हुने बन्दमुखी सामूहिक लगानी कोष छन्। खुलामुखी र SIP योजना NAV अनुसार कोष व्यवस्थापकमार्फत खरिद हुन्छन्, त्यसैले छुट्टै तालिकामा छन्:"
  },
  "open-end mutual funds": {
    "en": "open-end mutual funds",
    "ne": "खुलामुखी सामूहिक लगानी कोष"
  },
  "Market breadth": {
    "en": "Market breadth",
    "ne": "बजारको व्यापकता"
  },
  "Breadth reflects listed stocks with a positive, flat or negative session change.": {
    "en": "Breadth reflects listed stocks with a positive, flat or negative session change.",
    "ne": "व्यापकता सूचकले सत्रमा बढेका, अपरिवर्तित र घटेका सूचीकृत सेयर देखाउँछ।"
  },
  "Session summary": {
    "en": "Session summary",
    "ne": "सत्रको सारांश"
  },
  "Turnover share": {
    "en": "Turnover share",
    "ne": "कारोबारको हिस्सा"
  },
  "Advancers / decliners": {
    "en": "Advancers / decliners",
    "ne": "बढेका / घटेका"
  },
  "Top decliners": {
    "en": "Top decliners",
    "ne": "सबैभन्दा बढी घटेका"
  },
  "Turnover leaders": {
    "en": "Turnover leaders",
    "ne": "कारोबारका अग्रणी"
  },
  "Sector constituents": {
    "en": "Sector constituents",
    "ne": "क्षेत्रका धितोपत्र"
  },
  "securities": {
    "en": "securities",
    "ne": "धितोपत्र"
  },
  "Search symbol or company": {
    "en": "Search symbol or company",
    "ne": "सङ्केत वा कम्पनी खोज्नुहोस्"
  },
  "Search sector stocks": {
    "en": "Search sector stocks",
    "ne": "क्षेत्रका सेयर खोज्नुहोस्"
  },
  "securities · High and low are session values.": {
    "en": "securities · High and low are session values.",
    "ne": "धितोपत्र · उच्च र न्यून मूल्य सत्रका हुन्।"
  },
  "Source: YONepse mirror of NEPSE, refreshed hourly. Session figures can lag the official close. Informational only.": {
    "en": "Source: YONepse mirror of NEPSE, refreshed hourly. Session figures can lag the official close. Informational only.",
    "ne": "स्रोत: नेप्सेको YONepse मिरर, प्रतिघण्टा अद्यावधिक। तथ्याङ्क आधिकारिक बन्द हुने समयभन्दा ढिलो हुन सक्छ। जानकारीका लागि मात्र।"
  },
  "NEPSE listed": {
    "en": "NEPSE listed",
    "ne": "नेप्सेमा सूचीकृत"
  },
  "by turnover": {
    "en": "by turnover",
    "ne": "कारोबार रकमअनुसार"
  },
  "NEPSE": {
    "en": "NEPSE",
    "ne": "नेप्से"
  },
  "&middot; previous close": {
    "en": "· previous close",
    "ne": "· अघिल्लो बन्द मूल्य"
  },
  "Last traded price": {
    "en": "Last traded price",
    "ne": "अन्तिम कारोबार मूल्य"
  },
  "1Y return": {
    "en": "1Y return",
    "ne": "१ वर्षको प्रतिफल"
  },
  "Price history": {
    "en": "Price history",
    "ne": "मूल्य इतिहास"
  },
  "performance": {
    "en": "performance",
    "ne": "मूल्यको प्रदर्शन"
  },
  "Loading the full archive…": {
    "en": "Loading the full archive…",
    "ne": "पूर्ण इतिहास लोड हुँदैछ…"
  },
  "Range return": {
    "en": "Range return",
    "ne": "अवधिको प्रतिफल"
  },
  "Range high": {
    "en": "Range high",
    "ne": "अवधिको अधिकतम"
  },
  "Range low": {
    "en": "Range low",
    "ne": "अवधिको न्यूनतम"
  },
  "Sessions": {
    "en": "Sessions",
    "ne": "सत्र"
  },
  "Price history is unavailable for this security.": {
    "en": "Price history is unavailable for this security.",
    "ne": "यो धितोपत्रको मूल्य इतिहास उपलब्ध छैन।"
  },
  "Session snapshot": {
    "en": "Session snapshot",
    "ne": "सत्रको विवरण"
  },
  "Key numbers": {
    "en": "Key numbers",
    "ne": "प्रमुख तथ्याङ्क"
  },
  "Price position": {
    "en": "Price position",
    "ne": "मूल्यको स्थिति"
  },
  "52-week": {
    "en": "52-week",
    "ne": "५२ हप्ता"
  },
  "Today": {
    "en": "Today",
    "ne": "आज"
  },
  "Hover the price chart to move both markers.": {
    "en": "Hover the price chart to move both markers.",
    "ne": "दुवै सूचक चलाउन मूल्य चार्टमा संकेत गर्नुहोस्।"
  },
  "Momentum": {
    "en": "Momentum",
    "ne": "गति"
  },
  "Returns by period": {
    "en": "Returns by period",
    "ne": "अवधिअनुसार प्रतिफल"
  },
  "Price change over the last twelve months of sessions.": {
    "en": "Price change over the last twelve months of sessions.",
    "ne": "पछिल्ला बाह्र महिनाका सत्रको मूल्य परिवर्तन।"
  },
  "About": {
    "en": "About",
    "ne": "परिचय"
  },
  "Fax": {
    "en": "Fax",
    "ne": "फ्याक्स"
  },
  "Company data": {
    "en": "Company data",
    "ne": "कम्पनीको तथ्याङ्क"
  },
  "Filings, payouts &amp; trading": {
    "en": "Filings, payouts & trading",
    "ne": "वित्तीय विवरण, लाभांश र कारोबार"
  },
  "Switch between reported results, dividends, the latest floor sheet and company disclosures.": {
    "en": "Switch between reported results, dividends, the latest floor sheet and company disclosures.",
    "ne": "प्रकाशित वित्तीय विवरण, लाभांश, पछिल्लो फ्लोर सिट र कम्पनीका सूचनाहरू हेर्नुहोस्।"
  },
  "Latest reported results": {
    "en": "Latest reported results",
    "ne": "पछिल्लो प्रकाशित नतिजा"
  },
  "Open source PDF": {
    "en": "Open source PDF",
    "ne": "स्रोत PDF खोल्नुहोस्"
  },
  "Latest EPS": {
    "en": "Latest EPS",
    "ne": "पछिल्लो प्रतिकित्ता आम्दानी"
  },
  "P/E ratio": {
    "en": "P/E ratio",
    "ne": "मूल्य/आम्दानी अनुपात"
  },
  "Net worth / share": {
    "en": "Net worth / share",
    "ne": "प्रतिकित्ता खुद सम्पत्ति"
  },
  "Profit": {
    "en": "Profit",
    "ne": "नाफा"
  },
  "QoQ": {
    "en": "QoQ",
    "ne": "त्रैमासिक परिवर्तन"
  },
  "FY": {
    "en": "FY",
    "ne": "आर्थिक वर्ष"
  },
  "Net result": {
    "en": "Net result",
    "ne": "खुद नतिजा"
  },
  "YoY": {
    "en": "YoY",
    "ne": "वार्षिक परिवर्तन"
  },
  "quarter filings": {
    "en": "quarter filings",
    "ne": "त्रैमासिक विवरण"
  },
  "Period": {
    "en": "Period",
    "ne": "अवधि"
  },
  "EPS": {
    "en": "EPS",
    "ne": "प्रतिकित्ता आम्दानी"
  },
  "P/E": {
    "en": "P/E",
    "ne": "मूल्य/आम्दानी"
  },
  "Net worth": {
    "en": "Net worth",
    "ne": "खुद सम्पत्ति"
  },
  "Source": {
    "en": "Source",
    "ne": "स्रोत"
  },
  "PDF": {
    "en": "PDF",
    "ne": "PDF"
  },
  "QoQ compares quarter-only profit with the previous quarter. NEPSE reports profit year to date, so Q4 is the full-year total. A PDF source opens the filing on NEPSE. Click a column heading to sort.": {
    "en": "QoQ compares quarter-only profit with the previous quarter. NEPSE reports profit year to date, so Q4 is the full-year total. A PDF source opens the filing on NEPSE. Click a column heading to sort.",
    "ne": "त्रैमासिक परिवर्तनले अघिल्लो त्रैमासिकसँग नाफा तुलना गर्छ। नेप्सेले आर्थिक वर्षको सुरुबाटको नाफा प्रकाशित गर्ने हुँदा चौथो त्रैमासिक पूर्ण वर्षको जम्मा हो। PDF स्रोतमा नेप्सेको विवरण खुल्छ। क्रम मिलाउन स्तम्भ शीर्षक थिच्नुहोस्।"
  },
  "Financial reports are not published in the market feed for this symbol.": {
    "en": "Financial reports are not published in the market feed for this symbol.",
    "ne": "यस सङ्केतका वित्तीय विवरण बजार स्रोतमा प्रकाशित छैनन्।"
  },
  "Fiscal year": {
    "en": "Fiscal year",
    "ne": "आर्थिक वर्ष"
  },
  "Bonus": {
    "en": "Bonus",
    "ne": "बोनस"
  },
  "Total": {
    "en": "Total",
    "ne": "कुल"
  },
  "Cash": {
    "en": "Cash",
    "ne": "नगद"
  },
  "Announced": {
    "en": "Announced",
    "ne": "घोषणा"
  },
  "No dividend announcements are recorded for this symbol.": {
    "en": "No dividend announcements are recorded for this symbol.",
    "ne": "यस सङ्केतको लाभांश घोषणा अभिलेखित छैन।"
  },
  "Latest session contracts": {
    "en": "Latest session contracts",
    "ne": "पछिल्लो सत्रका करार"
  },
  "Matched trades on": {
    "en": "Matched trades on",
    "ne": "मिलान भएका कारोबार:"
  },
  "Top buyers": {
    "en": "Top buyers",
    "ne": "शीर्ष क्रेता"
  },
  "Share": {
    "en": "Share",
    "ne": "हिस्सा"
  },
  "Top sellers": {
    "en": "Top sellers",
    "ne": "शीर्ष विक्रेता"
  },
  "The latest floor sheet has no matched contract for this symbol.": {
    "en": "The latest floor sheet has no matched contract for this symbol.",
    "ne": "पछिल्लो फ्लोर सिटमा यस सङ्केतको मिलान भएको करार छैन।"
  },
  "No company disclosures are recorded for this symbol.": {
    "en": "No company disclosures are recorded for this symbol.",
    "ne": "यस सङ्केतको कम्पनी सूचना अभिलेखित छैन।"
  },
  "Sector peers": {
    "en": "Sector peers",
    "ne": "उही क्षेत्रका कम्पनी"
  },
  "More in": {
    "en": "More in",
    "ne": "थप:"
  },
  "Most-traded names in the same NEPSE group.": {
    "en": "Most-traded names in the same NEPSE group.",
    "ne": "नेप्सेको उही समूहमा सबैभन्दा बढी कारोबार भएका कम्पनी।"
  },
  "Source: YONepse mirror of the Nepal Stock Exchange, refreshed hourly. Prices in NPR. Session figures cover the latest trading day and may lag the official close by minutes. Informational only, not investment advice.": {
    "en": "Source: YONepse mirror of the Nepal Stock Exchange, refreshed hourly. Prices in NPR. Session figures cover the latest trading day and may lag the official close by minutes. Informational only, not investment advice.",
    "ne": "स्रोत: नेपाल स्टक एक्सचेञ्जको YONepse मिरर, प्रतिघण्टा अद्यावधिक। मूल्य नेपाली रुपैयाँमा छ। सत्रको तथ्याङ्क पछिल्लो कारोबार दिनको हो र आधिकारिक बन्द हुने समयभन्दा केही मिनेट ढिलो हुन सक्छ। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "Sector view": {
    "en": "Sector view",
    "ne": "क्षेत्रको दृश्य"
  },
  "Chart": {
    "en": "Chart",
    "ne": "चार्ट"
  },
  "Heatmap": {
    "en": "Heatmap",
    "ne": "तापचित्र"
  },
  "Open-end mutual funds · NAV overview": {
    "en": "Open-end mutual funds · NAV overview",
    "ne": "खुलामुखी सामूहिक लगानी कोष · NAV विवरण"
  },
  "schemes": {
    "en": "schemes",
    "ne": "योजना"
  },
  "Fund managers": {
    "en": "Fund managers",
    "ne": "कोष व्यवस्थापक"
  },
  "Total paid-up": {
    "en": "Total paid-up",
    "ne": "कुल चुक्ता पूँजी"
  },
  "Reporting NAV": {
    "en": "Reporting NAV",
    "ne": "NAV प्रकाशित भएका"
  },
  "Sector trend": {
    "en": "Sector trend",
    "ne": "क्षेत्रको प्रवृत्ति"
  },
  "Constituent NAV performance": {
    "en": "Constituent NAV performance",
    "ne": "योजनाको NAV प्रदर्शन"
  },
  "Equal-weighted across every open-end scheme, rebased to 10 (face value) · tracks the SIP universe, not NEPSE": {
    "en": "Equal-weighted across every open-end scheme, rebased to 10 (face value) · tracks the SIP universe, not NEPSE",
    "ne": "हरेक खुलामुखी योजनालाई समान भार दिई १० (अङ्कित मूल्य) बाट सुरु गरिएको · SIP समूहको सूचक, नेप्सेको होइन।"
  },
  "Not enough NAV history is published to build the index yet.": {
    "en": "Not enough NAV history is published to build the index yet.",
    "ne": "सूचकाङ्क निर्माण गर्न पर्याप्त NAV इतिहास प्रकाशित छैन।"
  },
  "Fund heatmap": {
    "en": "Fund heatmap",
    "ne": "कोषको तापचित्र"
  },
  "Scheme size and NAV move": {
    "en": "Scheme size and NAV move",
    "ne": "योजनाको आकार र NAV परिवर्तन"
  },
  "Open-end and SIP schemes are priced at daily NAV and subscribed or redeemed directly with their fund manager rather than traded on NEPSE, so they have no order book, high/low or turnover. Closed-end mutual funds that trade on the exchange live in": {
    "en": "Open-end and SIP schemes are priced at daily NAV and subscribed or redeemed directly with their fund manager rather than traded on NEPSE, so they have no order book, high/low or turnover. Closed-end mutual funds that trade on the exchange live in",
    "ne": "खुलामुखी र SIP योजनाको दैनिक NAV मूल्यमा कोष व्यवस्थापकबाटै खरिद तथा फिर्ता हुन्छ। त्यसैले नेप्से कारोबार पुस्तिका, उच्च/न्यून मूल्य वा कारोबार रकम छैन। एक्सचेञ्जमा कारोबार हुने बन्दमुखी कोष हेर्नुहोस्:"
  },
  "the Mutual Fund sector": {
    "en": "the Mutual Fund sector",
    "ne": "सामूहिक लगानी कोष क्षेत्र"
  },
  "Summary": {
    "en": "Summary",
    "ne": "सारांश"
  },
  "Scheme size leaders": {
    "en": "Scheme size leaders",
    "ne": "आकारअनुसार अग्रणी योजना"
  },
  "Houses behind the schemes": {
    "en": "Houses behind the schemes",
    "ne": "योजनाका व्यवस्थापक"
  },
  "Paid-up capital across each manager's open-end schemes. Open a house for its schemes, NAV index and aggregate portfolio.": {
    "en": "Paid-up capital across each manager's open-end schemes. Open a house for its schemes, NAV index and aggregate portfolio.",
    "ne": "हरेक व्यवस्थापकका खुलामुखी योजनाको चुक्ता पूँजी। योजना, NAV सूचक र संयुक्त पोर्टफोलियो हेर्न व्यवस्थापक खोल्नुहोस्।"
  },
  "managers": {
    "en": "managers",
    "ne": "व्यवस्थापक"
  },
  "fund": {
    "en": "fund",
    "ne": "कोष"
  },
  "paid-up": {
    "en": "paid-up",
    "ne": "चुक्ता पूँजी"
  },
  "Search symbol, scheme or manager": {
    "en": "Search symbol, scheme or manager",
    "ne": "सङ्केत, योजना वा व्यवस्थापक खोज्नुहोस्"
  },
  "Search open-end schemes": {
    "en": "Search open-end schemes",
    "ne": "खुलामुखी योजना खोज्नुहोस्"
  },
  "equity": {
    "en": "equity",
    "ne": "सेयर"
  },
  "fixed income": {
    "en": "fixed income",
    "ne": "निश्चित आय"
  },
  "cash": {
    "en": "cash",
    "ne": "नगद"
  },
  ". Move is measured against the last month-end NAV.": {
    "en": ". Move is measured against the last month-end NAV.",
    "ne": "। परिवर्तन पछिल्लो महिनाको अन्तिम NAV सँग तुलना गरिएको छ।"
  },
  "Open-end mutual fund · SIP scheme": {
    "en": "Open-end mutual fund · SIP scheme",
    "ne": "खुलामुखी सामूहिक लगानी कोष · SIP योजना"
  },
  "· NAV published": {
    "en": "· NAV published",
    "ne": "· NAV प्रकाशन"
  },
  "Latest NAV": {
    "en": "Latest NAV",
    "ne": "पछिल्लो NAV"
  },
  "% since previous NAV": {
    "en": "% since previous NAV",
    "ne": "% अघिल्लो NAV भन्दा"
  },
  "Scheme size": {
    "en": "Scheme size",
    "ne": "योजनाको आकार"
  },
  "Units": {
    "en": "Units",
    "ne": "एकाइ"
  },
  "Face value": {
    "en": "Face value",
    "ne": "अङ्कित मूल्य"
  },
  "Inception": {
    "en": "Inception",
    "ne": "सुरु मिति"
  },
  "This scheme is not listed for trading on NEPSE, so it has no order book, session high or low, or turnover. Units are subscribed and redeemed with": {
    "en": "This scheme is not listed for trading on NEPSE, so it has no order book, session high or low, or turnover. Units are subscribed and redeemed with",
    "ne": "यो योजना नेप्से कारोबारमा सूचीकृत छैन, त्यसैले कारोबार पुस्तिका, उच्च/न्यून मूल्य वा कारोबार रकम छैन। एकाइ खरिद र फिर्ता यसमार्फत हुन्छ:"
  },
  "at the published NAV, typically through a systematic investment plan. The chart below is NAV history, not a traded price.": {
    "en": "at the published NAV, typically through a systematic investment plan. The chart below is NAV history, not a traded price.",
    "ne": "प्रकाशित NAV मा, प्रायः व्यवस्थित लगानी योजनामार्फत। तलको चार्ट NAV इतिहास हो, कारोबार मूल्य होइन।"
  },
  "NAV history": {
    "en": "NAV history",
    "ne": "NAV इतिहास"
  },
  "NAV movement": {
    "en": "NAV movement",
    "ne": "NAV परिवर्तन"
  },
  "NAV observations": {
    "en": "NAV observations",
    "ne": "NAV तथ्याङ्क"
  },
  "No NAV history is published for this scheme yet.": {
    "en": "No NAV history is published for this scheme yet.",
    "ne": "यस योजनाको NAV इतिहास अझै प्रकाशित छैन।"
  },
  "Portfolio mix": {
    "en": "Portfolio mix",
    "ne": "पोर्टफोलियोको मिश्रण"
  },
  "Capital market": {
    "en": "Capital market",
    "ne": "पूँजी बजार"
  },
  "Fixed income": {
    "en": "Fixed income",
    "ne": "निश्चित आय"
  },
  "Cash and equivalents": {
    "en": "Cash and equivalents",
    "ne": "नगद तथा नगदसरह"
  },
  "Disclosed holdings": {
    "en": "Disclosed holdings",
    "ne": "प्रकाशित लगानी"
  },
  "Expected dividend": {
    "en": "Expected dividend",
    "ne": "अपेक्षित लाभांश"
  },
  "Returns": {
    "en": "Returns",
    "ne": "प्रतिफल"
  },
  "Since inception": {
    "en": "Since inception",
    "ne": "सुरुआतदेखि"
  },
  "Returns are not published for this scheme yet.": {
    "en": "Returns are not published for this scheme yet.",
    "ne": "यस योजनाको प्रतिफल अझै प्रकाशित छैन।"
  },
  "Top disclosed holdings": {
    "en": "Top disclosed holdings",
    "ne": "प्रमुख प्रकाशित लगानी"
  },
  "This scheme has not published its portfolio holdings.": {
    "en": "This scheme has not published its portfolio holdings.",
    "ne": "यस योजनाले पोर्टफोलियोको लगानी विवरण प्रकाशित गरेको छैन।"
  },
  "Scheme facts": {
    "en": "Scheme facts",
    "ne": "योजनाका तथ्य"
  },
  "All open-end funds": {
    "en": "All open-end funds",
    "ne": "सबै खुलामुखी कोष"
  },
  "Open-end funds": {
    "en": "Open-end funds",
    "ne": "खुलामुखी कोष"
  },
  "Asset managers": {
    "en": "Asset managers",
    "ne": "सम्पत्ति व्यवस्थापक"
  },
  "Open-end paid-up": {
    "en": "Open-end paid-up",
    "ne": "खुलामुखी चुक्ता पूँजी"
  },
  "Open-end schemes": {
    "en": "Open-end schemes",
    "ne": "खुलामुखी योजना"
  },
  "All schemes": {
    "en": "All schemes",
    "ne": "सबै योजना"
  },
  "Every asset manager in the Capitals mirror appears here, including houses that only run closed-end funds. A closed-end scheme trades on NEPSE, so its symbol opens the market page; an open-end scheme is priced at NAV and opens its fund sheet. Paid-up and portfolio mix below cover open-end schemes only.": {
    "en": "Every asset manager in the Capitals mirror appears here, including houses that only run closed-end funds. A closed-end scheme trades on NEPSE, so its symbol opens the market page; an open-end scheme is priced at NAV and opens its fund sheet. Paid-up and portfolio mix below cover open-end schemes only.",
    "ne": "Capitals मिररका सबै सम्पत्ति व्यवस्थापक यहाँ छन्, बन्दमुखी कोष मात्र सञ्चालन गर्ने समेत। बन्दमुखी योजनाको कारोबार नेप्सेमा हुन्छ र सङ्केतले बजार पृष्ठ खोल्छ। खुलामुखी योजना NAV मा मूल्याङ्कन हुन्छ र कोष विवरण खुल्छ। तलको चुक्ता पूँजी र पोर्टफोलियो खुलामुखी योजनाको मात्र हो।"
  },
  "Manager facts and scheme lists come from the Capitals mirror. A missing website is not an error, the mirror does not track every house.": {
    "en": "Manager facts and scheme lists come from the Capitals mirror. A missing website is not an error, the mirror does not track every house.",
    "ne": "व्यवस्थापक तथ्य र योजना सूची Capitals मिररबाट। वेबसाइट नहुनु त्रुटि होइन, मिररमा सबैको विवरण नहुन सक्छ।"
  },
  "Managers": {
    "en": "Managers",
    "ne": "व्यवस्थापक"
  },
  "Fund manager ·": {
    "en": "Fund manager ·",
    "ne": "कोष व्यवस्थापक ·"
  },
  "open-end fund": {
    "en": "open-end fund",
    "ne": "खुलामुखी कोष"
  },
  "scheme": {
    "en": "scheme",
    "ne": "योजना"
  },
  "in total": {
    "en": "in total",
    "ne": "कुल"
  },
  "Website": {
    "en": "Website",
    "ne": "वेबसाइट"
  },
  "Paid-up": {
    "en": "Paid-up",
    "ne": "चुक्ता पूँजी"
  },
  "Manager NAV index": {
    "en": "Manager NAV index",
    "ne": "व्यवस्थापकको NAV सूचकाङ्क"
  },
  "This house, equal weight": {
    "en": "This house, equal weight",
    "ne": "यस संस्थाका योजना, समान भार"
  },
  "Its open-end schemes rebased to 10 (face value) at first NAV and averaged together.": {
    "en": "Its open-end schemes rebased to 10 (face value) at first NAV and averaged together.",
    "ne": "खुलामुखी योजनाको पहिलो NAV लाई १० (अङ्कित मूल्य) मा राखी औसत निकालिएको।"
  },
  "observations": {
    "en": "observations",
    "ne": "तथ्याङ्क"
  },
  "Paid-up weighted across open-end schemes.": {
    "en": "Paid-up weighted across open-end schemes.",
    "ne": "खुलामुखी योजनाहरूको चुक्ता पूँजीअनुसार भारित।"
  },
  "House portfolio": {
    "en": "House portfolio",
    "ne": "संस्थाको पोर्टफोलियो"
  },
  "No open-end holdings are disclosed for this house.": {
    "en": "No open-end holdings are disclosed for this house.",
    "ne": "यस संस्थाको खुलामुखी लगानी विवरण प्रकाशित छैन।"
  },
  "Market value summed across the manager open-end schemes, then ranked.": {
    "en": "Market value summed across the manager open-end schemes, then ranked.",
    "ne": "व्यवस्थापकका खुलामुखी योजनाको बजार मूल्य जोडेर क्रम मिलाइएको।"
  },
  "Scheme book": {
    "en": "Scheme book",
    "ne": "योजना सूची"
  },
  "Open-end schemes open their NAV sheet, closed-end schemes open their NEPSE market page.": {
    "en": "Open-end schemes open their NAV sheet, closed-end schemes open their NEPSE market page.",
    "ne": "खुलामुखी योजनाको NAV विवरण र बन्दमुखी योजनाको नेप्से बजार पृष्ठ खुल्छ।"
  },
  "Manager links": {
    "en": "Manager links",
    "ne": "व्यवस्थापकका लिङ्क"
  },
  "The mirror does not list links for this manager.": {
    "en": "The mirror does not list links for this manager.",
    "ne": "मिररमा यस व्यवस्थापकका लिङ्क छैनन्।"
  },
  "Paid-up, NAV and allocation data refresh hourly from the Capitals mirror. Informational only, not investment advice.": {
    "en": "Paid-up, NAV and allocation data refresh hourly from the Capitals mirror. Informational only, not investment advice.",
    "ne": "चुक्ता पूँजी, NAV र विनियोजन तथ्याङ्क Capitals मिररबाट प्रतिघण्टा अद्यावधिक। जानकारीका लागि मात्र, लगानी सल्लाह होइन।"
  },
  "No scheme sizes reported yet.": {
    "en": "No scheme sizes reported yet.",
    "ne": "योजनाको आकार अझै प्रकाशित छैन।"
  },
  "Colour scale is ±6% since month-end. Schemes without a month-end NAV sit in the neutral shade. Source: Capitals NAV mirror, refreshed hourly.": {
    "en": "Colour scale is ±6% since month-end. Schemes without a month-end NAV sit in the neutral shade. Source: Capitals NAV mirror, refreshed hourly.",
    "ne": "रङको मापन महिनाको अन्तिम दिनदेखि ±६% हो। अन्तिम NAV नभएका योजनाको रङ तटस्थ छ। स्रोत: Capitals NAV मिरर, प्रतिघण्टा अद्यावधिक।"
  },
  "Custom": {
    "en": "Custom",
    "ne": "आफूअनुसार"
  },
  "Chart range": {
    "en": "Chart range",
    "ne": "चार्टको अवधि"
  },
  "More chart ranges and custom dates": {
    "en": "More chart ranges and custom dates",
    "ne": "थप अवधि र आफूअनुसारका मिति"
  },
  "More preset ranges": {
    "en": "More preset ranges",
    "ne": "थप निर्धारित अवधि"
  },
  "Start date": {
    "en": "Start date",
    "ne": "सुरु मिति"
  },
  "End date": {
    "en": "End date",
    "ne": "अन्तिम मिति"
  },
  "Apply range": {
    "en": "Apply range",
    "ne": "अवधि लागू गर्नुहोस्"
  },
  "Indicators": {
    "en": "Indicators",
    "ne": "सूचकहरू"
  },
  "Technical indicators": {
    "en": "Technical indicators",
    "ne": "प्राविधिक सूचक"
  },
  "Price": {
    "en": "Price",
    "ne": "मूल्य"
  },
  "Time range": {
    "en": "Time range",
    "ne": "समय अवधि"
  },
  "Close modal": {
    "en": "Close modal",
    "ne": "बन्द गर्नुहोस्"
  },
  "Chart type": {
    "en": "Chart type",
    "ne": "चार्टको प्रकार"
  },
  "From": {
    "en": "From",
    "ne": "देखि"
  },
  "To": {
    "en": "To",
    "ne": "सम्म"
  },
  "Start year": {
    "en": "Start year",
    "ne": "सुरु वर्ष"
  },
  "End year": {
    "en": "End year",
    "ne": "अन्तिम वर्ष"
  },
  "actual": {
    "en": "actual",
    "ne": "वास्तविक"
  },
  "forecast": {
    "en": "forecast",
    "ne": "प्रक्षेपण"
  },
  "Not enough data points in this range.": {
    "en": "Not enough data points in this range.",
    "ne": "यस अवधिमा पर्याप्त तथ्याङ्क छैन।"
  },
  "Underlying values for": {
    "en": "Underlying values for",
    "ne": "मूल तथ्याङ्क:"
  },
  "Value (": {
    "en": "Value (",
    "ne": "मूल्य ("
  },
  "Period change": {
    "en": "Period change",
    "ne": "अवधिको परिवर्तन"
  },
  "Highest": {
    "en": "Highest",
    "ne": "अधिकतम"
  },
  "Lowest": {
    "en": "Lowest",
    "ne": "न्यूनतम"
  },
  "Values:": {
    "en": "Values:",
    "ne": "तथ्याङ्क:"
  },
  "· Source:": {
    "en": "· Source:",
    "ne": "· स्रोत:"
  },
  "Press Esc to close · Use Share to export": {
    "en": "Press Esc to close · Use Share to export",
    "ne": "बन्द गर्न Esc थिच्नुहोस् · निर्यात गर्न सेयर प्रयोग गर्नुहोस्"
  },
  "Choose an index": {
    "en": "Choose an index",
    "ne": "सूचकाङ्क छान्नुहोस्"
  },
  "Indices": {
    "en": "Indices",
    "ne": "सूचकाङ्कहरू"
  },
  "World Bank Open Data": {
    "en": "World Bank Open Data",
    "ne": "विश्व बैंक खुला तथ्याङ्क"
  },
  "Market data": {
    "en": "Market data",
    "ne": "बजार तथ्याङ्क"
  },
  "Economy data": {
    "en": "Economy data",
    "ne": "अर्थतन्त्रको तथ्याङ्क"
  },
  "No observations": {
    "en": "No observations",
    "ne": "तथ्याङ्क छैन"
  },
  "Unchanged over period": {
    "en": "Unchanged over period",
    "ne": "अवधिभर अपरिवर्तित"
  },
  "Date": {
    "en": "Date",
    "ne": "मिति"
  },
  "Year": {
    "en": "Year",
    "ne": "वर्ष"
  },
  "Status": {
    "en": "Status",
    "ne": "अवस्था"
  },
  "Series type": {
    "en": "Series type",
    "ne": "श्रृङ्खलाको प्रकार"
  },
  "Active (carried)": {
    "en": "Active (carried)",
    "ne": "सक्रिय (अघिल्लो दर)"
  },
  "Published": {
    "en": "Published",
    "ne": "प्रकाशित"
  },
  "Forecast": {
    "en": "Forecast",
    "ne": "प्रक्षेपण"
  },
  "Actual": {
    "en": "Actual",
    "ne": "वास्तविक"
  },
  "Max · all history": {
    "en": "Max · all history",
    "ne": "सबै इतिहास"
  },
  "1 week": {
    "en": "1 week",
    "ne": "१ हप्ता"
  },
  "1 month": {
    "en": "1 month",
    "ne": "१ महिना"
  },
  "3 months": {
    "en": "3 months",
    "ne": "३ महिना"
  },
  "6 months": {
    "en": "6 months",
    "ne": "६ महिना"
  },
  "1 year": {
    "en": "1 year",
    "ne": "१ वर्ष"
  },
  "5 years": {
    "en": "5 years",
    "ne": "५ वर्ष"
  },
  "Open": {
    "en": "Open",
    "ne": "खुला"
  },
  "Day high": {
    "en": "Day high",
    "ne": "दिनको उच्चतम"
  },
  "Day low": {
    "en": "Day low",
    "ne": "दिनको न्यूनतम"
  },
  "Prev. close": {
    "en": "Prev. close",
    "ne": "अघिल्लो बन्द मूल्य"
  },
  "Turnover rank": {
    "en": "Turnover rank",
    "ne": "कारोबारको वरीयता"
  },
  "Live close": {
    "en": "Live close",
    "ne": "प्रत्यक्ष बन्द मूल्य"
  },
  "Hover preview": {
    "en": "Hover preview",
    "ne": "संकेतको पूर्वावलोकन"
  },
  "Show less": {
    "en": "Show less",
    "ne": "कम देखाउनुहोस्"
  },
  "Financials": {
    "en": "Financials",
    "ne": "वित्तीय विवरण"
  },
  "Dividends": {
    "en": "Dividends",
    "ne": "लाभांश"
  },
  "News": {
    "en": "News",
    "ne": "समाचार"
  },
  "Annual report": {
    "en": "Annual report",
    "ne": "वार्षिक प्रतिवेदन"
  },
  "Quarter total": {
    "en": "Quarter total",
    "ne": "त्रैमासिक जम्मा"
  },
  "No profit data": {
    "en": "No profit data",
    "ne": "नाफाको तथ्याङ्क छैन"
  },
  "Avg / session": {
    "en": "Avg / session",
    "ne": "प्रति सत्र औसत"
  },
  "Branches": {
    "en": "Branches",
    "ne": "शाखा"
  },
  "Coverage": {
    "en": "Coverage",
    "ne": "पहुँच"
  },
  "Rating": {
    "en": "Rating",
    "ne": "मूल्याङ्कन"
  },
  "30 days": {
    "en": "30 days",
    "ne": "३० दिन"
  },
  "branch": {
    "en": "branch",
    "ne": "शाखा"
  },
  "Top 5 share of 30-day turnover": {
    "en": "Top 5 share of 30-day turnover",
    "ne": "३० दिनको कारोबारमा शीर्ष ५ को हिस्सा"
  },
  "Top 10 share of 30-day turnover": {
    "en": "Top 10 share of 30-day turnover",
    "ne": "३० दिनको कारोबारमा शीर्ष १० को हिस्सा"
  },
  "Average 30-day turnover": {
    "en": "Average 30-day turnover",
    "ne": "३० दिनको औसत कारोबार"
  },
  "Market board": {
    "en": "Market board",
    "ne": "बजार तालिका"
  },
  "Every listed security, the heatmap and the day’s movers": {
    "en": "Every listed security, the heatmap and the day’s movers",
    "ne": "सबै सूचीकृत धितोपत्र, तापचित्र र दैनिक परिवर्तन"
  },
  "Every matched contract with broker, rate and value filters": {
    "en": "Every matched contract with broker, rate and value filters",
    "ne": "दलाल, दर र रकमअनुसार सबै मिलान करार"
  },
  "Hydropower sector": {
    "en": "Hydropower sector",
    "ne": "जलविद्युत् क्षेत्र"
  },
  "Constituents, breadth and turnover for the largest group": {
    "en": "Constituents, breadth and turnover for the largest group",
    "ne": "ठूलो समूहका धितोपत्र, व्यापकता र कारोबार"
  },
  "Broadly advancing": {
    "en": "Broadly advancing",
    "ne": "व्यापक वृद्धि"
  },
  "Broadly declining": {
    "en": "Broadly declining",
    "ne": "व्यापक गिरावट"
  },
  "Mixed breadth": {
    "en": "Mixed breadth",
    "ne": "मिश्रित अवस्था"
  },
  "default order": {
    "en": "default order",
    "ne": "पूर्वनिर्धारित क्रम"
  },
  "A to Z": {
    "en": "A to Z",
    "ne": "A देखि Z"
  },
  "Z to A": {
    "en": "Z to A",
    "ne": "Z देखि A"
  },
  "lowest first": {
    "en": "lowest first",
    "ne": "न्यूनतम पहिले"
  },
  "highest first": {
    "en": "highest first",
    "ne": "अधिकतम पहिले"
  },
  "Fund": {
    "en": "Fund",
    "ne": "कोष"
  },
  "Fund manager": {
    "en": "Fund manager",
    "ne": "कोष व्यवस्थापक"
  },
  "Month-end NAV": {
    "en": "Month-end NAV",
    "ne": "महिनाको अन्तिम NAV"
  },
  "Since month-end": {
    "en": "Since month-end",
    "ne": "महिनाको अन्तिम दिनदेखि"
  },
  "Holdings": {
    "en": "Holdings",
    "ne": "लगानी"
  },
  "Advancing": {
    "en": "Advancing",
    "ne": "बढेका"
  },
  "Declining": {
    "en": "Declining",
    "ne": "घटेका"
  },
  "Last ": {
    "en": "Last ",
    "ne": "पछिल्लो "
  },
  "No gainers.": {
    "en": "No gainers.",
    "ne": "बढेका छैनन्।"
  },
  "No losers.": {
    "en": "No losers.",
    "ne": "घटेका छैनन्।"
  }
} as const satisfies Record<string, Message>

/** Display-only labels. Unknown names and official records are preserved verbatim. */
export function marketLabel(text: string, locale: Locale, values?: MessageValues): string {
  const message = (marketMessages as Record<string, Message>)[text]
  if (message) return translate(message, locale, values)
  if (locale === "ne" && /^\d+[YMWD]$/.test(text)) return localizeDigits(text.slice(0,-1), locale) + ({Y:" वर्ष",M:" महिना",W:" हप्ता",D:" दिन"} as Record<string,string>)[text.slice(-1)]
  return text
}

/** Domestic market display only. Preserve the original printed amount and international B/M/T suffixes. */
export function marketNumber(value: string | number, locale: Locale): string {
  const text = String(value)
  if (locale === 'en') return text
  const units: Record<string, string> = { Kharab: 'खर्ब', Arba: 'अर्ब', Crore: 'करोड', Lakh: 'लाख', K: 'हजार' }
  return localizeDigits(text.replace(/(\d)\s*(Kharab|Arba|Crore|Lakh|K)\b/g, (_, digit: string, unit: string) => digit + ' ' + units[unit]), locale)
}
export { localizeFinancialDate as marketDate } from '@/lib/financial-display'

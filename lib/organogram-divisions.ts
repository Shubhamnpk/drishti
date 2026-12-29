// Published ministry directories and staff lists. English labels are translations where needed.
type Division = [english: string, nepali: string, url?: string]
export const DIVISIONS: Record<string, { chart: string; proposed?: boolean; directory: string; note?: string; rows: Division[] }> = {
  'ministry-agriculture': {
    proposed: true,
    note: 'The ministry labels this chart proposed. Staff listings use both current and older titles.',
    chart: 'https://www.moafe.gov.np/pages/organization-structure-1105012998/',
    directory: 'https://www.moafe.gov.np/our-team/',
    rows: [
      ["Administration Division", "प्रशासन महाशाखा"],
      ["Planning and Monitoring Division", "योजना तथा अनुगमन महाशाखा"],
      ["Animal Health and Livestock Services Division", "पशु स्वास्थ्य तथा पशु सेवा महाशाखा"],
      ["Agriculture and Livestock Business Promotion Division", "कृषि तथा पशुपन्छी व्यवसाय प्रवर्धन महाशाखा", "https://www.moafe.gov.np/pages/agriculture-and-animal-promotion-forestera-1105012992"],
      ["Climate Change Management Division", "जलवायु परिवर्तन व्यवस्थापन महाशाखा", "https://www.moafe.gov.np/pages/climate-change-management-division/"],
      ["Forest Biodiversity and Watershed Management Division", "वन जैविक विविधता तथा जलाधार व्यवस्थापन महाशाखा", "https://www.moafe.gov.np/pages/forest-biodiversity-and-watershed-management-division/"],
      ["Agriculture Development and Food Security Division", "कृषि विकास तथा खाद्य सुरक्षा महाशाखा", "https://www.moafe.gov.np/pages/agriculture-development-and-food-security-division/"],
    ],
  },
  'ministry-communication': {
    chart: 'https://moic.gov.np/pages/organization-structure-73379958/',
    directory: 'https://moic.gov.np/our-team/',
    rows: [
      ["Administration and Planning Division", "प्रशासन तथा योजना महाशाखा", "https://moic.gov.np/pages/16201176"],
      ["Communications Division", "सञ्‍चार महाशाखा", "https://moic.gov.np/pages/16211177"],
      ["Frequency Management and Technology Analysis Division", "फ्रिक्वेन्सी व्यवस्थापन तथा प्रविधि विश्लेषण महाशाखा", "https://moic.gov.np/pages/16221178"],
    ],
  },
  'ministry-culture': {
    chart: 'https://tourism.gov.np/pages/organizational-structure/',
    directory: 'https://tourism.gov.np/our-team/',
    rows: [
      ["Tourism Division", "पर्यटन महाशाखा", "https://tourism.gov.np/pages/tourism-division/"],
      ["Administration and Planning Division", "प्रशासन तथा योजना महाशाखा", "https://tourism.gov.np/pages/administration-and-planning-division/"],
      ["Civil Aviation Division", "नागरिक उड्डयन महाशाखा", "https://tourism.gov.np/pages/civil-aviation-division/"],
      ["Culture Division", "संस्कृति महाशाखा", "https://tourism.gov.np/pages/culture-division/"],
    ],
  },
  'ministry-defence': {
    proposed: true,
    chart: 'https://mod.gov.np/pages/1005512530/',
    directory: 'https://mod.gov.np/our-team/',
    rows: [
      ["Administration and Governance Reform Division", "प्रशासन तथा शासकीय सुधार महाशाखा", "https://mod.gov.np/pages/985412332"],
      ["Policy, Planning and International Coordination Division", "नीति, योजना तथा अन्तर्राष्ट्रिय समन्वय महाशाखा", "https://mod.gov.np/pages/985712333"],
      ["Military Management and Coordination Division", "सैनिक प्रबन्ध तथा समन्वय महाशाखा", "https://mod.gov.np/pages/985912335"],
    ],
  },
  'ministry-education': {
    proposed: true,
    chart: 'https://moest.gov.np/pages/1032212656/',
    directory: 'https://moest.gov.np/our-team/',
    rows: [
      ["Administration Division", "प्रशासन महाशाखा", "https://moest.gov.np/pages/998011863"],
      ["Higher and Technical Education Division", "उच्च तथा प्राविधिक शिक्षा महाशाखा", "https://moest.gov.np/pages/1006912529"],
      ["Sports and School Education Division", "खेलकुद तथा विद्यालय शिक्षा महाशाखा", "https://moest.gov.np/pages/1008212532"],
      ["Planning and Monitoring Division", "योजना तथा अनुगमन महाशाखा", "https://moest.gov.np/pages/1008312533"],
    ],
  },
  'ministry-health': {
    proposed: true,
    chart: 'https://mohp.gov.np/pages/chart/',
    directory: 'https://mohp.gov.np/our-team/',
    rows: [
      ["Administration Division", "प्रशासन महाशाखा", "https://mohp.gov.np/pages/administration-division"],
      ["Health, Food Safety and Drug Quality Regulation Division", "स्वास्थ्य, खाद्य स्वच्छता तथा औषधि गुणस्तर नियमन महाशाखा", "https://mohp.gov.np/pages/department-of-health--food-hygiene--drug-quality"],
      ["Public Health Coordination and Information Technology Division", "जनस्वास्थ्य समन्वय तथा सूचना प्रविधि महाशाखा", "https://mohp.gov.np/pages/public-health-coordination-and-information-technology-division"],
      ["Policy, Planning and Research Division", "नीति, योजना तथा अनुसन्धान महाशाखा", "https://mohp.gov.np/pages/policy--planning-and-research-division"],
    ],
  },
  'ministry-industry': {
    proposed: true,
    chart: 'https://moics.gov.np/pages/9545234/',
    directory: 'https://moics.gov.np/our-team/',
    rows: [
      ["Administration, Planning, Monitoring and Evaluation Division", "प्रशासन,योजना तथा अनुगमन मूल्याङ्कन महाशाखा", "https://moics.gov.np/pages/administration--planning-and-monitoring-and-evaluation-division"],
      ["Public Enterprises, Supply Management and Consumer Protection Division", "संस्थान, आपूर्ति व्यवस्थापन तथा उपभोक्ता हित संरक्षण महाशाखा", "https://moics.gov.np/pages/institute--division-of-supply-management-and-consumer"],
      ["Bilateral and Multilateral Trade Division", "द्विपक्षीय तथा बहुपक्षीय व्यापार महाशाखा"],
      ["Industrial Investment Promotion and Industrial Infrastructure Development Division", "औद्योगिक लगानी प्रवर्द्धन तथा औद्योगिक पूर्वाधार विकास महाशाखा", "https://moics.gov.np/pages/industrial-and-investment-promotion-and-industrial-infrastructure-development"],
    ],
  },
  'ministry-infra': {
    chart: 'https://moid.gov.np/pages/organization-structure/',
    directory: 'https://moid.gov.np/our-team/',
    rows: [
      ["Administration Division", "प्रशासन महाशाखा", "https://moid.gov.np/pages/administration-division/"],
      ["Planning, Infrastructure Policy and Monitoring Division", "योजना, पूर्वाधार नीति तथा अनुगमन महाशाखा", "https://moid.gov.np/pages/planning--infrastructure-policy-and-monitoring-division/"],
      ["Development Assistance Coordination Division", "विकास सहायता समन्वय महाशाखा", "https://moid.gov.np/pages/development-assistance-coordination-division/"],
      ["Highways and Alternative Transport Division", "राजमार्ग तथा वैकल्पिक यातायात महाशाखा", "https://moid.gov.np/pages/division-of-highways-and-alternative-transportation/"],
      ["Buildings, Housing and Settlement Development Division", "भवन, आवास तथा बस्ती विकास महाशाखा"],
      ["Urban Development and Waste Management Division", "शहरी विकास तथा फोहोरमैला व्यवस्थापन महाशाखा", "https://moid.gov.np/pages/urban-development-and-waste-management-division-25/"],
      ["Rural Infrastructure Division", "ग्रामीण पूर्वाधार महाशाखा", "https://moid.gov.np/pages/rural-infrastructure-division-27/"],
      ["Water Supply and Sewerage Management Division", "खानेपानी तथा ढल व्यवस्थापन महाशाखा", "https://moid.gov.np/pages/water-and-sewerage-management-division-28/"],
      ["Environment and Climate Change Adaptation Division", "वातावरण तथा जलवायु परिवर्तन अनुकूलन महाशाखा", "https://moid.gov.np/pages/division-of-environment-and-climate-change-adaptation-30/"],
      ["Transport Management and Road Safety Division", "यातायात व्यवस्था तथा सडक सुरक्षा महाशाखा", "https://moid.gov.np/pages/traffic-management-and-road-safety-division-31/"],
      ["Law Division", "कानून महाशाखा"],
    ],
  },
  'ministry-land': {
    proposed: true,
    chart: 'https://molcfaga.gov.np/pages/organizational-structure/',
    directory: 'https://molcfaga.gov.np/',
    rows: [
      ["Land Management Division", "भूमि व्यवस्थापन महाशाखा", "https://molcfaga.gov.np/pages/division-of-land-management"],
      ["Personnel Administration Division", "कर्मचारी प्रशासन महाशाखा"],
      ["Federal Affairs Division", "सङ्‍घीय मामिला महाशाखा"],
      ["Law Division", "कानून महाशाखा", "https://molcfaga.gov.np/pages/legal-division"],
      ["Administrative Reform Division", "प्रशासन सुधार महाशाखा", "https://molcfaga.gov.np/pages/administrative-reforms-division"],
      ["Planning and Development Assistance Coordination Division", "योजना तथा विकास सहायता समन्वय महाशाखा", "https://molcfaga.gov.np/pages/planning-and-development-assistance-coordination-division/"],
    ],
  },
  'ministry-science': {
    proposed: true,
    chart: 'https://mosti.gov.np/pages/organization-structure/',
    directory: 'https://mosti.gov.np/our-team/',
    rows: [
      ["Policy, Planning and Resource Mobilization Division", "नीति, योजना तथा स्रोत परिचालन महाशाखा", "https://mosti.gov.np/pages/policy--planning-and-resource-mobilization-division"],
      ["Administration Division", "प्रशासन महाशाखा", "https://mosti.gov.np/pages/administration-division-11"],
      ["Science, Technology, Research and Innovation Division", "विज्ञान, प्रविधि, अनुसन्धान तथा नवप्रवर्तन महाशाखा", "https://mosti.gov.np/pages/science--technology--research-and-innovation-major-branch-12"],
    ],
  },
  'ministry-women': {
    proposed: true,
    chart: 'https://www.mowcsc.gov.np/pages/mowcgss-organizational-structure-32/',
    directory: 'https://www.mowcsc.gov.np/our-team/',
    rows: [
      ["Administration Division", "प्रशासन महाशाखा"],
      ["Social Affairs Division", "सामाजिक मामिला महाशाखा"],
      ["Women’s Empowerment Division", "महिला सशक्तीकरण महाशाखा", "https://www.mowcsc.gov.np/pages/women-s-powerful-extent-14/"],
    ],
  },
  'ministry-youth': {
    proposed: true,
    chart: 'https://moyle.gov.np/pages/organization-structure/',
    directory: 'https://moyle.gov.np/our-team/',
    rows: [
      ["Administration and Planning Division", "प्रशासन तथा योजना महाशाखा", "https://moyle.gov.np/pages/administration-and-planning-division"],
      ["Labour Relations and Migration Division", "श्रम सम्बन्ध तथा आप्रवासन महाशाखा", "https://moyle.gov.np/pages/labor-relations-and-immigration-division"],
      ["Youth Division", "युवा महाशाखा", "https://moyle.gov.np/pages/youth-division"],
    ],
  },
  'ministry-law': {
    note: 'Section groupings reflect officer assignments. Officers may work across several sections.',
    chart: 'https://www.moljpa.gov.np/about/organization',
    directory: 'https://www.moljpa.gov.np/about/officer',
    rows: [
      ["Legislative Drafting A Division", "कानून तर्जुमा महाशाखा (क)"],
      ["Parliamentary Affairs, Judgment Implementation and Mutual Legal Assistance Division", "संसदीय मामिला, फैसला कार्यान्वयन तथा पारस्परिक कानूनी सहायता महाशाखा"],
      ["International Law and Treaties Division", "अन्तर्राष्ट्रिय कानून तथा सन्धि सम्झौता महाशाखा"],
      ["Planning, Research, Monitoring, Human Rights and Legal Aid Division", "योजना, अनुसन्धान, अनुगमन, मानव अधिकार तथा कानूनी सहायता महाशाखा"],
      ["Legal Advice and Administration Division", "राय तथा प्रशासन महाशाखा"],
      ["Legislative Drafting B Division", "कानून तर्जुमा महाशाखा (ख)"],
    ],
  },
  'ministry-home': {
    chart: 'https://www.moha.gov.np/office-layout',
    directory: 'https://www.moha.gov.np/office-layout',
    rows: [
      ["Security and Coordination Division", "सुरक्षा तथा समन्वय महाशाखा", "https://www.moha.gov.np/office-layout/743"],
      ["Administration Division", "प्रशासन महाशाखा", "https://www.moha.gov.np/office-layout/741"],
      ["Policy, Planning, Monitoring and Evaluation Division", "नीति, योजना अनुगमन तथा मूल्यांकन महाशाखा", "https://www.moha.gov.np/office-layout/740"],
      ["Internal Management Division", "आन्तरिक व्यवस्थापन महाशाखा", "https://www.moha.gov.np/office-layout/742"],
      ["Disaster and Conflict Management Division", "विपद् तथा द्वन्द्व व्यवस्थापन महाशाखा", "https://www.moha.gov.np/office-layout/739"],
      ["Law Division", "कानून महाशाखा", "https://www.moha.gov.np/office-layout/738"],
    ],
  },
  'ministry-energy': {
    chart: 'https://moewri.gov.np/pages/organization-structure/',
    directory: 'https://moewri.gov.np/pages/division-and-sections/',
    rows: [
      ["Water Resources Division", "जलस्रोत महाशाखा"],
      ["Energy Division", "ऊर्जा महाशाखा"],
      ["Planning Division", "योजना महाशाखा"],
      ["Administration Division", "प्रशासन महाशाखा"],
      ["Law and Judgment Implementation Division", "कानून तथा फैसला कार्यान्वयन महाशाखा"],
    ],
  },
  'ministry-opmcm': {
    note: 'Division names follow the published organization chart. Staff records also use earlier titles.',
    chart: 'https://opmcm.gov.np/pages/organization-structure-11-2/',
    directory: 'https://opmcm.gov.np/our-team/',
    rows: [
      ["Economic and Social Development Division", "आर्थिक तथा सामाजिक विकास महाशाखा"],
      ["Law and Judgment Implementation Division", "कानून तथा फैसला कार्यान्वयन महाशाखा"],
      ["Administration Division", "प्रशासन महाशाखा"],
      ["Planning, Monitoring and Results Management Division", "योजना, अनुगमन तथा नतिजा व्यवस्थापन महाशाखा"],
      ["Cabinet Meetings and Constitutional Bodies Division", "मन्त्रिपरिषद् बैठक तथा संवैधानिक निकाय महाशाखा"],
      ["Human Rights and International Treaties Division", "मानव अधिकार तथा अन्तर्राष्ट्रिय सन्धि सम्झौता महाशाखा"],
      ["Governance and National Security Coordination Division", "सुशासन तथा राष्ट्रिय सुरक्षा समन्वय महाशाखा"],
      ["Infrastructure Development Division", "पूर्वाधार विकास महाशाखा"],
      ["Digital Governance and Information Technology Division", "डिजिटल शासन तथा सूचना प्रविधि महाशाखा"],
    ],
  },
  'ministry-finance': {
    chart: 'https://mof.gov.np/pages/organization-structure-15/',
    directory: 'https://mof.gov.np/our-team/',
    rows: [
      ["Revenue Management Division", "राजस्व व्यवस्थापन महाशाखा", "https://mof.gov.np/divisions/rmd/"],
      ["Budget and Programme Division", "बजेट तथा कार्यक्रम महाशाखा", "https://mof.gov.np/divisions/bpd/"],
      ["International Economic Relations Division", "अन्तर्राष्ट्रिय आर्थिक सम्बन्ध महाशाखा", "https://mof.gov.np/divisions/ierd/"],
      ["Financial Sector Management Division", "वित्तीय क्षेत्र व्यवस्थापन महाशाखा"],
      ["Economic Policy Analysis and Research Division", "आर्थिक नीति विश्लेषण तथा अनुसन्धान महाशाखा"],
      ["Public Enterprise Coordination Division", "सार्वजनिक संस्थान समन्वय महाशाखा"],
      ["Planning, Monitoring and Evaluation Division", "योजना, अनुगमन तथा मूल्यांकन महाशाखा", "https://mof.gov.np/divisions/pmed/"],
      ["Administration Division", "प्रशासन महाशाखा", "https://mof.gov.np/divisions/ad/"],
      ["Law and Judgment Implementation Division", "कानून तथा फैसला कार्यान्वयन महाशाखा", "https://mof.gov.np/divisions/ljed/"],
    ],
  },
  'ministry-foreign': {
    chart: 'https://www.mofa.gov.np/pages/organization-structure/',
    directory: 'https://www.mofa.gov.np/pages/division---section---unit/',
    rows: [
      ["Europe Division", "युरोप महाशाखा"],
      ["North and South America Division", "उत्तर तथा दक्षिण अमेरिका महाशाखा"],
      ["International Organization and International Law Division", "अन्तराष्ट्रिय संघ संगठन तथा अन्तराष्ट्रिय कानून महाशाखा"],
      ["Economic Diplomacy Division", "आर्थिक कूटनीति महाशाखा"],
      ["Labour Migration and Nepali Diaspora Coordination Division", "श्रम आप्रवासन तथा नेपाली डायस्पोरा समन्वय महाशाखा"],
      ["Public Diplomacy Division", "सार्वजनिक कूटनीति महाशाखा"],
      ["Policy Planning and Research Division", "नीति योजना तथा अनुसन्धान महाशाखा"],
      ["General Administration Division", "सामान्य प्रशासन महाशाखा"],
      ["South Asia Division", "दक्षिण एसिया महाशाखा"],
      ["North East Asia Division", "उत्तर पूर्व एसिया महाशाखा"],
      ["South East Asia and the Pacific Division", "दक्षिणपूर्व एसिया तथा प्रशान्त महाशाखा"],
      ["Central Asia, West Asia and Africa Division", "मध्य एसिया,पश्चिम एसिया तथा अफ्रिका महाशाखा"],
      ["Protocol Division", "शिष्टाचार महाशाखा"],
      ["UN and the Specialised Agencies Division", "सं रा सं तथा विशिष्टिकृत संघ संस्था महाशाखा"],
      ["Regional Organization Division", "क्षेत्रीय संगठन महाशाखा"],
    ],
  },
}

// Section names follow ministry charts, section listings and staff directories.
// Keys are scoped to the ministry because several division titles recur.
type Section = [english: string, nepali: string]
export const DIVISION_SECTIONS: Record<string, Record<string, Section[]>> = {
  'ministry-home': {
    "Security and Coordination Division": [
      ["Public Security and Crime Control", "शान्ति सुरक्षा तथा अपराध नियन्त्रण"],
      ["Borders and Immigration", "सीमा तथा अध्यागमन"],
      ["Local Administration and Provincial Coordination", "स्थानीय प्रशासन तथा प्रदेश समन्वय"],
      ["Information Coordination and Analysis", "सूचना समन्वय तथा विश्लेषण"],
    ],
    "Administration Division": [
      ["Civil Service Personnel", "निजामती कर्मचारी प्रशासन"],
      ["Information Technology", "सूचना प्रविधि"],
      ["Grievances and Call Centre", "गुनासो व्यवस्थापन तथा कल सेन्टर"],
      ["Police Personnel", "प्रहरी कर्मचारी प्रशासन"],
    ],
    "Policy, Planning, Monitoring and Evaluation Division": [
      ["Policy, Planning and Narcotics Control", "नीति, योजना तथा लागु औषध नियन्त्रण"],
      ["Monitoring, Evaluation and Reporting", "अनुगमन, मूल्यांकन तथा प्रतिवेदन"],
      ["Citizenship and National ID", "नागरिकता तथा राष्ट्रिय परिचयपत्र"],
    ],
    "Internal Management Division": [
      ["Events, Office Management and Stores", "सभा समारोह, कार्यालय व्यवस्थापन तथा जिन्सी"],
      ["Property Management and Decorations", "सम्पत्ति व्यवस्थापन तथा विभूषण"],
      ["Financial Administration", "आर्थिक प्रशासन"],
    ],
    "Disaster and Conflict Management Division": [
      ["Disaster Policy Coordination and International Relations", "विपद् नीति समन्वय तथा अन्तर्राष्ट्रिय सम्बन्ध"],
      ["Disaster Response and Institutional Strengthening", "विपद प्रतिकार्य समन्वय तथा संस्थागत सुदृढीकरण"],
      ["Conflict and Relief Management", "द्वन्द तथा राहत व्यवस्थापन"],
    ],
    "Law Division": [
      ["Human Rights", "मानव अधिकार"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
  },
  'ministry-energy': {
    "Water Resources Division": [
      ["Irrigation and River Management", "सिँचाइ तथा नदी व्यवस्थापन"],
      ["Multipurpose Projects", "बहुउद्देश्यीय आयोजना"],
      ["Hydrology and Climate Change", "जलविज्ञान तथा जलवायु परिवर्तन"],
      ["Environment", "वातावरण"],
    ],
    "Energy Division": [
      ["Energy Development", "ऊर्जा विकास"],
      ["Renewable Energy and Carbon Trading", "नवीकरणीय ऊर्जा तथा कार्बन व्यापार प्रवर्द्धन"],
      ["Project Promotion and Licensing", "आयोजना प्रवर्द्धन तथा अनुमति पत्र"],
      ["Power Trading, Electrification and System Expansion", "विद्युत व्यापार, विद्युतीकरण तथा प्रणाली विस्तार"],
      ["Development Assistance and Coordination", "विकास सहायता तथा समन्वय"],
    ],
    "Planning Division": [
      ["Planning", "योजना"],
      ["Energy Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन (ऊर्जा)"],
      ["Irrigation Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन (सिँचाइ)"],
      ["Disaster Management", "विपद् व्यवस्थापन"],
    ],
    "Administration Division": [
      ["Personnel Administration", "कर्मचारी प्रशासन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Internal Management", "आन्तरिक व्यवस्थापन"],
    ],
    "Law and Judgment Implementation Division": [
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
  },
  'ministry-land': {
    "Land Management Division": [
      ["Land Administration", "भूमि प्रशासन"],
      ["Land Dispute Management", "भूमि समस्या व्यवस्थापन"],
      ["Survey, Geographic Information and Land Use", "नाप नक्सा, भौगोलिक सूचना तथा भूउपयोग"],
    ],
    "Personnel Administration Division": [
      ["Federal and Provincial Personnel", "सङ्‍घीय तथा प्रादेशिक कर्मचारी प्रशासन"],
      ["Local Personnel", "स्थानीय तह कर्मचारी प्रशासन"],
      ["Internal Management", "आन्तरिक व्यवस्थापन"],
      ["Promotions", "बढुवा व्यवस्थापन"],
      ["Library", "पुस्तकालय"],
      ["Financial Administration", "आर्थिक प्रशासन"],
    ],
    "Federal Affairs Division": [
      ["Provincial and Local Coordination", "प्रदेश तथा स्थानीय तह समन्वय"],
      ["Capacity Development", "क्षमता विकास"],
      ["Federal Affairs and Local Resource Mobilisation", "सङ्‍घीय मामिला तथा स्थानीय तह स्रोत परिचालन"],
      ["Disaster Management and Social Inclusion", "विपद् व्यवस्थापन तथा सामाजिक समावेशीकरण"],
    ],
    "Law Division": [
      ["Good Governance", "सुशासन प्रवर्द्धन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
    "Administrative Reform Division": [
      ["Organisation Development", "संगठन विकास"],
      ["Administrative Reform", "प्रशासन सुधार"],
      ["Human Resources and Staff Welfare", "मानव संसाधन तथा कर्मचारी कल्याण"],
    ],
    "Planning and Development Assistance Coordination Division": [
      ["Information Technology", "सूचना प्रविधि"],
      ["Poverty Alleviation and Fund Records", "गरिबी निवारण तथा कोष अभिलेख व्यवस्थापन"],
      ["Cooperative Policy and Coordination", "सहकारी नीति, समन्वय तथा सहजीकरण"],
      ["Planning and Monitoring", "योजना तथा अनुगमन"],
      ["Development Assistance Coordination", "विकास सहायता समन्वय"],
    ],
  },
  'ministry-defence': {
    "Administration and Governance Reform Division": [
      ["Administration", "प्रशासन"],
      ["Governance Reform and Personnel Development", "शासकीय सुधार तथा जनशक्ति विकास"],
      ["Law, Judgment Implementation and Human Rights", "कानून, फैसला कार्यान्वयन तथा मानव अधिकार"],
    ],
    "Policy, Planning and International Coordination Division": [
      ["Policy, Planning and Military Welfare", "नीति, योजना तथा सैनिक कल्याण"],
      ["Peacekeeping Coordination and International Relations", "शान्ति सेना समन्वय तथा अन्तर्राष्ट्रिय सम्बन्ध"],
      ["Information Analysis and Disaster Coordination", "सूचना विश्लेषण तथा विपद् समन्वय"],
    ],
    "Military Management and Coordination Division": [
      ["Logistics and Procurement", "प्रबन्ध तथा खरिद व्यवस्थापन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
    ],
  },
  'ministry-communication': {
    "Administration and Planning Division": [
      ["Administration", "प्रशासन"],
      ["Public Enterprise Coordination", "संस्थान समन्वय"],
      ["Planning, Monitoring and Evaluation", "योजना अनुगमन तथा मूल्यांकन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
    ],
    "Communications Division": [
      ["Audiovisual Media", "श्रव्यदृष्य"],
      ["Press and Information Coordination", "प्रेस तथा सूचना समन्वय"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
    "Frequency Management and Technology Analysis Division": [
      ["Frequency Management and Technology Analysis", "फ्रिक्वेन्सी व्यवस्थापन तथा प्रविधि विश्लेषण"],
      ["Radio Frequency Monitoring", "रेडियो फ्रिक्वेन्सी अनुगमन"],
      ["Information Technology", "सूचना प्रविधि"],
    ],
  },
  'ministry-industry': {
    "Administration, Planning, Monitoring and Evaluation Division": [
      ["Administration", "प्रशासन"],
      ["Statistics and Information Technology", "तथ्यांक तथा सूचना प्रविधि"],
      ["Planning and Budget Management", "योजना तथा बजेट व्यवस्थापन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
      ["Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन"],
    ],
    "Public Enterprises, Supply Management and Consumer Protection Division": [
      ["Supply Policy and Regulation", "आपूर्ति नीति नियमन"],
      ["Consumer Protection and Market Coordination", "उपभोक्ता हित संरक्षण तथा बजार समन्वय"],
      ["Public Enterprise Coordination", "संस्थान समन्वय"],
    ],
    "Bilateral and Multilateral Trade Division": [
      ["Multilateral Trade", "बहुपक्षीय व्यापार"],
      ["Trade Policy and Assistance", "व्यापार नीति तथा व्यापार सहायता"],
      ["China, Other Bilateral and Regional Trade Promotion", "चीन, अन्य द्विपक्षीय तथा क्षेत्रीय व्यापार प्रवर्द्धन"],
      ["Export Promotion and Trade Facilitation", "निकासी प्रवर्द्धन तथा व्यापार सहजीकरण"],
      ["Trade Promotion", "व्यापार प्रवर्द्धन"],
    ],
    "Industrial Investment Promotion and Industrial Infrastructure Development Division": [
      ["Industrial Policy and Facilitation", "औद्योगिक नीति तथा सहजीकरण"],
      ["Foreign Investment and Intellectual Property", "बैदेशिक लगानी तथा बौद्धिक सम्पत्ति"],
      ["Industrial Infrastructure", "औद्योगिक पूर्वाधार"],
      ["Environment", "वातावरण"],
      ["Industrial Quality and Technology", "औद्योगिक गुणस्तर तथा प्रविधि"],
    ],
  },
  'ministry-infra': {
    "Administration Division": [
      ["Personnel Administration", "कर्मचारी प्रशासन"],
      ["Internal and Records Management", "आन्तरिक तथा अभिलेख व्यवस्थापन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Governance, Information and Grievances", "सुशासन, सूचना तथा गुनासो व्यवस्थापन"],
    ],
    "Planning, Infrastructure Policy and Monitoring Division": [
      ["Highways and Transport Planning", "राजमार्ग तथा यातायात योजना"],
      ["Water, Rural and Urban Infrastructure Planning", "खानेपानी, ग्रामीण तथा शहरी पूर्वाधार विकास योजना"],
      ["Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन"],
      ["Policy Development and Evaluation", "नीति निर्माण तथा मूल्याङ्कन"],
    ],
    "Development Assistance Coordination Division": [
      ["Multilateral Development Assistance", "बहुपक्षीय विकास सहायता"],
      ["Bilateral Assistance and Public Private Partnerships", "द्विपक्षीय विकास सहायता तथा सार्वजनिक निजी साझेदारी आयोजना विकास"],
      ["Information Analysis and Artificial Intelligence", "सूचना विश्लेषण तथा कृत्रिम बौद्धिकता"],
    ],
    "Highways and Alternative Transport Division": [
      ["Highways", "राजमार्ग"],
      ["Rail and Water Transport", "रेल्वे तथा जल यातायात"],
      ["Mass Transit and Alternative Transport", "मास ट्रान्जिट तथा वैकल्पिक यातायात"],
      ["Construction and Consultancy Promotion", "निर्माण तथा परामर्श व्यवसाय प्रवर्द्धन"],
    ],
    "Buildings, Housing and Settlement Development Division": [
      ["Buildings and Architecture", "भवन तथा वास्तुकला"],
      ["Settlement Development", "बस्ती विकास"],
      ["Special Structures and Heritage", "विशेष संरचना तथा सम्पदा"],
      ["Housing and Reconstruction", "आवास तथा पुनर्निर्माण"],
    ],
    "Urban Development and Waste Management Division": [
      ["Urban Planning and Land Use", "शहरी योजना तथा भू-उपयोग"],
      ["Urban Infrastructure Development", "शहरी पूर्वाधार विकास"],
      ["Urban Services and Waste Management", "शहरी सेवा तथा फोहोरमैला व्यवस्थापन"],
    ],
    "Rural Infrastructure Division": [
      ["Rural Infrastructure Development", "ग्रामीण पूर्वाधार विकास"],
      ["Intergovernmental Coordination and Capacity Development", "अन्तर तह समन्वय तथा क्षमता विकास"],
      ["Social Development and Gender Inclusion", "सामाजिक विकास तथा लैंगिक समावेशीकरण"],
    ],
    "Water Supply and Sewerage Management Division": [
      ["Water Supply", "खानेपानी"],
      ["Sewerage Management", "ढल व्यवस्थापन"],
      ["Service Regulation and Sector Development", "सेवा नियमन तथा क्षेत्रगत विकास"],
      ["Water Pollution Control", "जल प्रदुषण नियन्त्रण"],
    ],
    "Environment and Climate Change Adaptation Division": [
      ["Climate Change Adaptation", "जलवायु परिवर्तन अनुकूलन"],
      ["Environment", "वातावरण"],
    ],
    "Transport Management and Road Safety Division": [
      ["Public Transport and Vehicle Standards", "सार्वजनिक यातायात व्यवस्थापन तथा सवारी मापदण्ड"],
      ["Road Safety and Traffic Management", "सडक सुरक्षा तथा ट्राफिक व्यवस्थापन"],
      ["Intelligent Transport Systems and Freight Management", "इन्टेलीजेन्ट ट्रान्सपोर्टेशन सिस्टम (आई.टि.एस.) तथा ढुवानी व्यवस्थापन"],
    ],
    "Law Division": [
      ["Law", "कानून"],
      ["Judgment Implementation and Parliamentary Affairs", "फैसला कार्यान्वयन तथा संसदीय मामिला"],
    ],
  },
  'ministry-youth': {
    "Administration and Planning Division": [
      ["Administration", "प्रशासन"],
      ["Policy, Planning and Multilateral Coordination", "नीति, योजना तथा वहुपक्षीय समन्वय"],
      ["Governance and Grievances", "सुशासन तथा गुनासो व्यवस्थापन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
    "Labour Relations and Migration Division": [
      ["Labour Relations and Welfare", "श्रम सम्बन्ध तथा कल्याण"],
      ["Occupational Safety and Child Labour Prevention", "व्यावसायजन्य सुरक्षा तथा बालश्रम निवारण"],
      ["Migration Policy", "आप्रवासन नीति"],
      ["Foreign Employment Management", "वैदेशिक रोजगार व्यवस्थापन"],
    ],
    "Youth Division": [
      ["Skills Development Coordination", "सीप विकास समन्वय"],
      ["Employment Management", "रोजगार व्यवस्थापन"],
      ["Youth Management", "युवा व्यवस्थापन"],
      ["Information Technology and Statistics", "सूचना प्रविधि तथा तथ्याङ्क"],
    ],
  },
  'ministry-education': {
    "Administration Division": [
      ["Personnel Administration", "कर्मचारी प्रशासन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
      ["Internal Management", "आन्तरिक व्यवस्थापन"],
      ["Governance Reform", "शासकीय सुधार"],
    ],
    "Higher and Technical Education Division": [
      ["Higher Education", "उच्च शिक्षा"],
      ["Technical Education", "प्राविधिक शिक्षा"],
      ["Education Counselling, Certification and Scholarships", "शैक्षिक परामर्श, प्रमाणीकरण तथा छात्रवृत्ति"],
      ["Foreign Study Permits", "वैदेशिक अध्ययन अनुमति"],
      ["Information Technology", "सूचना प्रविधि"],
    ],
    "Sports and School Education Division": [
      ["School Education", "विद्यालय शिक्षा"],
      ["Early and Inclusive Education", "प्रारम्भिक तथा समावेशी शिक्षा"],
      ["Volunteering and Private Schools", "स्वयंसेवा परिचालन तथा निजी विद्यालय"],
      ["Sports Promotion", "खेलकुद प्रवर्द्धन"],
      ["Institutional Coordination", "संघसंस्था समन्वय"],
    ],
    "Planning and Monitoring Division": [
      ["Planning and Budget", "योजना तथा बजेट"],
      ["Development Assistance Coordination", "विकास सहायता समन्वय"],
      ["Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन"],
      ["Human Resource Development, Policy and Research", "मानव संसाधन विकास, नीति तथा अनुसन्धान"],
      ["Library Coordination and Records", "पुस्तकालय समन्वय तथा अभिलेख"],
    ],
  },
  'ministry-health': {
    "Administration Division": [
      ["Administration and Human Resources", "प्रशासन तथा मानव संशाधन व्यवस्थापन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Law", "कानून"],
    ],
    "Health, Food Safety and Drug Quality Regulation Division": [
      ["Health Service Standards and Quality Regulation", "स्वास्थ्य सेवा मापदण्ड तथा गुणस्तर नियमन"],
      ["Ayurveda and Alternative Medicine", "आयुर्वेद तथा वैकल्पिक चिकित्सा"],
      ["Food Quality Regulation", "खाद्य गुणस्तर नियमन"],
      ["Drug Quality Regulation", "औषधि गुणस्तर नियमन"],
    ],
    "Public Health Coordination and Information Technology Division": [
      ["Health Coordination, Population and Information", "स्वास्थ्य समन्वय, जनसङ्ख्या तथा सूचना"],
      ["Information Technology and E-Health", "सूचना प्रविधि तथा ई-हेल्थ"],
    ],
    "Policy, Planning and Research Division": [
      ["Policy, Planning and Budget", "नीति, योजना तथा बजेट"],
      ["Monitoring, Evaluation and Research", "अनुगमन, मूल्याङ्कन तथा अनुसन्धान"],
      ["Medical Services and Education", "चिकित्सा सेवा तथा शिक्षा"],
    ],
  },
  'ministry-culture': {
    "Tourism Division": [
      ["Tourism Promotion", "पर्यटन प्रवर्द्धन"],
      ["Statistics and Research", "तथ्याङ्क तथा अनुसन्धान"],
    ],
    "Administration and Planning Division": [
      ["Administration", "प्रशासन"],
      ["Planning and Foreign Assistance", "योजना तथा वैदेशिक सहायता"],
      ["Monitoring and Evaluation", "अनुगमन तथा मूल्याङ्कन"],
      ["Financial Management", "आर्थिक व्यवस्थापन"],
      ["Law", "कानून"],
    ],
    "Civil Aviation Division": [
      ["Aviation Industry and International Relations", "हवाई उद्योग तथा अन्तर्राष्ट्रिय सम्बन्ध"],
      ["Air Safety and Accident Investigation", "हवाई सुरक्षा तथा दुर्घटना जाँच"],
      ["Civil Aviation Oversight", "नागरिक उड्डयन सुपरिवेक्षण"],
    ],
    "Culture Division": [
      ["Culture", "संस्कृति"],
      ["Archaeology and Heritage", "पुरातत्त्व तथा सम्पदा"],
    ],
  },
  'ministry-science': {
    "Policy, Planning and Resource Mobilization Division": [
      ["Policy and Planning", "नीति तथा योजना"],
      ["Monitoring, Evaluation and Statistics", "अनुगमन, मूल्याङ्कन तथा तथ्याङ्क"],
      ["Resource Mobilisation", "स्रोत परिचालन"],
      ["Technology Promotion and Transfer", "प्रविधि प्रवर्द्वन तथा हस्तान्तरण"],
      ["Scientific Talent and Workforce Development", "वैज्ञानिक प्रतिभा खोज तथा जनशक्ति विकास"],
      ["Entrepreneurship and Intellectual Property", "उद्यमशीलता तथा बौद्धिक सम्पत्ति सम्बर्द्वन"],
      ["Foreign and Interagency Coordination", "वैदेशिक तथा अन्तर निकाय समन्वय"],
    ],
    "Administration Division": [
      ["Administration and Good Governance", "प्रशासन तथा सुशासन प्रवर्द्धन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
    ],
    "Science, Technology, Research and Innovation Division": [
      ["Scientific Research", "वैज्ञानिक अनुसन्धान"],
      ["Research and Emerging Technology", "अनुसन्धान तथा नवीनतम प्रविधि"],
      ["Laboratories, Chemicals, Quality and Standards", "प्रयोगशाला, रासायनिक पदार्थ व्यवस्थापन, गुणस्तर तथा मापदण्ड"],
      ["Permits, Regulation and Radiation Safety", "अनुमति, नियमन तथा विकिरण सुरक्षा"],
      ["Information Technology", "सूचना प्रविधि"],
    ],
  },
  'ministry-women': {
    "Administration Division": [
      ["Personnel Administration", "कर्मचारी प्रशासन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Policy, Planning and Monitoring", "नीति, योजना तथा अनुगमन"],
      ["Law and Judgment Implementation", "कानून तथा फैसला कार्यान्वयन"],
      ["Child Protection", "बाल संरक्षण"],
    ],
    "Social Affairs Division": [
      ["Senior Citizen Protection", "ज्येष्ठ नागरिक संरक्षण"],
      ["Associations", "संघ संस्था"],
      ["Disability Rights", "अपाङ्गता अधिकार प्रवर्द्धन"],
      ["Social Security", "सामाजिक सुरक्षा"],
      ["Information Technology", "सूचना प्रविधि"],
    ],
    "Women’s Empowerment Division": [
      ["Gender Mainstreaming", "लैङ्गिक मूलप्रवाहीकरण"],
      ["Gender Violence Prevention", "लैङ्गिक हिंसा निवारण"],
      ["Human Trafficking Control", "मानव बेचबिखन तथा ओसारपसार नियन्त्रण"],
      ["Gender and Sexual Minorities and Equity", "लैङ्गिक तथा यौनिक अल्पसङ्ख्यक र समता"],
      ["Coordination", "समन्वय"],
    ],
  },
  'ministry-law': {
    "Legislative Drafting A Division": [
      ["Legislative Drafting", "तर्जुमा"],
    ],
    "Parliamentary Affairs, Judgment Implementation and Mutual Legal Assistance Division": [
      ["Parliamentary Affairs", "संसदीय मामिला"],
      ["Mutual Legal Assistance", "पारस्परिक कानूनी सहायता"],
    ],
    "International Law and Treaties Division": [
      ["International Law and Treaties", "अन्तर्राष्ट्रिय कानून तथा सन्धि सम्झौता"],
    ],
    "Planning, Research, Monitoring, Human Rights and Legal Aid Division": [
      ["Planning", "योजना"],
      ["Legal Aid", "कानूनी सहायता"],
    ],
    "Legal Advice and Administration Division": [
      ["Internal Administration", "आन्तरिक प्रशासन"],
      ["Legal Advice", "कानूनी राय"],
      ["Justice Administration", "न्याय प्रशासन"],
    ],
    "Legislative Drafting B Division": [
      ["Legislative Drafting", "तर्जुमा"],
    ],
  },
  'ministry-foreign': {
    "Europe Division": [
      ["Eastern Europe", "पूर्वी युरोप"],
      ["Western Europe and EU", "पश्चिम युरोप र ईयू"],
    ],
    "North and South America Division": [
      ["North America", "उत्तर अमेरिका"],
      ["Latin America and Caribbean", "ल्याटिन अमेरिका तथा क्यारेबियन"],
    ],
    "International Organization and International Law Division": [
      ["International Law", "अन्तर्राष्ट्रिय कानून"],
      ["International Organisations", "अन्तर्राष्ट्रिय संघ संस्था"],
    ],
    "Economic Diplomacy Division": [
      ["Tourism Promotion", "पर्यटन प्रवर्द्धन"],
      ["Investment Promotion", "लगानी प्रवर्द्धन"],
      ["Export and Trade Promotion", "निकासी तथा व्यापार प्रवर्द्धन"],
    ],
    "Labour Migration and Nepali Diaspora Coordination Division": [
      ["Labour Migration", "श्रम आप्रवासन"],
      ["Nepali Diaspora Coordination", "नेपाली डायस्पोरा समन्वय"],
    ],
    "Public Diplomacy Division": [
      ["Cultural Diplomacy", "सांस्कृतिक कूटनीति"],
      ["Information, Publications and Conferences", "सूचना तथा प्रकाशन र सम्मेलन"],
    ],
    "Policy Planning and Research Division": [
      ["Policy Analysis and Research", "नीति विश्लेषण तथा अनुसन्धान"],
      ["Planning, Monitoring and Evaluation", "योजना, अनुगमन तथा मूल्याङ्कन"],
    ],
    "General Administration Division": [
      ["Legal Advice and Judgment Implementation", "ऐन, नियम परामर्श तथा फैसला कार्यान्वयन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Assets and Records", "भौतिक सम्पत्ति तथा अभिलेख व्यवस्थापन"],
      ["Internal Personnel Administration", "आन्तरिक कर्मचारी प्रशासन"],
      ["Mission Administration", "नियोग प्रशासन"],
    ],
    "South Asia Division": [
      ["India Political Affairs", "भारत (राजनीतिक)"],
      ["India Economic Affairs", "भारत (आर्थिक)"],
      ["South Asia", "दक्षिण एसिया"],
    ],
    "North East Asia Division": [
      ["China Political Affairs", "चीन (राजनीतिक)"],
      ["China Economic Affairs", "चीन (आर्थिक)"],
      ["North East Asia", "उत्तरपूर्वी एसिया"],
    ],
    "South East Asia and the Pacific Division": [
      ["South East Asia", "दक्षिणपूर्वी एसिया"],
      ["Pacific and Oceania", "प्रशान्त तथा ओसिनिया"],
    ],
    "Central Asia, West Asia and Africa Division": [
      ["West Asia", "पश्चिम एसिया"],
      ["Central Asia and Africa", "मध्य एसिया तथा अफ्रिका"],
    ],
    "Protocol Division": [
      ["Protocol and Hospitality", "शिष्टाचार तथा अतिथि सत्कार"],
      ["Visits and Conferences", "भ्रमण तथा सम्मेलन व्यवस्थापन"],
    ],
    "UN and the Specialised Agencies Division": [
      ["Multilateral Political Affairs", "बहुपक्षीय राजनीतिक मामिला"],
      ["Economic and Social Development and Climate Diplomacy", "आर्थिक सामाजिक विकास तथा जलवायु कूटनीति"],
    ],
    "Regional Organization Division": [
      ["SAARC", "सार्क"],
      ["BIMSTEC and Other Regional Organisations", "बिमस्टेक तथा अन्य क्षेत्रीय संगठन"],
    ],
  },
  'ministry-opmcm': {
    "Economic and Social Development Division": [
      ["Economic Affairs", "आर्थिक मामिला"],
      ["Social Development", "सामाजिक विकास"],
      ["Policy Analysis", "नीति विश्लेषण"],
    ],
    "Law and Judgment Implementation Division": [
      ["Law", "कानून"],
      ["Judgment Implementation", "फैसला कार्यान्वयन"],
    ],
    "Administration Division": [
      ["Administration", "प्रशासन"],
      ["Financial Administration", "आर्थिक प्रशासन"],
      ["Information, Press and Parliamentary Coordination", "सूचना, प्रेस तथा संसद समन्वय"],
    ],
    "Planning, Monitoring and Results Management Division": [
      ["Results Management", "नतिजा व्यवस्थापन"],
      ["Statistics", "तथ्याङ्क"],
      ["Planning and Monitoring", "योजना तथा अनुगमन"],
    ],
    "Cabinet Meetings and Constitutional Bodies Division": [
      ["Cabinet Meetings", "मन्त्रिपरिषद् बैठक"],
      ["Cabinet Committees and Constitutional Bodies", "मन्त्रिपरिषद् समिति तथा संवैधानिक निकाय"],
      ["Prime Minister Secretariat Management", "प्रधानमन्त्री सचिवालय व्यवस्थापन"],
    ],
    "Human Rights and International Treaties Division": [
      ["Human Rights", "मानव अधिकार"],
      ["International Law and Treaties", "अन्तर्राष्ट्रिय कानून र सन्धि सम्झौता"],
      ["Money Laundering Prevention Coordination", "सम्पत्ति शुद्धीकरण निवारण समन्वय"],
    ],
    "Governance and National Security Coordination Division": [
      ["National Security and Provincial Coordination", "राष्ट्रिय सुरक्षा तथा प्रदेश समन्वय"],
      ["Good Governance", "सुशासन प्रवर्द्धन"],
      ["Hello Government", "हेलो सरकार"],
    ],
    "Infrastructure Development Division": [
      ["Major Project Monitoring and Coordination", "ठूला आयोजना अनुगमन तथा समन्वय"],
      ["Environment and Disaster Coordination", "वातावरण तथा विपद् समन्वय"],
      ["Infrastructure Development", "पूर्वाधार विकास"],
    ],
    "Digital Governance and Information Technology Division": [
      ["Information Technology", "सूचना प्रविधि"],
      ["AI and Emerging Technology", "एआई तथा नवीन प्रविधि"],
    ],
  },
  'ministry-finance': {
    'Administration Division': [
      ['Personnel Administration', 'कर्मचारी प्रशासन'],
      ['Financial Administration', 'आर्थिक प्रशासन'],
      ['Information Technology', 'सूचना प्रविधि'],
    ],
    'International Economic Relations Division': [
      ['Social Development', 'सामाजिक विकास'],
      ['Economic Development and Investment Coordination', 'आर्थिक विकास तथा लगानी समन्वय'],
      // The first word of the next section ending in मामिला र पर्यटन is unclear in the scan.
      ['Physical Infrastructure Development', 'भौतिक पूर्वाधार विकास'],
      ['Forests and Environment', 'वन तथा वातावरण'],
      ['Agriculture and Land Management', 'कृषि तथा भूमि व्यवस्थापन'],
      ['Climate Finance', 'जलवायु वित्त'],
    ],
    'Budget and Programme Division': [
      ['Economic Development', 'आर्थिक विकास'],
      ['Infrastructure Development A', 'पूर्वाधार विकास (क)'],
      ['Infrastructure Development B', 'पूर्वाधार विकास (ख)'],
      ['Governance', 'शासकीय व्यवस्था'],
      ['Agriculture, Forests and Environment', 'कृषि, वन, वातावरण'],
      ['Constitutional Bodies', 'संवैधानिक निकाय'],
      ['Budget System Reform', 'बजेट प्रणाली सुधार'],
      ['Social Development', 'सामाजिक विकास'],
      ['Central Budget Management, Security and Foreign Affairs', 'केन्द्रीय बजेट व्यवस्थापन तथा सुरक्षा र परराष्ट्र'],
      ['Fiscal Transfers', 'वित्तीय हस्तान्तरण'],
      ['Revenue Sharing', 'राजस्व बाँडफाँट'],
      ['Public Financial Management Reform', 'सार्वजनिक वित्त व्यवस्थापन सुधार'],
    ],
    'Law and Judgment Implementation Division': [
      ['Law and Judgment Implementation', 'कानून तथा फैसला कार्यान्वयन'],
    ],
    'Financial Sector Management Division': [
      ['Banks and Financial Institutions', 'बैंक तथा वित्तीय संस्था'],
      ['Insurance and Non-Banking Institutions', 'बीमा तथा गैर बैंकिङ'],
      ['Microfinance and Financial Sector Coordination', 'लघुवित्त तथा वित्तीय क्षेत्र समन्वय'],
    ],
    'Planning, Monitoring and Evaluation Division': [
      ['Budget Monitoring', 'बजेट अनुगमन'],
      ['Plan Monitoring', 'योजना अनुगमन'],
      ['Revenue Monitoring', 'राजस्व अनुगमन'],
    ],
    'Economic Policy Analysis and Research Division': [
      ['Economic Analysis', 'आर्थिक विश्लेषण'],
      ['Policy Research', 'नीति अनुसन्धान'],
      ['Public Debt Management', 'सार्वजनिक ऋण व्यवस्थापन'],
      ['Macroeconomic Risk Management', 'समष्टिगत आर्थिक जोखिम व्यवस्थापन'],
      ['Economic Lab', 'इकोनोमिक ल्याब'],
    ],
    'Public Enterprise Coordination Division': [
      ['Public Enterprise Coordination', 'सार्वजनिक संस्थान समन्वय'],
      ['Government Investment Management', 'सरकारी लगानी व्यवस्थापन'],
      ['Public Enterprise Monitoring, Evaluation and Regulation', 'सार्वजनिक संस्थान अनुगमन, मूल्याङ्कन तथा नियमन'],
    ],
    'Revenue Management Division': [
      ['Customs Coordination and Trade Facilitation', 'भन्सार समन्वय तथा व्यापार सहजीकरण'],
      ['Domestic Revenue Mobilisation', 'आन्तरिक राजस्व परिचालन'],
      ['Non-Tax Revenue Management', 'गैर कर राजस्व व्यवस्थापन'],
      ['Revenue Policy Analysis', 'राजस्व नीति विश्लेषण'],
    ],
  },
  'ministry-agriculture': {
    'Administration Division': [
      ['Personnel Administration (Agriculture)', 'कर्मचारी प्रशासन (कृषि)'],
      ['Personnel Administration (Forests)', 'कर्मचारी प्रशासन (वन)'],
      ['Internal Management and Information Technology', 'आन्तरिक व्यवस्थापन तथा सूचना प्रविधि'],
      ['Governance Reform and Human Resource Development', 'शासकीय सुधार तथा मानव संसाधन विकास'],
      ['Financial Administration', 'आर्थिक प्रशासन'],
      ['Law and Judgment Implementation (Agriculture)', 'कानून तथा फैसला कार्यान्वयन (कृषि)'],
      ['Law and Judgment Implementation (Forests)', 'कानून तथा फैसला कार्यान्वयन (वन)'],
    ],
    'Planning and Monitoring Division': [
      ['Policy and Intergovernmental Coordination', 'नीति तथा अन्तर तह समन्वय'],
      ['Monitoring and Evaluation (Agriculture)', 'अनुगमन तथा मूल्याङ्कन (कृषि)'],
      ['Monitoring and Evaluation (Forests)', 'अनुगमन तथा मूल्याङ्कन (वन)'],
      ['Planning and Budget (Agriculture)', 'योजना तथा बजेट (कृषि)'],
      ['Planning and Budget (Forests)', 'योजना तथा बजेट (वन)'],
      ['Statistics and Analysis', 'तथ्याङ्क तथा विश्लेषण'],
      ['Parliamentary Affairs, Gender and Inclusion', 'संसद मामिला, लैङ्गिक तथा समावेशी'],
    ],
    'Animal Health and Livestock Services Division': [
      ['Animal Genetics and Feed Management', 'पशु आनुवंशिक तथा आहारा व्यवस्थापन'],
      ['Development Coordination and Technology Promotion', 'विकास समन्वय तथा प्रविधि प्रवर्द्धन'],
      ['Veterinary Medicine and Disease Control', 'पशु चिकित्सा तथा रोग नियन्त्रण'],
      ['Veterinary Public Health and Quality Regulation', 'भेटेरिनरी जनस्वास्थ्य तथा गुणस्तर नियमन'],
    ],
    'Agriculture and Livestock Business Promotion Division': [
      ['Credit, Insurance and Disaster Management', 'कर्जा, बीमा तथा विपद् व्यवस्थापन'],
      ['Agriculture and Livestock Business and Trade Promotion', 'कृषि, पशुपन्छी व्यवसाय तथा व्यापार प्रवर्द्धन'],
      ['Agricultural Engineering', 'कृषि इन्जिनियरिङ'],
      ['Quarantine Coordination', 'क्वारेन्टाइन समन्वय'],
    ],
    'Climate Change Management Division': [
      ['Emissions Reduction and Carbon Trading', 'उत्सर्जन न्यूनीकरण तथा कार्बन व्यापार'],
      ['Climate Technology and Adaptation', 'जलवायु प्रविधि तथा अनुकूलन'],
      ['Climate Change and Resilience', 'जलवायु परिवर्तन तथा उत्थानशीलता'],
      ['Climate Finance and Development Coordination', 'जलवायु वित्त तथा विकास समन्वय'],
      ['Emissions Measurement and Transparency', 'उत्सर्जन मापन तथा पारदर्शिता'],
      ['Climate Science and Aviation Weather Regulation', 'जलवायु विज्ञान तथा उड्डयन मौसम नियमन'],
    ],
    'Forest Biodiversity and Watershed Management Division': [
      ['Forest Land Use', 'वन क्षेत्र भू-उपयोग'],
      ['National Forests', 'राष्ट्रिय वन'],
      ['Community-Based Forestry and Enterprise', 'समुदायमा आधारित वन तथा उद्यम'],
      ['Watersheds and Soil Conservation', 'जलाधार तथा भू-संरक्षण'],
      ['Biodiversity and Biosafety', 'जैविक विविधता तथा जैविक सुरक्षा'],
    ],
    'Agriculture Development and Food Security Division': [
      ['Agricultural Input Management', 'कृषि सामग्री व्यवस्थापन'],
      ['Food and Nutrition Security', 'खाद्य तथा पोषण सुरक्षा'],
      ['Agricultural Biodiversity and Agroforestry Promotion', 'कृषि जैविक विविधता तथा कृषि वन व्यवसाय प्रवर्द्धन'],
      ['Food Processing Technology', 'खाद्य प्रशोधन प्रविधि'],
      ['Development Assistance Coordination (Agriculture)', 'विकास सहायता समन्वय (कृषि)'],
    ],
  },
}

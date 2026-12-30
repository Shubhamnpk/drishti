import type { OrgNode } from './organogram'
import { localizeDigits, type Locale } from './i18n'
import { MINISTRY_BY_NAME } from './federal-ministries'
import { DIVISIONS } from './organogram-divisions'
import { departmentTranslations } from './organogram-departments-ne'
import { organogramKind, ORG_KIND_NE } from './organogram-labels'

// Nepali display translations of the existing records; no change to source facts,
// identifiers, links, officeholders, or official English data. Unknown text stays original.
const summaries: Record<string, string> = {
  'regional-broadcasting': 'सार्वजनिक सेवा प्रसारण नेपाल अन्तर्गत रेडियो नेपालले सातै प्रदेशमा प्रादेशिक प्रसारण कार्यालय सञ्चालन गर्छ।',
  constitution: 'संविधानले राज्यशक्ति संघ, प्रदेश र स्थानीय तहमा विभाजन गर्छ। व्यवस्थापिकाले कानुन बनाउँछ र खर्च स्वीकृत गर्छ, कार्यपालिकाले सार्वजनिक स्रोतको प्रशासन गर्छ र न्यायपालिकाले स्वतन्त्र रूपमा मुद्दाको निर्णय गर्छ। रेखाहरूले संवैधानिक सम्बन्ध र संस्थागत समूह देखाउँछन्; तिनले शाखाहरूलाई शक्तिका आधारमा क्रमबद्ध गर्दैनन्।',
  'state-people': 'सार्वभौमसत्ता नेपाली जनतामा निहित छ। सरकारका तीन तह संघ, प्रदेश र स्थानीय तह हुन्। प्रत्येक जिल्लामा सेवा दिने कार्यालय पत्ता लगाउन जिल्ला समन्वयलाई यहाँ छुट्टै देखाइएको छ।',
  executive: 'अङ्कहरूले संघीय, प्रादेशिक र स्थानीय तह जनाउँछन्। प्रत्येक तहका आफ्नै संवैधानिक अधिकार छन्। अनुसूची ५–९ ले एकल तथा साझा अधिकार बाँडफाँट गर्छन्। धारा २३२ ले सहकारिता, सहअस्तित्व र समन्वयको अपेक्षा गर्छ।',
  'federal-executive': 'राष्ट्रपति राष्ट्रप्रमुख हुन्। राष्ट्रपतिको अनुपस्थिति वा पद रिक्त हुँदा उपराष्ट्रपतिले कार्य गर्छन्। P1–P3 ले औपचारिक मर्यादाक्रम देखाउँछन्। धारा ७६ बमोजिम राष्ट्रपतिले प्रधानमन्त्री नियुक्त गर्छन्। धारा ७५ अनुसार संघीय कार्यकारी अधिकार मन्त्रिपरिषद्ले प्रयोग गर्छ।',
  president: 'राष्ट्रपति राष्ट्रप्रमुख र नेपाली सेनाका परमाधिपति हुन्। धारा ६६ अनुसार सामान्यतः मन्त्रिपरिषद्को सिफारिसमा कार्य गर्छन्। छुट्टै निर्वाचित उपराष्ट्रपतिले राष्ट्रपतिको अनुपस्थिति वा पद रिक्त हुँदा कार्य गर्छन्। धारा ७६ अनुसार राष्ट्रपतिले प्रधानमन्त्री नियुक्त गर्छन्। प्रधानमन्त्रीले मन्त्रिपरिषद्को नेतृत्व गर्छन् र प्रतिनिधि सभाको विश्वास कायम राख्नुपर्छ।',
  'vice-president': 'राष्ट्रपतिकै निर्वाचक मण्डलबाट छुट्टै निर्वाचित हुन्छन्। राष्ट्रपतिको अनुपस्थिति वा पद रिक्त हुँदा उपराष्ट्रपतिले राष्ट्रपतिको कार्य सम्पादन गर्छन्।',
  pm: 'सरकार प्रमुख र संघीय कार्यकारी अधिकार निहित रहेको मन्त्रिपरिषद्का अध्यक्ष हुन्। धारा ७६ को प्रक्रिया अनुसार राष्ट्रपतिले प्रधानमन्त्री नियुक्त गर्छन्। प्रतिनिधि सभाले सरकारप्रति विश्वास रहेको वा नरहेको निर्धारण गर्छ।',
  legislature: 'संघीय संसद् दुई सदनको छ: प्रतिनिधि सभा र राष्ट्रिय सभा। सातै प्रदेशमा एक सदनात्मक प्रदेश सभा र प्रत्येक स्थानीय तहमा नगर सभा वा गाउँ सभा पनि छन्।',
  parliament: 'प्रतिनिधि सभा र राष्ट्रिय सभा मिलेर बनेको दुई सदनात्मक संघीय व्यवस्थापिका हो। विनियोजन कानुनमार्फत संसद्ले संघीय खर्च स्वीकृत गर्छ। राष्ट्रपतिबाट प्रमाणीकरण हुनुअघि दुवै सदनले सामान्यतः विधेयक विचार गर्छन्। अर्थ विधेयकमा राष्ट्रिय सभाले १५ दिनभित्र सुझावसहित फिर्ता पठाउन सक्छ। प्रतिनिधि सभाले यसको स्वीकृतिबिना पनि अघि बढ्न सक्छ।',
  hor: 'मतदाताले १६५ सदस्य एकल निर्वाचन क्षेत्रबाट र ११० सदस्य समानुपातिक प्रणालीबाट निर्वाचित गर्छन्। सामान्य कार्यकाल पाँच वर्ष हो। प्रधानमन्त्रीले यस सभाको विश्वास कायम राख्नुपर्छ।',
  na: 'माथिल्लो सदन स्थायी सदन हो। ५६ सदस्य प्रदेशका निर्वाचक मण्डलबाट निर्वाचित हुन्छन् र ३ सदस्य नेपाल सरकारको सिफारिसमा राष्ट्रपतिबाट मनोनीत हुन्छन्। प्रत्येक दुई वर्षमा एक तिहाइ सदस्य फेरिन्छन्, त्यसैले प्रत्येक सदस्यको कार्यकाल छ वर्ष हुन्छ।',
  judiciary: 'नियमित अदालतहरू सर्वोच्च अदालत, उच्च अदालत र जिल्ला अदालत हुन्। धारा २१७ अन्तर्गत स्थानीय न्यायिक समितिले तोकिएका विवाद समाधान गर्छन्। तिनका निर्णयउपर जिल्ला अदालतमा पुनरावेदन लाग्छ।',
  'supreme-court': 'नेपालको सर्वोच्च अदालत र संविधानको संरक्षक हो। संवैधानिक परिषद्को सिफारिसमा राष्ट्रपतिबाट नियुक्त हुने प्रधान न्यायाधीशले न्यायपालिकाको नेतृत्व गर्छन् र उच्च तथा जिल्ला अदालतको सुपरिवेक्षण तथा पुनरावेदकीय अधिकार प्रयोग गर्छन्।',
  'high-courts': 'सातै प्रदेशमा सर्वोच्च अदालत अन्तर्गत एक–एक उच्च अदालत छ। उच्च अदालतले जिल्ला अदालतबाट आएका पुनरावेदन सुनुवाइ गर्छ, प्रदेशभित्र रिट जारी गर्छ र आफ्नो क्षेत्राधिकारका जिल्ला अदालत तथा न्यायिक निकायको सुपरिवेक्षण गर्छ।',
  'district-courts': '७७ वटै जिल्लामा एक–एक जिल्ला अदालत छ, जुन सम्बन्धित उच्च अदालतको पुनरावेदकीय तथा सुपरिवेक्षण क्षेत्राधिकारभित्र पर्छ। प्रारम्भिक देवानी र फौजदारी मुद्दा तथा स्थानीय न्यायिक समितिका निर्णयउपरको पुनरावेदन सुनुवाइ गर्छ।',
  'council-of-ministers': 'प्रधानमन्त्री संघीय मन्त्रिपरिषद्का अध्यक्ष हुन्। प्रधानमन्त्रीको सिफारिसमा राष्ट्रपतिले मन्त्री नियुक्त गर्छन्। संविधानले तोकेको २५ जनाको सीमामा प्रधानमन्त्री पनि पर्छन्। मन्त्रिपरिषद् संघीय संसद्प्रति सामूहिक रूपमा उत्तरदायी हुन्छ।',
  'district-assembly': 'जिल्लाका नगर प्रमुख, उपप्रमुख, गाउँपालिका अध्यक्ष र उपाध्यक्ष सम्मिलित जिल्ला सभा गठन हुन्छ। सभाले जिल्ला समन्वय समिति निर्वाचित गर्छ।',
  'chief-attorney': 'प्रत्येक प्रदेशमा मुख्य न्यायाधिवक्ता हुन्छन्, जो प्रदेश सरकारका कानुनी सल्लाहकार र महान्यायाधिवक्ता मातहत हुन्छन्। मुख्यमन्त्रीको सिफारिसमा प्रदेश प्रमुखले नियुक्त गर्छन्।',
  'judicial-service-commission': 'प्रधान न्यायाधीशको अध्यक्षतामा गठन हुने आयोगले संघीय न्याय सेवाका राजपत्राङ्कित अधिकृतको नियुक्ति, सरुवा, बढुवा र विभागीय कारबाहीको सिफारिस गर्छ। जिल्ला न्यायाधीश पदका लागि प्रतियोगितात्मक परीक्षा पनि सञ्चालन गर्छ।',
  'judicial-council': 'प्रधान न्यायाधीशको अध्यक्षतामा रहने संवैधानिक निकाय, जसले सर्वोच्च अदालतका न्यायाधीश नियुक्ति, उच्च अदालतका न्यायाधीश सरुवा र न्यायाधीशमाथिको अनुशासनात्मक कारबाही सिफारिस गर्छ।',
  constitutional: 'तीन शाखामाथि निगरानी गर्न, निर्वाचन सञ्चालन गर्न, सार्वजनिक खर्चको लेखापरीक्षण गर्न र मौलिक हक संरक्षण गर्न संविधानले स्थापना गरेका स्वतन्त्र आयोग तथा कार्यालयहरू।',
  'election-commission': 'संघीय, प्रादेशिक र स्थानीय निर्वाचन सञ्चालन, मतदाता नामावली व्यवस्थापन, राजनीतिक दल दर्ता तथा निर्वाचन खर्च अनुगमन गर्छ। प्रमुख निर्वाचन आयुक्त र अन्य चार आयुक्तको नेतृत्वमा सञ्चालन हुन्छ।',
  ciaa: 'अख्तियारका नामले चिनिने भ्रष्टाचारविरुद्धको निकाय हो। पदाधिकारीबाट भएको अख्तियार दुरुपयोग र भ्रष्टाचार अनुसन्धान गर्छ, विशेष अदालतमा मुद्दा चलाउन सक्छ तथा सार्वजनिक खर्चको निवारक अनुगमन गर्छ।',
  'auditor-general': 'संघीय, प्रादेशिक र स्थानीय सरकारी कार्यालय, सार्वजनिक संस्थान तथा सार्वजनिक कोष प्राप्त गर्ने संस्थाको लेखापरीक्षण गरी राष्ट्रपतिसमक्ष र संसद्मा निष्कर्ष प्रस्तुत गर्छ।',
  'public-service-commission': 'संघीय निजामती सेवाका लागि प्रतियोगितात्मक परीक्षा सञ्चालन गरी उम्मेदवार सिफारिस गर्छ, प्रदेश र स्थानीय लोक सेवा आयोगको निगरानी गर्छ तथा निजामती सेवा कानुन र बढुवाका मापदण्डमा सल्लाह दिन्छ।',
  'human-rights-commission': 'मौलिक हकको संरक्षण अनुगमन गर्छ, मानव अधिकार उल्लङ्घनबारे अनुसन्धान गर्छ र सरकार, अदालत तथा संसद्लाई सिफारिस दिन्छ।',
  'fiscal-commission': 'प्राकृतिक स्रोतबाट प्राप्त राजस्व बाँडफाँटबारे सल्लाह दिन्छ र संघ, प्रदेश तथा स्थानीय तहबीच वित्तीय समानीकरण र सशर्त अनुदान सिफारिस गर्छ।',
  'attorney-general': 'प्रधानमन्त्रीको सिफारिसमा राष्ट्रपतिले महान्यायाधिवक्ता नियुक्त गर्छन्। महान्यायाधिवक्ता नेपाल सरकारका मुख्य कानुनी सल्लाहकार हुन् र कानुनी कारबाहीमा सरकारको प्रतिनिधित्व गर्छन्।',
  'national-commissions': 'विशेष संवैधानिक आयोगहरूले महिला, दलित, आदिवासी जनजाति, मधेशी, थारू, मुस्लिम, अपाङ्गता भएका व्यक्ति र अन्य समावेशीकरण समूहका अधिकारको अनुगमन तथा प्रवर्द्धन गर्छन्।',
  'federal-government': 'राष्ट्रिय क्षेत्राधिकार भएका संस्थाहरू यस समूहमा छन्। संसद्ले संघीय कानुन बनाउँछ र खर्च स्वीकृत गर्छ। मन्त्रिपरिषद्ले संघीय प्रशासन सञ्चालन गर्छ। अदालतहरूले स्वतन्त्र न्यायिक अधिकार प्रयोग गर्छन्।',
  'provincial-government': 'सात प्रदेशले निर्वाचित प्रदेश सभा र मुख्यमन्त्रीको नेतृत्वमा रहेको मन्त्रिपरिषद्मार्फत संविधानमा सूचीकृत अधिकार प्रयोग गर्छन्। प्रदेश प्रमुखले संघीय सरकारको प्रतिनिधित्व गर्छन्। उच्च अदालतले राष्ट्रिय न्यायपालिका अन्तर्गत प्रदेशमा सेवा दिन्छ।',
  'provincial-executive': 'सातै प्रदेशको कार्यकारी अधिकार मुख्यमन्त्रीको नेतृत्वमा रहेको प्रदेश मन्त्रिपरिषद्मा निहित हुन्छ। प्रदेश प्रमुखले संघीय सरकारको प्रतिनिधित्व गर्छन्।',
  governor: 'राष्ट्रपतिले प्रत्येक प्रदेशमा संघीय प्रतिनिधि नियुक्त गर्छन्। प्रदेश प्रमुखले सामान्यतः प्रदेश मन्त्रिपरिषद्को सिफारिस र सम्मतिमा कार्य गर्छन्। मुख्यमन्त्रीको नियुक्ति धारा १६८ बमोजिम हुन्छ।',
  'chief-minister': 'धारा १६८ बमोजिम प्रदेश प्रमुखले मुख्यमन्त्री नियुक्त गर्छन्। मुख्यमन्त्री प्रदेश मन्त्रिपरिषद्का अध्यक्ष हुन् र प्रदेश सभाको विश्वास कायम राख्नुपर्छ।',
  'provincial-ministry': 'प्रत्येक प्रदेशले आफ्ना मन्त्रालयको कार्यक्षेत्र निर्धारण गर्छ। मुख्यमन्त्रीसहित मन्त्रिपरिषद्को सदस्य सङ्ख्या प्रदेश सभा सदस्य सङ्ख्याको बढीमा २० प्रतिशत हुन सक्छ। एउटै मन्त्रीले धेरै कार्यभार सम्हाल्न सक्छन्। प्रदेश विस्तार गर्दा त्यहाँका मन्त्रालय देखिन्छन्।',
  'province-services': 'प्रदेशहरूले आफ्नै मन्त्रालय र निर्देशनालयमार्फत क्षेत्रीय सेवा सञ्चालन गर्छन्। यी उदाहरणहरूले सेवा प्रवाह गर्ने तरिका देखाउँछन्। कार्यालयका नाम र मातहत सम्बन्ध प्रदेशअनुसार फरक हुन्छन्।',
  'provincial-assembly': 'प्रत्येक प्रदेशमा प्रत्यक्ष र समानुपातिक निर्वाचनको मिश्रित प्रणालीबाट पाँच वर्षका लागि निर्वाचित एक सदनात्मक सभा हुन्छ। सभाले प्रादेशिक विषयमा कानुन बनाउँछ, बजेट स्वीकृत गर्छ र प्रदेश मन्त्रिपरिषद्लाई उत्तरदायी बनाउँछ।',
  'district-government': 'जिल्लाहरू प्रशासनिक तथा समन्वय क्षेत्र हुन्। धारा ५६(४) अनुसार जिल्ला सभा स्थानीय सरकारको अङ्ग हो। यस समूहले एउटै क्षेत्रका अदालत र क्षेत्रीय कार्यालय पनि देखाउँछ, जसका आआफ्नै अधिकार छन्।',
  dao: 'संघीय गृह मन्त्रालयबाट नियुक्त प्रमुख जिल्ला अधिकारीले यसको नेतृत्व गर्छन्। कार्यालयले शान्ति सुरक्षा कायम गर्छ, विपद् प्रतिकार्य समन्वय गर्छ, सरकारी निर्देशन कार्यान्वयन गर्छ र जिल्लाका संघीय, प्रादेशिक तथा स्थानीय निकायबीच सहकार्य गराउँछ।',
  dcc: 'जिल्ला सभाले योग्य स्थानीय सभा सदस्यबाट पाँच वर्षका लागि बढीमा नौ सदस्य निर्वाचित गर्छ। तिनमा प्रमुख, उपप्रमुख, कम्तीमा तीन महिला र कम्तीमा एक दलित वा अल्पसङ्ख्यक सदस्य हुन्छन्। समितिले जिल्ला सभाका कार्य सम्पादन गर्छ।',
  'district-offices': 'जिल्लास्तरमा जिल्ला प्रहरी कार्यालय, कोष तथा लेखा नियन्त्रक कार्यालय, मालपोत कार्यालय, स्वास्थ्य कार्यालय, शिक्षा विकास तथा समन्वय इकाइ, कृषि ज्ञान केन्द्र तथा संघीय र प्रादेशिक मन्त्रालयका कार्यालयहरूले सेवा प्रवाह गर्छन्।',
  'local-government': 'सरकारको तेस्रो तहमा ६ महानगरपालिका, ११ उपमहानगरपालिका, २७६ नगरपालिका र ४६० गाउँपालिकासहित ७५३ स्थानीय तह छन्। प्रत्येकमा निर्वाचित कार्यपालिका, सभा, न्यायिक समिति र वडा समिति हुन्छन्।',
  'local-executive-tier': 'नेपालका ७५३ स्थानीय तहमा कार्यकारी अधिकार निर्वाचित नगर प्रमुख वा अध्यक्षको नेतृत्वमा रहेको नगर कार्यपालिका वा गाउँ कार्यपालिकाले प्रयोग गर्छ।',
  'local-executive': 'पाँच वर्षका लागि प्रत्यक्ष निर्वाचित स्थानीय तहको प्रमुख हो: महानगरपालिका, उपमहानगरपालिका र नगरपालिकामा नगर प्रमुख तथा गाउँपालिकामा अध्यक्ष। नगर वा गाउँ कार्यपालिकाको नेतृत्व गर्छन्; उपप्रमुख वा उपाध्यक्षले सहयोग गर्छन्।',
  'local-assembly': 'प्रत्येक स्थानीय तहको व्यवस्थापिका हो। नगर प्रमुख वा अध्यक्ष, उपप्रमुख वा उपाध्यक्ष, वडा अध्यक्ष र वडा सदस्यबाट बनेको सभाले स्थानीय बजेट, कर, योजना र स्थानीय कानुन स्वीकृत गर्छ।',
  'ward-committee': 'वडा सबैभन्दा सानो निर्वाचित एकाइ हो। मतदाताले वडा अध्यक्ष र चार वडा सदस्य निर्वाचित गर्छन्। समितिले स्थानीय सभाभित्र काम गर्छ र वडा कार्यालय सिफारिस, दर्ता तथा प्रमाणपत्रलगायत स्थानीय सेवाको पहिलो सम्पर्क केन्द्र हुन्छ।',
  'judicial-committee': 'यस स्थानीय निकायले कानुनले तोकेको क्षेत्राधिकारभित्र विवाद समाधान गर्छ। यो भाग १७ अन्तर्गतको स्थानीय सरकारको निकाय हो र तीन तहका अदालतभन्दा अलग छ। प्रत्येक नगरपालिका वा गाउँपालिकामा तीन सदस्यीय समिति हुन्छ। नगर उपप्रमुख वा गाउँपालिका उपाध्यक्ष संयोजक हुन्छन्। स्थानीय सभाले आफ्ना दुई सदस्य निर्वाचित गरी संयोजकसँग राख्छ।',
  'local-offices': 'स्थानीय तहले शिक्षा, स्वास्थ्य, खानेपानी तथा सरसफाइ, कृषि, सामाजिक सुरक्षा, जग्गा, योजना र विपद् व्यवस्थापनका प्रशासनिक शाखा सञ्चालन गर्छन्। वडा कार्यालय स्थानीय बासिन्दाका लागि पहिलो सम्पर्क केन्द्र हो।',
  'constitutional-council': 'प्रधानमन्त्रीको अध्यक्षतामा प्रधान न्यायाधीश, सभामुख, राष्ट्रिय सभा अध्यक्ष, विपक्षी दलका नेता र उपसभामुख सदस्य रहन्छन्। संवैधानिक निकायका नियुक्ति सिफारिस गर्छ। प्रधान न्यायाधीश सिफारिस गर्दा धारा २८४(२) अनुसार कानुन तथा न्याय मन्त्री पनि सदस्य हुन्छन्।',
  'national-security-council': 'प्रधानमन्त्रीको अध्यक्षतामा रक्षा, गृह, परराष्ट्र र अर्थ मन्त्री, मुख्यसचिव तथा प्रधान सेनापति सदस्य हुन्छन्। राष्ट्रिय सुरक्षा नीति र नेपाली सेना परिचालनबारे मन्त्रिपरिषद्लाई सिफारिस गर्छ।',
  'constitutional-bench': 'प्रधान न्यायाधीशको नेतृत्वमा सर्वोच्च अदालतको विशेष पाँच न्यायाधीशको इजलास हो। संघ, प्रदेश र स्थानीय तहबीचको क्षेत्राधिकार विवाद तथा संघीय वा प्रादेशिक कानुनको संवैधानिकताबारे सुनुवाइ गर्छ।',
  'foreign-employment-tribunal': 'वैदेशिक रोजगार ऐनले न्यायाधिकरणलाई तोकेका मुद्दाको सुनुवाइ गर्छ। वैदेशिक रोजगार विभागले उजुरीको अनुसन्धान छुट्टै गर्छ।',
  'special-courts': 'विशेष अदालत (अख्तियारका भ्रष्टाचार र सम्पत्ति शुद्धीकरण मुद्दा हेर्ने), प्रशासकीय अदालत, श्रम अदालत, राजस्व न्यायाधिकरण र वैदेशिक रोजगार न्यायाधिकरणलगायत विशेष न्यायिक निकायहरू।',
  'provincial-high-courts': 'विराटनगर, जनकपुर, पाटन, पोखरा, तुलसीपुर, सुर्खेत र दिपायलमा रहेका सात उच्च अदालतले सम्बन्धित प्रदेशमा पुनरावेदकीय र रिट क्षेत्राधिकार प्रयोग गर्छन्।',
  'comm-women': 'महिला अधिकारसम्बन्धी नीति तर्जुमा गर्छ, लैङ्गिक हिंसाका मुद्दा अनुगमन गर्छ र महिला सशक्तीकरणबारे सरकारलाई सल्लाह दिन्छ।',
  'comm-dalit': 'जातीय विभेद र छुवाछुतविरुद्धका कानुन कार्यान्वयनको अनुगमन गर्छ र दलित सशक्तीकरणका नीति सिफारिस गर्छ।',
  'comm-inclusion': 'खस आर्य, पिछडिएको वर्ग, अपाङ्गता भएका व्यक्ति, ज्येष्ठ नागरिक र सीमान्तकृत समुदायका अधिकार अध्ययन र संरक्षण गर्छ।',
  'comm-janajati': 'आदिवासी जनजातिको सांस्कृतिक, भाषिक तथा संवैधानिक अधिकारको संरक्षण र प्रवर्द्धन गर्छ।',
  'comm-madhesi': 'मधेशी समुदायको समावेशीकरण, संस्कृति संरक्षण र सामाजिक–आर्थिक उन्नतिका उपाय अनुगमन र सिफारिस गर्छ।',
  'comm-tharu': 'थारू समुदायको इतिहास, भाषा, संस्कृति र समावेशीकरणको अधिकार संरक्षण गर्छ।',
  'comm-muslim': 'मुस्लिम समुदायको सामाजिक–आर्थिक अवस्था अध्ययन गर्छ र संवैधानिक अधिकार तथा समावेशीकरणको संरक्षण गर्छ।',
  'seven-provinces': 'नेपालका सात संघीय प्रदेश कोशी, मधेश, बागमती, गण्डकी, लुम्बिनी, कर्णाली र सुदूरपश्चिम हुन्। प्रत्येकमा निर्वाचित प्रदेश सभा, प्रदेश मन्त्रिपरिषद्, प्रदेश प्रमुख र उच्च अदालत छन्।',
  'provincial-ppsc': 'सातै प्रदेशका स्वतन्त्र योग्यता आधारित भर्ती आयोग हुन्, जसले प्रदेश र स्थानीय सरकारका कर्मचारीका लागि निजामती सेवा परीक्षा सञ्चालन गर्छन्।',
  'dist-malpot': 'जिल्लाभर जग्गाधनी प्रमाणपुर्जा (लालपुर्जा), सम्पत्ति लिखत हस्तान्तरण र अचल सम्पत्तिको धितो दर्ता गर्छ।',
  'dist-napi': 'कित्तानापी नक्सा राख्छ, कित्ताकाट गर्छ र सीमाङ्कन प्रमाणित गर्छ।',
  'dist-dtco': 'जिल्लाको एकल कोष खाता सञ्चालन गर्छ, निवृत्तिभरण भुक्तानी गर्छ र संघीय तथा प्रादेशिक खर्चको लेखापरीक्षण गर्छ।',
  'dist-health': 'जिल्लास्तरीय द्वितीयक स्वास्थ्य सेवा, खोप कार्यक्रम र रोग निगरानी प्रदान गर्छ।',
  'dist-edcu': '७७ वटै जिल्लामा विद्यालय अभिलेख, शिक्षक अभिलेख र राष्ट्रिय परीक्षाको समन्वय गर्छ।',
  'dist-forest': 'सरकारी वन संरक्षण, सामुदायिक वन उपभोक्ता समूह दर्ता र वन्यजन्तु संरक्षण व्यवस्थापन गर्छ।',
  'loc-vital': 'वडा कार्यालयबाट जन्म, मृत्यु, विवाह, बसाइँसराइ दर्ताका प्रमाणपत्र र नागरिकता सिफारिसको काम गर्छ।',
  'loc-tax': 'अनुसूची ८ को अधिकारअनुसार सम्पत्ति, घरबहाल र स्थानीय व्यवसाय दर्तासम्बन्धी कर सङ्कलन गर्छ।',
  'loc-edu': 'सामुदायिक विद्यालय, आधारभूत शिक्षा (कक्षा १२ सम्म) र स्थानीय शिक्षक परिचालन व्यवस्थापन गर्छ।',
  'loc-health': 'नगरपालिका अस्पताल, प्राथमिक स्वास्थ्य केन्द्र, स्वास्थ्य चौकी र खोप सेवा सञ्चालन गर्छ।',
  'loc-agri': 'कृषकलाई स्थानीय कृषि प्रसार, बीउ अनुदान र पशु चिकित्सा सेवा दिन्छ।',
  'loc-employment': 'रोजगारी खोज्नेको दर्ता गर्छ र स्थानीय सरकारमार्फत रिक्त रोजगारी, तालिम तथा रोजगार कार्यक्रममा बासिन्दालाई जोड्छ।',
  'loc-urban': 'भवन निर्माण नक्सा पास, नगर सडक र खानेपानी योजना स्वीकृत गर्छ।',
}

const duties: Record<string, string[]> = {
  president: ['प्रतिनिधि सभाको विश्वास प्राप्त प्रधानमन्त्री नियुक्त गर्ने','सिफारिसबमोजिम प्रदेश प्रमुख, सर्वोच्च अदालतका न्यायाधीश र संवैधानिक पदाधिकारी नियुक्त गर्ने','संघीय संसद्ले पारित गरेका विधेयक प्रमाणीकरण गर्ने र अध्यादेश जारी गर्ने','धारा २६७(५) अनुसार मन्त्रिपरिषद्को सिफारिसमा प्रधान सेनापति नियुक्त वा पदमुक्त गर्ने','धारा २६७ को परिचालन प्रक्रियाअन्तर्गत नेपाली सेनाको परमाधिपति रहने'],
  pm: ['मन्त्रिपरिषद्को नेतृत्व गर्ने र मन्त्रीबीच कार्यभार बाँडफाँट गर्ने','संसद्ले स्वीकृत गरेको बजेटभित्र संघीय कार्यक्रम सञ्चालनमा मन्त्रिपरिषद्को नेतृत्व गर्ने','राष्ट्रिय सुरक्षा परिषद् र संवैधानिक परिषद्को अध्यक्षता गर्ने','देशभित्र र अन्तर्राष्ट्रिय स्तरमा नेपाल सरकारको प्रतिनिधित्व गर्ने'],
  hor: ['सभामुख र उपसभामुख निर्वाचित गर्ने तथा प्रधानमन्त्रीप्रति विश्वासको मतदान गर्ने','बजेट, अर्थ विधेयक र सामान्य विधेयक पारित गर्ने','प्रश्न, प्रस्ताव र विश्वासको मतदानमार्फत मन्त्रिपरिषद्लाई उत्तरदायी बनाउने'],
  na: ['प्रतिनिधि सभाले पारित गरेका विधेयक पुनरावलोकन गरी संशोधन प्रस्ताव गर्ने','संघीय कानुन निर्माणमा प्रदेश र अल्पसङ्ख्यकको हितको प्रतिनिधित्व गर्ने','प्रतिनिधि सभासँगै सरकारको निगरानी गर्ने'],
  'supreme-court': ['देवानी, फौजदारी र संवैधानिक विषयमा उच्च अदालतका अन्तिम पुनरावेदन सुनुवाइ गर्ने','बन्दीप्रत्यक्षीकरण, परमादेश र उत्प्रेषणजस्ता असाधारण रिट जारी गर्ने','संघीय र प्रादेशिक कानुनको संवैधानिकता परीक्षण गर्ने','उच्च अदालत, जिल्ला अदालत र विशेष न्यायाधिकरणको सुपरिवेक्षण तथा निरीक्षण गर्ने'],
  'high-courts': ['प्रदेशका जिल्ला अदालत र विशेष न्यायाधिकरणबाट आएका पुनरावेदन सुनुवाइ गर्ने','प्रादेशिक क्षेत्राधिकारभित्र आदेश र रिट जारी गर्ने','प्रदेशका जिल्ला अदालतको सुपरिवेक्षण र निरीक्षण गर्ने'],
  'district-courts': ['जिल्लामा प्रारम्भिक देवानी, फौजदारी र पारिवारिक मुद्दा सुनुवाइ गर्ने','स्थानीय न्यायिक समितिका निर्णयउपरका पुनरावेदन सुनुवाइ गर्ने','अदालतका फैसला कार्यान्वयन गर्ने र स्थानीय मेलमिलापको सुपरिवेक्षण गर्ने'],
  governor: ['प्रदेश सभाको विश्वास प्राप्त मुख्यमन्त्री नियुक्त गर्ने','धारा १८३ बमोजिम प्रदेश सभा अधिवेशन आह्वान र अन्त्य गर्ने','प्रदेश विधेयक प्रमाणीकरण र प्रादेशिक अध्यादेश जारी गर्ने'],
  'chief-minister': ['प्रदेश मन्त्रिपरिषद्को नेतृत्व र प्रादेशिक कार्यभार बाँडफाँट गर्ने','प्रदेश मन्त्रालय, बजेट र विकास योजनाको निर्देशन गर्ने','प्रदेशभित्र संघीय सरकार र स्थानीय तहसँग समन्वय गर्ने'],
  dao: ['जिल्ला प्रहरी कार्यालय र स्थानीय प्रशासनसँग शान्ति सुरक्षा कायम गर्ने','जिल्लाभर विपद् पूर्वतयारी, उद्धार र राहत समन्वय गर्ने','नागरिकता, सिफारिस र अन्य जिल्ला प्रशासनिक सेवा दिने','जिल्लाका संघीय, प्रादेशिक र स्थानीय कार्यालयबीच समन्वय गर्ने'],
  dcc: ['जिल्लाका नगरपालिका र गाउँपालिकाबीच समन्वय गर्ने','जिल्लास्तरीय विकास योजना र परियोजना अनुगमन तथा समीक्षा गर्ने','स्थानीय तह र प्रादेशिक वा संघीय निकायबीच समन्वय गर्ने'],
  'local-executive': ['संघीय, प्रादेशिक र स्थानीय कानुन तथा योजना कार्यान्वयन गर्ने','स्थानीय बजेट तयार गरी सभामा प्रस्तुत गर्ने','स्थानीय सेवा प्रवाह र प्रशासनिक शाखा तथा वडा कार्यालयको निगरानी गर्ने','जिल्ला समन्वय समिति र प्रदेश सरकारसँग समन्वय गर्ने'],
  'local-assembly': ['वार्षिक स्थानीय बजेट र राजस्व उपाय स्वीकृत गर्ने','स्थानीय कानुन बनाउने र विकास योजना स्वीकृत गर्ने','स्थानीय कार्यपालिका र वडा समितिको अनुगमन गर्ने'],
  'ward-committee': ['नगर वा गाउँ सभामा वडावासीको प्रतिनिधित्व गर्ने','स्थानीय सेवा, योजना र लाभग्राही सूची सिफारिस तथा प्रमाणित गर्ने','सरसफाइ, स्थानीय पूर्वाधार र सामुदायिक मेलमिलाप समन्वय गर्ने'],
  'judicial-committee': ['स्थानीय साना सीमा, पारिवारिक र छिमेकी विवादमा मेलमिलाप र समाधान गर्ने','औपचारिक मुद्दाअघि पक्षहरूबीच सहमति प्रोत्साहन गर्ने','निर्णयउपर सम्बन्धित जिल्ला अदालतमा पुनरावेदन गर्न सकिने'],
}

const summarySources: Record<string, string> = {
  "regional-broadcasting": "Radio Nepal operates provincial broadcasting offices in all seven provinces within Public Service Broadcasting Nepal.",
  "constitution": "The Constitution divides state power among the federal, provincial and local levels. The legislature passes laws and authorizes spending, the executive administers public resources and the judiciary decides cases independently. Lines show constitutional relationships and organizational groupings. They do not rank the branches by power.",
  "state-people": "Sovereignty belongs to the people of Nepal. The three levels of government are federal, provincial and local. District coordination appears separately here to help locate offices serving each district.",
  "executive": "The numbers mark federal, provincial and local levels. Each has its own constitutional powers. Schedules 5–9 divide exclusive and shared responsibilities. Article 232 requires cooperation, coexistence and coordination.",
  "federal-executive": "The President heads the state. The Vice President acts during a presidential absence or vacancy. P1–P3 show ceremonial order. The President appoints the Prime Minister under Article 76. The Council of Ministers exercises federal executive power under Article 75.",
  "president": "The President is head of state and supreme commander of the Nepal Army. The President normally acts on cabinet advice under Article 66. The separately elected Vice President acts during a presidential absence or vacancy. The President appoints the Prime Minister under Article 76. The Prime Minister leads the cabinet and must retain the confidence of the House.",
  "vice-president": "Elected separately by the same electoral college as the President. The Vice President performs presidential functions when the President is absent or the office is vacant.",
  "pm": "Head of government and chair of the Council of Ministers, in which federal executive power is vested. The President appoints the Prime Minister through the process in Article 76. The House of Representatives determines whether the government has its confidence.",
  "legislature": "Federal Parliament is bicameral: the House of Representatives and the National Assembly. Each of the seven provinces also has a unicameral Provincial Assembly, and each local unit has a Municipal or Village Assembly.",
  "parliament": "Bicameral federal legislature made up of the House of Representatives and the National Assembly. Parliament authorizes federal spending through appropriation laws. The two houses normally consider bills before presidential authentication. For money bills, the National Assembly has 15 days to return suggestions. The House can proceed without its approval.",
  "hor": "Voters elect 165 members in single-member constituencies and 110 through proportional representation. The normal term is five years. The Prime Minister must retain the confidence of this House.",
  "na": "The upper house is a permanent chamber: 56 members are elected by an electoral college in the provinces and 3 are nominated by the President on the recommendation of the Government of Nepal. One third of members turn over every two years, so each member serves a six-year term.",
  "judiciary": "The ordinary courts are the Supreme Court, High Courts and District Courts. Local Judicial Committees settle specified disputes under Article 217. District Courts hear appeals from their decisions.",
  "supreme-court": "The highest court of Nepal and guardian of the Constitution. The Chief Justice is appointed by the President on the recommendation of the Constitutional Council and heads the judiciary, exercising supervisory and appellate authority over the High Courts and District Courts.",
  "high-courts": "One High Court in each of the seven provinces, directly under the Supreme Court. High Courts hear appeals from District Courts, issue writs within the province, and supervise District Courts and judicial bodies in their jurisdiction.",
  "district-courts": "One District Court in each of the 77 districts, operating under the appellate and supervisory jurisdiction of the provincial High Court. Hears first-instance civil and criminal cases and hears appeals from local Judicial Committees.",
  "council-of-ministers": "The Prime Minister chairs the federal cabinet. The President appoints ministers on the recommendation of the Prime Minister. The constitutional limit of 25 includes the Prime Minister. The cabinet is collectively accountable to the Federal Parliament.",
  "district-assembly": "The mayors, deputy mayors, rural chairpersons and vice-chairpersons in each district form its District Assembly. The assembly elects the District Coordination Committee.",
  "chief-attorney": "Each province has a Chief Attorney who advises the provincial government and is subordinate to the Attorney General. The Chief of Province appoints the Chief Attorney on the recommendation of the Chief Minister.",
  "judicial-service-commission": "Chaired by the Chief Justice, the commission recommends appointments, transfers, promotions and disciplinary actions for gazetted federal judicial service officers. It also conducts competitive examinations for District Judge posts.",
  "judicial-council": "A constitutional body chaired by the Chief Justice that recommends the appointment of Supreme Court judges, the transfer of High Court judges and disciplinary action against judges.",
  "constitutional": "Independent commissions and offices created by the Constitution to check the three branches, run elections, audit public spending and protect fundamental rights.",
  "election-commission": "Conducts federal, provincial and local elections, maintains the voter roll, registers political parties and monitors election spending. Led by the Chief Election Commissioner with four other commissioners.",
  "ciaa": "The anti-corruption authority, known as the CIAA or Akhtiyar. It investigates abuse of authority and corruption by officials, may prosecute cases before the special court and performs preventive oversight of public spending.",
  "auditor-general": "Audits all federal, provincial and local government offices, state enterprises and institutions that receive public funds, and reports findings to the President and Parliament.",
  "public-service-commission": "Conducts competitive examinations and recommends candidates for the federal civil service, oversees provincial and local public service commissions and advises on civil service law and promotion standards.",
  "human-rights-commission": "Monitors the protection of fundamental rights, inquires into rights violations and makes recommendations to the government, courts and Parliament.",
  "fiscal-commission": "Advises on the division of natural resource revenue and recommends fiscal equalisation and conditional grants among the federal, provincial and local tiers.",
  "attorney-general": "The President appoints the Attorney General on the recommendation of the Prime Minister. The Attorney General is the chief legal adviser to the Government of Nepal and represents it in legal proceedings.",
  "national-commissions": "Specialised constitutional commissions monitor and promote the rights of women, Dalits, indigenous nationalities, Madheshis, Tharus, Muslims, persons with disabilities and other inclusion groups.",
  "federal-government": "This group shows institutions with national jurisdiction. Parliament makes federal laws and authorizes spending. The cabinet directs federal administration. The courts exercise independent judicial power.",
  "provincial-government": "Seven provinces exercise powers listed in the Constitution through an elected Provincial Assembly and a Council of Ministers led by the Chief Minister. The Chief of Province represents the federal government. The High Court serves the province within the national judiciary.",
  "provincial-executive": "Executive power in each of the seven provinces is vested in the Provincial Council of Ministers led by the Chief Minister, while the Chief of Province represents the federal government.",
  "governor": "The President appoints a federal representative in each province. The Chief of Province normally acts on the recommendation and consent of the provincial cabinet. Article 168 governs the appointment of the Chief Minister.",
  "chief-minister": "The Chief of Province appoints the Chief Minister under Article 168. The Chief Minister chairs the provincial cabinet and must retain the confidence of the Provincial Assembly.",
  "provincial-ministry": "Each province sets its own portfolios. The cabinet, including the Chief Minister, may have at most 20% as many members as the Provincial Assembly. One minister can hold several portfolios. Expand the provinces to see their ministries.",
  "province-services": "Provinces organise field services through their own ministries and directorates. These examples show how services are delivered. Office names and reporting lines vary by province.",
  "provincial-assembly": "Each province has a unicameral assembly elected for five years through a mixed system of first-past-the-post and proportional representation. The assembly legislates on provincial matters, approves budgets and holds the provincial cabinet to account.",
  "district-government": "Districts are administrative and coordination areas. District Assemblies form part of local government under Article 56(4). This group also shows courts and field offices operating in the same area, each with its own authority.",
  "dao": "Headed by the Chief District Officer (CDO), who is appointed by the federal Ministry of Home Affairs. The office maintains law and order, coordinates disaster response, enforces government directives and brings federal, provincial and local agencies together in the district.",
  "dcc": "The District Assembly elects up to nine members from eligible local assembly members for five years. They include a chief, deputy chief, at least three women and at least one Dalit or minority member. The committee carries out the functions of the District Assembly.",
  "district-offices": "Line offices deliver services at district level: District Police Office, District Treasury Controller Office, Land Revenue Office, Health Office, Education Development and Coordination Unit, Agriculture Knowledge Centre and divisions of federal and provincial ministries.",
  "local-government": "The third tier of government: 753 local units made up of 6 metropolitan cities, 11 sub-metropolitan cities, 276 municipalities and 460 rural municipalities. Each has an elected executive, an assembly, a Judicial Committee and ward committees.",
  "local-executive-tier": "Local executive power across Nepal’s 753 local units is exercised by each Municipal Executive or Village Executive, led by an elected Mayor or Chairperson.",
  "local-executive": "Directly elected head of a local unit for five years: Mayor in metropolitan, sub-metropolitan cities and municipalities, Chairperson in rural municipalities. Leads the Municipal or Village Executive and is supported by a Deputy Mayor or Vice-chairperson.",
  "local-assembly": "The local legislature in every local unit. It is made up of the Mayor or Chairperson, the Deputy Mayor or Vice-chairperson, ward chairpersons and ward members, and approves local budgets, taxes, plans and bylaws.",
  "ward-committee": "The ward is the smallest elected unit. Voters elect a Ward Chairperson and four ward members; the committee works within the local assembly, while the Ward Office is the front desk for local services such as recommendations, registrations and certificates.",
  "judicial-committee": "This local body settles disputes within its statutory jurisdiction. It belongs to local government under Part 17 and sits outside the three court levels. Each municipality or rural municipality has a three-member committee. The Deputy Mayor or rural Vice-Chairperson coordinates it. The local assembly elects two of its members to serve alongside the coordinator.",
  "local-offices": "Local units run administrative sections for education, health, drinking water and sanitation, agriculture, social security, land, planning and disaster management. Ward offices are the first point of contact for residents.",
  "constitutional-council": "Chaired by the Prime Minister with the Chief Justice, Speaker, National Assembly Chairperson, Leader of the Opposition, and Deputy Speaker. Recommends appointments to constitutional bodies. When recommending a Chief Justice, the council includes the Minister for Law and Justice under Article 284(2).",
  "national-security-council": "Chaired by the Prime Minister with the Defence, Home, Foreign, and Finance Ministers, Chief Secretary, and Chief of Army Staff. Recommends national security policy and Nepal Army mobilization to the Council of Ministers.",
  "constitutional-bench": "Special five-judge bench of the Supreme Court headed by the Chief Justice that hears disputes over jurisdiction between federal, provincial, and local tiers and constitutional challenges to federal or provincial laws.",
  "foreign-employment-tribunal": "Hears cases assigned to the tribunal under the Foreign Employment Act. The Department of Foreign Employment investigates complaints separately.",
  "special-courts": "Specialised judicial bodies including the Special Court (hearing CIAA corruption and money-laundering cases), Administrative Court, Labour Court, Revenue Tribunals, and Foreign Employment Tribunal.",
  "provincial-high-courts": "The seven provincial High Courts sitting in Biratnagar, Janakpur, Patan, Pokhara, Tulsipur, Surkhet and Dipayal, each exercising appellate and writ jurisdiction in its province.",
  "comm-women": "Formulates policies on women’s rights, monitors gender-based violence cases, and advises government on women’s empowerment.",
  "comm-dalit": "Monitors implementation of laws against caste discrimination and untouchability and recommends policies for Dalit empowerment.",
  "comm-inclusion": "Studies and protects the rights of Khas Arya, backward classes, persons with disabilities, senior citizens, and marginalized communities.",
  "comm-janajati": "Protects and promotes the cultural, linguistic, and constitutional rights of indigenous nationalities (Adivasi Janajati).",
  "comm-madhesi": "Monitors and recommends measures for the inclusion, cultural preservation, and socio-economic advancement of the Madhesi community.",
  "comm-tharu": "Protects the history, language, culture, and inclusion rights of the Tharu community.",
  "comm-muslim": "Studies socio-economic conditions and safeguards the constitutional rights and inclusion of the Muslim community.",
  "seven-provinces": "Nepal comprises seven federal provinces—Koshi, Madhesh, Bagmati, Gandaki, Lumbini, Karnali, and Sudurpashchim—each with an elected Provincial Assembly, a provincial cabinet, a Chief of Province and a High Court.",
  "provincial-ppsc": "Independent merit recruitment commission in each of the seven provinces conducting civil service examinations for provincial and local government staff.",
  "dist-malpot": "Registers land titles (Lalpurja), property deed transfers, and real estate mortgages across the district.",
  "dist-napi": "Maintains cadastral parcel maps, executes land subdivisions (Kittakat), and verifies boundary demarcations.",
  "dist-dtco": "Operates the district Single Treasury Account, disburses pensions, and audits federal/provincial spending.",
  "dist-health": "Delivers district secondary healthcare, immunization programmes, and disease surveillance.",
  "dist-edcu": "Coordinates school records, teacher archives, and national examinations across all 77 districts.",
  "dist-forest": "Protects state forests, registers Community Forest User Groups, and manages wildlife conservation.",
  "loc-vital": "Handles birth, death, marriage, migration certificates, and citizenship recommendations at ward desks.",
  "loc-tax": "Collects property, house-rent, and local business registration taxes under Schedule 8 powers.",
  "loc-edu": "Manages community schools, basic education (up to Grade 12), and local teacher deployment.",
  "loc-health": "Operates municipal hospitals, primary health centres, health posts, and immunization outreach.",
  "loc-agri": "Provides local agro-extension, seed subsidies, and veterinary services to farmers.",
  "loc-employment": "Registers job seekers and connects residents to vacancies, training and employment programmes through the local government.",
  "loc-urban": "Approves building construction permits (Naksha Pass), municipal roads, and drinking water schemes."
}

const dutySources: Record<string, string[]> = {
  "president": [
    "Appoint the Prime Minister who commands the confidence of the House of Representatives",
    "Appoint Chiefs of Province, Supreme Court judges and constitutional office holders on recommendation",
    "Assent to bills passed by Federal Parliament and issue ordinances",
    "Appoint or remove the Chief of Army Staff on the recommendation of the Council of Ministers under Article 267(5)",
    "Serve as supreme commander of the Nepal Army within the mobilization process in Article 267"
  ],
  "pm": [
    "Lead the Council of Ministers and allocate portfolios among ministers",
    "Lead the cabinet in administering federal programmes within budgets authorized by Parliament",
    "Chair the National Security Council and Constitutional Council",
    "Represent the Government of Nepal domestically and internationally"
  ],
  "hor": [
    "Elect the Speaker and Deputy Speaker and vote on confidence in the Prime Minister",
    "Pass the budget, money bills and ordinary legislation",
    "Hold the Council of Ministers to account through questions, motions and confidence votes"
  ],
  "na": [
    "Review bills passed by the House and propose amendments",
    "Represent provincial and minority interests in federal lawmaking",
    "Perform oversight of the government alongside the House"
  ],
  "supreme-court": [
    "Hear final appeals from High Courts in civil, criminal and constitutional matters",
    "Issue extraordinary writs such as habeas corpus, mandamus and certiorari",
    "Review the constitutionality of federal and provincial laws",
    "Supervise and inspect the High Courts, District Courts and specialised tribunals"
  ],
  "high-courts": [
    "Hear appeals from District Courts and specialised tribunals in the province",
    "Issue orders and writs within provincial jurisdiction",
    "Supervise and inspect District Courts in the province"
  ],
  "district-courts": [
    "Try first-instance civil, criminal and family cases in the district",
    "Hear appeals against decisions made by local Judicial Committees",
    "Execute court decrees and supervise local mediation"
  ],
  "governor": [
    "Appoint the Chief Minister who commands confidence in the Provincial Assembly",
    "Summon and prorogue the Provincial Assembly under Article 183",
    "Assent to provincial bills and issue provincial ordinances"
  ],
  "chief-minister": [
    "Lead the provincial Council of Ministers and allocate provincial portfolios",
    "Direct provincial ministries, budget and development plans",
    "Coordinate with the federal government and local units in the province"
  ],
  "dao": [
    "Maintain law and order with the District Police Office and local administration",
    "Coordinate disaster preparedness, rescue and relief across the district",
    "Provide citizenship, recommendation and other district administrative services",
    "Coordinate between federal, provincial and local offices in the district"
  ],
  "dcc": [
    "Coordinate municipalities and rural municipalities within the district",
    "Monitor and review district-level development plans and projects",
    "Coordinate between local units and provincial or federal agencies"
  ],
  "local-executive": [
    "Implement federal, provincial and local laws and plans",
    "Prepare and present the local budget to the assembly",
    "Deliver local services and oversee administrative sections and ward offices",
    "Coordinate with the District Coordination Committee and provincial government"
  ],
  "local-assembly": [
    "Approve the annual local budget and revenue measures",
    "Enact local bylaws and approve development plans",
    "Monitor the local executive and ward committees"
  ],
  "ward-committee": [
    "Represent ward residents in the Municipal or Village Assembly",
    "Recommend and verify local services, schemes and beneficiary lists",
    "Coordinate sanitation, local infrastructure and community mediation"
  ],
  "judicial-committee": [
    "Mediate and settle minor local boundary, family and neighbourhood disputes",
    "Encourage compromise between parties before formal litigation",
    "Decisions are appealable to the respective District Court"
  ]
}

const words: Record<string,string> = {
  "Abolition proposed": "खारेजी प्रस्तावित",
  "Thapathali, Kathmandu": "थापाथली, काठमाडौं",
  "Tahachal, Kathmandu": "ताहाचल, काठमाडौं",
  "New Baneshwor, Kathmandu": "नयाँ बानेश्वर, काठमाडौं",
  "Bhadrakali, Kathmandu": "भद्रकाली, काठमाडौं",
  "Hariharbhawan, Lalitpur": "हरिहरभवन, ललितपुर",
  "Pulchowk, Lalitpur": "पुल्चोक, ललितपुर",
  "Lazimpat, Kathmandu": "लाजिम्पाट, काठमाडौं",
  "Tripureshwor, Kathmandu": "त्रिपुरेश्वर, काठमाडौं",
  "Anamnagar, Kathmandu": "अनामनगर, काठमाडौं",
  "Kathmandu": "काठमाडौं",
  "Baluwatar, Kathmandu": "बालुवाटार, काठमाडौं",
  "Kamaladi, Kathmandu": "कमलादी, काठमाडौं",
  "Durbarmarg, Kathmandu": "दरबारमार्ग, काठमाडौं",
  "Jalajung, Kathmandu": "जलजङ्ग, काठमाडौं",
  "Babarmahal, Kathmandu": "बबरमहल, काठमाडौं",
  "Kharipati, Bhaktapur": "खरिपाटी, भक्तपुर",
  "Naxal, Kathmandu": "नक्साल, काठमाडौं",
  "Halchowk, Kathmandu": "हलचोक, काठमाडौं",
  "Kalikasthan, Kathmandu": "कालिकास्थान, काठमाडौं",
  "Babar Mahal, Kathmandu": "बबरमहल, काठमाडौं",
  "Ekantakuna, Lalitpur": "एकान्तकुना, ललितपुर",
  "Panipokhari, Kathmandu": "पानीपोखरी, काठमाडौं",
  "Khumaltar, Lalitpur": "खुमलटार, ललितपुर",
  "Minbhawan, Kathmandu": "मीनभवन, काठमाडौं",
  "Ramshah Path, Kathmandu": "रामशाहपथ, काठमाडौं",
  "Bijulibazar, Kathmandu": "बिजुलीबजार, काठमाडौं",
  "Lalitpur": "ललितपुर",
  "Sanothimi, Bhaktapur": "सानोठिमी, भक्तपुर",
  "Bhrikutimandap, Kathmandu": "भृकुटीमण्डप, काठमाडौं",
  "Kantipath, Kathmandu": "कान्तिपथ, काठमाडौं",
  "Pashupati, Kathmandu": "पशुपति, काठमाडौं",
  "Lumbini, Rupandehi": "लुम्बिनी, रुपन्देही",
  "Sundhara, Kathmandu": "सुन्धारा, काठमाडौं",
  "Jawalakhel, Lalitpur": "जावलाखेल, ललितपुर",
  "Dharma Path, Kathmandu": "धर्मपथ, काठमाडौं",
  "Godavari, Lalitpur": "गोदावरी, ललितपुर",
  "Lainchaur, Kathmandu": "लैनचौर, काठमाडौं",
  "Balkumari, Lalitpur": "बालकुमारी, ललितपुर",
  "Teku, Kathmandu": "टेकु, काठमाडौं",
  "Malpot": "मालपोत"
,

  'Proposed structure':'प्रस्तावित संरचना','Staff assignments':'कर्मचारीको कार्यभार',
  Branches:'अङ्गहरू','Government levels':'सरकारका तह','Provinces':'प्रदेश','Districts':'जिल्ला','Local units':'स्थानीय तह',Term:'कार्यकाल',
  'Ministries excluding the PM’s office':'प्रधानमन्त्री कार्यालयबाहेक मन्त्रालय','Council':'परिषद्',Chambers:'सदन','Total seats':'कुल सिट',
  Members:'सदस्य','FPTP seats':'प्रत्यक्ष निर्वाचनका सिट','Proportional seats':'समानुपातिक सिट',Elected:'निर्वाचित',Nominated:'मनोनीत',
  'High Courts':'उच्च अदालत',Benches:'इजलास','District Courts':'जिल्ला अदालत','Assembly seats':'सभा सिट',Assemblies:'सभा',
  'Total members':'कुल सदस्य',Largest:'सबैभन्दा ठूलो',Smallest:'सबैभन्दा सानो','District Coordination Committees':'जिल्ला समन्वय समिति',
  'Metropolitan cities':'महानगरपालिका','Sub-metropolitan cities':'उपमहानगरपालिका',Municipalities:'नगरपालिका','Rural municipalities':'गाउँपालिका',
  'Elected heads':'निर्वाचित प्रमुख','Total assembly seats':'कुल सभा सिट','High Court':'उच्च अदालत',
  'Ministries excluding the cabinet office':'मन्त्रिपरिषद् कार्यालयबाहेक मन्त्रालय','5 years':'५ वर्ष','56 (8 per province)':'५६ (प्रति प्रदेश ८)',
  '11 additional / extended':'११ अतिरिक्त / विस्तारित','Bagmati, 110 seats':'बागमती, ११० सिट','Karnali, 40 seats':'कर्णाली, ४० सिट',
  'Ministry reference':'मन्त्रालयको सन्दर्भ','Organization chart':'सङ्गठन संरचना','Proposed organization chart':'प्रस्तावित सङ्गठन संरचना',
  'Division directory':'महाशाखा निर्देशिका','Division details':'महाशाखाको विवरण','Ministry directory':'मन्त्रालय निर्देशिका','Staff directory':'कर्मचारी निर्देशिका',
  'Council of Ministers on /nepal':'मन्त्रिपरिषद् — नेपाल विवरण','Ministries and agencies':'मन्त्रालय तथा निकाय','Agencies directory':'निकाय निर्देशिका',
  'Finance structure · Schedule 1.1 (PDF)':'अर्थ मन्त्रालयको संरचना · अनुसूची १.१ (PDF)',
  'Related nonprofit · National Innovation Center':'सम्बन्धित गैरनाफामूलक संस्था · राष्ट्रिय आविष्कार केन्द्र',
  'Science, Technology and Innovation Policy, section 12':'विज्ञान, प्रविधि तथा नवप्रवर्तन नीति, खण्ड १२',
  'Innovation funding in the 2080/81 budget':'२०८०/८१ बजेटमा नवप्रवर्तनको वित्तपोषण','Separate proposed applied science fund · bill':'छुट्टै प्रस्तावित व्यावहारिक विज्ञान कोष · विधेयक',
  'Radio Nepal network overview':'रेडियो नेपालको सञ्जाल परिचय','Constitution of Nepal':'नेपालको संविधान','Places of Nepal':'नेपालका स्थानहरू',
  'Federal and provincial leaders':'संघीय र प्रदेश नेतृत्व','Prime Minister profile':'प्रधानमन्त्रीको विवरण','Council of Ministers':'मन्त्रिपरिषद्',
  'Bills before Parliament':'संसद्समक्ष विधेयक','Track bills in Parliament':'संसद्का विधेयक ट्र्याक गर्नुहोस्','Federal leaders':'संघीय नेतृत्व',
  'House members':'प्रतिनिधि सभा सदस्य',Bills:'विधेयक','National Assembly members':'राष्ट्रिय सभा सदस्य',
  'Healthcare and civic data':'स्वास्थ्य तथा नागरिक तथ्याङ्क','Provincial profiles':'प्रदेश विवरण','Districts of Nepal':'नेपालका जिल्ला',
  'Cabinet members':'मन्त्रिपरिषद् सदस्य','Supreme Court':'सर्वोच्च अदालत','Independent agencies directory':'स्वतन्त्र निकाय निर्देशिका',
  'Political parties':'राजनीतिक दल','Elected leaders':'निर्वाचित नेतृत्व','Procurement records':'सार्वजनिक खरिद अभिलेख',
  'Economy and public finance':'अर्थतन्त्र र सार्वजनिक वित्त','Company finances':'कम्पनीको वित्तीय विवरण','Government agencies':'सरकारी निकाय',
  'Live hazards and incidents':'प्रत्यक्ष प्रकोप र घटना','Economy indicators':'आर्थिक सूचक','Nepal country page':'नेपालको विवरण',
  'Provincial assembly members':'प्रदेश सभा सदस्य','Provincial government offices':'प्रदेश सरकारका कार्यालय',
  'Health Directorate, Gandaki':'स्वास्थ्य निर्देशनालय, गण्डकी','Transport Management Office, Kathmandu':'यातायात व्यवस्था कार्यालय, काठमाडौं',
  'Agriculture Knowledge Centre, Gorkha':'कृषि ज्ञान केन्द्र, गोरखा','Veterinary Hospital and Livestock Services, Syangja':'भेटेरिनरी अस्पताल तथा पशु सेवा, स्याङ्जा',
  'Division Forest Office, Kaski':'डिभिजन वन कार्यालय, कास्की','Browse all district profiles':'सबै जिल्लाको विवरण',
  'District-level agencies':'जिल्लास्तरीय निकाय','Agencies in the district':'जिल्लाका निकाय','Districts and local units':'जिल्ला र स्थानीय तह',
  'Browse district profiles':'जिल्लाका विवरण','Government agencies directory':'सरकारी निकाय निर्देशिका','Live incidents and hazards':'प्रत्यक्ष घटना र प्रकोप',
  'All local leaders':'सबै स्थानीय नेतृत्व','Local units directory':'स्थानीय तह निर्देशिका','Mayors, chairs and deputies':'नगर प्रमुख, अध्यक्ष र उपप्रमुखहरू',
  'Local leaders':'स्थानीय नेतृत्व','Ward chairpersons':'वडा अध्यक्षहरू','Ward members':'वडा सदस्यहरू','Browse provinces and local units':'प्रदेश र स्थानीय तह हेर्नुहोस्',
  'Local government agencies':'स्थानीय सरकारी निकाय','Weather and environment':'मौसम र वातावरण','Browse all provinces':'सबै प्रदेश हेर्नुहोस्',
  'Chief of Province':'प्रदेश प्रमुख','Chief Minister':'मुख्यमन्त्री','Assembly Speaker':'प्रदेश सभामुख','Reported Speaker vacancy':'रिपोर्टअनुसार सभामुख पद रिक्त',
  'Provincial portfolio list':'प्रदेश मन्त्रालयको कार्यविभाजन सूची','Provincial agencies':'प्रादेशिक निकाय','Browse 77 districts':'७७ जिल्ला हेर्नुहोस्',
  'Browse 753 local units':'७५३ स्थानीय तह हेर्नुहोस्','Successor unconfirmed':'उत्तराधिकारी पुष्टि भएको छैन',
  'Chief District Officer (CDO)':'प्रमुख जिल्ला अधिकारी (प्रजिअ)','Head of the District Administration Office in each of the 77 districts':'७७ वटै जिल्लाको जिल्ला प्रशासन कार्यालय प्रमुख',
  Mayor:'नगर प्रमुख',Chairperson:'अध्यक्ष','Deputy Mayor / Vice-chairperson':'उपप्रमुख / उपाध्यक्ष',
  'Head of a metropolitan, sub-metropolitan city or municipality':'महानगरपालिका, उपमहानगरपालिका वा नगरपालिका प्रमुख',
  'Head of a rural municipality':'गाउँपालिका प्रमुख','Deputy to the head and chair of the Judicial Committee':'प्रमुखका उपप्रमुख तथा न्यायिक समितिका संयोजक',
  'Ward Chairperson':'वडा अध्यक्ष','Elected head of the ward committee and member of the local assembly':'वडा समितिका निर्वाचित प्रमुख र स्थानीय सभाका सदस्य',
  'Four elected members per ward':'प्रति वडा चार निर्वाचित सदस्य','Chairperson (Prime Minister)':'अध्यक्ष (प्रधानमन्त्री)',
  'Member (Chief Justice)':'सदस्य (प्रधान न्यायाधीश)','Member (Speaker of the House)':'सदस्य (प्रतिनिधि सभा सभामुख)',
  'Member (Chairperson, National Assembly)':'सदस्य (राष्ट्रिय सभा अध्यक्ष)','Speaker, Provincial Assembly':'प्रदेश सभा सभामुख',
  'Chief of Province (also holds additional charge)':'प्रदेश प्रमुख (थप जिम्मेवारीसमेत)',
  'Corruption trials (Special Court)':'भ्रष्टाचार मुद्दाको सुनुवाइ (विशेष अदालत)','Administrative disputes':'प्रशासकीय विवाद',
  'Labour disputes':'श्रम विवाद','Revenue appeals':'राजस्व पुनरावेदन','Cabinet Decisions':'मन्त्रिपरिषद्का निर्णय',
  'Inter-ministerial Coordination':'अन्तरमन्त्रालय समन्वय','National Policy Directives':'राष्ट्रिय नीतिगत निर्देशन','Governance & Vigilance':'सुशासन तथा सतर्कता',
  'Singha Durbar, Kathmandu':'सिंहदरबार, काठमाडौं',
  Koshi:'कोशी',Madhesh:'मधेश',Bagmati:'बागमती',Gandaki:'गण्डकी',Lumbini:'लुम्बिनी',Karnali:'कर्णाली',Sudurpashchim:'सुदूरपश्चिम',
  Biratnagar:'विराटनगर',Janakpur:'जनकपुर',Patan:'पाटन',Pokhara:'पोखरा',Tulsipur:'तुलसीपुर',Surkhet:'सुर्खेत',Dipayal:'दिपायल',
}
const sentences: Record<string,string> = {
  'The central executive secretariat supporting the Prime Minister and Council of Ministers. Coordinates inter-ministerial policy, cabinet decisions, governance reform, national statistics, procurement monitoring and national vigilance.':'प्रधानमन्त्री र मन्त्रिपरिषद्लाई सहयोग गर्ने केन्द्रीय कार्यकारी सचिवालय हो। अन्तरमन्त्रालय नीति, मन्त्रिपरिषद्का निर्णय, सुशासन सुधार, राष्ट्रिय तथ्याङ्क, सार्वजनिक खरिद अनुगमन र राष्ट्रिय सतर्कता समन्वय गर्छ।',
  'The Prime Minister also holds the Defence portfolio. The ministry oversees the Nepal Army, national defence policy and related agencies under the federal government.':'प्रधानमन्त्रीले रक्षा मन्त्रालयको कार्यभार पनि सम्हालेका छन्। मन्त्रालयले संघीय सरकारअन्तर्गत नेपाली सेना, राष्ट्रिय रक्षा नीति र सम्बन्धित निकायको निगरानी गर्छ।',
  'The chart groups departments and related institutions by portfolio.':'चित्रले कार्यक्षेत्रअनुसार विभाग तथा सम्बन्धित संस्था समूहबद्ध गर्छ।',
  'Statutory bodies retain their own legal powers.':'कानुनद्वारा स्थापित निकायले आफ्ना कानुनी अधिकार कायम राख्छन्।',
  'Infrastructure Development brings together transport, urban development and water supply.':'पूर्वाधार विकासले यातायात, सहरी विकास र खानेपानीलाई समेट्छ।',
  'Science and technology moved out of Education and now share a portfolio with innovation.':'विज्ञान र प्रविधि शिक्षाबाट अलग भई नवप्रवर्तनसँग एउटै कार्यक्षेत्रमा आएका छन्।',
  'Land management and cooperatives now share a ministry with federal affairs and general administration.':'भूमि व्यवस्था र सहकारी संघीय मामिला तथा सामान्य प्रशासनसँग एउटै मन्त्रालयमा छन्।',
  'The health portfolio now includes food safety.':'स्वास्थ्य कार्यक्षेत्रमा अब खाद्य स्वच्छता पनि समावेश छ।',
  'Sports joined Education under the 2083 rules.':'२०८३ को नियमावलीअनुसार खेलकुद शिक्षा मन्त्रालयमा जोडिएको छ।',
  'Science and technology now belong to the Ministry of Science, Technology and Innovation.':'विज्ञान र प्रविधि अब विज्ञान, प्रविधि तथा नवप्रवर्तन मन्त्रालयअन्तर्गत छन्।',
  'Agriculture and livestock development now share a ministry with forests and the environment.':'कृषि तथा पशुपन्छी विकास अब वन र वातावरणसँग एउटै मन्त्रालयमा छन्।',
  'Youth affairs are grouped with labour and employment.':'युवा मामिला श्रम तथा रोजगारसँग समूहबद्ध छन्।',
  'Sports moved to Education.':'खेलकुद शिक्षा मन्त्रालयमा सरेको छ।',
  'The ministry chart lists nine internal divisions.':'मन्त्रालयको सङ्गठन संरचनामा नौ आन्तरिक महाशाखा छन्।',
  'The Department of Revenue Investigation remains listed while Parliament considers abolition.':'संसद्ले खारेजीबारे विचार गरिरहेको बेला राजस्व अनुसन्धान विभाग सूचीमै छ।',
  'The independent National Innovation Center is a nonprofit.':'स्वतन्त्र राष्ट्रिय आविष्कार केन्द्र गैरनाफामूलक संस्था हो।',
  'The national science policy proposes a Science, Technology and Innovation Fund.':'राष्ट्रिय विज्ञान नीतिले विज्ञान, प्रविधि तथा नवप्रवर्तन कोष प्रस्ताव गरेको छ।',
  'The 2080/81 budget included funding for innovation.':'२०८०/८१ को बजेटमा नवप्रवर्तनका लागि रकम विनियोजन गरिएको थियो।',
  'A separate operating body named Nepal Innovation Fund could not be confirmed.':'नेपाल नवप्रवर्तन कोष नामको छुट्टै सञ्चालनमा रहेको निकाय पुष्टि हुन सकेन।',
  'The seven divisions follow the proposed organization chart.':'सात महाशाखा प्रस्तावित सङ्गठन संरचनाअनुसार छन्।',
  'It combines animal health and livestock services.':'यसले पशु स्वास्थ्य तथा पशुपन्छी सेवाहरू एकीकृत गर्छ।',
  'The staff directory includes both this structure and older assignments.':'कर्मचारी निर्देशिकामा यो संरचना तथा पुराना कार्यभार दुवै छन्।',
  'The published 2080 allocation schedule is shown here.':'२०८० मा प्रकाशित कार्यविभाजन अनुसूची यहाँ देखाइएको छ।',
  'A proposed merger of ministries has not been confirmed in a replacement schedule.':'प्रतिस्थापन अनुसूचीमा मन्त्रालयहरूको प्रस्तावित एकीकरण पुष्टि भएको छैन।',
  'Based on Schedule 1 of the provincial allocation rules published in 2080 BS.':'वि.सं. २०८० मा प्रकाशित प्रदेश कार्यविभाजन नियमावलीको अनुसूची १ मा आधारित।',
  'The ministry labels this chart proposed.':'मन्त्रालयले यस संरचनालाई प्रस्तावित भनेको छ।',
  'Staff listings use both current and older titles.':'कर्मचारी सूचीमा हालका र पुराना पदनाम दुवै छन्।',
  'Section groupings reflect officer assignments.':'शाखाको समूहले अधिकृतका कार्यभार दर्शाउँछ।',
  'Officers may work across several sections.':'अधिकृतहरूले धेरै शाखामा काम गर्न सक्छन्।',
  'Division names follow the published organization chart.':'महाशाखाका नाम प्रकाशित सङ्गठन संरचनाअनुसार छन्।',
  'Staff records also use earlier titles.':'कर्मचारी अभिलेखमा पुराना पदनाम पनि छन्।',
}

const neDigits=(value:string)=>localizeDigits(value,'ne')
const word=(value:string)=>words[value]??ORG_KIND_NE[value]??value
const divisionTitles = new Map(Object.values(DIVISIONS).flatMap(d=>d.rows).map(([en,ne])=>[en,ne] as const))
const institution=(title:string)=>MINISTRY_BY_NAME[title]?.titleNe ?? divisionTitles.get(title) ?? word(title)
const translateSentences=(value:string)=>{
  let result=value
  for (const [source,translation] of Object.entries(sentences)) result=result.replaceAll(source,translation)
  return result
}
const MONTHS:Record<string,string>={January:'जनवरी',February:'फेब्रुअरी',March:'मार्च',April:'अप्रिल',May:'मे',June:'जुन',July:'जुलाई',August:'अगस्ट',September:'सेप्टेम्बर',October:'अक्टोबर',November:'नोभेम्बर',December:'डिसेम्बर'}
const dateText=(value:string)=>neDigits(value.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g,m=>MONTHS[m]))
const roles:Record<string,string>={'President':'राष्ट्रपति','Vice President':'उपराष्ट्रपति','Prime Minister':'प्रधानमन्त्री','Speaker':'सभामुख','Deputy Speaker':'उपसभामुख','Chairperson':'अध्यक्ष','Deputy Chairperson':'उपाध्यक्ष','Chief Justice':'प्रधान न्यायाधीश','Minister of Defence, also Prime Minister':'रक्षा मन्त्री तथा प्रधानमन्त्री'}
function translateRole(value:string,node:OrgNode):string {
  if(words[value])return words[value]
  const since=value.match(/^(.+?) since (.+?)(, also Minister of Defence)?$/)
  if(since){
    const title=roles[since[1]] ?? (since[1].startsWith('Minister of ')&&node.titleNe ? node.titleNe.replace(/ मन्त्रालय$/,' मन्त्री'):undefined)
    if(title)return dateText(since[2])+' देखि '+title+(since[3]?' तथा रक्षा मन्त्री':'')
  }
  const cm=value.match(/^Chief Minister, (.+)$/);if(cm)return 'मुख्यमन्त्री, '+word(cm[1])
  const speaker=value.match(/^Speaker, (.+?) Provincial Assembly \((\d+) seats\)$/)
  if(speaker)return word(speaker[1])+' प्रदेश सभा सभामुख ('+neDigits(speaker[2])+' सिट)'
  const gov=value.match(/^Chief Minister · Chief of Province (.+?)( \(additional charge\))?$/)
  if(gov)return 'मुख्यमन्त्री · प्रदेश प्रमुख '+gov[1]+(gov[2]?' (थप जिम्मेवारी)':'')
  const note=value.match(/^(.+) \(also holds additional charge\)$/)
  if(note)return word(note[1])+' (थप जिम्मेवारीसमेत)'
  return value
}
function translateLink(value:string):string {
  if(words[value])return words[value]
  const match=value.match(/^(.+?)(?: Province)? (profile|agencies)$/)
  if(match)return word(match[1])+(match[2]==='profile'?'को विवरण':'का निकाय')
  return value
}
function translateArticle(value:string):string {
  if(value.startsWith('Portfolio · ')) return 'कार्यक्षेत्र · '+institution(value.slice(12))
  if(!value.startsWith('Constitution')&&!value.startsWith('Foreign Employment Act'))return value
  return neDigits(value
    .replace('Foreign Employment Act','वैदेशिक रोजगार ऐन').replace('Local Government Operation Act','स्थानीय सरकार सञ्चालन ऐन')
    .replace('Constitution','संविधान').replace(/\bParts?\b/g,'भाग').replace(/\bArts?\.?/g,'धारा')
    .replace(/\bSchedules?\b/g,'अनुसूची').replace(/\bsection\b/g,'दफा')
    .replace('Federal Parliament','संघीय संसद्').replace('Provincial Legislature','प्रदेश व्यवस्थापिका')
    .replace('Local Legislature','स्थानीय व्यवस्थापिका').replace('Local Executive','स्थानीय कार्यपालिका')
    .replaceAll('&','र').replace(/\band\b/g,'र').replace(/\bto\b/g,'देखि'))
}
function translateSummary(node:OrgNode):string {
  if(summaries[node.id] && summarySources[node.id]===node.summary)return summaries[node.id]
  const source=node.summary
  const department=departmentTranslations[node.id]
  if(department?.sourceTitle===node.title && department.sourceSummary===source)return department.summary
  if(sentences[source])return sentences[source]
  // Dynamic officeholder, seat counts and ministry portfolio names are retained as parameters.
  if(node.kind==='Ministry'&&node.titleNe){
    const marker=' heads the '+node.title+'. '
    const at=source.indexOf(marker)
    if(at>0)return source.slice(0,at)+' ले '+node.titleNe+'को नेतृत्व गर्छन्। '+translateSentences(source.slice(at+marker.length))
  }
  if(node.kind==='Province'){
    const m=source.match(/^(.+?) Province has a (\d+)-member unicameral Provincial Assembly\. Chief Minister (.+?) leads the cabinet\. The High Court sits at (.+?)\.(.*)$/)
    if(m)return word(m[1])+' प्रदेशमा '+neDigits(m[2])+' सदस्यीय एक सदनात्मक प्रदेश सभा छ। मुख्यमन्त्री '+m[3]+' ले मन्त्रिपरिषद्को नेतृत्व गर्छन्। उच्च अदालत '+word(m[4])+'मा छ।'+translateSentences(m[5])
  }
  if(node.id.startsWith('high-court-')){
    const m=source.match(/^High Court exercising appellate and writ jurisdiction across (.+?) Province, sitting at (.+?)\.$/)
    if(m)return word(m[2])+'मा रहेको उच्च अदालतले '+word(m[1])+' प्रदेशभर पुनरावेदकीय र रिट क्षेत्राधिकार प्रयोग गर्छ।'
  }
  if(node.id.startsWith('province-') && node.titleNe){
    const m=source.match(/^Coordinates cabinet business for (.+?) Province\.(.*)$/)
    if(m)return word(m[1])+' प्रदेशको मन्त्रिपरिषद्का कार्यको समन्वय गर्छ।'+translateSentences(m[2])
    const n=source.match(/^The (.+?) provincial cabinet assigns this portfolio responsibility for (.+?)\.(.*)$/)
    if(n)return word(n[1])+' प्रदेश मन्त्रिपरिषद्ले '+node.titleNe.replace(/ मन्त्रालय$/,'')+' सम्बन्धी कार्यभार यस मन्त्रालयलाई तोकेको छ।'+translateSentences(n[3])
  }
  if(node.kind==='Division'){
    const m=source.match(/^(.+?) is an internal division of the (.+?)\.(.*)$/)
    if(m&&node.titleNe)return node.titleNe+' '+institution(m[2])+'को आन्तरिक महाशाखा हो।'+translateSentences(m[3])
  }
  if(node.kind==='Section'){
    const staff=source.match(/^The ministry directory lists this work among officer assignments in the (.+?)\. Officers may work across sections\.$/)
    if(staff)return 'मन्त्रालय निर्देशिकाले यो काम '+institution(staff[1])+' का अधिकृतका कार्यभारमा सूचीकृत गरेको छ। अधिकृतहरूले धेरै शाखामा काम गर्न सक्छन्।'
    const m=source.match(/^(This section is part of the|The proposed structure places this section in the) (.+?) of the (.+?)\.$/)
    if(m)return (m[1].startsWith('The proposed')?'प्रस्तावित संरचनाले यो शाखालाई ':'यो शाखा ')+institution(m[3])+'को '+institution(m[2])+' अन्तर्गत '+(m[1].startsWith('The proposed')?'राखेको छ।':'पर्छ।')
  }
  return source
}
function titleFor(node:OrgNode):string {
  if(node.kind==='Province')return word(node.title.replace(/ Province$/,''))+' प्रदेश'
  if(node.id.startsWith('high-court-'))return 'उच्च अदालत, '+word(node.title.replace(/^High Court, /,''))
  const department=departmentTranslations[node.id]
  return node.titleNe || (department?.sourceTitle===node.title ? department.title : word(node.title))
}

/** Localize only the display projection. Unknown/new source facts remain English. */
export function localizeOrgRecord(node: OrgNode, locale: Locale): OrgNode {
  if(locale==='en')return node
  const title=titleFor(node)
  return {
    ...node,
    title,
    titleNe: title===node.title && !node.titleNe ? undefined : title,
    summary:translateSummary(node),
    kind:node.kind?organogramKind(node.kind,locale):undefined,
    tagline:node.tagline?node.tagline.split(' · ').map(institution).join(' · '):undefined,
    article:node.article?translateArticle(node.article):undefined,
    address:node.address?word(node.address):undefined,
    holders:node.holders?.map(h=>({...h,name:word(h.name),role:h.role?translateRole(h.role,node):undefined,note:h.note?word(h.note):undefined})),
    duties:node.duties?.map((d,index)=>dutySources[node.id]?.[index]===d?duties[node.id]?.[index]??d:d),
    stats:node.stats?.map(stat=>({...stat,label:word(stat.label),value:neDigits(word(stat.value).replace(/^PM \+ (\d+) ministers$/,'प्रधानमन्त्री + $1 मन्त्री'))})),
    links:node.links?.map(link=>({...link,label:translateLink(link.label)})),
    services:node.services?.map(word),
  }
}

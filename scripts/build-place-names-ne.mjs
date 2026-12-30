// Rebuild: bun scripts/build-place-names-ne.mjs
// Name-only snapshot derived from nepal_geo 1.2.1 (Roshan Bhusal, MIT),
// whose Nepali names are from Nepali Canonical Local Levels (CC BY 4.0).
// Source https://github.com/ritushishir/nepali-canonical
// License https://creativecommons.org/licenses/by/4.0/
// Changes: select Nepali names and join to Drishti's existing canonical slugs;
// explicit transliteration aliases, not inferred translations. Manang's Nason and
// Ngisyang source English labels are reversed; align by Nepali names (नासोँ and नेस्याङ).
import fs from 'node:fs';
import z from 'node:zlib';
const idx=JSON.parse(z.gunzipSync(fs.readFileSync('node_modules/nepal_geo/data/index.json.gz')));
const s=fs.readFileSync('lib/geo-constants.ts','utf8');
const p=[...s.matchAll(/\{ name: '([^']+)', slug: '([^']+)' \}/g)].map(m=>({name:m[1],slug:m[2]}));
const d=[...s.matchAll(/\{ name: '([^']+)', slug: '([^']+)', province: '([^']+)' \}/g)].map(m=>({name:m[1],slug:m[2],province:m[3]}));
const m=[...s.matchAll(/\{ name: '([^']+)', slug: '([^']+)', kind: '([^']+)', district: '([^']+)', province: '([^']+)' \}/g)].map(m=>({name:m[1],slug:m[2],district:m[4],province:m[5]}));
let k=x=>x.toLowerCase().replace(/[^a-z]/g,'');
const alias={Chitawan:'Chitwan','Nawalparasi East':'Nawalpur',Tanahu:'Tanahun',Kapilbastu:'Kapilvastu','Nawalparasi West':'Nawalparasi',Dhanusa:'Dhanusha'};
const dmap=new Map(d.map(x=>[x.name,idx.districts.find(r=>k(r[1])===k(alias[x.name]??x.name))]));


const aliases = Object.fromEntries([["Panchdebal Binayak","Panchadewal Binayak"],["Bannigadhi Jayagadh","Bannigadi Jayagad"],["Shitaganga","Sitganga"],["Jaimuni","Jaimini"],["Puchaundi","Purchaudi"],["Pancheshwor","Pancheshwar"],["Surnaya","Sunarya"],["Jayaprithbi","Jaya Prithvi"],["Bitthadchir","Bithadchir"],["Chhabis Pathibhara","Chhabis Pathibhera"],["Kedarsyun","Kedarsyu"],["Tribeni","Triveni"],["Nepalganj","Nepalgunj"],["Nijagadh","Nijgadh"],["Simroungadh","Simraungadh"],["Aadarsha Kotwal","Adarsha Kotwal"],["Parawanipur","Parwanipur"],["Subarna","Suwarna"],["Shadananda","Shadanand"],["Aamchowk","Amchok"],["Pauwa Dunma","Pauwadungma"],["Temkemaiyum","Tyamke Maiyunm"],["Khairahani","Khairhani"],["Parashuram","Parshuram"],["Aalital","Aalitaal"],["Ajayameru","Ajaymeru"],["Bhageshwor","Bhageshwar"],["Ganyapdhura","Ganyapadhura"],["Nawadurga","Navadurga"],["Aathbis","Aathabis"],["Dungeshwor","Dungeshwar"],["Bangalachuli","Banglachuli"],["Byas","Byans"],["Dhunibenshi","Dhunibeshi"],["Nilkhantha","Nilkantha"],["Shahidbhumi","Sahidbhumi"],["Chhireshwornath","Chhireshwarnath"],["Dhanushadham","Dhanusadham"],["Kamala","Kamal"],["Shahidnagar","Sahidnagar"],["Bateshwor","Bateshwar"],["Janak Nandini","Janaknandani"],["Laxminiya","Lakshminiya"],["Bhimeshwor","Bhimeshwar"],["Kalinchowk","Kalinchok"],["Shey Phoksundo","She Phoksundo"],["Purbichouki","Purbichauki"],["Shahid Lakhan","Sahid Lakhan"],["Siranchowk","Siranchok"],["Gulmi Durbar","Gulmi Darbar"],["Ruruchhetra","Rurukshetra"],["Satyawoti","Satyawati"],["Tanjakot","Tajakot"],["Illam","Ilam"],["Fakfokathum","Phakphokthum"],["Bheri Malika","Bheri"],["Gauriganj","Gaurigunj"],["Kachanakawal","Kachankawal"],["Kanaka Sundari","Kankasundari"],["Tilagupha","Tilagufa"],["Sanni Tribeni","Sanni Triveni"],["Shuva Kalika","Subha Kalika"],["Belouri","Belauri"],["Kapilbastu","Kapilvastu"],["Bijayanagar","Bijaynagar"],["Shuddhodhan","Suddhodhan"],["Yasodhara","Yashodhara"],["Budhanilkhantha","Budhanilkantha"],["Gokarneshwor","Gokarneshwar"],["Kageshwori Manahara","Kageshwari-Manohara"],["Tarakeshwor","Tarakeshwar"],["Bethanchowk","Bethanchok"],["Bensishahar","Besisahar"],["Dudhapokhari","Dudhpokhari"],["Kwhola Sothar","Kwhlosothar"],["Marshyangdi","Marsyangdi"],["Jaleshwor","Jaleshwar"],["Manara Shisawa","Manara Shiswa"],["Ekadara","Ekdara"],["Makawanpurgadhi","Makwanpurgadhi"],["Ngisyang","Nason"],["Nason","Nashong"],["Sunwarshi","Sunawarshi"],["Dhanapalthan","Dhanpalthan"],["Mugumakarmarog","Mugum Karmarong"],["Gharpajhong","Gharapjhong"],["Varagung Muktichhetra","Baragung Muktichhetra"],["Dhawalagiri","Dhaulagiri"],["Gaidakot","Gaindakot"],["Sunawal","Sunwal"],["Pratapapur","Pratappur"],["Dupcheshwor","Dupcheshwar"],["Baganaskali","Bagnaskali"],["Falelung","Phalelung"],["Falgunanda","Phalgunanda"],["Hilihan","Hilihang"],["Yangbarak","Yangwarak"],["Phalebas","Phalewas"],["Paiyu","Paiyun"],["Aairawati","Airawati"],["Jhimaruk","Jhimruk"],["Doramba","Doramba Shailung"],["Boudhimai","Baudhimai"],["Dewahi Gonahi","Debahi Gonahi"],["Durga Bhagawati","Durga Bhagwati"],["Pariwartan","Paribartan"],["Thawang","Thabang"],["Bhoome","Bhume"],["Putha Uttanganga","Puthauttarganga"],["Aathabisakot","Aathbiskot"],["Suddhodhan","Sudhdhodhan"],["Bagachour","Bagchaur"],["Banagad Kupinde","Bangad Kupinde"],["Sharada","Shaarda"],["Chhatreshwori","Chhatreshwari"],["Chainapur","Chainpur"],["Khandabari","Khandbari"],["Panchakhapan","Panchkhapan"],["Agnisair Krishna Sabaran","Agnisaira Krishnasavaran"],["Mahadewa","Mahadeva"],["Tirahut","Tirhut"],["Barahathawa","Barahathwa"],["Ishworpur","Ishwarpur"],["Kabilashi","Kabilasi"],["Malangawa","Malangwa"],["Dhanakaul","Dhankaul"],["Dudhouli","Dudhauli"],["Ghyanglekha","Ghyanglekh"],["Hariharpurgaghi","Hariharpurgadhi"],["Bahrabise","Barhabise"],["Choutara Sangachowkgadhi","Chautara Sangachokgadhi"],["Balephi","Balefi"],["Indrawoti","Indrawati"],["Bhagawanpur","Bhagwanpur"],["Solu Dhudhakunda","Solududhkunda"],["Mapya Dudhkoshi","Dudhkoshi"],["Bhokraha Narsingh","Bhokraha Narsing"],["Dewangunj","Dewanganj"],["Lekabeshi","Lekbesi"],["Walling","Waling"],["Arjun Choupari","Arjun Chaupari"],["Rhishing","Rishing"],["Aatharai Tribeni","Aathrai Triveni"],["Pathivara Yangwarak","Pathibhara Yangwarak"],["Phaktanlung","Phaktanglung"],["Sirijanga","Sirijangha"],["Aatharai","Aathrai"],["Menchhayayem","Menchayayem"],["Limchunbung","Limchungbung"]]);
const matched = new Map();
const names = {provinces:{}, districts:{},palikas:{}};
for(const a of p){const r=idx.provinces.find(r=>k(r[1])===k(a.name)); if(!r)throw Error('unknown province '+a.name); names.provinces[a.slug]=r[2]}
for(const a of d){const r=dmap.get(a.name); if(!r)throw Error('unknown district '+a.name); names.districts[a.slug]=r[2]}
for(const a of m){
 const dd=dmap.get(a.district), district=d.find(x=>x.name===a.district), rows=idx.municipalities.filter(r=>r[0].startsWith(dd[0]));
 const override=a.district==='Manang'&&['Nason','Ngisyang'].includes(a.name);
 const exact=rows.find(r=>k(r[1])===k(a.name));
 const r=(!override&&exact)||rows.find(r=>k(r[1])===k(aliases[a.name]||'')); 
 if(!r){console.log('unmapped',a.district,a.name);continue;}
 if(matched.has(r[0])){console.log('duplicate',a,district.slug,r.slice(0,3),matched.get(r[0]));continue;}
 matched.set(r[0],a);names.palikas[district.slug+':'+a.slug]=r[2];
}

if(Object.keys(names.provinces).length!==7 || Object.keys(names.districts).length!==77 || Object.keys(names.palikas).length!==753 || matched.size!==idx.municipalities.length)throw Error('Incomplete / nonunique source join');
fs.writeFileSync('lib/province-names-ne.json', JSON.stringify(names.provinces,null,2)+'\n','utf8');
fs.writeFileSync('lib/place-names-ne.json', JSON.stringify({districts:names.districts,palikas:names.palikas},null,2)+'\n','utf8');
console.log('Wrote 7 provinces, 77 districts and 753 district-scoped municipalities.');

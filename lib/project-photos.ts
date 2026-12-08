import type { ProjectPhoto } from '@/lib/types'

/** Verified, project-specific photo records. Dates are the source story's publication dates. */
const BASE_PROJECT_PHOTOS: Record<string, ProjectPhoto[]> = {
  'Kathmandu-Terai/Madhes Expressway': [
    { src: '/images/projects/kathmandu-terai-madhes-expressway-01.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of bridge and tunnel works at Dhedre and Lendanda.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-02.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Bridge construction along the expressway.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-03.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Work at a tunnel approach.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-04.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of the expressway construction corridor.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-05.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Bridge and tunnel construction in Makawanpur.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-06.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'A construction view from the expressway.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-07.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of elevated road works.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-08.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Tunnel portal and approach works.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-09.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Construction activity near the expressway tunnels.' },
    { src: '/images/projects/kathmandu-terai-madhes-expressway-10.webp', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'A view of the bridge and tunnel works.' },
  ],
  'Mid-Hill (Pushpalal) Highway': [
    { src: '/images/projects/mid-hill-pushpalal-highway-01.webp', credit: 'Lagani News (photographer not stated)', publishedAt: '2026-10-07', sourceUrl: 'https://laganinews.com/en/2026/10/07/mid-hill-highway-three-motorables-constructed-in-kaski-2/', caption: 'A newly completed motorable bridge on the Mid-Hill Highway in Kaski.' },
    { src: '/images/projects/mid-hill-pushpalal-highway-02.webp', credit: 'Rastriya Samachar Samiti / The Himalayan Times', publishedAt: '2022-12-05', sourceUrl: 'https://thehimalayantimes.com/kathmandu/mid-hill-highway-makes-64-percent-headway-in-one-and-half-decade', caption: 'Excavators cut a new road section into a hillside.' },
    { src: '/images/projects/mid-hill-pushpalal-highway-03.webp', credit: 'Gorkhapatra Online', publishedAt: '', sourceUrl: 'https://gorkhapatraonline.com/news/152963', caption: 'Road surfacing on the Gorkha–Palungtar section.' },
    { src: '/images/projects/mid-hill-pushpalal-highway-02.webp', credit: 'गणेश कक्षे / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-10-17', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mid-Hill_Highway_in_Baglung_District.jpg', caption: 'Mid-Hill Highway in Baglung District.' },
  ],
  'Postal Highway (Hulaki Rajmarg)': [
    { src: '/images/projects/postal-highway-hulaki-rajmarg-01.webp', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-08-02', sourceUrl: 'https://english.nepalnews.com/s/nation/siraha-sarlahi-section-of-postal-highway-in-final-stage/', caption: 'The Siraha–Sarlahi section of the Postal Highway nearing completion.' },
    { src: '/images/projects/postal-highway-hulaki-rajmarg-02.webp', credit: 'Bimal Khatiwoda / Kantipur Publications', publishedAt: '2024-11-28', sourceUrl: 'https://ekantipur.com/business/2024/11/28/en/the-postal-highway-was-not-built-even-in-a-decade-and-a-half-00-05.html', caption: 'A grader works on a gravel section of the Postal Highway.' },
  ],
  'Madan Bhandari Highway': [
    { src: '/images/projects/madan-bhandari-highway-01.webp', credit: 'Matrika Baral / Samanantar Group', publishedAt: '', capturedAt: '2025-04-15', sourceUrl: 'https://samanantargroup.com/project/upgrading-improvement-of-ridi-tamghas-section-of-madan-bhandari-highway-to-blacktop-standard-gulmi/', caption: 'Road upgrading work on the Ridi–Tamghas section; camera overlay records 15 April 2025.' },
  ],
  'North-South Kaligandaki Corridor': [
    { src: '/images/projects/north-south-kaligandaki-corridor-01.webp', credit: 'Capital Nepal', publishedAt: '2025-07-24', sourceUrl: 'https://www.capitalnepal.com/detail/64328', caption: 'A completed stretch handed to the road divisions for maintenance.' },
    { src: '/images/projects/north-south-kaligandaki-corridor-02.webp', credit: 'Lokaantar', publishedAt: '2025-06-15', sourceUrl: 'https://lokaantar.com/story/290850/2025/6/15/economy/kaligandaki-corridore', caption: 'A gravel section follows a narrow mountain gorge.' },
  ],
  'North-South Koshi Corridor': [
    { src: '/images/projects/north-south-koshi-corridor-01.webp', credit: 'Himal Press (photographer not stated)', publishedAt: '2026-05-12', sourceUrl: 'https://en.himalpress.com/nc-completes-construction-of-crucial-10-81-km-section-of-koshi-corridor-road/', caption: 'A completed section of the Khandbari–Kimathanka road in the Koshi Corridor.' },
  ],
  'North-South Karnali Corridor': [
    { src: '/images/projects/north-south-karnali-corridor-01.webp', credit: 'Rajan Rawat / Gorkhapatra Online', publishedAt: '2026-04-28', sourceUrl: 'https://gorkhapatraonline.com/news/203378', caption: 'New concrete surfacing on the Chyachhara cliff section of the Simikot–Hilsa road.' },
    { src: '/images/projects/north-south-karnali-corridor-02.webp', credit: 'Prabinkhadka / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2015-01-05', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Karnali_Highway_view.jpg', caption: 'Karnali Highway near Kalikot.' },
  ],
  'Nijgadh International Airport': [
    { src: '/images/projects/nijgadh-international-airport-02.webp', credit: 'OnlineKhabar (photographer not stated)', publishedAt: '2023-11-10', sourceUrl: 'https://english.onlinekhabar.com/nijgadh-international-airport-goahead.html', caption: 'Proposed Nijgadh airport site; the airport remains proposed.' },
  ],
  'MCC Nepal Compact - Electricity Transmission Project': [
    { src: '/images/projects/mcc-nepal-compact-electricity-transmission-project-01.webp', credit: 'Courtesy of MCC / The Kathmandu Post', publishedAt: '2026-09-13', sourceUrl: 'https://kathmandupost.com/national/2026/09/13/18-km-cross-border-transmission-line-under-mcc-completed', caption: 'MCC transmission line connecting the New Butwal substation to the India border.' },
  ],
  'East-West Railway (Mechi-Mahakali)': [
    { src: '/images/projects/east-west-railway-mechi-mahakali-01.webp', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'An unfinished embankment and bridge on the East–West Railway corridor.' },
    { src: '/images/projects/east-west-railway-mechi-mahakali-02.webp', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'A view of track-bed works along the East–West Railway route.' },
    { src: '/images/projects/east-west-railway-mechi-mahakali-03.webp', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'Railway earthworks and a bridge on the East–West Railway corridor.' },
  ],
  'Lower Arun Hydropower (669 MW)': [
    { src: '/images/projects/lower-arun-hydropower-669-mw-01.webp', credit: 'Dipendra Shakya / The Kathmandu Post', publishedAt: '2026-11-23', sourceUrl: 'https://kathmandupost.com/money/2026/11/23/nepal-and-india-pms-inaugurate-669mw-lower-arun-project', caption: 'Foundation-stone ceremony for the 669 MW Lower Arun project; site construction is at its starting stage.' },
  ],
  'Budhigandaki Hydropower (1,200 MW)': [
    { src: '/images/projects/budhigandaki-hydropower-1-200-mw-01.webp', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-11-25', sourceUrl: 'https://english.nepalnews.com/s/nation/speaker-aryal-lays-foundation-stone-for-budhigandaki-hydropower-office/', caption: 'Foundation-stone ceremony for the project office, staff housing and bridge; main dam and powerhouse construction has not started.' },
  ],
  'Mahendra (East–West) Highway Upgrade: Kakarbhitta–Laukahi (Asian Highway 2)': [
    { src: '/images/projects/mahendra-east-west-highway-upgrade-kakarbhitta-laukahi-asian-highway-2-01.webp', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'Road construction on the Kakarbhitta–Laukahi section of Asian Highway 2.' },
    { src: '/images/projects/mahendra-east-west-highway-upgrade-kakarbhitta-laukahi-asian-highway-2-02.webp', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'A construction view from the Kakarbhitta–Laukahi road upgrade.' },
    { src: '/images/projects/mahendra-east-west-highway-upgrade-kakarbhitta-laukahi-asian-highway-2-03.webp', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'Work along the East–West Highway section being upgraded to Asian Highway standards.' },
  ],
  'Nagdhunga-Naubise Tunnel': [
    { src: '/images/projects/nagdhunga-naubise-tunnel-01.webp', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-07-01', sourceUrl: 'https://english.nepalnews.com/s/gallery/nagdhunga-tunnel-prepares-for-mid-july-launch-photo-feature/', caption: 'Nagdhunga Tunnel and its approach works ahead of opening.' },
  ],
  'Siddhababa Tunnel (1,126 m)': [
    { src: '/images/projects/siddhababa-tunnel-1-126-m-03.webp', credit: 'Ghanashyam Gautam / The Kathmandu Post', publishedAt: '2026-11-04', sourceUrl: 'https://kathmandupost.com/national/2026/11/04/floods-push-back-siddhababa-tunnel-opening-to-mid-january', caption: 'Completed structures at the Butwal entrance; flood damage delayed the tunnel opening.' },
  ],
  'Gautam Buddha International Cricket Stadium': [
    { src: '/images/projects/gautam-buddha-international-cricket-stadium-01.webp', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-07-02', sourceUrl: 'https://english.nepalnews.com/s/sports/funding-gaps-and-delays-hit-gautam-buddha-international-cricket-stadium-photo-feature/', caption: 'Construction at the Gautam Buddha International Cricket Stadium in Bharatpur.' },
  ],
  'Melamchi Water Supply (Phase 1)': [
    { src: '/images/projects/melamchi-water-supply-phase-1-01.webp', credit: 'Post Photo / The Kathmandu Post', publishedAt: '2026-07-03', sourceUrl: 'https://kathmandupost.com/valley/2026/07/03/melamchi-water-supply-halted-after-flood-damages-temporary-intake-dam', caption: 'Flood damage at the temporary Melamchi intake structure in Helambu.' },
    { src: '/images/projects/melamchi-water-supply-phase-1-02.webp', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2019-06-04', sourceUrl: 'https://kathmandupost.com/valley/2019/06/04/melamchi-project-to-take-at-least-18-months-to-complete', caption: 'Workers install a Melamchi water pipeline at Chabahil.' },
    { src: '/images/projects/melamchi-water-supply-phase-1-03.webp', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2019-03-28', sourceUrl: 'https://kathmandupost.com/national/2019/03/28/melamchi-board-prepares-document-for-new-bidding', caption: 'The Melamchi tunnel entrance and site equipment.' },
    { src: '/images/projects/melamchi-water-supply-phase-1-04.webp', credit: 'Ananda Raj Devkota / Wikimedia Commons (CC BY-SA 3.0)', publishedAt: '', capturedAt: '2012-06-22', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Melamchi_Project_Camp.JPG', caption: 'Melamchi diversion scheme camp beside the river at Timbu.' },
  ],
  'Gautam Buddha International Airport': [
    { src: '/images/projects/gautam-buddha-international-airport-02.webp', credit: 'Kantipur Publications (photographer not stated)', publishedAt: '2025-09-18', sourceUrl: 'https://ekantipur.com/business/2025/09/18/en/new-arrival-hall-at-domestic-terminal-of-gautam-budh-airport-48-15.html', caption: 'The new arrival hall at Gautam Buddha Airport’s domestic terminal.' },
    { src: '/images/projects/gautam-buddha-international-airport-02.webp', credit: 'Civil Aviation Authority of Nepal / The Kathmandu Post', publishedAt: '2020-02-19', sourceUrl: 'https://kathmandupost.com/money/2020/02/19/bhairahawa-international-airport-to-be-ready-only-by-mid-year', caption: 'The departure hall under construction in Bhairahawa.' },
    { src: '/images/projects/gautam-buddha-international-airport-03.webp', credit: 'Wikimedia Commons contributor (see source page)', publishedAt: '2020-04-04', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gautam_Buddha_International_Airport.jpg', caption: 'Airport terminal and runway during construction.' },
  ],
  'Pokhara International Airport': [
    { src: '/images/projects/pokhara-international-airport-02.webp', credit: 'Seetao (photographer not stated)', publishedAt: '2023-06-29', sourceUrl: 'https://www.seetao.com/details/219203.html', caption: 'The terminal structure during construction.' },
    { src: '/images/projects/pokhara-international-airport-02.webp', credit: 'Raju Babu / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2020-01-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_scene_of_constructing_Pokhara_International_Airport.jpg', caption: 'A scene of construction at Pokhara International Airport.' },
  ],
  'Upper Tamakoshi Hydropower (456 MW)': [
    { src: '/images/projects/upper-tamakoshi-hydropower-456-mw-02.webp', credit: 'Courtesy of Upper Tamakoshi Hydropower Project / The Kathmandu Post', publishedAt: '2025-06-30', sourceUrl: 'https://kathmandupost.com/money/2025/06/30/upper-tamakoshi-project-resumes-full-power-generation', caption: 'Upper Tamakoshi after repairs enabled the plant to resume full-capacity generation.' },
    { src: '/images/projects/upper-tamakoshi-hydropower-456-mw-02.webp', credit: 'Upper Tamakoshi Hydro Project / The Kathmandu Post', publishedAt: '2019-10-11', sourceUrl: 'https://kathmandupost.com/money/2019/10/11/upper-tamakoshi-project-makes-progress-on-penstock-installation', caption: 'Workers install a penstock pipe in the vertical shaft.' },
    { src: '/images/projects/upper-tamakoshi-hydropower-456-mw-03.webp', credit: 'Post File / The Kathmandu Post', publishedAt: '2019-08-10', sourceUrl: 'https://kathmandupost.com/money/2019/08/10/nepal-s-largest-under-construction-hydropower-plant-mired-by-sluggish-work', caption: 'The Upper Tamakoshi construction site in Dolakha.' },
    { src: '/images/projects/upper-tamakoshi-hydropower-456-mw-04.webp', credit: 'Austin Lord / Undisciplined Environments', publishedAt: '2015-11-19', sourceUrl: 'https://undisciplinedenvironments.org/2015/11/19/the-damage-done-and-the-dams-to-come/', caption: 'Powerhouse work deep inside the project tunnel.' },
  ],
  'Sikta Irrigation Project': [
    { src: '/images/projects/sikta-irrigation-project-01.webp', credit: 'Gorkhapatra Online (photographer not stated)', publishedAt: '2026-04-08', sourceUrl: 'https://gorkhapatraonline.com/news/200309', caption: 'Reinforcement work on the Duduwa branch canal, which is being built to extend irrigation service.' },
    { src: '/images/projects/sikta-irrigation-project-02.webp', credit: 'Nirmaljoshi / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2020-08-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sikta_Irrigation_Canal_during_construction_2013.jpg', caption: 'Sikta irrigation canal during construction.' },
  ],
  'Bheri Babai Diversion Multipurpose Project': [
    { src: '/images/projects/bheri-babai-diversion-multipurpose-project-01.webp', credit: 'Krishna Prasad Gautam / The Kathmandu Post', publishedAt: '2026-04-08', sourceUrl: 'https://kathmandupost.com/karnali-province/2026/04/08/bheri-babai-diversion-project-civil-works-miss-third-deadline-only-57-percent-complete', caption: 'Civil works at the Bheri–Babai diversion project; the April 2026 report said construction remained incomplete.' },
    { src: '/images/projects/bheri-babai-diversion-multipurpose-project-02.webp', credit: 'File Photo / The Kathmandu Post', publishedAt: '2019-07-20', sourceUrl: 'https://kathmandupost.com/money/2019/07/20/bheri-babai-to-award-contract-to-nepali-chinese-joint-venture', caption: 'The project installs its tunnel boring machine.' },
    { src: '/images/projects/bheri-babai-diversion-multipurpose-project-03.webp', credit: 'GEODATA (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.geodata.it/en/sectors/portfolio-hydro/item/bheri-babai-diversion-multipurpose-project-bbdmp.html', caption: 'Tunnel breakthrough ceremony at the Bheri Babai project.' },
  ],
  'Sunkoshi Marin Diversion Multipurpose Project': [
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-01.webp', credit: 'New Business Age (photographer not stated)', publishedAt: '2025-12', sourceUrl: 'https://www.newbusinessage.com/news/46747/sunkoshi-marin-diversion-multipurpose-project-stalls-despite-early-tunnel-breakthrough/', caption: 'The Sunkoshi–Marin diversion tunnel portal.' },
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-02.webp', credit: 'Trade Link Media (photographer not stated)', publishedAt: '2024-09-23', sourceUrl: 'https://www.tradelinkmedia.biz/publications/7/news/5545', caption: 'Engineers and the TBM crew at the tunnel breakthrough.' },
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-03.webp', credit: 'Nepal Views', publishedAt: '2024-03-22', sourceUrl: 'https://english.nepalviews.com/2024/03/22/sunkoshi-marin-diversion-12-km-tunnel-digging-completed-breakthrough-in-sight/', caption: 'Tunnel approach and construction site.' },
  ],
  'Babai Irrigation Project': [
    { src: '/images/projects/babai-irrigation-project-01.webp', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2025-08-16', sourceUrl: 'https://kathmandupost.com/national/2025/08/16/babai-irrigation-project-brings-water-to-over-27-000-hectares', caption: 'A dam structure serving the Babai Irrigation Project.' },
  ],
  'Rani Jamara Kulariya Irrigation Project': [
    { src: '/images/projects/rani-jamara-kulariya-irrigation-project-01.webp', credit: 'Kantipur Publications (photographer not stated)', publishedAt: '2025-02-19', sourceUrl: 'https://ekantipur.com/News-Folder/2025/02/19/en/the-cost-of-rani-jamra-kularia-irrigation-project-has-increased-significantly-19-09.html', caption: 'Water-control infrastructure serving the Rani–Jamara–Kulariya irrigation system.' },
  ],
  'Mahakali Irrigation Project': [
    { src: '/images/projects/mahakali-irrigation-project-01.webp', credit: 'Post Photo / The Kathmandu Post', publishedAt: '2025-06-08', sourceUrl: 'https://kathmandupost.com/money/2025/06/08/it-s-mahakali-irrigation-phase-iii-and-the-canal-runs-dry', caption: 'The Mahakali Phase III canal network; the report describes completed main-canal stretches and unfinished branches.' },
  ],
  'President Chure-Terai Madhesh Conservation Area': [
    { src: '/images/projects/president-chure-terai-madhesh-conservation-area-01.webp', credit: 'Onlinekhabar (photographer not stated)', publishedAt: '2025-07-27', sourceUrl: 'https://english.onlinekhabar.com/drought-stricken-madhesh-finds-hope-in-conservation-ponds-photos.html', caption: 'A conservation pond in the Chure belt, part of efforts to retain rainwater and recharge groundwater.' },
    { src: '/images/projects/president-chure-terai-madhesh-conservation-area-02.webp', credit: 'Onlinekhabar (photographer not stated)', publishedAt: '2025-07-27', sourceUrl: 'https://english.onlinekhabar.com/drought-stricken-madhesh-finds-hope-in-conservation-ponds-photos.html', caption: 'A second view from the conservation-pond photo feature in Madhesh.' },
  ],
  'Mulpani Cricket Stadium': [
    { src: '/images/projects/mulpani-cricket-stadium-01.webp', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'Ground staff prepare the Mulpani pitch and boundary during the U-19 World Cup Asia Qualifier.' },
    { src: '/images/projects/mulpani-cricket-stadium-02.webp', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'A second view of match-day ground preparation at Mulpani.' },
    { src: '/images/projects/mulpani-cricket-stadium-03.webp', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'Pitch and outfield conditions during rain-affected preparations at Mulpani.' },
  ],
  'Tribhuvan University Cricket Ground': [
    { src: '/images/projects/tribhuvan-university-cricket-ground-01.webp', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'Facilities being upgraded at the Tribhuvan University International Cricket Ground ahead of NPL Season 3.' },
    { src: '/images/projects/tribhuvan-university-cricket-ground-02.webp', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'A second view of the ground’s spectator and venue improvements.' },
    { src: '/images/projects/tribhuvan-university-cricket-ground-03.webp', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'The cricket ground during its final round of upgrades and maintenance.' },
    { src: '/images/projects/tribhuvan-university-cricket-ground-04.webp', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'A further view from the TU cricket ground upgrade photo feature.' },
  ],
}

const LEGACY_PROJECT_PHOTOS: Record<string, ProjectPhoto[]> = {
  'Budhigandaki Hydropower (1,200 MW)': [
    { src: '/images/projects/budhigandaki-hydropower-1-200-mw-02.webp', credit: 'Notebazar (photographer not stated)', publishedAt: '', sourceUrl: 'https://notebazar.com/wp-content/uploads/2024/09/Budhigandaki%20Hydropower.png', caption: 'Image associated with the Budhigandaki Hydropower project; the original photo date and photographer are not listed.' },
    { src: '/images/projects/budhigandaki-hydropower-1-200-mw-03.webp', credit: 'Sharesansar (photographer not stated)', publishedAt: '', sourceUrl: 'https://content.sharesansar.com/photos/FEB12/NewFolder/NewFolder/NewFolder/NewFolder/BudiGandaki_Hydroproject.jpg', caption: 'Project image associated with Budhigandaki Hydropower; the original photo date and photographer are not listed.' },
  ],
  'Mid-Hill (Pushpalal) Highway': [
    { src: '/images/projects/mid-hill-pushpalal-highway-05.webp', credit: 'Original photographer and publisher not identified', publishedAt: '', sourceUrl: 'https://th.bing.com/th/id/R.a8bd696c47d26b3dedcd4c88cbd2a3d0?rik=C%2fRlwIAathqajw&pid=ImgRaw&r=0', caption: 'Legacy Mid-Hill Highway image. The original source and date could not be verified.' },
  ],
  'Postal Highway (Hulaki Rajmarg)': [
    { src: '/images/projects/postal-highway-hulaki-rajmarg-03.webp', credit: 'eAarthik (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.eaarthik.com/wp-content/uploads/2020/11/Hulaki-Rajmarg.jpg', caption: 'Image associated with the Postal Highway; the original photo date and photographer are not listed.' },
  ],
  'Madan Bhandari Highway': [
    { src: '/images/projects/madan-bhandari-highway-02.webp', credit: 'Chureregionnepal / Wikimedia Commons (CC0)', publishedAt: '', capturedAt: '2024-09-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Madan_Bhandari_Highway_NH09_Route_Map.jpg', caption: 'Route map of the Madan Bhandari Highway in Nepal.' },
  ],
  'Nijgadh International Airport': [
    { src: '/images/projects/nijgadh-international-airport-02.webp', credit: 'Subhmanish / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2019-11-14', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Nijgadh_International_Airport_Concept.png', caption: 'Preliminary concept for the proposed Nijgadh International Airport; this is a concept image, not a photo of construction.' },
  ],
  'West Seti Reservoir Hydropower (800 MW)': [
    { src: '/images/projects/west-seti-reservoir-hydropower-800-mw-01.webp', credit: 'World-Energy (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.world-energy.org/uploadfile/2023/1211/20231211021644280.jpg', caption: 'Image associated with West Seti Reservoir Hydropower coverage; the original photo date and photographer are not listed.' },
  ],
  'Nagdhunga-Naubise Tunnel': [
    { src: '/images/projects/nagdhunga-naubise-tunnel-02.webp', credit: 'Khabarkura (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.khabarkura.com/wp-content/uploads/2025/11/nagdhunga-tunnel.jpg', caption: 'Nagdhunga Tunnel project image; the original photo date and photographer are not listed.' },
  ],
  'MCC Nepal Compact - Electricity Transmission Project': [
    { src: '/images/projects/mcc-nepal-compact-electricity-transmission-project-02.webp', credit: 'MCA-Nepal', publishedAt: '', sourceUrl: 'https://www.mcanp.org/MCANP/images/MCA-Nepal%20Project%20Areas_Map.jpg', caption: 'Map showing the MCA-Nepal project areas.' },
  ],
  'Pokhara International Airport': [
    { src: '/images/projects/pokhara-international-airport-03.webp', credit: 'Pokhara International Airport Development Project / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2022-06-20', sourceUrl: 'https://en.wikipedia.org/wiki/File:Pokhara_Intl_Airport_Terminal_Tower_Parking.jpg', caption: 'Terminal, control tower and parking area at Pokhara International Airport.' },
  ],
  'Upper Tamakoshi Hydropower (456 MW)': [
    { src: '/images/projects/upper-tamakoshi-hydropower-456-mw-05.webp', credit: 'Upper Tamakoshi Project / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-05-23', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Upper_Tamakoshi_Access_Tunnel.jpg', caption: 'Access tunnel to the dam site at the Upper Tamakoshi Hydroelectric Project.' },
  ],
  'Siddhababa Tunnel (1,126 m)': [
    { src: '/images/projects/siddhababa-tunnel-1-126-m-02.webp', credit: 'Mithunkunwar9 / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2021-06-26', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Siddha_baba_Temple.jpg', caption: 'Siddha Baba temple beside the Siddhartha Highway near Palpa.' },
    { src: '/images/projects/siddhababa-tunnel-1-126-m-03.webp', credit: 'The Rising Nepal (photographer not stated)', publishedAt: '', sourceUrl: 'https://risingnepaldaily.com/storage/editor/photos/shares/_new/siddhababa_surung_marga__1_.jpeg', caption: 'Siddhababa road tunnel project image; the original photo date and photographer are not listed.' },
  ],
  'Lumbini Area Development': [
    { src: '/images/projects/lumbini-area-development-01.webp', credit: 'Shadow Ayush / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2019-09-11', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Maya_Devi_Temple_and_Ashoka_Pillar,_Lumbini,_Rupandehi,_Nepal.jpg', caption: 'Mayadevi Temple and Ashoka Pillar in Lumbini.' },
  ],
  'Pashupati Area Development': [
    { src: '/images/projects/pashupati-area-development-01.webp', credit: 'McKay Savage / Wikimedia Commons (CC BY 2.0)', publishedAt: '', capturedAt: '2007-04-15', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Nepal_-_Kathmandu_-_015_-_Pashupatinath_Temple.jpg', caption: 'Pashupatinath Temple in Kathmandu.' },
  ],
  'Bheri Babai Diversion Multipurpose Project': [
    { src: '/images/projects/bheri-babai-diversion-multipurpose-project-04.webp', credit: 'Robbins (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.robbinstbm.com/wp-content/uploads/2021/01/himcase4.jpg', caption: 'Tunnel boring machine work associated with the Bheri Babai Diversion Multipurpose Project.' },
  ],
  'Babai Irrigation Project': [
    { src: '/images/projects/babai-irrigation-project-02.webp', credit: 'The Annapurna Express (photographer not stated)', publishedAt: '', sourceUrl: 'https://annapurnaexpress.prixacdn.net/media/albums/bridge_ptmVig5EeD.jpg', caption: 'Bridge infrastructure associated with the Babai Irrigation Project; the photo date and photographer are not listed.' },
  ],
  'Rani Jamara Kulariya Irrigation Project': [
    { src: '/images/projects/rani-jamara-kulariya-irrigation-project-02.webp', credit: 'The Kathmandu Post (photographer not stated)', publishedAt: '', sourceUrl: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2017/others/p3-lead-21072017082054.jpg', caption: 'Irrigation infrastructure associated with the Rani–Jamara–Kulariya project; the original photographer is not listed.' },
  ],
  'Sunkoshi Marin Diversion Multipurpose Project': [
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-04.webp', credit: 'The Kathmandu Post (photographer not stated)', publishedAt: '', sourceUrl: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2024/news/thumb16-1715154116.jpg', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-05.webp', credit: 'Corporate Khabar (photographer not stated)', publishedAt: '', sourceUrl: 'https://cdn.corporatekhabar.com/uploads/2025/11/Sunkoshi-Marin-Diversion-Project-4-scaled-1.webp', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
    { src: '/images/projects/sunkoshi-marin-diversion-multipurpose-project-06.webp', credit: 'Shilapatra (photographer not stated)', publishedAt: '', sourceUrl: 'https://shilapatra.com/uploads/posts/2-1748050154.JPG', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
  ],
  'Mahakali Irrigation Project': [
    { src: '/images/projects/mahakali-irrigation-project-02.webp', credit: 'Nirmaljoshi / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2023-02-14', sourceUrl: 'https://commons.wikimedia.org/wiki/File:MahaKaliCanal.png', caption: 'Map of the Mahakali Canal in Nepal.' },
  ],
  'Gautam Buddha International Cricket Stadium': [
    { src: '/images/projects/gautam-buddha-international-cricket-stadium-02.webp', credit: 'Facts.net (photographer not stated)', publishedAt: '', sourceUrl: 'https://facts.net/wp-content/uploads/2023/09/8-captivating-facts-about-gautam-buddha-international-cricket-stadium-1695235576.jpg', caption: 'Gautam Buddha International Cricket Stadium image; original photographer and capture date are not listed.' },
  ],
  'Mulpani Cricket Stadium': [
    { src: '/images/projects/mulpani-cricket-stadium-04.webp', credit: 'Godknowme1 / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2023-10-18', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mulpani_cricket_ground.jpg', caption: 'Upper Mulpani Cricket Ground during the Tri-Series 2023.' },
  ],
  'Tribhuvan University Cricket Ground': [
    { src: '/images/projects/tribhuvan-university-cricket-ground-05.webp', credit: 'BRPever / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-12-30', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kirtipur_cricket_ground.jpg', caption: 'Kirtipur cricket ground during a national league match.' },
  ],
  'Lower Arun Hydropower (669 MW)': [
    { src: '/images/projects/lower-arun-hydropower-669-mw-02.webp', credit: 'OnlineKhabar (photographer not stated)', publishedAt: '', sourceUrl: 'https://english.onlinekhabar.com/wp-content/uploads/2026/11/balen-modi-4-1024x682-1.jpg', caption: 'Image retained from the existing Lower Arun gallery; the source filename does not establish a project location, photographer or capture date.' },
  ],
}

const mergedProjectPhotos: Record<string, ProjectPhoto[]> = { ...BASE_PROJECT_PHOTOS }

for (const [project, photos] of Object.entries(LEGACY_PROJECT_PHOTOS)) {
  mergedProjectPhotos[project] = [...(mergedProjectPhotos[project] ?? []), ...photos]
}

export const PROJECT_PHOTOS = mergedProjectPhotos

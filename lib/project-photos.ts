import type { ProjectPhoto } from '@/lib/types'

/** Verified, project-specific photo records. Dates are the source story's publication dates. */
const BASE_PROJECT_PHOTOS: Record<string, ProjectPhoto[]> = {
  'Kathmandu-Terai/Madhes Expressway': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/main-1769777905.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of bridge and tunnel works at Dhedre and Lendanda.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/11-1769777950.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Bridge construction along the expressway.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/22-1769777950.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Work at a tunnel approach.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/33-1769777972.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of the expressway construction corridor.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/44-1769777972.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Bridge and tunnel construction in Makawanpur.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/55-1769778001.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'A construction view from the expressway.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/66-1769778001.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Aerial view of elevated road works.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/77-1769778029.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Tunnel portal and approach works.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/88-1769778029.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'Construction activity near the expressway tunnels.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/99-1769778052.jpg', credit: 'Hemanta Shrestha / The Kathmandu Post', publishedAt: '2026-01-30', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels', caption: 'A view of the bridge and tunnel works.' },
  ],
  'Mid-Hill (Pushpalal) Highway': [
    { src: 'https://media.laganinews.com/uploads/2026/10/202610070939-7712b023-722c-4723-ab39-d402c307b8ed_medium.jpg', credit: 'Lagani News (photographer not stated)', publishedAt: '2026-10-07', sourceUrl: 'https://laganinews.com/en/2026/10/07/mid-hill-highway-three-motorables-constructed-in-kaski-2/', caption: 'A newly completed motorable bridge on the Mid-Hill Highway in Kaski.' },
    { src: 'https://thehimalayantimes.com/thehimalayantimes/uploads/images/2022/12/05/19872.jpg', credit: 'Rastriya Samachar Samiti / The Himalayan Times', publishedAt: '2022-12-05', sourceUrl: 'https://thehimalayantimes.com/kathmandu/mid-hill-highway-makes-64-percent-headway-in-one-and-half-decade', caption: 'Excavators cut a new road section into a hillside.' },
    { src: 'https://gorkhapatraonline.com/storage/media/269625/road.jpg', credit: 'Gorkhapatra Online', publishedAt: '', sourceUrl: 'https://gorkhapatraonline.com/news/152963', caption: 'Road surfacing on the Gorkha–Palungtar section.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Mid-Hill_Highway_in_Baglung_District.jpg', credit: 'गणेश कक्षे / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-10-17', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mid-Hill_Highway_in_Baglung_District.jpg', caption: 'Mid-Hill Highway in Baglung District.' },
  ],
  'Postal Highway (Hulaki Rajmarg)': [
    { src: 'https://english.nepalnews.com/wp-content/uploads/2026/08/hulaki-rajmarga1-e1775785984912-1-e1785649599431.jpg', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-08-02', sourceUrl: 'https://english.nepalnews.com/s/nation/siraha-sarlahi-section-of-postal-highway-in-final-stage/', caption: 'The Siraha–Sarlahi section of the Postal Highway nearing completion.' },
    { src: 'https://assets-cdn.ekantipur.com/uploads/source/news/kantipur/2024/third-party/hulaki-raajmarga-1-28112024012624-watermarked.jpg', credit: 'Bimal Khatiwoda / Kantipur Publications', publishedAt: '2024-11-28', sourceUrl: 'https://ekantipur.com/business/2024/11/28/en/the-postal-highway-was-not-built-even-in-a-decade-and-a-half-00-05.html', caption: 'A grader works on a gravel section of the Postal Highway.' },
  ],
  'Madan Bhandari Highway': [
    { src: 'https://samanantargroup.com/wp-content/uploads/2023/04/1745206882585863.jpg', credit: 'Matrika Baral / Samanantar Group', publishedAt: '', capturedAt: '2025-04-15', sourceUrl: 'https://samanantargroup.com/project/upgrading-improvement-of-ridi-tamghas-section-of-madan-bhandari-highway-to-blacktop-standard-gulmi/', caption: 'Road upgrading work on the Ridi–Tamghas section; camera overlay records 15 April 2025.' },
  ],
  'North-South Kaligandaki Corridor': [
    { src: 'https://www.capitalnepal.com/uploads/posts/kaligandaki-corridore-1740445112.jpg', credit: 'Capital Nepal', publishedAt: '2025-07-24', sourceUrl: 'https://www.capitalnepal.com/detail/64328', caption: 'A completed stretch handed to the road divisions for maintenance.' },
    { src: 'https://lktcdn2.prixacdn.net/media/Kaligandaki_Corridore_8_1_T2ggbRMmcU.jpg', credit: 'Lokaantar', publishedAt: '2025-06-15', sourceUrl: 'https://lokaantar.com/story/290850/2025/6/15/economy/kaligandaki-corridore', caption: 'A gravel section follows a narrow mountain gorge.' },
  ],
  'North-South Koshi Corridor': [
    { src: 'https://en.himalpress.com/wp-content/uploads/2026/05/Nepal-Army-kimathanka.jpg', credit: 'Himal Press (photographer not stated)', publishedAt: '2026-05-12', sourceUrl: 'https://en.himalpress.com/nc-completes-construction-of-crucial-10-81-km-section-of-koshi-corridor-road/', caption: 'A completed section of the Khandbari–Kimathanka road in the Koshi Corridor.' },
  ],
  'North-South Karnali Corridor': [
    { src: 'https://gorkhapatraonline.com/storage/media/354250/676290389_26771394125833967_7217250333915670971_n.jpg', credit: 'Rajan Rawat / Gorkhapatra Online', publishedAt: '2026-04-28', sourceUrl: 'https://gorkhapatraonline.com/news/203378', caption: 'New concrete surfacing on the Chyachhara cliff section of the Simikot–Hilsa road.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/c/ce/Karnali_Highway_view.jpg', credit: 'Prabinkhadka / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2015-01-05', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Karnali_Highway_view.jpg', caption: 'Karnali Highway near Kalikot.' },
  ],
  'Nijgadh International Airport': [
    { src: 'https://english.onlinekhabar.com/wp-content/uploads/2021/04/nijgadh-airport.jpg', credit: 'OnlineKhabar (photographer not stated)', publishedAt: '2023-11-10', sourceUrl: 'https://english.onlinekhabar.com/nijgadh-international-airport-goahead.html', caption: 'Proposed Nijgadh airport site; the airport remains proposed.' },
  ],
  'MCC Nepal Compact - Electricity Transmission Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/GetFile-1789286561.jpg', credit: 'Courtesy of MCC / The Kathmandu Post', publishedAt: '2026-09-13', sourceUrl: 'https://kathmandupost.com/national/2026/09/13/18-km-cross-border-transmission-line-under-mcc-completed', caption: 'MCC transmission line connecting the New Butwal substation to the India border.' },
  ],
  'East-West Railway (Mechi-Mahakali)': [
    { src: 'https://www.capitalnepal.com/uploads/posts/East-West-Rail-way_NPL_1234-1754371434.jpg', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'An unfinished embankment and bridge on the East–West Railway corridor.' },
    { src: 'https://www.capitalnepal.com/uploads/posts/East-West-Rail-way_NPL_3134-1754371474.jpg', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'A view of track-bed works along the East–West Railway route.' },
    { src: 'https://www.capitalnepal.com/uploads/posts/East-West-Rail-way_NPL_3112-1754371440.jpg', credit: 'Nepal Photo Library / Capital Nepal', publishedAt: '2025-08-05', sourceUrl: 'https://www.capitalnepal.com/detail/64891', caption: 'Railway earthworks and a bridge on the East–West Railway corridor.' },
  ],
  'Lower Arun Hydropower (669 MW)': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/img20261123wa0007231120261107421000x0-1795513233.jpg', credit: 'Dipendra Shakya / The Kathmandu Post', publishedAt: '2026-11-23', sourceUrl: 'https://kathmandupost.com/money/2026/11/23/nepal-and-india-pms-inaugurate-669mw-lower-arun-project', caption: 'Foundation-stone ceremony for the 669 MW Lower Arun project; site construction is at its starting stage.' },
  ],
  'Budhigandaki Hydropower (1,200 MW)': [
    { src: 'https://english.nepalnews.com/wp-content/uploads/2026/11/50f2f449-6593-447a-8a5b-cc1a7e07f837-Copy-768x512-1.jpg', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-11-25', sourceUrl: 'https://english.nepalnews.com/s/nation/speaker-aryal-lays-foundation-stone-for-budhigandaki-hydropower-office/', caption: 'Foundation-stone ceremony for the project office, staff housing and bridge; main dam and powerhouse construction has not started.' },
  ],
  'Mahendra (East–West) Highway Upgrade: Kakarbhitta–Laukahi (Asian Highway 2)': [
    { src: 'https://npcdn.ratopati.com/media/news/asian_highway_npl_pct-(3)_Ud7zVogBo0.jpg', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'Road construction on the Kakarbhitta–Laukahi section of Asian Highway 2.' },
    { src: 'https://npcdn.ratopati.com/media/news/asian_highway_npl_pct-(1)_msC9Nvem0n.jpg', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'A construction view from the Kakarbhitta–Laukahi road upgrade.' },
    { src: 'https://npcdn.ratopati.com/media/news/asian_highway_npl_pct-(2)_AGTQLJT20O.jpg', credit: 'Prakash Chand Timilsena / Nepal Photo Library / Ratopati', publishedAt: '2026-03-07', sourceUrl: 'https://english.ratopati.com/story/52477/this-is-how-the-asian-highway-is-being-built-photos', caption: 'Work along the East–West Highway section being upgraded to Asian Highway standards.' },
  ],
  'Nagdhunga-Naubise Tunnel': [
    { src: 'https://english.nepalnews.com/wp-content/uploads/2026/07/Naagdhunga-8.png', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-07-01', sourceUrl: 'https://english.nepalnews.com/s/gallery/nagdhunga-tunnel-prepares-for-mid-july-launch-photo-feature/', caption: 'Nagdhunga Tunnel and its approach works ahead of opening.' },
  ],
  'Siddhababa Tunnel (1,126 m)': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/thumb1-1793765713.jpg', credit: 'Ghanashyam Gautam / The Kathmandu Post', publishedAt: '2026-11-04', sourceUrl: 'https://kathmandupost.com/national/2026/11/04/floods-push-back-siddhababa-tunnel-opening-to-mid-january', caption: 'Completed structures at the Butwal entrance; flood damage delayed the tunnel opening.' },
  ],
  'Gautam Buddha International Cricket Stadium': [
    { src: 'https://english.nepalnews.com/wp-content/uploads/2026/07/Gautam-Buddha_international-Cricket-stadium.png', credit: 'Nepal News (photographer not stated)', publishedAt: '2026-07-02', sourceUrl: 'https://english.nepalnews.com/s/sports/funding-gaps-and-delays-hit-gautam-buddha-international-cricket-stadium-photo-feature/', caption: 'Construction at the Gautam Buddha International Cricket Stadium in Bharatpur.' },
  ],
  'Melamchi Water Supply (Phase 1)': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/melamchi-1783061895.jpg', credit: 'Post Photo / The Kathmandu Post', publishedAt: '2026-07-03', sourceUrl: 'https://kathmandupost.com/valley/2026/07/03/melamchi-water-supply-halted-after-flood-damages-temporary-intake-dam', caption: 'Flood damage at the temporary Melamchi intake structure in Helambu.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2019/miscellaneous/Melamchi-Pipeline-04062019075122.jpg', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2019-06-04', sourceUrl: 'https://kathmandupost.com/valley/2019/06/04/melamchi-project-to-take-at-least-18-months-to-complete', caption: 'Workers install a Melamchi water pipeline at Chabahil.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2019/miscellaneous/Melamchi-28032019073634.jpg', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2019-03-28', sourceUrl: 'https://kathmandupost.com/national/2019/03/28/melamchi-board-prepares-document-for-new-bidding', caption: 'The Melamchi tunnel entrance and site equipment.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/6/60/Melamchi_Project_Camp.JPG', credit: 'Ananda Raj Devkota / Wikimedia Commons (CC BY-SA 3.0)', publishedAt: '', capturedAt: '2012-06-22', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Melamchi_Project_Camp.JPG', caption: 'Melamchi diversion scheme camp beside the river at Timbu.' },
  ],
  'Gautam Buddha International Airport': [
    { src: 'https://assets-cdn.ekantipur.com/uploads/source/news/kantipur/2025/money-finance/bimanstallumbuni-2542025013935-1000x0-1892025030217-1000x0.jpg', credit: 'Kantipur Publications (photographer not stated)', publishedAt: '2025-09-18', sourceUrl: 'https://ekantipur.com/business/2025/09/18/en/new-arrival-hall-at-domestic-terminal-of-gautam-budh-airport-48-15.html', caption: 'The new arrival hall at Gautam Buddha Airport’s domestic terminal.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2020/money/P13-LEAD.jpg', credit: 'Civil Aviation Authority of Nepal / The Kathmandu Post', publishedAt: '2020-02-19', sourceUrl: 'https://kathmandupost.com/money/2020/02/19/bhairahawa-international-airport-to-be-ready-only-by-mid-year', caption: 'The departure hall under construction in Bhairahawa.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/d/db/Gautam_Buddha_International_Airport.jpg', credit: 'Wikimedia Commons contributor (see source page)', publishedAt: '2020-04-04', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gautam_Buddha_International_Airport.jpg', caption: 'Airport terminal and runway during construction.' },
  ],
  'Pokhara International Airport': [
    { src: 'https://oss.seetao.com/upload/image/20230629/c1c1f8e1fafa8b55bf4dee77bd9d4701.jpg', credit: 'Seetao (photographer not stated)', publishedAt: '2023-06-29', sourceUrl: 'https://www.seetao.com/details/219203.html', caption: 'The terminal structure during construction.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/b/be/A_scene_of_constructing_Pokhara_International_Airport.jpg', credit: 'Raju Babu / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2020-01-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_scene_of_constructing_Pokhara_International_Airport.jpg', caption: 'A scene of construction at Pokhara International Airport.' },
  ],
  'Upper Tamakoshi Hydropower (456 MW)': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2025/third-party/photocourtesyofuppertamakoshiproject-1751250256.jpg', credit: 'Courtesy of Upper Tamakoshi Hydropower Project / The Kathmandu Post', publishedAt: '2025-06-30', sourceUrl: 'https://kathmandupost.com/money/2025/06/30/upper-tamakoshi-project-resumes-full-power-generation', caption: 'Upper Tamakoshi after repairs enabled the plant to resume full-capacity generation.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2019/money/p13%20upper%20tama.jpg', credit: 'Upper Tamakoshi Hydro Project / The Kathmandu Post', publishedAt: '2019-10-11', sourceUrl: 'https://kathmandupost.com/money/2019/10/11/upper-tamakoshi-project-makes-progress-on-penstock-installation', caption: 'Workers install a penstock pipe in the vertical shaft.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2019/money/Upper-Tamakoshi-Edited.jpg', credit: 'Post File / The Kathmandu Post', publishedAt: '2019-08-10', sourceUrl: 'https://kathmandupost.com/money/2019/08/10/nepal-s-largest-under-construction-hydropower-plant-mired-by-sluggish-work', caption: 'The Upper Tamakoshi construction site in Dolakha.' },
    { src: 'https://entitleblogdotorg3.files.wordpress.com/2015/11/al_powerhouse-work.jpg', credit: 'Austin Lord / Undisciplined Environments', publishedAt: '2015-11-19', sourceUrl: 'https://undisciplinedenvironments.org/2015/11/19/the-damage-done-and-the-dams-to-come/', caption: 'Powerhouse work deep inside the project tunnel.' },
  ],
  'Sikta Irrigation Project': [
    { src: 'https://gorkhapatraonline.com/storage/media/349426/Duduwa-nahar-nirman-tibra-.jpg', credit: 'Gorkhapatra Online (photographer not stated)', publishedAt: '2026-04-08', sourceUrl: 'https://gorkhapatraonline.com/news/200309', caption: 'Reinforcement work on the Duduwa branch canal, which is being built to extend irrigation service.' },
    { src: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Sikta_Irrigation_Canal_during_construction_2013.jpg', credit: 'Nirmaljoshi / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2020-08-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sikta_Irrigation_Canal_during_construction_2013.jpg', caption: 'Sikta irrigation canal during construction.' },
  ],
  'Bheri Babai Diversion Multipurpose Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/news/bheri-1775635993.jpg', credit: 'Krishna Prasad Gautam / The Kathmandu Post', publishedAt: '2026-04-08', sourceUrl: 'https://kathmandupost.com/karnali-province/2026/04/08/bheri-babai-diversion-project-civil-works-miss-third-deadline-only-57-percent-complete', caption: 'Civil works at the Bheri–Babai diversion project; the April 2026 report said construction remained incomplete.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2019/money/money-anchor.jpg', credit: 'File Photo / The Kathmandu Post', publishedAt: '2019-07-20', sourceUrl: 'https://kathmandupost.com/money/2019/07/20/bheri-babai-to-award-contract-to-nepali-chinese-joint-venture', caption: 'The project installs its tunnel boring machine.' },
    { src: 'https://www.geodata.it/media/widgetkit/01-beribabai-bd43bb63ffe0d63cceedbd85cd456946.jpg', credit: 'GEODATA (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.geodata.it/en/sectors/portfolio-hydro/item/bheri-babai-diversion-multipurpose-project-bbdmp.html', caption: 'Tunnel breakthrough ceremony at the Bheri Babai project.' },
  ],
  'Sunkoshi Marin Diversion Multipurpose Project': [
    { src: 'https://newbusinessage.prixacdn.net/uploads/2025/12/smdmp-home-welcome_-_Copy.jpg', credit: 'New Business Age (photographer not stated)', publishedAt: '2025-12', sourceUrl: 'https://www.newbusinessage.com/news/46747/sunkoshi-marin-diversion-multipurpose-project-stalls-despite-early-tunnel-breakthrough/', caption: 'The Sunkoshi–Marin diversion tunnel portal.' },
    { src: 'https://dxfpracgmlczp.cloudfront.net/2024/09/1726927038381_Image_2.jpg', credit: 'Trade Link Media (photographer not stated)', publishedAt: '2024-09-23', sourceUrl: 'https://www.tradelinkmedia.biz/publications/7/news/5545', caption: 'Engineers and the TBM crew at the tunnel breakthrough.' },
    { src: 'https://nepalviews.cdnsolution.net/en/uploads/2024/03/sunkoshi-e1711102921541.jpeg', credit: 'Nepal Views', publishedAt: '2024-03-22', sourceUrl: 'https://english.nepalviews.com/2024/03/22/sunkoshi-marin-diversion-12-km-tunnel-digging-completed-breakthrough-in-sight/', caption: 'Tunnel approach and construction site.' },
  ],
  'Babai Irrigation Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2025/third-party/babaibadh16820250625431000x0-1755330244.jpg', credit: 'Post File Photo / The Kathmandu Post', publishedAt: '2025-08-16', sourceUrl: 'https://kathmandupost.com/national/2025/08/16/babai-irrigation-project-brings-water-to-over-27-000-hectares', caption: 'A dam structure serving the Babai Irrigation Project.' },
  ],
  'Rani Jamara Kulariya Irrigation Project': [
    { src: 'https://assets-cdn.ekantipur.com/uploads/source/news/kantipur/2025/miscellaneous/main-rani-1922025011551-1000x0.jpg', credit: 'Kantipur Publications (photographer not stated)', publishedAt: '2025-02-19', sourceUrl: 'https://ekantipur.com/News-Folder/2025/02/19/en/the-cost-of-rani-jamra-kularia-irrigation-project-has-increased-significantly-19-09.html', caption: 'Water-control infrastructure serving the Rani–Jamara–Kulariya irrigation system.' },
  ],
  'Mahakali Irrigation Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2025/money/IMG2279-1749343683.jpg', credit: 'Post Photo / The Kathmandu Post', publishedAt: '2025-06-08', sourceUrl: 'https://kathmandupost.com/money/2025/06/08/it-s-mahakali-irrigation-phase-iii-and-the-canal-runs-dry', caption: 'The Mahakali Phase III canal network; the report describes completed main-canal stretches and unfinished branches.' },
  ],
  'President Chure-Terai Madhesh Conservation Area': [
    { src: 'https://english.onlinekhabar.com/wp-content/uploads/2025/07/Bardibas-3-jarayojhora-pani-2.jpg', credit: 'Onlinekhabar (photographer not stated)', publishedAt: '2025-07-27', sourceUrl: 'https://english.onlinekhabar.com/drought-stricken-madhesh-finds-hope-in-conservation-ponds-photos.html', caption: 'A conservation pond in the Chure belt, part of efforts to retain rainwater and recharge groundwater.' },
    { src: 'https://english.onlinekhabar.com/wp-content/uploads/2025/07/Bardibas-3-jarayojhora-pani-5.jpg', credit: 'Onlinekhabar (photographer not stated)', publishedAt: '2025-07-27', sourceUrl: 'https://english.onlinekhabar.com/drought-stricken-madhesh-finds-hope-in-conservation-ponds-photos.html', caption: 'A second view from the conservation-pond photo feature in Madhesh.' },
  ],
  'Mulpani Cricket Stadium': [
    { src: 'https://nepalviews.cdnsolution.net/en/uploads/2025/04/Mulpani-uncover-1.jpg', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'Ground staff prepare the Mulpani pitch and boundary during the U-19 World Cup Asia Qualifier.' },
    { src: 'https://nepalviews.cdnsolution.net/en/uploads/2025/04/Mulpani-uncover-16.jpg', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'A second view of match-day ground preparation at Mulpani.' },
    { src: 'https://nepalviews.cdnsolution.net/en/uploads/2025/04/Mulpani-uncover-18.jpg', credit: 'Saroj Basnet / Nepal Views', publishedAt: '2025-04-19', sourceUrl: 'https://english.nepalviews.com/2025/04/19/mulpani-2/', caption: 'Pitch and outfield conditions during rain-affected preparations at Mulpani.' },
  ],
  'Tribhuvan University Cricket Ground': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/TUCricketGround1581-1791351249.jpg', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'Facilities being upgraded at the Tribhuvan University International Cricket Ground ahead of NPL Season 3.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/TU%20Cricket%20Ground--1582.jpg', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'A second view of the ground’s spectator and venue improvements.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/TUCricketGround1583-1791351250.jpg', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'The cricket ground during its final round of upgrades and maintenance.' },
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2026/third-party/TUCricketGround1593-1791351250.jpg', credit: 'Nepal Photo Library / The Kathmandu Post', publishedAt: '2026-10-07', sourceUrl: 'https://kathmandupost.com/visual-stories/2026/10/07/tu-cricket-ground-gets-makeover-ahead-of-npl-s-third-season', caption: 'A further view from the TU cricket ground upgrade photo feature.' },
  ],
}

const LEGACY_PROJECT_PHOTOS: Record<string, ProjectPhoto[]> = {
  'Budhigandaki Hydropower (1,200 MW)': [
    { src: 'https://notebazar.com/wp-content/uploads/2024/09/Budhigandaki%20Hydropower.png', credit: 'Notebazar (photographer not stated)', publishedAt: '', sourceUrl: 'https://notebazar.com/wp-content/uploads/2024/09/Budhigandaki%20Hydropower.png', caption: 'Image associated with the Budhigandaki Hydropower project; the original photo date and photographer are not listed.' },
    { src: 'https://content.sharesansar.com/photos/FEB12/NewFolder/NewFolder/NewFolder/NewFolder/BudiGandaki_Hydroproject.jpg', credit: 'Sharesansar (photographer not stated)', publishedAt: '', sourceUrl: 'https://content.sharesansar.com/photos/FEB12/NewFolder/NewFolder/NewFolder/NewFolder/BudiGandaki_Hydroproject.jpg', caption: 'Project image associated with Budhigandaki Hydropower; the original photo date and photographer are not listed.' },
  ],
  'Mid-Hill (Pushpalal) Highway': [
    { src: 'https://th.bing.com/th/id/R.a8bd696c47d26b3dedcd4c88cbd2a3d0?rik=C%2fRlwIAathqajw&pid=ImgRaw&r=0', credit: 'Original photographer and publisher not identified', publishedAt: '', sourceUrl: 'https://th.bing.com/th/id/R.a8bd696c47d26b3dedcd4c88cbd2a3d0?rik=C%2fRlwIAathqajw&pid=ImgRaw&r=0', caption: 'Legacy Mid-Hill Highway image. The original source and date could not be verified.' },
  ],
  'Postal Highway (Hulaki Rajmarg)': [
    { src: 'https://www.eaarthik.com/wp-content/uploads/2020/11/Hulaki-Rajmarg.jpg', credit: 'eAarthik (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.eaarthik.com/wp-content/uploads/2020/11/Hulaki-Rajmarg.jpg', caption: 'Image associated with the Postal Highway; the original photo date and photographer are not listed.' },
  ],
  'Madan Bhandari Highway': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/0/0f/Madan_Bhandari_Highway_NH09_Route_Map.jpg', credit: 'Chureregionnepal / Wikimedia Commons (CC0)', publishedAt: '', capturedAt: '2024-09-13', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Madan_Bhandari_Highway_NH09_Route_Map.jpg', caption: 'Route map of the Madan Bhandari Highway in Nepal.' },
  ],
  'Nijgadh International Airport': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/c/c0/Nijgadh_International_Airport_Concept.png', credit: 'Subhmanish / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2019-11-14', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Nijgadh_International_Airport_Concept.png', caption: 'Preliminary concept for the proposed Nijgadh International Airport; this is a concept image, not a photo of construction.' },
  ],
  'West Seti Reservoir Hydropower (800 MW)': [
    { src: 'https://www.world-energy.org/uploadfile/2023/1211/20231211021644280.jpg', credit: 'World-Energy (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.world-energy.org/uploadfile/2023/1211/20231211021644280.jpg', caption: 'Image associated with West Seti Reservoir Hydropower coverage; the original photo date and photographer are not listed.' },
  ],
  'Nagdhunga-Naubise Tunnel': [
    { src: 'https://www.khabarkura.com/wp-content/uploads/2025/11/nagdhunga-tunnel.jpg', credit: 'Khabarkura (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.khabarkura.com/wp-content/uploads/2025/11/nagdhunga-tunnel.jpg', caption: 'Nagdhunga Tunnel project image; the original photo date and photographer are not listed.' },
  ],
  'MCC Nepal Compact - Electricity Transmission Project': [
    { src: 'https://www.mcanp.org/MCANP/images/MCA-Nepal%20Project%20Areas_Map.jpg', credit: 'MCA-Nepal', publishedAt: '', sourceUrl: 'https://www.mcanp.org/MCANP/images/MCA-Nepal%20Project%20Areas_Map.jpg', caption: 'Map showing the MCA-Nepal project areas.' },
  ],
  'Pokhara International Airport': [
    { src: 'https://upload.wikimedia.org/wikipedia/en/4/4d/Pokhara_Intl_Airport_Terminal_Tower_Parking.jpg', credit: 'Pokhara International Airport Development Project / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2022-06-20', sourceUrl: 'https://en.wikipedia.org/wiki/File:Pokhara_Intl_Airport_Terminal_Tower_Parking.jpg', caption: 'Terminal, control tower and parking area at Pokhara International Airport.' },
  ],
  'Upper Tamakoshi Hydropower (456 MW)': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Upper_Tamakoshi_Access_Tunnel.jpg', credit: 'Upper Tamakoshi Project / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-05-23', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Upper_Tamakoshi_Access_Tunnel.jpg', caption: 'Access tunnel to the dam site at the Upper Tamakoshi Hydroelectric Project.' },
  ],
  'Siddhababa Tunnel (1,126 m)': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/e/eb/Siddha_baba_Temple.jpg', credit: 'Mithunkunwar9 / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2021-06-26', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Siddha_baba_Temple.jpg', caption: 'Siddha Baba temple beside the Siddhartha Highway near Palpa.' },
    { src: 'https://risingnepaldaily.com/storage/editor/photos/shares/_new/siddhababa_surung_marga__1_.jpeg', credit: 'The Rising Nepal (photographer not stated)', publishedAt: '', sourceUrl: 'https://risingnepaldaily.com/storage/editor/photos/shares/_new/siddhababa_surung_marga__1_.jpeg', caption: 'Siddhababa road tunnel project image; the original photo date and photographer are not listed.' },
  ],
  'Lumbini Area Development': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/7/75/Maya_Devi_Temple_and_Ashoka_Pillar,_Lumbini,_Rupandehi,_Nepal.jpg', credit: 'Shadow Ayush / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2019-09-11', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Maya_Devi_Temple_and_Ashoka_Pillar,_Lumbini,_Rupandehi,_Nepal.jpg', caption: 'Mayadevi Temple and Ashoka Pillar in Lumbini.' },
  ],
  'Pashupati Area Development': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/c/c6/Nepal_-_Kathmandu_-_015_-_Pashupatinath_Temple.jpg', credit: 'McKay Savage / Wikimedia Commons (CC BY 2.0)', publishedAt: '', capturedAt: '2007-04-15', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Nepal_-_Kathmandu_-_015_-_Pashupatinath_Temple.jpg', caption: 'Pashupatinath Temple in Kathmandu.' },
  ],
  'Bheri Babai Diversion Multipurpose Project': [
    { src: 'https://www.robbinstbm.com/wp-content/uploads/2021/01/himcase4.jpg', credit: 'Robbins (photographer not stated)', publishedAt: '', sourceUrl: 'https://www.robbinstbm.com/wp-content/uploads/2021/01/himcase4.jpg', caption: 'Tunnel boring machine work associated with the Bheri Babai Diversion Multipurpose Project.' },
  ],
  'Babai Irrigation Project': [
    { src: 'https://annapurnaexpress.prixacdn.net/media/albums/bridge_ptmVig5EeD.jpg', credit: 'The Annapurna Express (photographer not stated)', publishedAt: '', sourceUrl: 'https://annapurnaexpress.prixacdn.net/media/albums/bridge_ptmVig5EeD.jpg', caption: 'Bridge infrastructure associated with the Babai Irrigation Project; the photo date and photographer are not listed.' },
  ],
  'Rani Jamara Kulariya Irrigation Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2017/others/p3-lead-21072017082054.jpg', credit: 'The Kathmandu Post (photographer not stated)', publishedAt: '', sourceUrl: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2017/others/p3-lead-21072017082054.jpg', caption: 'Irrigation infrastructure associated with the Rani–Jamara–Kulariya project; the original photographer is not listed.' },
  ],
  'Sunkoshi Marin Diversion Multipurpose Project': [
    { src: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2024/news/thumb16-1715154116.jpg', credit: 'The Kathmandu Post (photographer not stated)', publishedAt: '', sourceUrl: 'https://assets-cdn.kathmandupost.com/uploads/source/news/2024/news/thumb16-1715154116.jpg', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
    { src: 'https://cdn.corporatekhabar.com/uploads/2025/11/Sunkoshi-Marin-Diversion-Project-4-scaled-1.webp', credit: 'Corporate Khabar (photographer not stated)', publishedAt: '', sourceUrl: 'https://cdn.corporatekhabar.com/uploads/2025/11/Sunkoshi-Marin-Diversion-Project-4-scaled-1.webp', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
    { src: 'https://shilapatra.com/uploads/posts/2-1748050154.JPG', credit: 'Shilapatra (photographer not stated)', publishedAt: '', sourceUrl: 'https://shilapatra.com/uploads/posts/2-1748050154.JPG', caption: 'Sunkoshi–Marin Diversion Multipurpose Project image; original photo date and photographer not listed.' },
  ],
  'Mahakali Irrigation Project': [
    { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/MahaKaliCanal.png', credit: 'Nirmaljoshi / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2023-02-14', sourceUrl: 'https://commons.wikimedia.org/wiki/File:MahaKaliCanal.png', caption: 'Map of the Mahakali Canal in Nepal.' },
  ],
  'Gautam Buddha International Cricket Stadium': [
    { src: 'https://facts.net/wp-content/uploads/2023/09/8-captivating-facts-about-gautam-buddha-international-cricket-stadium-1695235576.jpg', credit: 'Facts.net (photographer not stated)', publishedAt: '', sourceUrl: 'https://facts.net/wp-content/uploads/2023/09/8-captivating-facts-about-gautam-buddha-international-cricket-stadium-1695235576.jpg', caption: 'Gautam Buddha International Cricket Stadium image; original photographer and capture date are not listed.' },
  ],
  'Mulpani Cricket Stadium': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Mulpani_cricket_ground.jpg', credit: 'Godknowme1 / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2023-10-18', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mulpani_cricket_ground.jpg', caption: 'Upper Mulpani Cricket Ground during the Tri-Series 2023.' },
  ],
  'Tribhuvan University Cricket Ground': [
    { src: 'https://upload.wikimedia.org/wikipedia/commons/3/32/Kirtipur_cricket_ground.jpg', credit: 'BRPever / Wikimedia Commons (CC BY-SA 4.0)', publishedAt: '', capturedAt: '2017-12-30', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kirtipur_cricket_ground.jpg', caption: 'Kirtipur cricket ground during a national league match.' },
  ],
  'Lower Arun Hydropower (669 MW)': [
    { src: 'https://english.onlinekhabar.com/wp-content/uploads/2026/11/balen-modi-4-1024x682-1.jpg', credit: 'OnlineKhabar (photographer not stated)', publishedAt: '', sourceUrl: 'https://english.onlinekhabar.com/wp-content/uploads/2026/11/balen-modi-4-1024x682-1.jpg', caption: 'Image retained from the existing Lower Arun gallery; the source filename does not establish a project location, photographer or capture date.' },
  ],
}

const mergedProjectPhotos: Record<string, ProjectPhoto[]> = { ...BASE_PROJECT_PHOTOS }

for (const [project, photos] of Object.entries(LEGACY_PROJECT_PHOTOS)) {
  mergedProjectPhotos[project] = [...(mergedProjectPhotos[project] ?? []), ...photos]
}

export const PROJECT_PHOTOS = mergedProjectPhotos

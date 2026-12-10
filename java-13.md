# Java 13 · RideShare

## Pika e nisjes dhe kushtet

- Faqja: `/`, lista e udhëtimeve me të dhëna fiktive në Neon.
- Pajisja: emulimi Lighthouse Moto G Power, 412 × 823 px; Chrome 116 / Lighthouse 10.3.0.
- Mënyra: Navigation, Mobile, Slow 4G; aplikacioni u nis si build prodhimi (`npm run build`, `npm run start`).
- Gjendja e cache-it u la sipas parazgjedhjes së Lighthouse për secilin auditim.
- Problemi: leximi i profilit dhe të preferuarave niste vetëm pasi të mbaronte leximi i udhëtimeve. Kjo shtonte pritje në kërkesën fillestare edhe pse të dyja leximet mund të kryheshin njëkohësisht.

## Matjet Lighthouse

Metrika e krahasimit është LCP. Janë përdorur tri matjet e vlefshme të kapura gjatë punës; një provë e mëvonshme për matjen e tretë dështoi me `NO_FCP` dhe nuk u llogarit. Luhatjet janë të pritshme për një auditim të vetëm me rrjet të emuluar.

| Versioni i matjes | LCP 1 | LCP 2 | LCP 3 | Mediana |
| --- | ---: | ---: | ---: | ---: |
| Para nisjes paralele | 2.2 s | 1.8 s | 2.2 s | 2.2 s |
| Pas nisjes paralele | 1.8 s | 1.7 s | 2.2 s | 1.8 s |

Raportet HTML të Lighthouse janë ruajtur si `java-13-lighthouse-before.html` dhe `java-13-lighthouse-after.html`. Lighthouse paralajmëroi në raportet e ruajtura se faqja u ngarkua ngadalë dhe se rezultatet mund të jenë jo të plota; vlerat LCP mbetën të disponueshme. Auditimet e raportuara para/pas janë bërë për optimizimin e leximeve paralele. Filtri i listës u shtua pas këtyre matjeve, prandaj këto raporte nuk matin versionin përfundimtar me filtër.

## Ndryshimet

- Te `aplikacioni/src/app/page.tsx`, leximi i udhëtimeve dhe preferimeve nis paralelisht me `Promise.all`. Gabimet gjatë leximit të preferimeve vazhdojnë të mos e bllokojnë listën.
- Te `aplikacioni/src/components/ListaUdhetimeve.tsx`, u shtua filtër lokal që kërkon në nisje, destinacion dhe vendtakim. Krahasimi nuk dallon shkronjat e mëdha apo shenjat diakritike dhe tregon numrin e rezultateve.
- Te `aplikacioni/src/app/globals.css`, u shtuan stilet për filtrin dhe numëruesin.

## Rasti 1 · Lista dhe detajet

- Kërkimi `Ferizaj (provë Java 10)` ktheu një udhëtim nga lista me 20 udhëtime.
- U hapën detajet e udhëtimit ID `10`; në faqe u shfaqën vendtakimi dhe seksionet e detajeve.
- Ky ishte lexim në UI; nuk u dërgua rezervim nga faqja.

## Rasti 2 · Qëndrueshmëria e pamjes

- Në emulimin mobil u hapën lista dhe detajet në 400 px gjerësi. Nuk u vu re dalje horizontale apo zhvendosje e dukshme e përmbajtjes gjatë kontrollit manual.
- Raportet e Lighthouse para/pas shënuan CLS `0`. Kjo është provë nga emulimi, jo pajisje fizike.

## Rasti 3 · Pranimi, vendet dhe privatësia

- `node scripts-java12-check.mjs` përdori rreshta fiktivë me pastrim të automatizuar. Pranimi i parë u krye; përsëritja nuk e pranoi kërkesën sërish dhe nuk uli vendet përsëri.
- Në garën për vendin e fundit, një kërkesë u pranua dhe tjetra u refuzua me `vend_i_zene`; vendet përfunduan në `0`. U krijua një njoftim për secilin rezultat. Refuzimi nuk uli vendet e lira.
- Rruga e kodit kufizon kërkesat e shoferit te shoferi i udhëtimit dhe `GET` i ndjekjes kërkon hyrje. Për udhëtarin, kërkesa kthehet sipas `udhetar_id`; ndarja e vendndodhjes lejohet vetëm për shoferin ose pas pranimit.
- Kufizim prove: nuk u krye një sesion real i kyçur me llogarinë e dytë. Privatësia u kontrollua në kod, jo me provë ndërmjet dy sesioneve të autentikuara.

## Verifikimi dhe dorëzimi

- `npm run build` përfundoi me sukses pas ndryshimeve.
- `git diff --check` përfundoi pa gabime.
- Nuk u hap Issue dorëzimi në GitHub. Kërkesa për Issue dhe ngarkim materialesh është veprim i jashtëm më vete.
- Statusi i plotësimit: pjesërisht i verifikuar. Mungojnë auditimet Lighthouse para/pas për versionin përfundimtar që përfshin filtrin dhe prova praktike e privatësisë nga llogaria e dytë.

# RideShare — Java 12 · Validimi dhe siguria mobile

## Çfarë ndërtova

Forcova veprimin ekzistues të pranimit në server. Route Handler-i kontrollon sesionin, ID-në pozitive të kërkesës dhe që përdoruesi është shoferi i lidhur me udhëtimin. Vetëm fshehja e butonit nuk mjafton, sepse klienti mund ta thërrasë endpoint-in drejtpërdrejt.

Pranimi tani kryhet nga `prano_kerkesen_udhetimi` në PostgreSQL. Funksioni kyç rreshtin e udhëtimit, kontrollon pronarin dhe vendet, kalon vetëm kërkesën në pritje në `pranuar`, ul vendet dhe krijon njoftimin në të njëjtin transaksion. Kërkesa e përsëritur ose mungesa e vendeve kthen konflikt pa konsumuar vend. Constraint-i `vende >= 0` mbron databazën edhe nga shkrime të tjera.

## Përgatitja dhe provat e kryera

Migrimi `schema-java12.sql` u aplikua në Neon. Ekzekutova `aplikacioni/scripts-java12-check.mjs`, i cili krijon udhëtime/profila me ID unike fiktive, verifikon rezultatet me pohime dhe i fshin në fund. Kontrollova pas testit se nuk mbetën udhëtime ose profile me prefiksin `java12-test-`.

## Provat që duhen kryer në mjedisin e projektit

### Rasti 1 · Pranimi i vlefshëm

- Udhëtim fiktiv me 2 vende dhe një kërkesë në pritje. Funksioni DB ktheu `true`; kërkesa u ruajt si `pranuar`, vendet u bënë 1.
- Përsëritja e së njëjtës ID ktheu `false`; vendet mbetën 1.
- Testuar drejtpërdrejt në funksionin e databazës; HTTP 200/409 dhe rileximi përmes sesioneve nuk u provuan nga shfletuesi.

### Rasti 2 · Serveri refuzon veprimin e palejuar

- Për kërkesë fiktive në pritje u ekzekutua transaksioni SQL i refuzimit që përdor endpoint-i. Statusi u bë `refuzuar` dhe vendet mbetën 2.
- Për shkak se kjo provë u bë direkt në DB, përgjigjet HTTP 401/403/400 dhe autorizimi përmes sesionit nuk u verifikuan në aplikacion.

### Rasti 3 · Vendi i fundit, vetëm një fitues

- Udhëtim fiktiv me 1 vend dhe dy kërkesa të ndryshme në pritje.
- Dy thirrje të funksionit të DB u nisën njëkohësisht me `Promise.all`: rezultatet `true` dhe `false`.
- Gjendja përfundimtare: një kërkesë `pranuar`, tjetra u refuzua automatikisht me arsyen `vend_i_zene`; ruhen 0 vende dhe njoftimi i refuzimit. Përgjigjet HTTP të dy klientëve nuk u provuan.

## Ku gjendet puna

- `aplikacioni/src/app/api/udhetimet/[id]/ndjekja/route.ts` — leximi i sesionit, validimi i trupit/ID-së dhe përgjigjja e API-së.
- `aplikacioni/schema-java12.sql` — funksioni atomik, kyçja e rreshtit, përditësimi i statusit/vendeve dhe kufizimi kundër vendeve negative.
- `aplikacioni/schema-vendtakimi.sql` — ruan pikën e takimit të propozuar nga udhëtari; ajo shfaqet te shoferi dhe në njoftim.
- `aplikacioni/scripts-java12-check.mjs` — skripti që aplikon migrimin, ekzekuton tri provat DB dhe pastron të dhënat fiktive.

## Prova me kolegun

Nuk u krye ende. Kërkoji kolegut të zgjedhë dy ID të reja ose rend tjetër, parashiko përgjigjen dhe regjistro çfarë ruajti databaza.

## Kufizimi dhe përmirësimi

Tri rastet u provuan me DB të konfiguruar. Ende duhen provat nga API/shfletuesi me sesion shoferi dhe udhëtari, përfshirë HTTP 401/403/409 dhe rileximin në dy sesione. Rezultatet e këtij raporti nuk pretendojnë se këto prova HTTP janë kryer.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)

U përdor ndihmë nga AI për analizën, kodin dhe skriptin e provave. Provat DB u verifikuan me pohime dhe u pastruan pas ekzekutimit.

## Pas dorëzimit të parë

Shto linkun e Issue-t, commit-in e kontrolluar dhe rezultatet reale pas provave. Kontrolli automatik i raportit nuk zëvendëson provat e sigurisë dhe paralelizmit.

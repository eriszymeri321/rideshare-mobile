# RideShare — Java 11: Njoftimet për përgjigjen e shoferit

## Çfarë u plotësua

- Kur shoferi pranon ose refuzon kërkesën, API-ja krijon njoftim për udhëtarin në të njëjtin transaksion me ndryshimin e statusit. Kufizimi unik për kërkesë dhe përgjigje pengon njoftimet e dyfishta.
- Njoftimet ruhen në Neon, lexohen vetëm nga përdoruesi marrës dhe përfshijnë identitetin e kërkesës dhe udhëtimit.
- Aplikacioni i kontrollon njoftimet periodikisht dhe i shfaq brenda aplikacionit. Njoftimi lidhet me udhëtimin dhe ID-në e kërkesës konkrete; udhëtari mund ta shënojë si të lexuar.
- Rrjedha funksionon pa push në pajisje. Push-i ishte opsional dhe nuk u konfigurua.

## Provat dhe rezultatet

| Prova | Pritshmëria | Rezultati |
| --- | --- | --- |
| Kontrolli automatik | Kodi kalon lint dhe build. | `npm run lint` kaloi. `npm run build` kaloi, përfshirë TypeScript dhe gjenerimin e faqeve. |
| Njoftimi pas pranimit | Udhëtari merr njoftim për kërkesën e saktë; hapja e çon te kërkesa dhe e shënon të lexuar. | Nuk u provua manualisht në dy sesione. Duhet bërë me dy llogari/sesione pas migrimit. |
| Njoftimi pas refuzimit | Udhëtari merr njoftim refuzimi të lidhur me kërkesën e saktë. | Nuk u provua manualisht në dy sesione. |
| Pa push | Përgjigjja e shoferit shfaqet brenda aplikacionit pa leje push. | Poll-i brenda aplikacionit është implementuar; verifikimi me dy përdorues mbetet për t’u bërë. |
| Migrimi | Tabela e njoftimeve ekziston në Neon. | Migrimi u aplikua në Neon-in e konfiguruar dhe skripti `aplikacioni/schema-java11.sql` u ruajt në projekt. |

## Hapat praktikë për nesër

1. Hape aplikacionin e publikuar nga telefoni ose kompjuteri dhe hyr me GitHub si shofer. Nëse duhet, te `/panel` ndërro rolin në shofer.
2. Publiko udhëtim prove me dy vende; mbaje URL-në e faqes së udhëtimit.
3. Jepja URL-në një kolegu. Ai të hyjë me llogarinë e vet dhe të kërkojë vend.
4. Nga sesioni i shoferit, pranoje kërkesën. Kolegut duhet t’i shfaqet njoftimi pas rifreskimit periodik, brenda rreth 10 sekondash. Hape dhe kontrollo që shkon te ID-ja e kërkesës dhe shënohet e lexuar.
5. Për refuzimin, përdor një udhëtim të dytë ose kërkesë të re pas mbylljes/shtimit të një udhëtimi prove. Kontrollo njoftimin e refuzimit.
6. Provo edhe me push të çaktivizuar ose pa dhënë leje njoftimesh në pajisje. Njoftimet brenda aplikacionit duhet të punojnë njësoj.
7. Shëno në raport datën, pajisjet/sesionet e përdorura dhe rezultatin real të çdo prove.

Udhëtimet e publikuara për këtë provë janë të dhëna reale të databazës së konfigurimit dhe duhen fshirë pas provës nëse nuk nevojiten.

## Skedarët kryesorë

- `aplikacioni/src/app/api/udhetimet/[id]/ndjekja/route.ts` — krijon njoftimin kur shoferi përgjigjet.
- `aplikacioni/src/app/api/njoftimet/route.ts` — lexon dhe shënon njoftimet e përdoruesit të kyçur.
- `aplikacioni/src/components/Njoftimet.tsx` — lista e njoftimeve, rifreskimi periodik dhe lidhja te kërkesa.
- `aplikacioni/schema-java11.sql` — tabela dhe indeksi i njoftimeve.

## Kufizime

Push në pajisje nuk është implementuar. Njoftimet rifreskohen kur aplikacioni është i hapur dhe ka lidhje; kur pajisja është offline, sinkronizimi pret rikthimin e rrjetit. Provat e pranimit/refuzimit dhe shënimit si të lexuar duhen kryer me dy sesione.

## Ndihma nga AI

AI ndihmoi në implementim, shqyrtim të kodit dhe përgatitjen e këtij raporti. U ekzekutuan kontrollet automatike `npm run lint` dhe `npm run build`; rezultatet dhe provat manuale të papërfunduara janë shënuar më sipër.

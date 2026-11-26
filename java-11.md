# RideShare — Java 11: Njoftimet për kërkesën dhe përgjigjen e shoferit

## Çfarë u plotësua

- Kur udhëtari kërkon vend, krijohet njoftim për shoferin pronar. Kur shoferi e pranon ose refuzon, krijohet njoftim për udhëtarin. Kërkesa dhe njoftimi ruhen bashkë; përgjigjja dhe njoftimi ruhen në të njëjtin transaksion.
- Njoftimet e kërkesës janë idempotente. Nëse udhëtimi s’ka shofer kur bëhet kërkesa, shoferi njoftohet kur e lidh udhëtimin me profilin e vet.
- Njoftimet ruhen në Neon, lexohen vetëm nga përdoruesi marrës dhe përfshijnë identitetin e kërkesës dhe udhëtimit.
- Aplikacioni i kontrollon njoftimet periodikisht dhe i shfaq brenda aplikacionit për shoferin dhe udhëtarin. Njoftimi lidhet me udhëtimin dhe ID-në e kërkesës konkrete; marrësi mund ta hapë dhe ta shënojë si të lexuar.
- Rrjedha funksionon pa push në pajisje. Push-i ishte opsional dhe nuk u konfigurua.

## Provat dhe rezultatet

| Prova | Pritshmëria | Rezultati |
| --- | --- | --- |
| Kontrolli automatik | Kodi kalon lint dhe build. | `npm run lint` kaloi. `npm run build` kaloi, përfshirë TypeScript dhe gjenerimin e faqeve. |
| Njoftimi i kërkesës | Shoferi merr njoftim për kërkesën e saktë; hapja e çon te kërkesa. | Nuk u provua manualisht në dy sesione. Duhet bërë pas migrimit të përditësuar. |
| Njoftimi pas pranimit | Udhëtari merr njoftim për kërkesën e saktë; hapja e çon te kërkesa dhe e shënon të lexuar. | Nuk u provua manualisht në dy sesione. Duhet bërë me dy llogari/sesione pas migrimit. |
| Njoftimi pas refuzimit | Udhëtari merr njoftim refuzimi të lidhur me kërkesën e saktë. | Nuk u provua manualisht në dy sesione. |
| Pa push | Përgjigjja e shoferit shfaqet brenda aplikacionit pa leje push. | Poll-i brenda aplikacionit është implementuar; verifikimi me dy përdorues mbetet për t’u bërë. |
| Migrimi | Tabela e njoftimeve ekziston në Neon. | Migrimi u aplikua në Neon-in e konfiguruar dhe skripti `aplikacioni/schema-java11.sql` u ruajt në projekt. |

## Hapat praktikë për nesër

1. Ekzekuto ose ri-ekzekuto `aplikacioni/schema-java11.sql` në Neon SQL Editor për të lejuar llojin e ri të njoftimit.
2. Hape aplikacionin e publikuar nga telefoni ose kompjuteri dhe hyr me GitHub si shofer. Nëse duhet, te `/panel` ndërro rolin në shofer.
3. Publiko udhëtim prove me dy vende; mbaje URL-në e faqes së udhëtimit.
4. Jepja URL-në një kolegu. Ai të hyjë me llogarinë e vet dhe të kërkojë vend. Shoferi duhet të marrë njoftim brenda rreth 10 sekondash.
5. Nga sesioni i shoferit, pranoje kërkesën. Kolegut duhet t’i shfaqet njoftimi i pranimit pas rifreskimit periodik. Hape dhe kontrollo që shkon te ID-ja e kërkesës dhe shënohet e lexuar.
6. Për refuzimin, përdor një udhëtim të dytë ose kërkesë të re pas mbylljes/shtimit të një udhëtimi prove. Kontrollo njoftimin e refuzimit.
7. Provo edhe me push të çaktivizuar ose pa dhënë leje njoftimesh në pajisje. Njoftimet brenda aplikacionit duhet të punojnë njësoj.
8. Shëno në raport datën, pajisjet/sesionet e përdorura dhe rezultatin real të çdo prove.

Udhëtimet e publikuara për këtë provë janë të dhëna reale të databazës së konfigurimit dhe duhen fshirë pas provës nëse nuk nevojiten.

## Skedarët kryesorë

- `aplikacioni/src/app/api/udhetimet/[id]/ndjekja/route.ts` — krijon njoftimet kur bëhet kërkesa dhe kur shoferi përgjigjet.
- `aplikacioni/src/app/api/njoftimet/route.ts` — lexon dhe shënon njoftimet e përdoruesit të kyçur.
- `aplikacioni/src/components/Njoftimet.tsx` — lista e njoftimeve, rifreskimi periodik dhe lidhja te kërkesa.
- `aplikacioni/schema-java11.sql` — tabela dhe indeksi i njoftimeve.

## Kufizime

Push në pajisje nuk është implementuar. Njoftimet rifreskohen kur aplikacioni është i hapur dhe ka lidhje; kur pajisja është offline, sinkronizimi pret rikthimin e rrjetit. Provat e pranimit/refuzimit dhe shënimit si të lexuar duhen kryer me dy sesione.

## Ndihma nga AI

AI ndihmoi në implementim, shqyrtim të kodit dhe përgatitjen e këtij raporti. U ekzekutuan kontrollet automatike `npm run lint` dhe `npm run build`; rezultatet dhe provat manuale të papërfunduara janë shënuar më sipër.

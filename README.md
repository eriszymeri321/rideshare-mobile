# RideShare

## Java 14 · provat dhe nisja lokale

Projekti Next.js ndodhet në `aplikacioni/`.

```bash
cd aplikacioni
npm ci
npm test
npm run build
npm run dev
```

Kopjo `.env.local` lokalisht me `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET` dhe `NEXTAUTH_SECRET`. Përdor databazë prove të veçuar. `npm test` aplikon migrimet e nevojshme Java 12 dhe krijon/pastron rreshta fiktivë në databazë; kërkon `DATABASE_URL`. Testi mbulon pranimin e vlefshëm, kërkesë pas zënies së vendit të fundit dhe përpjekje nga shoferi tjetër. Mos publiko skedarin e mjedisit.

Rezultatet e Javës 14 janë te [java-14.md](java-14.md).

## Administrimi i udhëtimeve të kaluara

Pas migrimeve të tjera, ekzekuto `node scripts-java14-migrate.mjs` nga `aplikacioni/`, ose SQL-në `aplikacioni/schema-java14.sql` në Neon. Migrimi u cakton rreshtave ekzistues datën e ditës kur ekzekutohet. Për udhëtimet e reja, data e nisjes kërkohet në formular.

Administratori fillestar është pronari i këtij repository, me GitHub ID `246877188`. Për të caktuar llogari të tjera, përdor `ADMIN_GITHUB_IDS` me ID numerike të ndara me presje, vendose në `.env.local` dhe në Vercel Production, pastaj bëj redeploy. Në Panel, çdo profil me rolin Shofer mund t’i shohë dhe fshijë udhëtimet e kaluara; udhëtari nuk merr këtë mundësi. Administratori mund t’i menaxhojë të gjitha udhëtimet e kaluara. Serveri bllokon fshirjen e udhëtimeve që ende nuk kanë kaluar. Fshirja është përfundimtare dhe heq kërkesat, njoftimet, vendndodhjet live dhe favoritët e lidhur.

## Vendtakimi i kërkesës

1. Pas `schema-java08.sql`, ekzekuto `aplikacioni/schema-vendtakimi.sql` në Neon. Migrimi shton vendtakimin te kërkesa e udhëtarit dhe mund të ekzekutohet sërish.
2. Udhëtari shënon vendin e preferuar te faqja e udhëtimit. Shoferi e sheh atë te njoftimi dhe lista e kërkesave; vendtakimi i publikuar i udhëtimit shfaqet gjithashtu në listë dhe te detajet.

## Java 12 · pranim i sigurt dhe kapaciteti atomik

1. Në Neon SQL Editor ekzekuto `aplikacioni/schema-vendtakimi.sql` dhe pastaj `aplikacioni/schema-java12.sql`, pas `schema-java08.sql` dhe `schema-java11.sql`. Kur pranohet vendi i fundit, kërkesat e tjera në pritje refuzohen automatikisht dhe udhëtarët njoftohen.
2. Provat automatike të databazës mund të nisen nga `aplikacioni/` me `node scripts-java12-check.mjs`. Skripti aplikon migrimin, provon pranimin/refuzimin/garën me ID fiktive dhe i pastron.
3. Provo edhe HTTP-në me dy sesione të ndara. Raporto vetëm përgjigjet dhe gjendjen që i ke vëzhguar realisht te `java-12.md`.
4. Mos publiko `.env.local`, cookies, token-e ose të dhëna personale.

## Java 11 · njoftimet brenda aplikacionit

1. Në Neon SQL Editor ekzekuto (ose ekzekuto sërish) `aplikacioni/schema-java11.sql` pas migrimeve Java 8. Migrimi mbështet njoftimet e kërkesës së re dhe përgjigjes së shoferit; nuk dërgon push në pajisje.
2. Për provë përdor dy sesione të ndara: një shofer dhe një udhëtar. Udhëtari kërkon vend; shoferi pranon ose refuzon. Udhëtarit duhet t’i shfaqet njoftimi brenda aplikacionit.
3. Hape njoftimin: duhet të shkojë te udhëtimi dhe kërkesa përkatëse, pastaj të shënohet e lexuar. Rifresko ose prit poll-in për të parë që gjendja ruhet.
4. Njoftimi rifreskohet periodikisht dhe kërkon lidhje interneti për sinkronizim; push-i në pajisje është opsional dhe nuk është aktivizuar.

Raporti dhe gjendja e provave: `java-11.md`.

## Java 10 · të dhënat fiktive për sinkronizim

1. Në Neon SQL Editor ekzekuto `aplikacioni/schema-java10.sql` pas migrimeve Java 8. Skripti shton udhëtimet provë 10 dhe 11 me nga 2 vende dhe mund të ekzekutohet sërish pa krijuar dublikatë. Nëse përdor të njëjtat ID për prova të mëparshme, kthe vendet në 2 dhe pastro/rihap kërkesën përmes ndërfaqes së aplikacionit.
2. Përdor udhëtimin 10 për provat e kërkesës dhe pranimit; përdor 11 për provën offline. Provat me dy përdorues kërkojnë dy sesione të ndara RideShare.

## Java 8 · ndarja e vendndodhjes live

1. Migrimi `aplikacioni/schema-java08.sql` është aplikuar në databazën e konfiguruar. Në një databazë të re ekzekuto `schema-java05.sql` dhe pastaj `schema-java08.sql` nga Neon SQL Editor.
2. Plotëso `aplikacioni/.env.local` me lidhjen e Neon dhe kredencialet OAuth të GitHub (`DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`). Mos publiko këtë skedar.
3. Nga `aplikacioni/` ekzekuto `npm install` dhe `npm run dev`.
4. Hyr me dy llogari GitHub: cakto njërën si shofer dhe lidhe me një udhëtim të lirë; tjetra caktohet udhëtare, kërkon vend dhe pret pranimin.
5. Pasi shoferi ta pranojë, të dy shtypin “Ndaj vendndodhjen time live”. Vendndodhja kërkon HTTPS ose `localhost` dhe leje nga shfletuesi.

Vendndodhja nuk merret pa veprim të qartë. Ajo ndahet vetëm mes shoferit të lidhur dhe udhëtarëve të pranuar. Secili mund ta ndalë nga faqja e udhëtimit.

## Konfigurimi për Vercel

Në Vercel → Project Settings → Environment Variables shto për **Production**:

- `DATABASE_URL` — connection string i Neon-it.
- `GITHUB_ID` dhe `GITHUB_SECRET` — kredencialet e GitHub App.
- `NEXTAUTH_SECRET` — sekret për sesionet e NextAuth.
- `NEXTAUTH_URL` — `https://rideshare-mobile-one.vercel.app`.

Mbaji vlerat sekrete si **Secret**. Pas ndryshimit bëj redeploy. Te GitHub → Settings → Developer settings → GitHub Apps → aplikacioni yt, shto callback URL `https://rideshare-mobile-one.vercel.app/api/auth/callback/github` dhe ruaje callback-un `http://localhost:3000/api/auth/callback/github` për zhvillimin lokal. GitHub App mund të ketë disa callback URL; NextAuth zgjedh atë që përputhet me `NEXTAUTH_URL`. Për t’u lejuar edhe përdoruesve të tjerë ta autorizojnë GitHub App, vendose app-in **Public / Any account**. Shih [GitHub callback URL](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/about-the-user-authorization-callback-url) dhe [ndryshimin e visibility](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration).

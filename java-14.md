# Java 14 · RideShare

## Testet

- Komanda: `cd aplikacioni && npm test`
- Rezultati: kaloi, 1 test integrimi; rezultatet e DB u rilexuan pas veprimeve.
- Rasti 1: kaloi. Kërkesa u pranua dhe vendet u ulën nga 2 në 1.
- Rasti 2: kaloi. K1 zuri vendin e fundit; K2 dështoi, statusi i saj u bë `refuzuar` dhe vendet mbetën 0.
- Rasti 3: kaloi në funksionin e databazës. Shoferi tjetër mori `false`; kërkesa mbeti `ne_pritje` dhe vendi mbeti i lirë.
- Gabimi i gjetur: krahasimi fillestar i testit priste numra, ndërsa Neon ktheu fushat e agreguara si tekst. Konvertimi në `Number` e zgjidhi.

## Build dhe versioni

- Komanda: `cd aplikacioni && npm run build`
- Rezultati: kaloi me Next.js 16.3.8; u gjeneruan faqet statike dhe dinamike.
- Commit: `9ffe156` (`Complete Java 14 RideShare checks`), shtyrë në `origin/main`.

## Demonstrimi publik

- URL Vercel: `https://rideshare-mobile-one.vercel.app` (HTTP 200).
- Commit i publikuar: `9ffe156a7046dbfbdffc2954f25c7fc5de9debb6`; GitHub shënoi deployment-in Production `success`.
- Prova në dy sesione telefoni dhe rileximi pas rifreskimit: nuk u krye.

## Nisja lokale

Udhëzimet janë te [README.md](README.md). Kërkohen `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET` dhe `NEXTAUTH_SECRET` në `aplikacioni/.env.local`; vlerat nuk përfshihen në raport.

## Kufizimet

Testi është provë integrimi me databazë: aplikon migrimet Java 12 dhe krijon e pastron të dhëna fiktive. Nuk verifikon HTTP 403/409 me sesione të autentikuara, Vercel, ose dy sesione reale në telefon.

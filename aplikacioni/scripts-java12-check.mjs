import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL mungon");
const sql = neon(process.env.DATABASE_URL);
const pickupMigration = await readFile(new URL("./schema-vendtakimi.sql", import.meta.url), "utf8");
const pickupStatements = pickupMigration.match(/ALTER TABLE[\s\S]*?;|DO \$\$[\s\S]*?\$\$;/g);
if (!pickupStatements || pickupStatements.length !== 3) throw new Error("Nuk u lexua migrimi i vendtakimit");
for (const statement of pickupStatements) await sql.query(statement);
const migration = await readFile(new URL("./schema-java12.sql", import.meta.url), "utf8");
const statements = migration.match(/CREATE OR REPLACE FUNCTION[\s\S]*?\$\$;|DO \$\$[\s\S]*?\$\$;/g);
if (!statements || statements.length !== 2) throw new Error("Nuk u lexua migrimi Java 12");
for (const statement of statements) await sql.query(statement);

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const driver = `java12-test-driver-${suffix}`;
const travelerA = `java12-test-a-${suffix}`;
const travelerB = `java12-test-b-${suffix}`;
const tripAccept = `java12-test-accept-${suffix}`;
const otherDriver = `java12-test-other-driver-${suffix}`;
const tripUnauthorized = `java12-test-unauthorized-${suffix}`;
const tripFull = `java12-test-full-${suffix}`;
const tripRefuse = `java12-test-refuse-${suffix}`;
const tripRace = `java12-test-race-${suffix}`;
let fixtureCreated = false;
try {
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${driver}, 'Shofer testues', 'shofer'),
    (${travelerA}, 'Udhëtar testues A', 'udhetar'),
    (${travelerB}, 'Udhëtar testues B', 'udhetar')`;
  fixtureCreated = true;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
    (${tripAccept}, 'Java 12', 'Test', '08:00', 'Fiktive', 2, ${driver}),
    (${tripUnauthorized}, 'Java 14', 'Test', '08:00', 'Fiktive', 1, ${driver}),
    (${tripFull}, 'Java 14', 'Test', '08:00', 'Fiktive', 1, ${driver}),
    (${tripRefuse}, 'Java 12', 'Test', '08:00', 'Fiktive', 2, ${driver}),
    (${tripRace}, 'Java 12', 'Test', '08:00', 'Fiktive', 1, ${driver})`;
  const [accepted] = await sql`INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi)
    VALUES (${tripAccept}, ${travelerA}, 'Hyrja kryesore e AAB-së') RETURNING id`;
  const firstAccept = await sql`SELECT prano_kerkesen_udhetimi(${tripAccept}, ${accepted.id}, ${driver}) AS ok`;
  const duplicateAccept = await sql`SELECT prano_kerkesen_udhetimi(${tripAccept}, ${accepted.id}, ${driver}) AS ok`;
  const acceptState = await sql`SELECT u.vende, k.status, k.vendtakimi FROM udhetimet u JOIN kerkesat_udhetimit k ON k.udhetim_id=u.id WHERE u.id=${tripAccept}`;

  const [unauthorized] = await sql`INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi)
    VALUES (${tripUnauthorized}, ${travelerA}, 'Hyrja kryesore') RETURNING id`;
  const deniedAccept = await sql`SELECT prano_kerkesen_udhetimi(${tripUnauthorized}, ${unauthorized.id}, ${otherDriver}) AS ok`;
  const unauthorizedState = await sql`SELECT u.vende, k.status FROM udhetimet u JOIN kerkesat_udhetimit k ON k.udhetim_id=u.id WHERE u.id=${tripUnauthorized}`;

  const fullRequests = await sql`INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi) VALUES
    (${tripFull}, ${travelerA}, 'Hyrja A'), (${tripFull}, ${travelerB}, 'Hyrja B') RETURNING id`;
  const fullFirst = await sql`SELECT prano_kerkesen_udhetimi(${tripFull}, ${fullRequests[0].id}, ${driver}) AS ok`;
  const fullSecond = await sql`SELECT prano_kerkesen_udhetimi(${tripFull}, ${fullRequests[1].id}, ${driver}) AS ok`;
  const fullState = await sql`SELECT u.vende, k.status FROM udhetimet u JOIN kerkesat_udhetimit k ON k.udhetim_id=u.id WHERE u.id=${tripFull} ORDER BY k.id`;

  const [refused] = await sql`INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi)
    VALUES (${tripRefuse}, ${travelerA}, 'Stacioni i autobusëve') RETURNING id`;
  const refuseResult = await sql.transaction([
    sql`UPDATE kerkesat_udhetimit SET status='refuzuar', arsye_refuzimi='shoferi', ndryshuar_me=clock_timestamp()
      WHERE id=${refused.id} AND udhetim_id=${tripRefuse} AND status='ne_pritje' RETURNING id`,
    sql`INSERT INTO njoftimet (marres_id,kerkesa_id,udhetim_id,status)
      SELECT k.udhetar_id,k.id,k.udhetim_id,k.status FROM kerkesat_udhetimit k
      WHERE k.id=${refused.id} AND k.udhetim_id=${tripRefuse} AND k.status='refuzuar'
      ON CONFLICT (kerkesa_id,status) DO NOTHING`,
  ]);
  const refuseState = await sql`SELECT u.vende, k.status FROM udhetimet u JOIN kerkesat_udhetimit k ON k.udhetim_id=u.id WHERE u.id=${tripRefuse}`;

  const requests = await sql`INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi) VALUES
    (${tripRace}, ${travelerA}, 'Hyrja A'), (${tripRace}, ${travelerB}, 'Hyrja B') RETURNING id, udhetar_id`;
  const raceResults = await Promise.all(requests.map((request) =>
    sql`SELECT prano_kerkesen_udhetimi(${tripRace}, ${request.id}, ${driver}) AS ok`));
  const raceState = await sql`SELECT u.vende, count(*) FILTER (WHERE k.status='pranuar') AS accepted,
      count(*) FILTER (WHERE k.status='refuzuar') AS refused,
      min(k.arsye_refuzimi) FILTER (WHERE k.status='refuzuar') AS refusal_reason
    FROM udhetimet u JOIN kerkesat_udhetimit k ON k.udhetim_id=u.id WHERE u.id=${tripRace} GROUP BY u.vende`;
  const raceNotifications = await sql`SELECT status, count(*) AS total FROM njoftimet
    WHERE udhetim_id=${tripRace} GROUP BY status`;

  assert.equal(firstAccept[0].ok, true, "Pranimi i parë duhet të ketë sukses");
  assert.equal(deniedAccept[0].ok, false, "Shoferi tjetër nuk duhet të pranojë kërkesën");
  assert.equal(Number(unauthorizedState[0].vende), 1, "Pranimi pa leje nuk duhet të ulë vendet");
  assert.equal(unauthorizedState[0].status, "ne_pritje", "Kërkesa pa leje duhet të mbetet në pritje");
  assert.equal(fullFirst[0].ok, true, "Pranimi i parë duhet të zërë vendin e fundit");
  assert.equal(fullSecond[0].ok, false, "Kërkesa pas zënies së vendit të fundit duhet refuzuar");
  assert.equal(Number(fullState[0].vende), 0, "Udhëtimi i plotë duhet të ketë zero vende");
  assert.equal(fullState[0].status, "pranuar");
  assert.equal(fullState[1].status, "refuzuar");
  assert.equal(duplicateAccept[0].ok, false, "Përsëritja nuk duhet të ketë sukses");
  assert.equal(Number(acceptState[0].vende), 1, "Pranimi duhet të ulë vetëm një vend");
  assert.equal(acceptState[0].status, "pranuar");
  assert.equal(acceptState[0].vendtakimi, "Hyrja kryesore e AAB-së", "Vendtakimi i udhëtarit duhet ruajtur");
  assert.equal(refuseResult[0].length, 1, "Kërkesa në pritje duhet refuzuar");
  assert.equal(Number(refuseState[0].vende), 2, "Refuzimi nuk duhet të ulë vendet");
  assert.equal(refuseState[0].status, "refuzuar");
  assert.equal(raceResults.filter((result) => result[0].ok).length, 1, "Për vendin e fundit duhet vetëm një fitues");
  assert.equal(Number(raceState[0].vende), 0, "Pas garës duhet të mbeten zero vende");
  assert.equal(Number(raceState[0].accepted), 1, "Vetëm një kërkesë duhet pranuar");
  assert.equal(Number(raceState[0].refused), 1, "Kërkesa tjetër duhet refuzuar automatikisht");
  assert.equal(raceState[0].refusal_reason, "vend_i_zene");
  assert.equal(Number(raceNotifications.find((row) => row.status === "refuzuar")?.total), 1,
    "Udhëtari tjetër duhet të marrë njoftim për vendin e zënë");

  console.log(JSON.stringify({
    migration: "applied",
    accept: { first: firstAccept[0].ok, repeat: duplicateAccept[0].ok, state: acceptState[0] },
    refuse: { updated: refuseResult[0].length === 1, state: refuseState[0] },
    lastSeatRace: { responses: raceResults.map((result) => result[0].ok), state: raceState[0], notifications: raceNotifications },
  }, null, 2));
} finally {
  if (fixtureCreated) {
    await sql`DELETE FROM udhetimet WHERE id IN (${tripAccept}, ${tripUnauthorized}, ${tripFull}, ${tripRefuse}, ${tripRace})`;
    await sql`DELETE FROM profilet WHERE github_id IN (${driver}, ${otherDriver}, ${travelerA}, ${travelerB})`;
  }
}

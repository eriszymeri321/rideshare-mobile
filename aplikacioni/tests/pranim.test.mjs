import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("pranimi, vendi i zënë dhe autorizimi ruhen në databazë", () => {
  const result = spawnSync(process.execPath, ["scripts-java12-check.mjs"], {
    cwd: projectDir,
    encoding: "utf8",
    env: process.env,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout || "Kontrolli i databazës dështoi");
  const report = JSON.parse(result.stdout);
  assert.equal(report.accept.first, true);
  assert.equal(report.accept.repeat, false);
  assert.equal(Number(report.lastSeatRace.state.vende), 0);
  assert.equal(Number(report.lastSeatRace.state.accepted), 1);
  assert.equal(Number(report.lastSeatRace.state.refused), 1);
});

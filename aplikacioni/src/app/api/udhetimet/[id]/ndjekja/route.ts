import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { profiliIm } from "@/lib/lejet";
import { getSql, raportoGabiminNeon } from "@/lib/db";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function konteksti(id: string) {
  const session = await getServerSession(authOptions);
  const profili = await profiliIm();
  if (!session?.user?.id || !profili) return { error: "hyr" as const };
  const sql = getSql();
  const udhetimet = await sql`SELECT id, shofer_id, vende, vendtakimi FROM udhetimet WHERE id = ${id}`;
  if (!udhetimet[0]) return { error: "mungon" as const };
  const kerkesat = await sql`SELECT id, status, vendtakimi, arsye_refuzimi FROM kerkesat_udhetimit
    WHERE udhetim_id = ${id} AND udhetar_id = ${profili.id}`;
  return {
    sql,
    profili,
    udhetimi: udhetimet[0] as { id: string; shofer_id: string | null; vende: number; vendtakimi: string },
    kerkesa: kerkesat[0] as { id: number; status: string; vendtakimi: string | null; arsye_refuzimi: string | null } | undefined,
  };
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const ctx = await konteksti(id);
    if ("error" in ctx) return Response.json({ error: ctx.error }, { status: ctx.error === "hyr" ? 401 : 404 });
    const eshteShofer = ctx.udhetimi.shofer_id === ctx.profili.id;
    const mundTaShohe = eshteShofer || ctx.kerkesa?.status === "pranuar";
    const kerkesatPerShoferin = eshteShofer
      ? await ctx.sql`SELECT k.id, k.status, k.vendtakimi, k.arsye_refuzimi, k.udhetar_id = ${ctx.profili.id} AS eshteKerkesaIme, p.emri FROM kerkesat_udhetimit k
        JOIN profilet p ON p.github_id = k.udhetar_id
        WHERE k.udhetim_id = ${id} ORDER BY k.krijuar_me`
      : [];
    const pozicionet = mundTaShohe
      ? await ctx.sql`SELECT v.profile_id AS id, p.emri, p.roli, v.latitude, v.longitude,
          v.saktesia, v.perditesuar_me
        FROM vendndodhjet_live v JOIN profilet p ON p.github_id = v.profile_id
        WHERE v.udhetim_id = ${id} AND v.aktive = true
          AND v.perditesuar_me > now() - interval '2 minutes'
          AND (v.profile_id = ${ctx.profili.id} OR v.profile_id = ${ctx.udhetimi.shofer_id}
            OR EXISTS (SELECT 1 FROM kerkesat_udhetimit k
              WHERE k.udhetim_id = ${id} AND k.udhetar_id = v.profile_id AND k.status = 'pranuar'))`
      : [];
    const eNdaj = pozicionet.some((p) => p.id === ctx.profili.id);
    return Response.json({
      viewer: { emri: ctx.profili.emri, roli: ctx.profili.roli, eshteShofer },
      udhetim: { vende: Number(ctx.udhetimi.vende), vendtakimi: ctx.udhetimi.vendtakimi },
      kaShoferTjeter: Boolean(ctx.udhetimi.shofer_id && !eshteShofer),
      kerkesaId: ctx.kerkesa?.id ?? null,
      statusKerkese: ctx.kerkesa?.status ?? null,
      vendtakimiKerkese: ctx.kerkesa?.vendtakimi ?? null,
      arsyeRefuzimi: ctx.kerkesa?.arsye_refuzimi ?? null,
      kerkesatPerShoferin,
      pozicionet,
      eNdaj,
      mundTaNdaje: eshteShofer || ctx.kerkesa?.status === "pranuar",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = raportoGabiminNeon("ndjekja live", error);
    return Response.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const ctx = await konteksti(id);
    if ("error" in ctx) return Response.json({ error: ctx.error }, { status: ctx.error === "hyr" ? 401 : 404 });
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return Response.json({ error: "Trupi i kërkesës nuk është i vlefshëm." }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return Response.json({ error: "Trupi i kërkesës nuk është JSON i vlefshëm." }, { status: 400 });
    }

    if (body.veprim === "merr") {
      if (ctx.profili.roli !== "shofer") {
        return Response.json({ error: "Ndrysho rolin në shofer nga paneli para se të lidhësh udhëtimin." }, { status: 403 });
      }
      const rows = await ctx.sql`WITH udhetimi_i_lidhur AS (
          UPDATE udhetimet SET shofer_id = ${ctx.profili.id}
          WHERE id = ${id} AND (shofer_id IS NULL OR shofer_id = ${ctx.profili.id}) RETURNING id
        ), njoftimet_e_krijuara AS (
          INSERT INTO njoftimet (marres_id, kerkesa_id, udhetim_id, status)
          SELECT ${ctx.profili.id}, k.id, k.udhetim_id, 'kerkese'
          FROM kerkesat_udhetimit k JOIN udhetimi_i_lidhur u ON u.id = k.udhetim_id
          WHERE k.status = 'ne_pritje'
          ON CONFLICT (kerkesa_id, status) DO NOTHING
          RETURNING id
        ) SELECT id FROM udhetimi_i_lidhur`;
      if (!rows.length) return Response.json({ error: "Ky udhëtim është lidhur me një shofer tjetër." }, { status: 409 });
      return Response.json({ ok: true });
    }

    if (body.veprim === "kerko") {
      const vendtakimiKerkese = typeof body.vendtakimi === "string" ? body.vendtakimi.trim() : "";
      if (vendtakimiKerkese.length < 2 || vendtakimiKerkese.length > 160) {
        return Response.json({ error: "Shkruaj vendtakimin (2–160 karaktere)." }, { status: 400 });
      }
      if (ctx.profili.roli !== "udhetar" || ctx.udhetimi.shofer_id === ctx.profili.id || Number(ctx.udhetimi.vende) < 1) {
        return Response.json({ error: "Ky udhëtim nuk mund të kërkohet nga ky profil." }, { status: 403 });
      }
      const rows = await ctx.sql`WITH kerkesa_e_re AS (
          INSERT INTO kerkesat_udhetimit (udhetim_id, udhetar_id, vendtakimi)
          SELECT ${id}, ${ctx.profili.id}, ${vendtakimiKerkese} FROM udhetimet WHERE id = ${id} AND vende > 0
          ON CONFLICT (udhetim_id, udhetar_id)
          DO UPDATE SET status = 'ne_pritje', vendtakimi = EXCLUDED.vendtakimi,
            arsye_refuzimi = NULL, ndryshuar_me = now()
          WHERE kerkesat_udhetimit.status = 'refuzuar'
          RETURNING id, udhetar_id, udhetim_id
        ), njoftimi AS (
          INSERT INTO njoftimet (marres_id, kerkesa_id, udhetim_id, status)
          SELECT u.shofer_id, k.id, k.udhetim_id, 'kerkese'
          FROM kerkesa_e_re k JOIN udhetimet u ON u.id = k.udhetim_id
          WHERE u.shofer_id IS NOT NULL
          ON CONFLICT (kerkesa_id, status) DO UPDATE
            SET marres_id = EXCLUDED.marres_id, krijuar_me = now(), lexuar_me = NULL
          RETURNING id
        ) SELECT id FROM kerkesa_e_re`;
      if (!rows.length) {
        const existing = await ctx.sql`SELECT status FROM kerkesat_udhetimit
          WHERE udhetim_id = ${id} AND udhetar_id = ${ctx.profili.id}`;
        if (!existing.length) return Response.json({ error: "Nuk ka vende të lira." }, { status: 409 });
      }
      return Response.json({ ok: true });
    }

    if (body.veprim === "pergjigju") {
      const kerkesaIdTekst = typeof body.kerkesaId === "string"
        ? body.kerkesaId
        : typeof body.kerkesaId === "number" && Number.isSafeInteger(body.kerkesaId)
          ? String(body.kerkesaId)
          : "";
      if (!/^\d+$/.test(kerkesaIdTekst) || !Number.isSafeInteger(Number(kerkesaIdTekst)) || Number(kerkesaIdTekst) < 1) {
        return Response.json({ error: "ID-ja e kërkesës duhet të jetë numër i plotë pozitiv." }, { status: 400 });
      }
      const kerkesaId = Number(kerkesaIdTekst);
      if (ctx.udhetimi.shofer_id !== ctx.profili.id || !["prano", "refuzo"].includes(String(body.vendimi))) {
        return Response.json({ error: "Vetëm shoferi i udhëtimit mund t’i përgjigjet kërkesës." }, { status: 403 });
      }
      let rows;
      if (body.vendimi === "prano") {
        rows = await ctx.sql`SELECT prano_kerkesen_udhetimi(${id}, ${kerkesaId}, ${ctx.profili.id}) AS u_pranua`;
        if (!rows[0]?.u_pranua) {
          return Response.json({ error: "Kërkesa nuk është në pritje ose nuk ka vende të lira." }, { status: 409 });
        }
      } else {
        const [changed] = await ctx.sql.transaction([
          ctx.sql`UPDATE kerkesat_udhetimit SET status = 'refuzuar', arsye_refuzimi = 'shoferi',
            ndryshuar_me = clock_timestamp()
            WHERE id = ${kerkesaId} AND udhetim_id = ${id} AND status = 'ne_pritje'
            RETURNING id`,
          ctx.sql`INSERT INTO njoftimet (marres_id, kerkesa_id, udhetim_id, status)
            SELECT k.udhetar_id, k.id, k.udhetim_id, k.status
            FROM kerkesat_udhetimit k
            WHERE k.id = ${kerkesaId} AND k.udhetim_id = ${id}
              AND k.status = 'refuzuar' AND k.ndryshuar_me > transaction_timestamp()
            ON CONFLICT (kerkesa_id, status) DO NOTHING`,
        ]);
        rows = changed;
      }
      if (!rows.length) return Response.json({ error: "Kërkesa nuk u gjet ose është trajtuar." }, { status: 409 });
      return Response.json({ ok: true });
    }

    if (body.veprim === "pozicion") {
      const eLejuar = ctx.udhetimi.shofer_id === ctx.profili.id || ctx.kerkesa?.status === "pranuar";
      if (!eLejuar) return Response.json({ error: "Kërkesa duhet pranuar para ndarjes së vendndodhjes." }, { status: 403 });
      if (body.ndaj === false) {
        await ctx.sql`UPDATE vendndodhjet_live SET aktive = false, perditesuar_me = now()
          WHERE udhetim_id = ${id} AND profile_id = ${ctx.profili.id}`;
        return Response.json({ ok: true });
      }
      const latitude = Number(body.latitude);
      const longitude = Number(body.longitude);
      const saktesia = Number(body.saktesia);
      if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude)
        || Math.abs(longitude) > 180 || !Number.isFinite(saktesia) || saktesia < 0) {
        return Response.json({ error: "Koordinatat nuk janë të vlefshme." }, { status: 400 });
      }
      await ctx.sql`INSERT INTO vendndodhjet_live
          (udhetim_id, profile_id, latitude, longitude, saktesia, aktive, perditesuar_me)
        VALUES (${id}, ${ctx.profili.id}, ${latitude}, ${longitude}, ${saktesia}, true, now())
        ON CONFLICT (udhetim_id, profile_id) DO UPDATE SET latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude, saktesia = EXCLUDED.saktesia,
          aktive = true, perditesuar_me = now()`;
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Veprim i panjohur." }, { status: 400 });
  } catch (error) {
    const message = raportoGabiminNeon("veprimi i ndjekjes live", error);
    return Response.json({ error: message }, { status: 503 });
  }
}

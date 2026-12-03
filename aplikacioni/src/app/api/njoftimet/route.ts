import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { profiliIm } from "@/lib/lejet";
import { getSql, raportoGabiminNeon } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const profili = await profiliIm();
    if (!session?.user?.id || !profili) return Response.json({ error: "hyr" }, { status: 401 });
    const sql = getSql();
    const rows = await sql`SELECT n.id, n.status, n.krijuar_me, n.lexuar_me,
        n.kerkesa_id, n.udhetim_id, u.nisja, u.destinacioni,
        u.vendtakimi AS vendtakimi_udhetimit, k.vendtakimi AS vendtakimi_kerkese,
        k.arsye_refuzimi,
        CASE WHEN n.status = 'kerkese' THEN udhetari.emri ELSE shoferi.emri END AS nga_emri
      FROM njoftimet n JOIN udhetimet u ON u.id = n.udhetim_id
      JOIN kerkesat_udhetimit k ON k.id = n.kerkesa_id
      LEFT JOIN profilet udhetari ON udhetari.github_id = k.udhetar_id
      LEFT JOIN profilet shoferi ON shoferi.github_id = u.shofer_id
      WHERE n.marres_id = ${profili.id}
      ORDER BY n.krijuar_me DESC LIMIT 50`;
    return Response.json({ njoftimet: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: raportoGabiminNeon("njoftimet", error) }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const profili = await profiliIm();
    if (!session?.user?.id || !profili) return Response.json({ error: "hyr" }, { status: 401 });
    const body = await request.json() as { id?: unknown };
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return Response.json({ error: "njoftim i pavlefshëm" }, { status: 400 });
    const sql = getSql();
    const rows = await sql`UPDATE njoftimet SET lexuar_me = COALESCE(lexuar_me, now())
      WHERE id = ${id} AND marres_id = ${profili.id} RETURNING id`;
    if (!rows.length) return Response.json({ error: "njoftimi nuk u gjet" }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: raportoGabiminNeon("leximi i njoftimit", error) }, { status: 503 });
  }
}

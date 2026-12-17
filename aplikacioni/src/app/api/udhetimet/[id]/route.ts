import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { eshteAdministrator } from "@/lib/admin";
import { getSql } from "@/lib/db";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return Response.json({ error: "Hyr në llogari." }, { status: 401 });

  const { id } = await params;
  if (!id || id.length > 100) return Response.json({ error: "ID e udhëtimit nuk është e vlefshme." }, { status: 400 });

  try {
    const sql = getSql();
    const administrator = eshteAdministrator(session.user.id);
    const deleted = await sql`DELETE FROM udhetimet
      WHERE id = ${id}
        AND data + ora::time < (now() AT TIME ZONE 'Europe/Belgrade')
        AND (
          ${administrator}
          OR (
            shofer_id = ${session.user.id}
            AND EXISTS (SELECT 1 FROM profilet WHERE github_id = ${session.user.id} AND roli = 'shofer')
          )
        )
      RETURNING id`;
    if (!deleted.length) return Response.json({ error: "Udhëtimi nuk u gjet, nuk është i yti, ose ende nuk ka kaluar." }, { status: 404 });
    return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Nuk mundëm ta fshijmë udhëtimin. Kontrollo databazën dhe migrimin." }, { status: 503 });
  }
}

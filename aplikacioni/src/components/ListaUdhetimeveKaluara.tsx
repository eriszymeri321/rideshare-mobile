"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Udhetim } from "@/lib/udhetimet";

export function ListaUdhetimeveKaluara({ udhetimet, administrator = false }: { udhetimet: Udhetim[]; administrator?: boolean }) {
  const router = useRouter();
  const [dukeFshire, setDukeFshire] = useState<string | null>(null);
  const [mesazhi, setMesazhi] = useState("");

  async function fshi(id: string, etiketa: string) {
    if (!window.confirm(`A je i sigurt që dëshiron ta fshish udhëtimin ${etiketa}? Kërkesat, njoftimet dhe favoritët e lidhur do të hiqen gjithashtu.`)) return;
    setDukeFshire(id);
    setMesazhi("");
    try {
      const response = await fetch(`/api/udhetimet/${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Fshirja dështoi.");
      setMesazhi("Udhëtimi u fshi.");
      router.refresh();
    } catch (error) {
      setMesazhi(error instanceof Error ? error.message : "Fshirja dështoi.");
    } finally {
      setDukeFshire(null);
    }
  }

  return <section aria-labelledby="udhetime-kaluara">
    <h2 id="udhetime-kaluara">{administrator ? "Administrimi i udhëtimeve të kaluara" : "Udhëtimet e mia të kaluara"}</h2>
    <p>{administrator ? "Mund të fshish çdo udhëtim të kaluar." : "Mund të fshish vetëm udhëtimet e tua të kaluara."} Fshirja heq edhe kërkesat, njoftimet dhe favoritët e lidhur.</p>
    {mesazhi && <p role="status">{mesazhi}</p>}
    {udhetimet.length === 0 ? <p>Nuk ka udhëtime të kaluara për t’u fshirë.</p> : <ul>
      {udhetimet.map((udhetim) => <li key={udhetim.id}>
        <strong>{udhetim.nisja} – {udhetim.destinacioni}</strong> · {udhetim.data} · {udhetim.ora}{" "}
        <button type="button" disabled={dukeFshire === udhetim.id}
          onClick={() => void fshi(udhetim.id, `${udhetim.nisja} – ${udhetim.destinacioni}`)}>
          {dukeFshire === udhetim.id ? "Po fshihet…" : "Fshi udhëtimin"}
        </button>
      </li>)}
    </ul>}
  </section>;
}

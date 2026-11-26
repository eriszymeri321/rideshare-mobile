"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Njoftim = {
  id: number; status: "pranuar" | "refuzuar"; krijuar_me: string;
  lexuar_me: string | null; kerkesa_id: number; udhetim_id: string;
  nisja: string; destinacioni: string;
};

export default function Njoftimet() {
  const [njoftimet, setNjoftimet] = useState<Njoftim[]>([]);
  const [gabimi, setGabimi] = useState("");
  const lexo = useCallback(async () => {
    try {
      const response = await fetch("/api/njoftimet", { cache: "no-store" });
      if (response.status === 401) { setNjoftimet([]); setGabimi(""); return; }
      if (!response.ok) throw new Error("Njoftimet nuk u ngarkuan.");
      const data = await response.json() as { njoftimet: Njoftim[] };
      setNjoftimet(data.njoftimet); setGabimi("");
    } catch { setGabimi("Njoftimet do të ringarkohen kur lidhja të jetë aktive."); }
  }, []);

  useEffect(() => {
    const fillimi = window.setTimeout(() => { void lexo(); }, 0);
    const timer = window.setInterval(() => { if (navigator.onLine) void lexo(); }, 10000);
    return () => { window.clearTimeout(fillimi); window.clearInterval(timer); };
  }, [lexo]);

  async function shenoLexuar(id: number) {
    try {
      const response = await fetch("/api/njoftimet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), keepalive: true });
      if (!response.ok) throw new Error();
      setNjoftimet((lista) => lista.map((n) => n.id === id ? { ...n, lexuar_me: new Date().toISOString() } : n));
    } catch { setGabimi("Njoftimi nuk u shënua si i lexuar. Provo sërish."); }
  }

  if (!njoftimet.length && !gabimi) return null;
  return <section aria-label="Njoftimet" className="notifications">
    <h2>Njoftimet {njoftimet.some((n) => !n.lexuar_me) && <span>· të palexuara</span>}</h2>
    {gabimi && <p role="status">{gabimi}</p>}
    {njoftimet.map((n) => <article className={`notification ${n.lexuar_me ? "is-read" : "is-unread"}`} key={n.id}>
      <p><strong>Kërkesa {n.status === "pranuar" ? "u pranua" : "u refuzua"}</strong> për udhëtimin {n.nisja} – {n.destinacioni}.</p>
      <Link href={`/udhetimi/${encodeURIComponent(n.udhetim_id)}#kerkesa-${n.kerkesa_id}`} onClick={() => { if (!n.lexuar_me) void shenoLexuar(n.id); }}>
        Hap kërkesën #{n.kerkesa_id} dhe udhëtimin
      </Link>
      {!n.lexuar_me && <button type="button" onClick={() => void shenoLexuar(n.id)}>Shëno si të lexuar</button>}
    </article>)}
  </section>;
}

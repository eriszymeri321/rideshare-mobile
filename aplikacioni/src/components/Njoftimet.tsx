"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Njoftim = {
  id: number; status: "kerkese" | "pranuar" | "refuzuar"; krijuar_me: string;
  lexuar_me: string | null; kerkesa_id: number; udhetim_id: string;
  nisja: string; destinacioni: string; nga_emri: string | null;
  vendtakimi_udhetimit: string; vendtakimi_kerkese: string | null;
  arsye_refuzimi: string | null;
};

export default function Njoftimet() {
  const router = useRouter();
  const [njoftimet, setNjoftimet] = useState<Njoftim[]>([]);
  const [gabimi, setGabimi] = useState("");
  const [toasts, setToasts] = useState<Njoftim[]>([]);
  const [autentikuar, setAutentikuar] = useState(false);
  const ngarkuarFillimisht = useRef(false);
  const idsTeParaqitura = useRef(new Set<number>());
  const lexo = useCallback(async () => {
    try {
      const response = await fetch("/api/njoftimet", { cache: "no-store" });
      if (response.status === 401) { setAutentikuar(false); setNjoftimet([]); setToasts([]); setGabimi(""); return; }
      if (!response.ok) throw new Error("Njoftimet nuk u ngarkuan.");
      setAutentikuar(true);
      const data = await response.json() as { njoftimet: Njoftim[] };
      if (ngarkuarFillimisht.current) {
        const teReja = data.njoftimet.filter((n) => !idsTeParaqitura.current.has(n.id) && !n.lexuar_me);
        if (teReja.length) setToasts((radha) => [...radha, ...teReja]);
      }
      data.njoftimet.forEach((n) => idsTeParaqitura.current.add(n.id));
      ngarkuarFillimisht.current = true;
      setNjoftimet(data.njoftimet); setGabimi("");
    } catch { setGabimi("Njoftimet do të ringarkohen kur lidhja të jetë aktive."); }
  }, []);

  useEffect(() => {
    if (!toasts.length) return;
    const timer = window.setTimeout(() => setToasts((radha) => radha.slice(1)), 5000);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  useEffect(() => {
    const fillimi = window.setTimeout(() => { void lexo(); }, 0);
    const timer = window.setInterval(() => { if (navigator.onLine) void lexo(); }, 10000);
    return () => { window.clearTimeout(fillimi); window.clearInterval(timer); };
  }, [lexo]);

  async function hape(n: Njoftim) {
    setGabimi("");
    if (!n.lexuar_me) {
      try {
        const response = await fetch("/api/njoftimet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: n.id }) });
        if (!response.ok) throw new Error();
        setNjoftimet((lista) => lista.map((item) => item.id === n.id ? { ...item, lexuar_me: new Date().toISOString() } : item));
      } catch { setGabimi("Njoftimi nuk u shënua si i lexuar. Mbetet i palexuar; provo sërish."); return; }
    }
    setToasts((radha) => radha.filter((item) => item.id !== n.id));
    router.push(`/udhetimi/${encodeURIComponent(n.udhetim_id)}#kerkesa-${n.kerkesa_id}`);
  }

  if (!autentikuar && !gabimi && !toasts.length) return null;
  const tePalexuara = njoftimet.filter((n) => !n.lexuar_me).length;
  return <>
    <section aria-label="Njoftimet" className="notifications">
      <h2>Njoftimet <span className="notification-count" aria-label={`${tePalexuara} të palexuara`}>{tePalexuara}</span></h2>
      {gabimi && <p role="alert">{gabimi}</p>}
      {njoftimet.map((n) => <article className={`notification ${n.lexuar_me ? "is-read" : "is-unread"}`} key={n.id}>
        <p><strong>{n.status === "kerkese"
          ? `${n.nga_emri ?? "Një udhëtar"} kërkoi një vend.`
          : n.arsye_refuzimi === "vend_i_zene"
            ? "Vendi u zu nga një udhëtar tjetër. Kërkesa u refuzua automatikisht."
          : `Shoferi ${n.nga_emri ?? "i udhëtimit"} e ${n.status === "pranuar" ? "pranoi" : "refuzoi"} kërkesën.`}</strong> Udhëtimi {n.nisja} – {n.destinacioni}.</p>
        <p>Vendtakimi i udhëtimit: {n.vendtakimi_udhetimit}{n.status === "kerkese" && n.vendtakimi_kerkese ? ` · Udhëtari propozon: ${n.vendtakimi_kerkese}` : ""}</p>
        <p>Kërkesa #{n.kerkesa_id}</p>
        <button type="button" onClick={() => void hape(n)}>Hap kërkesën #{n.kerkesa_id}</button>
      </article>)}
    </section>
    {toasts[0] && <aside className="notification-toast" role="status" aria-live="polite">
      <strong>Njoftim i ri</strong>
      <p>{toasts[0].status === "kerkese"
        ? `${toasts[0].nga_emri ?? "Një udhëtar"} kërkoi një vend dhe propozon takimin te ${toasts[0].vendtakimi_kerkese ?? "vendtakimi i udhëtimit"}.`
        : toasts[0].arsye_refuzimi === "vend_i_zene"
          ? "Vendi u zu nga një udhëtar tjetër. Kërkesa jote u refuzua automatikisht."
        : `Shoferi ${toasts[0].nga_emri ?? "i udhëtimit"} e ${toasts[0].status === "pranuar" ? "pranoi" : "refuzoi"} kërkesën #${toasts[0].kerkesa_id}.`}</p>
      <p>Vendtakimi i udhëtimit: {toasts[0].vendtakimi_udhetimit}</p>
      <button type="button" onClick={() => void hape(toasts[0])}>Hap kërkesën</button>
      <button type="button" aria-label="Mbyll njoftimin" onClick={() => setToasts((radha) => radha.slice(1))}>Mbyll</button>
    </aside>}
  </>;
}

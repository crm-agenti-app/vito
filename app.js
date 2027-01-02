"use strict";
const $ = i => document.getElementById(i), MEM = "crm_agente_codice"; let D, giorni = 30, cod;
const el = (t, cl, txt) => { const e = document.createElement(t); if (cl) e.className = cl; if (txt != null) e.textContent = txt; return e; };
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), norma = s => (s || "").toUpperCase().replace(/[\s-]+/g, "");
const mem = v => { try { if (v === undefined) return localStorage.getItem(MEM); v ? localStorage.setItem(MEM, v) : localStorage.removeItem(MEM); } catch { return null; } };
async function apri(c) {
  let p; try { const r = await fetch("dati.enc", { cache: "no-store" }); if (!r.ok) throw 0; p = await r.json(); } catch { throw Error("Dati non raggiungibili: controlla la connessione."); }
  const k0 = await crypto.subtle.importKey("raw", new TextEncoder().encode(c), "PBKDF2", false, ["deriveKey"]);
  const k = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(p.sale), iterations: p.it, hash: "SHA-256" }, k0, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(p.iv) }, k, b64(p.dati)))); }
  catch { const e = Error("Codice non corretto."); e.codice = true; throw e; }
}
const data = s => { const [a, m, g] = s.split("-").map(Number); return new Date(a, m - 1, g); };
const fra = s => Math.round((data(s) - new Date().setHours(0, 0, 0, 0)) / 864e5), fmt = s => s ? data(s).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }) : "senza data";
const quando = n => n < -1 ? `scaduta da ${-n} giorni` : ["scaduta ieri", "oggi", "domani"][n + 1] || `tra ${n} giorni`;
const pulito = t => (t || "").split("\n").map(r => r.trim().replace(/^[-'’\s]+/, "")).filter(Boolean).join("\n");
function voce(a, sotto) { const b = el("button", "voce"); b.append(el("b", "", a.n), el("span", "", sotto)); b.onclick = () => scheda(a); return b; }
function scadenze() {
  const l = $("l-scadenze"); l.replaceChildren(); let giorno;
  const v = D.aziende.flatMap(a => a.f.map(([s, t]) => ({ a, s: s || "", t }))).filter(x => giorni === 9999 || (x.s && fra(x.s) <= giorni)).sort((x, y) => (x.s || "9") < (y.s || "9") ? -1 : x.s === y.s ? 0 : 1);
  for (const x of v) { if (x.s !== giorno) { giorno = x.s; const n = x.s && fra(x.s); l.append(el("h2", x.s && n < 0 ? "scaduta" : n === 0 ? "oggi" : "", x.s ? `${fmt(x.s)} · ${quando(n)}` : "Senza data")); } l.append(voce(x.a, pulito(x.t))); }
  if (!v.length) l.append(el("p", "tenue", "Niente da fare in questo periodo."));
}
function clienti() {
  const q = $("cerca").value.trim().toLowerCase(), l = $("l-clienti"), v = D.aziende.filter(a => !q || (a.n + " " + (a.i || "")).toLowerCase().includes(q)); l.replaceChildren(el("p", "tenue", `${v.length} aziende`));
  for (const a of v) l.append(voce(a, [a.v[0] && a.v[0][0] ? "Ultima visita " + fmt(a.v[0][0]) : "Nessuna visita con data", a.u ? "Ultimo acquisto " + fmt(a.u) : "", a.f.length ? a.f.length + " da fare" : ""].filter(Boolean).join(" · ")));
}
function scheda(a) {
  const d = $("dentro"); d.replaceChildren(el("h1", "", a.n), el("p", "tenue", a.s || "")); const az = el("div", "azioni"), link = (t, h) => { const x = el("a", "", t); x.href = h; if (h.startsWith("https")) { x.target = "_blank"; x.rel = "noopener noreferrer"; } az.append(x); };
  for (const t of (a.t || "").split(/[;,\n]+/)) { const n = t.split("/")[0].length > 6 ? t.split(/\/(?=\s*\d{6,})/) : [t]; for (const y of n) { const c = y.replace(/[^\d+]/g, ""); if (c.length >= 8 && c.length <= 14) link("Chiama " + y.trim(), "tel:" + c); } }
  for (const e of (a.e || "").match(/[^\s;,<>]+@[^\s;,<>]+/g) || []) link(e, "mailto:" + encodeURIComponent(e).replace("%40", "@"));
  if (a.i) link("Mappa", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a.i.split("\n")[0])); d.append(az);
  for (const [t, x] of [["Contatti", a.c], ["Indirizzo", a.i], ["Sito", a.w]]) if (x) d.append(el("h2", "", t), el("p", "testo", x));
  if (a.a) {
    d.append(el("h2", "", "Acquisti")); const g = a.u ? -fra(a.u) : 0;
    d.append(el("p", a.u && g > 120 ? "avviso" : "testo", a.u ? `Ultimo acquisto: ${fmt(a.u)} (${g === 0 ? "oggi" : g === 1 ? "ieri" : g + " giorni fa"})` : "Nessun acquisto negli ultimi 2 anni."));
    const fermi = a.a.filter(x => x[4]), altri = a.a.filter(x => !x[4]);
    for (const [t, v] of [["Non li prende da un po'", fermi], ["Prende di solito", altri]]) { if (!v.length) continue; d.append(el("h3", v === fermi ? "scaduta" : "", t));
      for (const [c, n, k, s, o] of v) { const p = el("p", "art"); p.append(el("b", "", n), el("span", "", `${c} · ${k === 1 ? "1 volta" : k + " volte"}, ultima ${fmt(s)}${o ? ` · prima ogni ${o} giorni circa` : ""}`)); d.append(p); } }
    if (a.a.length) d.append(el("p", "tenue", "Dalle fatture e bolle degli ultimi 2 anni."));
  }
  d.append(el("h2", "", "Da fare")); for (const [s, t] of a.f) d.append(el("b", s && fra(s) < 0 ? "scaduta" : "", fmt(s)), el("p", "testo", pulito(t))); if (!a.f.length) d.append(el("p", "tenue", "Niente da fare."));
  d.append(el("h2", "", "Le tue visite")); for (const [s, k, t] of a.v) d.append(el("b", "", `${fmt(s)} · ${(k || "").toLowerCase()}`), el("p", "testo", pulito(t))); if (!a.v.length) d.append(el("p", "tenue", "Nessuna visita."));
  $("scheda").showModal(); $("scheda").scrollTop = 0;
}
function mostra() {
  const g = new Date(D.generato), n = Math.floor((Date.now() - g) / 864e5); $("titolo").textContent = "CRM · " + D.agente; $("agg").textContent = "Dati del " + g.toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" });
  $("vecchi").hidden = n < 3; $("vecchi").textContent = `Questi dati hanno ${n} giorni: potrebbero non essere aggiornati.`; $("accesso").hidden = true; $("app").hidden = false; scadenze(); clienti();
}
async function entra(c, salva) { D = await apri(c); cod = c; if (salva) mem(c); mostra(); }
$("modulo").onsubmit = async e => { e.preventDefault(); $("entra").disabled = true; $("errore").textContent = ""; try { await entra(norma($("codice").value), $("ricorda").checked); $("codice").value = ""; } catch (x) { $("errore").textContent = x.message; } $("entra").disabled = false; };
$("aggiorna").onclick = async () => { $("agg").textContent = "Aggiornamento…"; try { await entra(cod); } catch (x) { if (x.codice) $("esci").click(); else $("agg").textContent = x.message; } };
$("esci").onclick = () => { mem(null); D = cod = null; for (const i of ["l-scadenze", "l-clienti", "dentro"]) $(i).replaceChildren(); $("app").hidden = true; $("accesso").hidden = false; };
$("chiudi").onclick = () => $("scheda").close(); $("cerca").oninput = clienti;
document.querySelectorAll("nav button").forEach(b => b.onclick = () => { document.querySelectorAll("nav button").forEach(x => { const s = x === b; s ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); $(x.dataset.v).hidden = !s; }); scrollTo(0, 0); });
document.querySelectorAll("#filtri button").forEach(b => b.onclick = () => { giorni = +b.dataset.g; document.querySelectorAll("#filtri button").forEach(x => x.setAttribute("aria-pressed", x === b)); scadenze(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
(async () => { const c = mem(); if (c) try { return await entra(c); } catch (x) { if (x.codice) mem(null); $("errore").textContent = x.message; } $("accesso").hidden = false; })();

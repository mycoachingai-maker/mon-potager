// Mon Potager — application 100 % statique, données dans localStorage.
"use strict";

const CLE = "mon-potager-v1";
const TYPES_JOURNAL = ["Semis", "Plantation", "Arrosage", "Traitement", "Récolte", "Observation"];
const parId = Object.fromEntries(LEGUMES.map(l => [l.id, l]));

// ---------- Données ----------
function etatInitial() {
  return {
    parcelles: [{ id: uid(), nom: "Carré 1", lignes: 4, colonnes: 6, cases: {} }],
    journal: [],
    taches: [],
  };
}
let etat = charger();
function charger() {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) return Object.assign(etatInitial(), JSON.parse(brut));
  } catch (e) { console.warn(e); }
  return etatInitial();
}
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { console.warn(e); } }
// Confirmation en deux clics (confirm() est bloqué dans certains cadres)
let aConfirmer = null;
function confirmerDeuxClics(bouton, cle) {
  if (aConfirmer === cle) { aConfirmer = null; return true; }
  aConfirmer = cle; bouton.textContent = "Cliquer encore pour confirmer";
  setTimeout(() => { if (aConfirmer === cle) { aConfirmer = null; rendre(); } }, 4000);
  return false;
}
function uid() { return Math.random().toString(36).slice(2, 10); }

// ---------- Utilitaires ----------
const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const moisCourant = () => new Date().getMonth() + 1;
const fmtDate = d => d ? new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
const nomLegume = id => id && parId[id] ? `${parId[id].emoji} ${parId[id].nom}` : "";
const optionsLegumes = (sel = "") =>
  `<option value="">—</option>` + LEGUMES.map(l => `<option value="${l.id}" ${l.id === sel ? "selected" : ""}>${l.emoji} ${esc(l.nom)}</option>`).join("");
const optionsParcelles = (sel = "") =>
  `<option value="">—</option>` + etat.parcelles.map(p => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.nom)}</option>`).join("");

function pastilles(liste) {
  if (!liste.length) return `<p class="vide">Rien ce mois-ci</p>`;
  return `<div class="pastilles">${liste.map(l => `<span class="pastille">${l.emoji} ${esc(l.nom)}</span>`).join("")}</div>`;
}

// ---------- Vues ----------
const vues = {};

vues.accueil = () => {
  const m = moisCourant();
  const abri = LEGUMES.filter(l => l.abri.includes(m));
  const semis = LEGUMES.filter(l => l.semis.includes(m));
  const plant = LEGUMES.filter(l => l.plantation.includes(m));
  const recol = LEGUMES.filter(l => l.recolte.includes(m));
  const annee = new Date().getFullYear();
  const recoltes = etat.journal.filter(j => j.type === "Récolte" && j.date?.startsWith(String(annee)));
  const totalKg = recoltes.reduce((s, j) => s + (parseFloat(j.quantite) || 0), 0);
  const parLeg = {};
  recoltes.forEach(j => { parLeg[j.legume || "?"] = (parLeg[j.legume || "?"] || 0) + (parseFloat(j.quantite) || 0); });
  const top = Object.entries(parLeg).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const nbPlantes = etat.parcelles.reduce((s, p) => s + Object.keys(p.cases).length, 0);
  const aFaire = etat.taches.filter(t => !t.fait).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).slice(0, 6);
  const derniers = [...etat.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return `
    <h1>Bonjour 👋</h1>
    <p class="sous-titre">Nous sommes en <strong>${MOIS_LONG[m - 1]}</strong> — voici ce qui se passe au potager.</p>
    <div class="grille">
      <div class="carte"><div class="muted">Récoltes ${annee}</div><div class="stat">${totalKg.toFixed(1)} kg</div><div class="muted">${recoltes.length} récolte(s) notée(s)</div></div>
      <div class="carte"><div class="muted">Cases plantées</div><div class="stat">${nbPlantes}</div><div class="muted">sur ${etat.parcelles.length} parcelle(s)</div></div>
      <div class="carte"><div class="muted">Tâches à faire</div><div class="stat">${etat.taches.filter(t => !t.fait).length}</div><div class="muted"><a href="#taches">Voir la liste</a></div></div>
    </div>
    <div class="section grille">
      <div class="carte"><h2><span class="tag abri">Sous abri</span> à semer</h2>${pastilles(abri)}</div>
      <div class="carte"><h2><span class="tag semis">Pleine terre</span> à semer</h2>${pastilles(semis)}</div>
      <div class="carte"><h2><span class="tag plantation">À planter</span></h2>${pastilles(plant)}</div>
      <div class="carte"><h2><span class="tag recolte">À récolter</span></h2>${pastilles(recol)}</div>
    </div>
    <div class="section grille">
      <div class="carte"><h2>Prochaines tâches</h2>
        ${aFaire.length ? aFaire.map(t => `<div class="tache"><span>${esc(t.titre)}</span><span class="date ${t.date && t.date < aujourdhui() ? "retard" : ""}">${fmtDate(t.date)}</span></div>`).join("") : `<p class="vide">Aucune tâche en attente</p>`}
      </div>
      <div class="carte"><h2>Meilleures récoltes ${annee}</h2>
        ${top.length ? `<table>${top.map(([id, kg]) => `<tr><td>${nomLegume(id) || "Autre"}</td><td style="text-align:right">${kg.toFixed(1)} kg</td></tr>`).join("")}</table>` : `<p class="vide">Pas encore de récolte notée</p>`}
      </div>
      <div class="carte"><h2>Dernières entrées du journal</h2>
        ${derniers.length ? derniers.map(j => `<div class="tache"><span><strong>${esc(j.type)}</strong> ${nomLegume(j.legume)}</span><span class="date">${fmtDate(j.date)}</span></div>`).join("") : `<p class="vide">Journal vide</p>`}
      </div>
    </div>`;
};

// --- Plan ---
let parcelleActive = null;
let outil = "gomme";
vues.plan = () => {
  if (!etat.parcelles.find(p => p.id === parcelleActive)) parcelleActive = etat.parcelles[0]?.id || null;
  const p = etat.parcelles.find(x => x.id === parcelleActive);
  return `
    <h1>Plan du potager</h1>
    <p class="sous-titre">Choisissez un légume à gauche, puis cliquez sur les cases pour le planter. Bordure rouge = mauvaise association avec un voisin, verte = bonne association.</p>
    <div class="onglets-parcelles">
      ${etat.parcelles.map(x => `<button class="${x.id === parcelleActive ? "actif" : ""}" data-parcelle="${x.id}">${esc(x.nom)}</button>`).join("")}
    </div>
    <div class="plan-layout">
      <div class="carte">
        <h2>Palette</h2>
        <div class="palette">
          <button data-outil="gomme" class="${outil === "gomme" ? "choisi" : ""}">🧽 Gomme (vider)</button>
          ${LEGUMES.map(l => `<button data-outil="${l.id}" class="${outil === l.id ? "choisi" : ""}">${l.emoji} ${esc(l.nom)}</button>`).join("")}
        </div>
      </div>
      <div>
        ${p ? `
          <div class="carte">
            <div class="form" style="margin-bottom:1rem">
              <label class="large">Nom<input id="p-nom" value="${esc(p.nom)}"></label>
              <label>Lignes<input id="p-lignes" type="number" min="1" max="30" value="${p.lignes}"></label>
              <label>Colonnes<input id="p-cols" type="number" min="1" max="30" value="${p.colonnes}"></label>
              <button id="p-maj" class="secondaire">Mettre à jour</button>
              <button id="p-suppr" class="danger">Supprimer</button>
            </div>
            <div class="parcelle" style="grid-template-columns: repeat(${p.colonnes}, 54px)">
              ${grilleHTML(p)}
            </div>
            ${analyseAssociations(p)}
          </div>` : `<p class="vide">Aucune parcelle.</p>`}
        <div class="carte section">
          <h2>Nouvelle parcelle</h2>
          <div class="form">
            <label class="large">Nom<input id="n-nom" placeholder="ex. Planche tomates"></label>
            <label>Lignes<input id="n-lignes" type="number" min="1" max="30" value="4"></label>
            <label>Colonnes<input id="n-cols" type="number" min="1" max="30" value="6"></label>
            <button id="n-ajout">Ajouter</button>
          </div>
        </div>
      </div>
    </div>`;
};

function voisins(p, r, c) {
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
    .map(([a, b]) => p.cases[`${a}-${b}`]).filter(Boolean).map(x => x.legume);
}
function conflit(a, b) {
  const la = parId[a], lb = parId[b];
  if (!la || !lb) return false;
  const n = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return la.ennemis.some(e => n(lb.nom).includes(e) || lb.id === e) || lb.ennemis.some(e => n(la.nom).includes(e) || la.id === e);
}
function amitie(a, b) {
  const la = parId[a], lb = parId[b];
  if (!la || !lb) return false;
  const n = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return la.amis.some(e => n(lb.nom).includes(e) || lb.id === e) || lb.amis.some(e => n(la.nom).includes(e) || la.id === e);
}
function grilleHTML(p) {
  let h = "";
  for (let r = 0; r < p.lignes; r++) for (let c = 0; c < p.colonnes; c++) {
    const cas = p.cases[`${r}-${c}`];
    let cls = "case";
    if (cas) {
      cls += " plantee";
      const v = voisins(p, r, c);
      if (v.some(x => conflit(cas.legume, x))) cls += " conflit";
      else if (v.some(x => amitie(cas.legume, x))) cls += " amitie";
    }
    const l = cas && parId[cas.legume];
    h += `<div class="${cls}" data-case="${r}-${c}" title="${l ? esc(l.nom) + (cas.date ? " — planté le " + fmtDate(cas.date) : "") : "Vide"}">${l ? `${l.emoji}<small>${esc(l.nom)}</small>` : ""}</div>`;
  }
  return h;
}
function analyseAssociations(p) {
  const pb = new Set();
  for (const k of Object.keys(p.cases)) {
    const [r, c] = k.split("-").map(Number);
    const a = p.cases[k].legume;
    voisins(p, r, c).forEach(b => { if (conflit(a, b)) pb.add([a, b].sort().map(x => parId[x].nom).join(" ↔ ")); });
  }
  if (pb.size) return `<div class="alerte">⚠️ Associations déconseillées côte à côte : ${[...pb].map(esc).join(", ")}</div>`;
  if (Object.keys(p.cases).length) return `<div class="ok">✅ Aucune mauvaise association détectée.</div>`;
  return "";
}

// --- Calendrier ---
vues.calendrier = () => {
  const m = moisCourant();
  return `
    <h1>Calendrier des cultures</h1>
    <p class="sous-titre">Repères pour un climat tempéré (France métropolitaine) — à décaler de 2–3 semaines selon votre région.</p>
    <div class="legende">
      <span><i style="background:var(--abri)"></i>Semis sous abri</span>
      <span><i style="background:var(--semis)"></i>Semis en place</span>
      <span><i style="background:var(--plantation)"></i>Plantation</span>
      <span><i style="background:var(--recolte)"></i>Récolte</span>
    </div>
    <div class="table-wrap"><table class="cal">
      <tr><th>Légume</th>${MOIS.map((x, i) => `<th class="m ${i + 1 === m ? "courant" : ""}">${x}</th>`).join("")}</tr>
      ${LEGUMES.map(l => `<tr><td>${l.emoji} ${esc(l.nom)}</td>${MOIS.map((_, i) => {
        const mm = i + 1;
        const b = ["abri", "semis", "plantation", "recolte"].filter(k => l[k].includes(mm));
        return `<td class="m ${mm === m ? "courant" : ""}"><div class="barres">${b.map(k => `<span class="${k}"></span>`).join("")}</div></td>`;
      }).join("")}</tr>`).join("")}
    </table></div>`;
};

// --- Journal ---
let filtreJournal = "";
vues.journal = () => {
  const liste = [...etat.journal]
    .filter(j => !filtreJournal || j.type === filtreJournal)
    .sort((a, b) => b.date.localeCompare(a.date));
  return `
    <h1>Journal du jardin</h1>
    <p class="sous-titre">Notez semis, arrosages, traitements, récoltes et observations.</p>
    <div class="carte">
      <div class="form">
        <label>Date<input id="j-date" type="date" value="${aujourdhui()}"></label>
        <label>Type<select id="j-type">${TYPES_JOURNAL.map(t => `<option>${t}</option>`).join("")}</select></label>
        <label>Légume<select id="j-leg">${optionsLegumes()}</select></label>
        <label>Parcelle<select id="j-parc">${optionsParcelles()}</select></label>
        <label>Quantité (kg)<input id="j-qte" type="number" step="0.01" min="0" placeholder="récoltes"></label>
        <label class="large">Note<input id="j-note" placeholder="ex. pucerons sur les fèves"></label>
        <button id="j-ajout">Ajouter</button>
      </div>
    </div>
    <div class="section">
      <div class="form" style="margin-bottom:.7rem">
        <label>Filtrer<select id="j-filtre"><option value="">Tout</option>${TYPES_JOURNAL.map(t => `<option ${t === filtreJournal ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      </div>
      ${liste.length ? `<div class="table-wrap"><table>
        <tr><th>Date</th><th>Type</th><th>Légume</th><th>Parcelle</th><th>Qté</th><th>Note</th><th></th></tr>
        ${liste.map(j => `<tr>
          <td>${fmtDate(j.date)}</td><td>${esc(j.type)}</td><td>${nomLegume(j.legume)}</td>
          <td>${esc(etat.parcelles.find(p => p.id === j.parcelle)?.nom || "")}</td>
          <td>${j.quantite ? esc(j.quantite) + " kg" : ""}</td><td>${esc(j.note)}</td>
          <td><button class="danger petit" data-suppr-journal="${j.id}">✕</button></td></tr>`).join("")}
      </table></div>` : `<p class="vide">Aucune entrée.</p>`}
    </div>`;
};

// --- Tâches ---
vues.taches = () => {
  const liste = [...etat.taches].sort((a, b) => (a.fait - b.fait) || (a.date || "9999").localeCompare(b.date || "9999"));
  const m = moisCourant();
  const sugg = [
    ...LEGUMES.filter(l => l.abri.includes(m)).map(l => `Semer ${l.nom.toLowerCase()} sous abri`),
    ...LEGUMES.filter(l => l.semis.includes(m)).map(l => `Semer ${l.nom.toLowerCase()} en place`),
    ...LEGUMES.filter(l => l.plantation.includes(m)).map(l => `Planter ${l.nom.toLowerCase()}`),
  ].slice(0, 10);
  return `
    <h1>Tâches</h1>
    <p class="sous-titre">Votre liste de choses à faire au jardin.</p>
    <div class="carte">
      <div class="form">
        <label class="large">Tâche<input id="t-titre" placeholder="ex. Pailler les tomates"></label>
        <label>Échéance<input id="t-date" type="date"></label>
        <button id="t-ajout">Ajouter</button>
      </div>
      ${sugg.length ? `<p class="muted" style="margin:.8rem 0 .4rem">Suggestions de ${MOIS_LONG[m - 1]} :</p>
        <div class="pastilles">${sugg.map(s => `<button class="secondaire petit" data-sugg="${esc(s)}">+ ${esc(s)}</button>`).join("")}</div>` : ""}
    </div>
    <div class="carte section">
      ${liste.length ? liste.map(t => `<div class="tache ${t.fait ? "faite" : ""}">
        <input type="checkbox" data-coche="${t.id}" ${t.fait ? "checked" : ""}>
        <span>${esc(t.titre)}</span>
        <span class="date ${!t.fait && t.date && t.date < aujourdhui() ? "retard" : ""}">${fmtDate(t.date)}</span>
        <button class="danger petit" data-suppr-tache="${t.id}">✕</button>
      </div>`).join("") : `<p class="vide">Aucune tâche.</p>`}
    </div>`;
};

// --- Légumes ---
let rechercheLeg = "";
vues.legumes = () => {
  const n = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const liste = LEGUMES.filter(l => !rechercheLeg || n(l.nom + " " + l.famille).includes(n(rechercheLeg)));
  const mois = arr => arr.length ? arr.map(m => MOIS[m - 1]).join(", ") : "—";
  return `
    <h1>Fiches légumes</h1>
    <p class="sous-titre">${LEGUMES.length} légumes et aromatiques.</p>
    <div class="form" style="margin-bottom:1rem"><label class="large">Rechercher<input id="l-rech" value="${esc(rechercheLeg)}" placeholder="tomate, cucurbitacées…"></label></div>
    <div class="grille">
      ${liste.map(l => `<div class="carte fiche">
        <h3>${l.emoji} ${esc(l.nom)}</h3><div class="muted">${esc(l.famille)}</div>
        <dl>
          <dt>Sous abri</dt><dd>${mois(l.abri)}</dd>
          <dt>Semis en place</dt><dd>${mois(l.semis)}</dd>
          <dt>Plantation</dt><dd>${mois(l.plantation)}</dd>
          <dt>Récolte</dt><dd>${mois(l.recolte)}</dd>
          <dt>Espacement</dt><dd>${l.espacement} cm</dd>
          <dt>Exposition</dt><dd>${esc(l.expo)}</dd>
          <dt>Arrosage</dt><dd>${esc(l.eau)}</dd>
          <dt>👍 Amis</dt><dd>${esc(l.amis.join(", ") || "—")}</dd>
          <dt>👎 À éviter</dt><dd>${esc(l.ennemis.join(", ") || "—")}</dd>
        </dl></div>`).join("")}
    </div>`;
};

// --- Réglages ---
vues.reglages = () => `
  <h1>Réglages & sauvegarde</h1>
  <p class="sous-titre">Vos données restent dans ce navigateur. Exportez-les régulièrement, ou pour les transférer sur un autre appareil.</p>
  <div class="grille">
    <div class="carte"><h2>Exporter</h2><p class="muted">Télécharge un fichier JSON avec tout votre potager.</p><button id="r-export">⬇️ Exporter</button></div>
    <div class="carte"><h2>Importer</h2><p class="muted">Remplace les données actuelles par celles d'un fichier exporté.</p><input id="r-import" type="file" accept="application/json,.json"></div>
    <div class="carte"><h2>Tout effacer</h2><p class="muted">Repart d'un potager vide. Irréversible.</p><button id="r-reset" class="danger">Effacer</button></div>
  </div>`;

// ---------- Rendu & événements ----------
function rendre() {
  const vue = (location.hash.slice(1) || "accueil");
  const f = vues[vue] || vues.accueil;
  $("#app").innerHTML = f();
  document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("actif", a.dataset.view === (vues[vue] ? vue : "accueil")));
}
window.addEventListener("hashchange", () => { rendre(); window.scrollTo(0, 0); });

document.addEventListener("click", e => {
  const t = e.target.closest("button, .case, input[type=checkbox]");
  if (!t) return;
  const d = t.dataset;

  if (d.parcelle) { parcelleActive = d.parcelle; return rendre(); }
  if (d.outil) { outil = d.outil; return rendre(); }
  if (d.case) {
    const p = etat.parcelles.find(x => x.id === parcelleActive);
    if (outil === "gomme") delete p.cases[d.case];
    else p.cases[d.case] = { legume: outil, date: aujourdhui() };
    sauver(); return rendre();
  }
  if (t.id === "p-maj") {
    const p = etat.parcelles.find(x => x.id === parcelleActive);
    p.nom = $("#p-nom").value.trim() || p.nom;
    p.lignes = Math.max(1, Math.min(30, +$("#p-lignes").value || 1));
    p.colonnes = Math.max(1, Math.min(30, +$("#p-cols").value || 1));
    for (const k of Object.keys(p.cases)) { const [r, c] = k.split("-").map(Number); if (r >= p.lignes || c >= p.colonnes) delete p.cases[k]; }
    sauver(); return rendre();
  }
  if (t.id === "p-suppr") {
    const p = etat.parcelles.find(x => x.id === parcelleActive);
    if (confirmerDeuxClics(t, "parcelle-" + p.id)) { etat.parcelles = etat.parcelles.filter(x => x !== p); sauver(); rendre(); }
    return;
  }
  if (t.id === "n-ajout") {
    const p = { id: uid(), nom: $("#n-nom").value.trim() || `Parcelle ${etat.parcelles.length + 1}`,
      lignes: Math.max(1, Math.min(30, +$("#n-lignes").value || 4)), colonnes: Math.max(1, Math.min(30, +$("#n-cols").value || 6)), cases: {} };
    etat.parcelles.push(p); parcelleActive = p.id; sauver(); return rendre();
  }
  if (t.id === "j-ajout") {
    etat.journal.push({ id: uid(), date: $("#j-date").value || aujourdhui(), type: $("#j-type").value, legume: $("#j-leg").value,
      parcelle: $("#j-parc").value, quantite: $("#j-qte").value, note: $("#j-note").value.trim() });
    sauver(); return rendre();
  }
  if (d.supprJournal) { etat.journal = etat.journal.filter(j => j.id !== d.supprJournal); sauver(); return rendre(); }
  if (t.id === "t-ajout") {
    const titre = $("#t-titre").value.trim(); if (!titre) return;
    etat.taches.push({ id: uid(), titre, date: $("#t-date").value, fait: false }); sauver(); return rendre();
  }
  if (d.sugg) { etat.taches.push({ id: uid(), titre: d.sugg, date: "", fait: false }); sauver(); return rendre(); }
  if (d.coche) { const x = etat.taches.find(t => t.id === d.coche); x.fait = t.checked; sauver(); return rendre(); }
  if (d.supprTache) { etat.taches = etat.taches.filter(x => x.id !== d.supprTache); sauver(); return rendre(); }
  if (t.id === "r-export") {
    const blob = new Blob([JSON.stringify(etat, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `potager-${aujourdhui()}.json`; a.click();
    return;
  }
  if (t.id === "r-reset") { if (confirmerDeuxClics(t, "reset")) { etat = etatInitial(); sauver(); rendre(); } }
});

document.addEventListener("change", e => {
  if (e.target.id === "j-filtre") { filtreJournal = e.target.value; rendre(); }
  if (e.target.id === "r-import") {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(txt => {
      const d = JSON.parse(txt);
      if (!Array.isArray(d.parcelles)) throw new Error("format");
      etat = Object.assign(etatInitial(), d); sauver(); location.hash = "#accueil"; rendre();
    }).catch(() => { e.target.insertAdjacentHTML("afterend", `<p class="alerte">Fichier invalide.</p>`); });
  }
});
document.addEventListener("input", e => {
  if (e.target.id === "l-rech") {
    rechercheLeg = e.target.value; const pos = e.target.selectionStart; rendre();
    const i = $("#l-rech"); i.focus(); i.setSelectionRange(pos, pos);
  }
});

rendre();

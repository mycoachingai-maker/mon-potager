// Listes déroulantes de la fiche de culture, communes à l'application et à l'admin.
// Le champ texte d'origine reste la seule valeur enregistrée : la liste ne fait que le remplir.
// Sans ce fichier, les champs texte s'affichent et fonctionnent normalement.
(function () {
  const cm = v => v.map(x => x + ' cm');
  const LISTES = {
    exposition: ['Plein soleil', 'Plein soleil, chaud et abrité', 'Plein soleil à mi-ombre', 'Soleil à mi-ombre', 'Mi-ombre', 'Mi-ombre à ombre légère', 'Ombre'],
    rusticite: ['Très gélif (craint le froid)', 'Gélif (0°C)', 'Semi-rustique (-5°C)', 'Rustique (-10°C)', 'Rustique (-15°C)', 'Très rustique (-20°C)', 'Très rustique (-25°C et moins)'],
    ph: ['4,5–6,0 (acide)', '5,5–6,5', '5,5–7,0', '5,5–7,5', '6,0–7,0', '6,0–7,5', '6,0–8,0', '6,5–7,5', '6,5–8,0', '7,0–8,0 (calcaire)'],
    profondeur_semis: ['En surface, sans couvrir', ...cm(['0,5', '0,5–1', '1', '1–2', '2–3', '3–4', '4–5', '5–10', '10–15']), 'Plantation de plants (pas de semis)'],
    temp_levee: ['5–12°C', '8–15°C', '10–15°C', '10–18°C', '10–20°C', '12–18°C', '12–20°C', '15–20°C', '18–22°C', '18–25°C', '20–25°C', '22–28°C', '25–30°C'],
    temps_levee: ['4–7 jours', '5–10 jours', '7–10 jours', '7–14 jours', '10–14 jours', '10–20 jours', '14–21 jours', '21–30 jours', '20–40 jours', '30–60 jours', '2–3 mois'],
    espacement: ['Semis dense', ...cm(['5–8', '8–10', '10–15', '15–20', '20–25', '25–30', '30–40', '40–50', '50–60', '60–80', '80–100', '100–150', '150–200']), '2–4 m', '4–6 m', 'Plus de 6 m'],
    ecart_rangs: ['Semis dense', ...cm(['15–20', '20–25', '25–30', '30–40', '40–50', '50–60', '60–80', '80–100', '100–120', '150–200']), '2–3 m', '3–5 m', 'Plus de 5 m'],
    cycle: ['Annuelle', 'Annuelle qui se ressème seule', 'Bisannuelle', 'Bisannuelle cultivée en annuelle', 'Vivace', 'Vivace cultivée en annuelle', 'Arbuste vivace', 'Arbre fruitier', 'Liane vivace'],
    hauteur: [...cm(['5–20', '20–30', '20–40', '30–50', '40–60', '40–80', '60–100', '100–150', '150–200', '200–300']), '3–5 m', '5–10 m', 'Plus de 10 m'],
    pollinisation: ['Par les insectes', 'Par les insectes (très mellifère)', 'Par le vent', 'Autofertile (un seul plant suffit)', 'Autofertile, favorisée par les insectes', 'Croisée (deux variétés nécessaires)', 'Plants mâles et femelles séparés', 'À la main'],
    multiplication: ['Semis direct en pleine terre', 'Semis en godets puis repiquage', 'Semis direct ou en godets', 'Semis en intérieur', 'Semis à la volée', 'Bouturage', 'Division de touffes', 'Division, bouturage ou semis', 'Marcottage', 'Stolons', 'Greffage', 'Tubercules', 'Bulbes ou caïeux', 'Rhizomes', 'Drageons ou rejets'],
    conservation_graines: ['À semer frais', '1–2 ans', '2–3 ans', '3–4 ans', '3–5 ans', '4–5 ans', '5–8 ans', 'Plus de 8 ans', 'Pas de conservation de graines'],
  };
  const SOL = ['Riche', 'Pauvre', 'Ordinaire', 'Léger', 'Sableux', 'Argileux', 'Calcaire', 'Acide (terre de bruyère)', 'Profond', 'Meuble', 'Sans cailloux', 'Humifère', 'Frais', 'Humide', 'Sec', 'Bien drainé', 'Tous sols'];
  const ENTRETIEN = ['Arroser régulièrement.', 'Arroser au pied, sans mouiller le feuillage.', 'Arroser peu.', 'Pailler le pied.', 'Désherber et biner régulièrement.', 'Éclaircir après la levée.', 'Butter les pieds.', 'Tuteurer.', 'Palisser.', 'Pincer les tiges.', 'Supprimer les gourmands.', 'Tailler chaque année.', 'Couper les fleurs fanées.', 'Apporter du compost.', 'Récolter souvent pour prolonger la production.', 'Protéger du gel.', 'Protéger des insectes avec un filet.', 'Protéger des limaces.', 'Diviser la touffe tous les 3 à 4 ans.'];
  const AUTRE = '\u0001autre';
  const st = document.createElement('style');
  st.textContent = '.lf-puces{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.lf-puces:empty{display:none}' +
    '.lf-puces button{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:4px 11px;border:1px solid var(--accent);border-radius:99px;background:var(--accent-pale);color:var(--accent);font:inherit;font-size:13px;text-align:left;cursor:pointer}' +
    '.field .lf-libre{margin-top:8px}';
  document.head.appendChild(st);

  const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t || v; return o; };
  const decoupe = v => v.split(',').map(x => x.trim()).filter(Boolean);
  const min = x => x.charAt(0).toLowerCase() + x.slice(1), maj = x => x.charAt(0).toUpperCase() + x.slice(1);
  function ecrire(champ, v) { champ.value = v; champ.dispatchEvent(new Event('input', { bubbles: true })); }

  function installer(champ, k, noms) {
    const assoc = k === 'associations_bonnes' || k === 'associations_mauvaises', plusieurs = assoc || k === 'sol', texte = k === 'entretien';
    const sel = document.createElement('select'), puces = document.createElement('div'), label = document.querySelector(`label[for="${champ.id}"]`);
    sel.id = champ.id + '-liste'; puces.className = 'lf-puces'; champ.classList.add('lf-libre');
    if (label) { champ.setAttribute('aria-label', label.textContent + ' : texte libre'); label.htmlFor = sel.id; }
    champ.before(sel); if (plusieurs) sel.before(puces);
    let libre = false;
    const maintien = () => { champ.style.display = libre || texte ? '' : 'none'; };
    const choix = () => assoc ? [...new Set(noms())].sort((a, b) => a.localeCompare(b, 'fr')) : k === 'sol' ? SOL : texte ? ENTRETIEN : LISTES[k];
    function dessiner() {
      const v = champ.value.trim(), mis = plusieurs ? decoupe(v) : [], cle = mis.map(x => x.toLowerCase());
      if (plusieurs) puces.replaceChildren(...mis.map((x, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = x + ' ✕'; b.setAttribute('aria-label', 'Retirer ' + x);
        b.onclick = () => { ecrire(champ, assemble(mis.filter((_, j) => j !== i))); dessiner(); sel.focus(); }; return b;
      }));
      const L = choix().filter(x => plusieurs ? !cle.includes(x.toLowerCase()) : texte ? !v.includes(x) : true);
      sel.replaceChildren(opt('', assoc ? 'Ajouter une plante…' : k === 'sol' ? 'Ajouter un type de sol…' : texte ? 'Ajouter un conseil…' : 'Non renseigné'));
      if (!plusieurs && !texte && v && !L.includes(v)) sel.append(opt(v));
      sel.append(...L.map(x => opt(x)));
      if (!texte) sel.append(opt(AUTRE, '✏️ Autre (à écrire)…'));
      sel.value = plusieurs || texte ? '' : libre ? AUTRE : v;
      maintien();
    }
    const assemble = l => assoc ? l.join(', ') : l.map((x, i) => i ? min(x) : maj(x)).join(', ');
    sel.addEventListener('change', () => {
      const v = sel.value;
      if (v === AUTRE) { libre = true; dessiner(); champ.focus(); return; }
      if (plusieurs) { if (v) ecrire(champ, assemble([...decoupe(champ.value), v])); }
      else if (texte) { if (v) { const t = champ.value.trim(), n = (t ? t + (/[.!?…]$/.test(t) ? ' ' : '. ') : '') + v; if (n.length <= champ.maxLength) ecrire(champ, n); } }
      else { libre = false; ecrire(champ, v); }
      dessiner();
    });
    if (plusieurs) champ.addEventListener('change', dessiner);
    champ._liste = () => { libre = false; dessiner(); };
  }

  // À appeler après chaque remplissage du formulaire
  window.listesFiche = function (prefixe, noms) {
    [...Object.keys(LISTES), 'sol', 'entretien', 'associations_bonnes', 'associations_mauvaises'].forEach(k => {
      const c = document.getElementById(prefixe + k); if (!c) return;
      if (!c._liste) installer(c, k, noms);
      c._liste();
    });
  };
})();

// Actu Outre-mer : infos en direct du robot (rs_actus_publiques, commun/actu_site.sql), filtre par île et par rubrique, météo (Open-Meteo, gratuit).
// ?ile=MQ (anciennes bios et légendes) ouvre directement la chaîne WhatsApp de l'île ; #MQ ouvre le site déjà filtré sur l'île.
(() => {
  const ILES = {
    MQ: { nom: "Martinique", ville: "Fort-de-France", lat: 14.60, lon: -61.07, zone: "America/Martinique", photos: ["mq", "sainte-anne"] },
    GP: { nom: "Guadeloupe", ville: "Pointe-à-Pitre", lat: 16.24, lon: -61.53, zone: "America/Guadeloupe", photos: ["pointe-a-pitre", "gp"] },
    GF: { nom: "Guyane", ville: "Cayenne", lat: 4.92, lon: -52.31, zone: "America/Cayenne", photos: ["gf"] },
    MF: { nom: "Saint-Martin", ville: "Marigot", lat: 18.07, lon: -63.08, zone: "America/Marigot", photos: ["mf"] },
    RE: { nom: "La Réunion", ville: "Saint-Denis", lat: -20.88, lon: 55.45, zone: "Indian/Reunion", photos: ["re"] },
    YT: { nom: "Mayotte", ville: "Mamoudzou", lat: -12.78, lon: 45.23, zone: "Indian/Mayotte", photos: ["yt"] },
    NC: { nom: "Nouvelle-Calédonie", ville: "Nouméa", lat: -22.27, lon: 166.45, zone: "Pacific/Noumea", photos: ["nc"] },
    PF: { nom: "Polynésie française", ville: "Papeete", lat: -17.68, lon: -149.41, zone: "Pacific/Tahiti", photos: ["pf"] },
    WF: { nom: "Wallis-et-Futuna", ville: "Mata-Utu", lat: -13.28, lon: -176.17, zone: "Pacific/Wallis", photos: ["wf"] },
    PM: { nom: "Saint-Pierre-et-Miquelon", ville: "Saint-Pierre", lat: 46.78, lon: -56.18, zone: "America/Miquelon", photos: ["pm"] }
  };
  const TERRITOIRES = Object.fromEntries(Object.entries(ILES).map(([c, i]) => [c, i.nom]));
  // règles de titre du robot (jamais de nom de personne dans un fait divers) : recopiées de reseau/grandes.mjs par construire.py
  const propre = s => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
  const TITRE_MAX = 170;
  // fait divers : jamais de nom de personne. Au moindre doute, l'info ne sort pas dans les grandes chaînes (une autre la remplace).
  const GRAVE = /suspect|victime|meurtr|assassin|homicide|tuée?s?(?!\p{L})|\bmort|décès|décédé|viol(?:s|ée?s?|ences?)?(?!\p{L})|agress|arrêtée?s?(?!\p{L})|interpell|garde à vue|mise? en examen|condamn|procès|jugée?s?(?!\p{L})|détention|prison|extrad|disparu|disparition|braquage|accident|blessé|noyé|trafic/iu;
  const PAS_PERSONNE = /^(?:Le|La|Les|Un|Une|Des|Du|À|A|Au|Aux|En|Ce|Cette|Dans|Sur|Selon|Pour|Après|Avant|Mais|Et|Saint|Sainte|St|Petit|Petite|Grand|Grande|Haut|Haute|Basse|Trois|Fort|Pointe|Port|Rivière|Morne|Nouvelle|Cour|Conseil|Police|Gendarmerie|Tribunal|Collectivité|Région|Département|Noël|Outre)$/u;
  function nommeQuelquun(titre) {
    if (/(?:affaire|meurtre|assassinat|mort|procès|disparition|agression|viol|suspect|victime)\s*,?\s+(?:de\s+|d[’'])?\p{Lu}\p{Ll}/u.test(titre)) return true;
    for (const m of titre.matchAll(/(?<![\p{L}-])(\p{Lu}[\p{Ll}’']+(?:-\p{Lu}\p{Ll}+)?)(?= \p{Lu}[\p{Ll}-])/gu)) if (!PAS_PERSONNE.test(m[1])) return true;
    return false;
  }
  const ANNONCE = /\b(?:sas|sarl|eurl|sasu)\b|fermeture pour inventaire|recrute(?:ment)?|offres? d[’']emploi|jeu[- ]concours|avis (?:d[’']obsèques|de décès)/i;
  // titre prêt à publier, ou null si l'info ne doit pas sortir
  function titreSur(brut, terr, categorie) {
    let t = propre(brut).replace(/^\s*(vid[ée]o|photos?|direct|replay|podcast|info)\s*[.:]\s*/i, '');
    const ile = TERRITOIRES[terr] || ''; if (ile && t.toLowerCase().startsWith(ile.toLowerCase())) t = t.replace(new RegExp(`^${ile}\\s*[:.]\\s*`, 'i'), '');   // « Guadeloupe: Grippe en Guadeloupe »
    if (t.length > TITRE_MAX) t = (t.match(/^.{30,}?[.!?](?=\s)/) || [''])[0].replace(/\.$/, '');   // trop long : la première phrase, ou rien
    if (t.length < 14 || t.length > TITRE_MAX || t.split(' ').length < 4 || ANNONCE.test(t)) return null;   // « Dfip : fermeture » n'apprend rien
    if ((categorie === 'securite' || GRAVE.test(brut)) && nommeQuelquun(t)) return null;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const RUBRIQUES = { meteo: "Météo", alerte: "Alerte", "faits-divers": "Faits divers", economie: "Économie", culture: "Culture", sport: "Sport", actu: "Actu" };
  const PICTOS = {"meteo": "<circle cx=\"36\" cy=\"38\" r=\"15\"/><path d=\"M36 10v7M36 59v7M8 38h7M57 38h7M16 18l5 5M56 18l-5 5M16 58l5-5\"/><path d=\"M40 84h38a13 13 0 0 0 1-26a19 19 0 0 0-36 5a11 11 0 0 0-3 21z\"/>", "vigilance": "<path d=\"M50 12L91 84H9z\"/><path d=\"M50 38v22\"/><circle cx=\"50\" cy=\"73\" r=\"1.5\"/>", "securite": "<path d=\"M50 10l34 12v26c0 22-16 36-34 44C32 84 16 70 16 48V22z\"/><path d=\"M34 50l11 11 21-23\"/>", "economie": "<path d=\"M72 26a30 30 0 1 0 0 48\"/><path d=\"M20 44h40M20 58h40\"/>", "culture": "<path d=\"M38 74V24l38-8v50\"/><circle cx=\"28\" cy=\"76\" r=\"10\"/><circle cx=\"66\" cy=\"68\" r=\"10\"/>", "autre": "<rect x=\"16\" y=\"18\" width=\"68\" height=\"64\" rx=\"8\"/><path d=\"M30 36h40M30 50h40M30 64h24\"/>", "sport": "<circle cx=\"50\" cy=\"50\" r=\"38\"/><path d=\"M50 32l17 12-6 20H39l-6-20zM50 12v20M67 44l19-6M61 64l12 17M39 64L27 81M33 44l-19-6\"/>"};
  const PICTO = { meteo: "meteo", alerte: "vigilance", "faits-divers": "securite", economie: "economie", culture: "culture", sport: "sport", actu: "autre" };
  const SPORT = /football|futsal|handball|basket|rugby|cyclis|tennis|natation|athl[eéè]t|championnat|\bcoupe d[eu]|\bligue\b|\bsurf|yoles?\b|judo|marathon|\btrail\b|karat[eé]|volley|sporti/i;
  const CIEL_TITRE = /m[eé]t[eé]o|houle|vagues?|pluie|orage|cyclon|temp[eê]te|submersion|intemp[eé]r|vent\b|vents\b|canicule|inondation/i;
  const CIEL = c => c === 0 ? "ciel dégagé" : c <= 2 ? "peu nuageux" : c === 3 ? "couvert" : c <= 48 ? "brume" : c <= 57 ? "bruine" : c <= 67 ? "pluie" : c <= 77 ? "neige" : c <= 82 ? "averses" : c <= 86 ? "averses de neige" : "orages";
  const $ = id => document.getElementById(id);
  const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
  const premiere = s => s.charAt(0).toUpperCase() + s.slice(1);

  const regler = () => document.querySelectorAll(".terr-heure time").forEach(t => {
    t.textContent = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: t.dataset.zone }).format(new Date()).replace(":", " h ");
  });
  regler(); setInterval(regler, 30000);

  const code = (new URLSearchParams(location.search).get("ile") || "").toUpperCase();
  const mienne = /^[A-Z]{2}$/.test(code) && document.querySelector(`.terr[data-ile="${code}"] .wa:not(.wa-ann)`);
  const direct = mienne || (/^(HT|JM|DO|EU|OM)$/.test(code) && document.querySelector('a[href*="0029Vb9gVVGBvvseCb3E5N1n"]'));
  if (direct) { setTimeout(() => location.assign(direct.href), 60); return; }

  $("date-jour").textContent = premiere(new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()));

  // ---------- météo ----------
  const meteo = async c => {
    const i = ILES[c] || ILES.MQ; $("meteo-titre").textContent = "Météo à " + i.ville;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${i.lat}&longitude=${i.lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=${encodeURIComponent(i.zone)}`);
      const d = await r.json(); if (!d.current) throw 0;
      if ($("meteo-titre").textContent !== "Météo à " + i.ville) return;   // une autre île a été choisie entre-temps
      $("meteo-temp").textContent = Math.round(d.current.temperature_2m) + "°";
      $("meteo-texte").textContent = `${premiere(CIEL(d.current.weather_code))}, vent ${Math.round(d.current.wind_speed_10m)} km/h.`;
    } catch {
      $("meteo-temp").textContent = ""; $("meteo-texte").textContent = "Le direct ne répond pas pour l’instant : voyez la vigilance Météo-France ci-dessous.";
    }
  };

  // ---------- infos ----------
  const VIEUX = 36 * 3600000, PREMIERES = 13;
  let infos = [], ile = "TOUT", rubrique = "", tout = false;
  const rubriqueDe = x => SPORT.test(x.titre) && /^(autre|culture|economie)$/.test(x.categorie) ? "sport" : CIEL_TITRE.test(x.titre) && /^(vigilance|route|autre)$/.test(x.categorie) ? "meteo"
    : ({ vigilance: "alerte", route: "alerte", coupure: "alerte", sante: "alerte", securite: "faits-divers", economie: "economie", culture: "culture" })[x.categorie] || "actu";
  const ranger = liste => { const vus = new Set(); return liste.filter(x => ILES[x?.ile] && /^https:\/\//.test(x.lien || "")).map(x => ({ ...x, titre: titreSur(x.titre, x.ile, x.categorie), le: new Date(x.le) }))
    .filter(x => x.titre && !isNaN(x.le) && !vus.has(x.titre.toLowerCase()) && vus.add(x.titre.toLowerCase())).map(x => ({ ...x, rubrique: rubriqueDe(x) })); };
  const quand = d => { const m = Math.max(0, Math.round((Date.now() - d) / 60000)); return m < 2 ? "à l’instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : m < 2880 ? "hier" : `il y a ${Math.floor(m / 1440)} jours`; };
  // tout l'outre-mer : une info par île à tour de rôle, sinon les grandes îles cachent les petites
  const tourDesIles = l => { const files = {}; l.forEach(x => (files[x.ile] ||= []).push(x)); const res = []; while (res.length < l.length) Object.values(files).map(f => f.shift()).filter(Boolean).sort((a, b) => b.le - a.le).forEach(x => res.push(x)); return res; };

  const carte = (x, une, photo) => {
    const a = el("article", "carte" + (une ? " une" : photo ? "" : " sans")); a.dataset.ile = x.ile; a.dataset.rubrique = x.rubrique;
    if (une || photo) { const f = el("figure", "carte-img"), i = el("img"); i.src = `img/${photo}.webp`; i.alt = ""; i.loading = "lazy"; i.width = 900; i.height = 560; f.append(i); a.append(f); }
    else { const p = el("div", "picto r-" + x.rubrique); p.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${PICTOS[PICTO[x.rubrique]] || ""}</svg>`; a.append(p); }
    const c = el("div", "carte-corps"), k = el("p", "kicker"), h = el("h3"), l = el("a", "", x.titre), s = el("p", "source", `${x.source}, ${quand(x.le)}`);
    k.append(el("span", "code", x.ile), ` ${TERRITOIRES[x.ile]}, ${RUBRIQUES[x.rubrique].toLowerCase()}`);
    l.href = x.lien; l.rel = "noopener nofollow"; l.target = "_blank"; l.dataset.mesure = "Info " + x.ile; h.append(l); c.append(k, h, s); a.append(c); return a;
  };
  const afficher = () => {
    document.querySelectorAll("#chips button").forEach(b => { const v = b.dataset.filtre === ile; b.classList.toggle("actif", v); b.setAttribute("aria-pressed", v); });
    document.querySelectorAll("[data-rubrique-choix]").forEach(b => { const v = b.dataset.rubriqueChoix === rubrique; b.classList.toggle("actif", v); b.setAttribute("aria-pressed", v); });
    const choix = infos.filter(x => (ile === "TOUT" || x.ile === ile) && (!rubrique || x.rubrique === rubrique)), l = ile === "TOUT" ? tourDesIles(choix) : choix;
    const visibles = tout ? l : l.slice(0, PREMIERES), prises = new Set();
    $("actus").replaceChildren(...visibles.map((x, n) => { const photo = ILES[x.ile].photos.find(p => !prises.has(p)); if (photo) prises.add(photo); return carte(x, n === 0, photo); }));
    $("plus").hidden = l.length <= visibles.length;
    $("vide").hidden = l.length > 0;
    $("vide").textContent = infos.length ? "Rien de publié pour ce choix ces trois derniers jours. La chaîne WhatsApp de l’île, plus bas, prévient dès qu’une info tombe."
      : "Les infos en direct ne répondent pas pour l’instant. La chaîne WhatsApp de votre île, plus bas, reçoit l’essentiel chaque jour.";
  };
  const retenir = () => {
    const l = tourDesIles(infos.filter(x => Date.now() - x.le < 24 * 3600000 && (x.urgence || ["alerte", "meteo"].includes(x.rubrique)))).slice(0, 6);
    $("ticker").hidden = l.length === 0; const b = $("retenir").firstElementChild;
    $("retenir").replaceChildren(b, ...l.map(x => { const a = el("a", "", `${x.ile} : ${x.titre}`); a.href = x.lien; a.rel = "noopener nofollow"; a.target = "_blank"; return a; }));
  };
  const lire = async () => {
    const cfg = window.KAZ_CONFIG || {};
    try {
      const r = await fetch(cfg.url + "/rest/v1/rpc/rs_actus_publiques", { method: "POST", headers: { apikey: cfg.cle, Authorization: "Bearer " + cfg.cle, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) });
      if (r.ok) { const l = await r.json(); if (Array.isArray(l)) return { le: new Date(), liste: l, direct: true }; }
    } catch { /* la base ne répond pas : édition de secours */ }
    try { const d = await (await fetch("actus.json")).json(), le = new Date(d.le); if (Date.now() - le < VIEUX) return { le, liste: d.liste }; } catch { /* rien : la page le dit */ }
    return null;   // jamais une vieille vigilance présentée comme celle du jour
  };
  const charger = async () => {
    const d = await lire(); if (!d && infos.length) return;   // coupure passagère : on garde ce qui est affiché
    infos = d ? ranger(d.liste) : [];
    $("maj").textContent = !d ? "" : (d.direct ? "En direct, mis à jour à " : "Édition du " + new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(d.le) + " à ")
      + new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(d.le).replace(":", " h ") + ". L’article complet est chez la source.";
    afficher(); retenir();
  };

  const allerAuxActus = () => $("actus-titre").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const choisirIle = c => { ile = c; tout = false; afficher(); meteo(c === "TOUT" ? "MQ" : c); try { history.replaceState(null, "", c === "TOUT" ? location.pathname : "#" + c); } catch { /* adresse inchangée */ } };
  document.querySelectorAll("#chips button").forEach(b => b.addEventListener("click", () => { choisirIle(b.dataset.filtre); if (scrollY > $("actus-titre").offsetTop) allerAuxActus(); }));
  document.querySelectorAll("[data-ile-choix]").forEach(b => b.addEventListener("click", () => { rubrique = ""; choisirIle(b.dataset.ileChoix); allerAuxActus(); }));
  document.querySelectorAll("[data-rubrique-choix]").forEach(b => b.addEventListener("click", () => { rubrique = rubrique === b.dataset.rubriqueChoix ? "" : b.dataset.rubriqueChoix; tout = false; afficher(); allerAuxActus(); }));
  $("plus").addEventListener("click", () => { tout = true; afficher(); });

  const depart = location.hash.slice(1).toUpperCase(); if (ILES[depart]) { ile = depart; document.querySelector(`#chips [data-filtre="${depart}"]`)?.scrollIntoView({ block: "nearest", inline: "center" }); }
  meteo(ile === "TOUT" ? "MQ" : ile); charger();
  let dernier = Date.now(); const rafraichir = () => { if (document.visibilityState === "visible" && Date.now() - dernier > 10 * 60000) { dernier = Date.now(); charger(); } };
  setInterval(rafraichir, 60000); document.addEventListener("visibilitychange", rafraichir);

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

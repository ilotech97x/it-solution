// Ultramour : écrans publics de la boutique (navigation et connexion : commun/base.js ; fenêtres et étapes : commun/composants.js).
// Aucun compte : le panier, les liens de suivi et les réglages restent sur l'appareil. Prix, port, remises et stocks viennent toujours de la base (source/nuit/nuit.sql).
// commun/mesure.js n'est volontairement PAS chargé : il envoie l'adresse des pages vues. Ici, un simple compteur sans identifiant (nuit_compter).
(function () {
  'use strict';
  const NOM = 'Ultramour', SORTIE = 'https://meteofrance.com/', CGV = '1';

  // ================================================================ mémoire de l'appareil
  // stockage refusé ou plein (navigation privée de certains téléphones) : la boutique marche quand même, avec une mémoire qui dure le temps de la page
  const coffre = (lieu, debut) => { const m = new Map(); return { lire: k => { if (m.has(k)) return m.get(k); try { return lieu().getItem(debut + k); } catch (e) { return null; } }, ecrire: (k, v) => { try { if (v === null) lieu().removeItem(debut + k); else lieu().setItem(debut + k, v); m.delete(k); } catch (e) { m.set(k, v); } } }; };
  const appareil = coffre(() => localStorage, 'n.'), onglet = coffre(() => sessionStorage, 'n.');
  const lire = (k, d = null) => { try { const v = appareil.lire(k); return v === null ? d : JSON.parse(v) ?? d; } catch (e) { return d; } };
  const ecrire = (k, v) => appareil.ecrire(k, v === null || v === undefined || v === '' ? null : JSON.stringify(v));
  const session = (k, v) => v === undefined ? onglet.lire(k) : onglet.ecrire(k, v);
  const panier = () => { const l = lire('panier', []); return (Array.isArray(l) ? l : []).filter(x => Number.isInteger(x.v) && x.q > 0).slice(0, 20); };
  const nbPanier = () => panier().reduce((s, l) => s + l.q, 0);
  const poserPanier = l => { ecrire('panier', l.length ? l.map(x => ({ v: x.v, q: x.q })) : null); nav(); };
  const commandes = () => { const l = lire('commandes', []); return (Array.isArray(l) ? l : []).filter(c => /^[0-9a-f]{64}$/.test(c.j)); };
  const retenir = (n, j) => ecrire('commandes', [{ n, j }, ...commandes().filter(c => c.j !== j)].slice(0, 20));
  // le lien secret d'une commande ne reste ni dans l'adresse ni dans l'historique : dès l'arrivée, il passe dans la mémoire de l'onglet
  const jeton = page => {
    const p = param(); if (p.j) { session('j', p.j); history.replaceState(history.state, '', page); pageEnCours = location.hash; }
    const j = p.j || session('j') || ''; return /^[0-9a-f]{64}$/.test(j) ? j : '';
  };

  // ================================================================ base
  const lecture = (f, a) => q(sb.rpc(f, a)), envoi = (f, a) => qBrut(sb.rpc(f, a));
  const infos = () => memo('accueil', () => q(sb.rpc('nuit_accueil', { majeur: true })), 300000);
  const liste = f => memo('liste' + JSON.stringify(f), () => q(sb.rpc('nuit_liste', { f })), 15000), article = r => memo('fiche' + r, () => q(sb.rpc('nuit_fiche', { r, majeur: true })), 15000);
  const filtreDe = (code, p = {}) => ({ majeur: true, famille: code, q: p.q || '', taille: p.taille || '', local: p.local === '1', tri: p.tri || 'choix', page: 1 });
  const compter = (quoi, chaqueFois = false) => { if (!chaqueFois && session('c.' + quoi)) return; session('c.' + quoi, '1'); if (PRET) sb.rpc('nuit_compter', { quoi_c: quoi, provenance_c: session('src') || '' }).then(() => {}, () => {}); };

  // ================================================================ petits morceaux d'écran
  const VOLETS = '<i class="volet g"></i><i class="volet d"></i>';
  const trait = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const I = {
    accueil: trait('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>'), rayons: trait('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'),
    panier: trait('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>'), aide: trait('<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.8M12 16.6v.1"/>'),
    retour: trait('<path d="M15 18l-6-6 6-6"/>'), colis: trait('<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'), carte: trait('<path d="M3 6h18v12H3zM3 10h18M7 15h3"/>'),
    tel: trait('<path d="M8 3h8v18H8zM11 18h2"/>'), message: trait('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'), partage: trait('<path d="M12 15V4M8.5 7 12 3.5 15.5 7M6 11v9h12v-9"/>'), croix: trait('<path d="M6 6l12 12M18 6L6 18"/>')
  };
  const prix = n => eur(n).replace(/\s€$/, '\u00a0€');   // jamais « 60 » en fin de ligne et « € » à la ligne suivante
  const s = (n, mot, pluriel) => `${Number(n).toLocaleString('fr-FR')} ${n > 1 ? pluriel || mot + 's' : mot}`;
  const jour = d => fmt(d, { day: 'numeric', month: 'long' }, 'America/Martinique');
  const version = l => [l.couleur, l.taille].filter(Boolean).join(', '), nomLigne = l => `${l.titre}${version(l) ? ` (${version(l)})` : ''}\u00a0×\u00a0${l.qte}`;
  const enumerer = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] || '';
  const deposer = (nom, lignes) => { const u = URL.createObjectURL(new Blob(['\ufeff' + lignes.join('\r\n')], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  // lecteur d'écran et clavier : une nouvelle page annonce son titre ; la même page redessinée (filtre, panier) rend la main au même champ
  let pageLue = null, champTenu = '';
  const annoncer = f => async (...a) => {
    if (!/^#\/(rayon|a)\//.test(location.hash)) delete document.body.dataset.piece;
    await f(...a); const h = location.hash.split('?')[0], t = document.querySelector('#app h1');
    if (h === pageLue) { if (champTenu) document.getElementById(champTenu)?.focus({ preventScroll: true }); } else if (pageLue !== null && t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    pageLue = h; champTenu = '';
  };
  const image = (u, dessinCode, premier) => `<img src="${esc(photo(u))}" alt="" data-dessin="${esc(dessinCode)}" ${premier ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
  const cadre = (a, u = a.photo, premier = false) => `<span class="cadre">${u ? image(u, a.dessin, premier) + VOLETS : dessin(a.dessin)}</span>`;
  // les volets d'un article s'ouvrent la première fois qu'il arrive à l'écran, puis restent ouverts (retour en arrière compris)
  const vues = new Set(), ANIME = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guetteur = ANIME ? new IntersectionObserver(l => l.filter(e => e.isIntersecting).forEach((e, i) => { guetteur.unobserve(e.target); vues.add(e.target.dataset.ref); const x = e.target, im = x.querySelector('img'), ouvre = () => setTimeout(() => x.classList.remove('ferme'), 90 + i * 70);
    if (!im || im.complete) return ouvre(); const b = setTimeout(ouvre, 2500); ['load', 'error'].forEach(n => im.addEventListener(n, () => { clearTimeout(b); ouvre(); }, { once: true })); }), { rootMargin: '0px 0px -6% 0px' }) : null;
  const ouvrirVolets = () => { if (guetteur) document.querySelectorAll('.art.ferme').forEach(x => guetteur.observe(x)); };
  // « Boxer Ares - Anaïs for Men » : la marque passe sur sa propre ligne, le nom n'est plus coupé
  const nomNet = a => { const m = /^(.{4,}?)\s+[-–]\s+([^–]{2,40})$/.exec(a.titre), n = x => String(x || '').toLowerCase().replace(/[^a-zà-ÿ0-9]/g, '').replace(/(.)\1/g, '$1'); return m && a.marque && (n(m[2]).startsWith(n(a.marque)) || n(a.marque).startsWith(n(m[2]))) ? m[1] : a.titre; };
  // chaque rayon est une pièce de la maison : sa couleur, son papier peint
  const PIECES = ['lingerie', 'homme', 'massage', 'protection', 'jeux', 'soin'];
  const pieceDe = (code, fam) => { const f = fam.find(x => x.code === code), c = f && (f.parent || f.code); return PIECES.includes(c) ? c : ''; };
  const entrerDans = c => { if (c) document.body.dataset.piece = c; else delete document.body.dataset.piece; };
  const carte = a => `<a class="art${a.dispo ? '' : ' epuise'}${ANIME && a.photo && !vues.has(a.ref) ? ' ferme' : ''}" data-ref="${esc(a.ref)}" href="#/a/${encodeURIComponent(a.ref)}">${cadre(a)}${a.marque ? `<small class="art-m">${esc(a.marque)}</small>` : ''}<span class="art-t">${esc(nomNet(a))}</span>
    <span class="art-p"><b>${prix(a.prix)}</b>${a.local ? '<em>Déjà en Martinique</em>' : a.dispo ? '' : '<em>Épuisé</em>'}</span></a>`;
  const fenetre = (f, i) => `<a class="fen${f.n ? '' : ' fermee'}" data-code="${esc(f.code)}" style="--i:${i}" href="#/rayon/${esc(f.code)}"><span class="baie" aria-hidden="true"><i class="rideau"></i>${dessin(f.dessin)}${VOLETS}</span><b>${esc(f.nom)}</b><small>${f.n ? s(f.n, 'article') : 'Bientôt'}</small></a>`;
  const chercher = v => `<form class="recherche" data-chercher role="search"><input class="champ" type="search" name="q" value="${esc(v)}" placeholder="Nuisette, huile, bougie…" aria-label="Chercher un article" maxlength="60" enterkeyhint="search"><button class="btn">Chercher</button></form>`;
  const ligneMenu = (href, titre, texte) => `<li><a href="${href}"><b>${titre}</b><small>${texte}</small></a></li>`;
  const vide = (titre, texte, href, bouton) => `<div class="wrap tete"><div class="vide-etat"><h1>${titre}</h1><p class="muted">${texte}</p>${href ? `<a class="btn btn-p" href="${href}">${bouton}</a>` : ''}</div></div>`;
  const ORDRE = ['XXS', 'XS', 'XS/S', 'S', 'S/M', 'M', 'M/L', 'L', 'L/XL', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL', '6XL'];
  const parTaille = (a, b) => { const x = ORDRE.indexOf(a.toUpperCase()), y = ORDRE.indexOf(b.toUpperCase()); return x >= 0 && y >= 0 ? x - y : x >= 0 ? -1 : y >= 0 ? 1 : a.localeCompare(b, 'fr', { numeric: true }); };

  // ================================================================ accueil : la façade
  let facadeVue = false;   // les fenêtres s'ouvrent une à une à la première visite, pas à chaque retour
  async function accueil() {
    const d = await infos(); compter('visite');
    const parents = d.familles.filter(f => !f.parent), plein = parents.some(f => f.n);
    vue(`<section class="facade${facadeVue ? '' : ' s-ouvre'}"><span class="ciel" aria-hidden="true"><i class="lune"></i></span><div class="wrap facade-g"><div class="facade-t"><h1>Fermez les persiennes.</h1>
        <p>Lingerie, huiles de massage, protection et jeux à deux. Sans compte, et sans nom de boutique sur le colis.</p>${plein ? chercher('') : ''}
        ${plein && d.ouvert ? '' : `<div class="annonce"><p>${plein ? 'La boutique ouvre bientôt : vous pouvez déjà regarder et préparer votre panier.' : 'Les rayons se remplissent. Revenez bientôt.'}</p></div>`}</div>
        <div class="case"><span class="toit" aria-hidden="true"></span><span class="dentelle" aria-hidden="true"></span><span class="guirlande" aria-hidden="true"></span><nav class="fenetres" aria-label="Rayons">${parents.map(fenetre).join('')}</nav></div></div>${dessin.jardin}</section>
      ${d.locaux.length ? `<section class="wrap section"><div class="titre-s"><h2>Déjà en Martinique</h2><a href="#/rayon/tout?local=1">Tout voir</a></div><div class="rang">${d.locaux.map(carte).join('')}</div></section>` : ''}
      ${parents.filter(f => f.n).map(f => `<section class="piece rail" data-piece="${pieceDe(f.code, d.familles)}" data-rail="${esc(f.code)}"><div class="wrap piece-g"><div class="piece-t"><span class="baie" aria-hidden="true"><i class="rideau"></i>${dessin(f.dessin)}</span><h2>${esc(f.nom)}</h2><a class="btn" href="#/rayon/${esc(f.code)}">${f.n > 1 ? `Voir les ${f.n} articles` : 'Voir l’article'}</a></div><div class="rang" aria-busy="true">${'<i class="sq"></i>'.repeat(4)}</div></div></section>`).join('')}
      ${plein ? `<div class="wrap">${blocInstallation()}</div>` : ''}
      <section class="wrap section"><h2>Ce que les autres verront</h2><ul class="promesses">
        <li>${I.colis}<div><h3>Sur le colis</h3><p>Aucun nom de boutique. Vers les outre-mer, la poste impose une déclaration du contenu : le colis groupé et la remise en main propre l’évitent. <a href="#/livraison">Livraison et colis</a></p></div></li>
        ${d.libelle_bancaire ? `<li>${I.carte}<div><h3>Sur le relevé bancaire</h3><p>« ${esc(d.libelle_bancaire)} », rien d’autre.</p></div></li>` : ''}
        <li>${I.message}<div><h3>Dans nos messages</h3><p>Un numéro de commande, jamais le nom d’un article.</p></div></li>
        <li>${I.tel}<div><h3>Sur votre écran</h3><p>Le mode discret ferme les volets sur les photos. « Quitter vite » affiche la météo. <a href="#/aide">Effacer mes traces</a></p></div></li></ul></section>`);
    brancherCommun(); facadeVue = true;
    // un rayon ne se charge qu'en approchant de l'écran ; s'il ne répond pas, il s'efface et les fenêtres restent
    const remplir = async x => { try { const r = await liste(filtreDe(x.dataset.rail)); if (!x.isConnected) return; const g = x.querySelector('.rang'); g.innerHTML = r.articles.slice(0, 8).map(carte).join(''); g.removeAttribute('aria-busy'); ouvrirVolets(); } catch (e) { x.remove(); } };
    const rails = [...document.querySelectorAll('[data-rail]')];
    if (!('IntersectionObserver' in window)) return rails.forEach(remplir);
    const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); remplir(e.target); } }), { rootMargin: '500px 0px' }); rails.forEach(x => o.observe(x));
  }

  // ================================================================ rayons
  async function rayon(code = 'tout') {
    const p = param(), d = await infos(), f = d.familles.find(x => x.code === code), parent = f && (f.parent ? d.familles.find(x => x.code === f.parent) : f);
    if (code !== 'tout' && !f) return vue(vide('Ce rayon n’existe pas', 'Il a peut-être changé de nom.', '#/rayon/tout', 'Voir tous les rayons'));
    const filtre = filtreDe(f ? code : '', p);
    const r = await liste({ ...filtre });
    const adresse = (c, plus = {}) => { const o = new URLSearchParams(), g = { q: filtre.q, taille: filtre.taille, local: filtre.local ? '1' : '', tri: filtre.tri === 'choix' ? '' : filtre.tri, ...plus }; Object.entries(g).forEach(([k, v]) => v && o.set(k, v)); return `#/rayon/${c}${o.size ? '?' + o : ''}`; };
    const puce = (c, nom, ici, d) => `<a href="${adresse(c, { taille: '' })}" ${ici ? 'aria-current="true"' : ''}>${d ? dessin(d) : ''}${esc(nom)}</a>`;
    const enfants = parent ? d.familles.filter(x => x.parent === parent.code && x.n) : [], tailles = r.tailles.map(t => t.t).sort(parTaille);
    entrerDans(pieceDe(f ? code : '', d.familles));
    const n = r.total, titre = f ? f.nom : filtre.q ? 'Recherche' : 'Tous les rayons';
    vue(`<div class="wrap tete"><div class="tete-r">${parent ? `<span class="baie" aria-hidden="true"><i class="rideau"></i>${dessin(f.dessin || parent.dessin)}${VOLETS}</span>` : ''}<div><h1>${esc(titre)}</h1><p class="compte-r" role="status">${n ? s(n, 'article') : ''}${filtre.q ? ` pour « ${esc(filtre.q)} »` : ''}</p></div></div>${f ? '' : chercher(filtre.q)}
      <nav class="puces" aria-label="Rayons">${puce('tout', 'Tout', !f)}${d.familles.filter(x => !x.parent && x.n).map(x => puce(x.code, x.nom, parent && parent.code === x.code, x.dessin)).join('')}</nav>
      ${enfants.length > 1 ? `<nav class="puces" aria-label="${esc(parent.nom)}">${puce(parent.code, 'Tout le rayon', f === parent)}${enfants.map(x => puce(x.code, x.nom, x === f)).join('')}</nav>` : ''}
      <form class="filtres" id="filtres">${tailles.length > 1 || filtre.taille ? `<label class="cache-visuel" for="fTaille">Taille</label><select class="champ" id="fTaille" name="taille"><option value="">Toutes les tailles</option>${[...new Set([...tailles, ...(filtre.taille ? [filtre.taille] : [])])].map(t => `<option ${t === filtre.taille ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
        <label class="cache-visuel" for="fTri">Trier</label><select class="champ" id="fTri" name="tri">${[['choix', 'Notre choix'], ['nouveau', 'Les plus récents'], ['prix', 'Prix croissant'], ['prix-desc', 'Prix décroissant']].map(([v, t]) => `<option value="${v}" ${v === filtre.tri ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${d.locaux.length || filtre.local ? `<label class="bascule"><input type="checkbox" name="local" ${filtre.local ? 'checked' : ''}> Déjà en Martinique</label>` : ''}</form>
      ${n ? `<div class="vitrine" id="vitrine">${r.articles.map(carte).join('')}</div><p class="actions" style="justify-content:center;margin:28px 0 0"><button class="btn" type="button" id="suite" ${r.suite ? '' : 'hidden'}>Voir plus d’articles</button></p>`
        : `<div class="vide-etat"><h2>Rien ici pour le moment</h2><p class="muted">${filtre.q || filtre.taille || filtre.local ? 'Essayez un autre mot, ou enlevez un filtre.' : 'Ce rayon se remplit bientôt.'}</p><a class="btn" href="#/rayon/tout">Voir tous les rayons</a></div>`}</div>`);
    brancherCommun();
    $('#filtres').onchange = e => { const g = new FormData(e.currentTarget); location.replace(adresse(code, { taille: g.get('taille') || '', tri: g.get('tri') === 'choix' ? '' : g.get('tri'), local: g.get('local') ? '1' : '' })); };
    if (n) $('#suite').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try { filtre.page += 1; const x = await lecture('nuit_liste', { f: filtre }); $('#vitrine').insertAdjacentHTML('beforeend', x.articles.map(carte).join('')); ouvrirVolets(); b.hidden = !x.suite; }
      catch (err) { filtre.page -= 1; toast(erreur(err), true); } finally { b.disabled = false; }
    };
  }

  // ================================================================ fiche d'un article
  const NATURE = {
    latex: ['En latex', 'Utilisez un gel à base d’eau ou de silicone. Une huile, même naturelle, abîme le latex. Vérifiez la date et le marquage CE sur l’emballage.'],
    'sans-latex': ['Sans latex', 'Convient en cas d’allergie au latex. Vérifiez la date et le marquage CE sur l’emballage, et suivez la notice.'],
    eau: ['À base d’eau', 'Compatible avec les préservatifs. Se rince à l’eau.'], silicone: ['À base de silicone', 'Compatible avec les préservatifs en latex. Se rince avec de l’eau et du savon.'],
    huile: ['À base d’huile', 'Pour la peau seulement. Ne l’utilisez pas avec un préservatif en latex : l’huile l’abîme.']
  };
  // description du fournisseur : lignes vides retirées, tirets en vraie liste
  const texteLong = t => { let h = '', dans = false; String(t).replace(/([^\s-])- (?=[A-ZÀ-Ý])/g, '$1\n- ').split(/\r?\n/).map(x => x.trim()).filter(Boolean).forEach(x => { const p = /^[-•*]\s*/.test(x); if (p !== dans) { h += p ? '<ul>' : '</ul>'; dans = p; } const y = esc(x.replace(/^[-•*]\s*/, '')); h += p ? `<li>${y}</li>` : /:$/.test(x) && x.length < 40 ? `<p><b>${y}</b></p>` : `<p>${y}</p>`; }); return h + (dans ? '</ul>' : ''); };
  // photo absente chez le fournisseur : elle sort de la galerie et des vignettes
  const retirerPhoto = k => { const g = $('#galerie'), p = g.querySelector('.piste'), m = g.querySelector('.vignettes'); if (p.children.length < 2 || !p.children[k]) return false; p.children[k].remove(); if (m) { m.children[k].remove(); [...m.children].forEach((b, i) => { b.dataset.voir = i; b.setAttribute('aria-label', `Photo ${i + 1}`); }); if (m.children.length < 2) { m.remove(); g.querySelector('.compte-p')?.remove(); } } p.onscroll?.(); return true; };
  let touche = null;
  async function fiche(ref) {
    const attendu = article(decodeURIComponent(ref || '')), tot = touche && touche.ref === decodeURIComponent(ref || '') ? touche : null;
    // réseau lent : la photo, le nom et le prix déjà affichés dans le rayon tiennent la place, l'écran ne reste jamais vide
    if (tot && !await Promise.race([attendu.then(() => 1, () => 1), new Promise(r => setTimeout(r, 90))])) vue(`<div class="wrap fiche"><div class="galerie"><div class="piste">${tot.cadre}</div></div><div aria-busy="true"><h1>${esc(tot.titre)}</h1><p class="prix-f">${esc(tot.prix)}</p><i class="sq sq-l"></i><i class="sq sq-l court"></i></div></div>`);
    const [a, d] = await Promise.all([article(decodeURIComponent(ref || '')), infos()]);
    if (!a) return vue(vide('Cet article n’est plus en vente', 'Il a été retiré de la boutique.', '#/rayon/tout', 'Voir tous les rayons'));
    compter('fiche', true); entrerDans(pieceDe(a.famille, d.familles));
    const v = a.variantes, couleurs = [...new Set(v.map(x => x.couleur).filter(Boolean))], tailles = [...new Set(v.map(x => x.taille).filter(Boolean))].sort(parTaille), photos = a.photos.length ? a.photos : [null];
    const pris = { couleur: couleurs.length === 1 ? couleurs[0] : '', taille: tailles.length === 1 ? tailles[0] : '' };
    const choisi = () => v.length === 1 ? v[0] : v.find(x => (!couleurs.length || x.couleur === pris.couleur) && (!tailles.length || x.taille === pris.taille)) || null;
    const possible = (quoi, val) => v.some(x => x.max > 0 && x[quoi] === val && (quoi === 'taille' ? !pris.couleur || x.couleur === pris.couleur : !pris.taille || x.taille === pris.taille));
    const groupe = (quoi, titre, l) => l.length < 2 ? '' : `<fieldset class="choix"><legend>${titre}</legend><div class="choix-r">${l.map(x => `<label><input type="radio" name="${quoi}" value="${esc(x)}" ${pris[quoi] === x ? 'checked' : ''} ${v.some(y => y.max > 0 && y[quoi] === x) ? '' : 'disabled'}><span>${esc(x)}</span></label>`).join('')}</div></fieldset>`;
    const nat = NATURE[a.nature], modes = d.zones.flatMap(z => z.modes.map(m => ({ ...m, zone: z.zone })));
    vue(`<div class="wrap fiche"><div class="galerie" id="galerie"><div class="piste" tabindex="0" aria-label="Photos">${photos.map((u, i) => cadre(a, u, i === 0)).join('')}</div>${a.photos.length ? '<button class="btn btn-p lever" type="button">Ouvrir les volets</button>' : ''}
        ${photos.length > 1 ? `<span class="compte-p" aria-hidden="true">1 / ${photos.length}</span><div class="vignettes">${photos.map((u, i) => `<button type="button" data-voir="${i}" aria-label="Photo ${i + 1}" ${i ? '' : 'aria-current="true"'}><img src="${esc(photo(u))}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')}</div>` : ''}</div>
      <div>${a.marque ? `<p class="art-m">${esc(a.marque)}</p>` : ''}<h1>${esc(nomNet(a))}</h1><p class="prix-f">${prix(a.prix)}</p>
        <form id="options">${groupe('couleur', 'Couleur', couleurs)}${groupe('taille', 'Taille', tailles)}</form><p class="dispo" id="dispo" role="status"></p>
        <div class="achat"><button class="btn btn-p btn-g" type="button" id="ajouter">Ajouter au panier</button></div>
        <div class="details">${a.description ? `<details open><summary>Description</summary><div class="texte-long">${texteLong(a.description)}</div></details>` : ''}
          ${a.matiere ? `<details><summary>Matière</summary><div><p>${esc(a.matiere)}</p></div></details>` : ''}
          ${nat ? `<details open><summary>${nat[0]}</summary><div><p>${nat[1]} <a href="#/conseils/${a.nature === 'huile' ? 'massage' : 'latex'}">Lire le conseil</a></p></div></details>` : ''}
          ${tailles.length > 1 ? '<details><summary>Choisir sa taille</summary><div><p>Chaque marque taille à sa façon. Prenez vos mesures en deux minutes avec un mètre ruban. <a href="#/conseils/tailles">Comment faire</a></p></div></details>' : ''}
          <details><summary>Livraison et retour</summary><div><p>${modes.length ? `Livraison dès ${prix(Math.min(...modes.map(m => m.des)))}. ` : ''}Vous avez 14 jours après la réception pour changer d’avis.${a.hygiene ? ' Par hygiène, cet article n’est pas repris si son emballage ou son étiquette a été retiré.' : ''} <a href="#/livraison">Délais et prix</a></p></div></details></div></div></div>
      ${a.voisins.length ? `<section class="wrap section"><h2>Dans le même rayon</h2><div class="vitrine">${a.voisins.map(carte).join('')}</div></section>` : ''}`);
    brancherCommun();
    const maj = () => {
      const x = choisi(), manque = !x && (couleurs.length > 1 && !pris.couleur ? 'une couleur' : 'une taille'), t = $('#dispo'), b = $('#ajouter'), dans = x && panier().find(l => l.v === x.v);
      const fini = !v.some(y => y.max > 0);
      document.querySelectorAll('#options input').forEach(i => { i.closest('label').style.opacity = i.disabled || possible(i.name, i.value) ? '' : '.55'; });
      t.className = 'dispo' + (fini || (x && !x.max) ? ' non' : x && x.local ? ' ici' : '');
      t.textContent = fini ? 'Épuisé pour le moment.' : !x ? `Choisissez ${manque}.` : !x.max ? 'Cette version est épuisée.' : x.local ? 'Déjà en Martinique : chez vous en quelques jours.' : x.max < 4 ? `Plus que ${x.max} en stock.` : 'En stock.';
      b.textContent = dans ? `Voir le panier (${dans.q} dedans)` : `Ajouter au panier, ${prix(a.prix)}`; b.dataset.dedans = dans ? '1' : ''; b.disabled = fini || (x && !x.max);
    };
    maj();
    $('#options').onchange = e => { pris[e.target.name] = e.target.value; maj(); };
    $('#options').onsubmit = e => e.preventDefault();
    $('#ajouter').onclick = e => {
      if (e.currentTarget.dataset.dedans) return aller('#/panier');
      const x = choisi(); if (!x) { $('#options').scrollIntoView({ block: 'center', behavior: 'smooth' }); return toast($('#dispo').textContent, true); }
      const l = panier(); if (l.length >= 20) return toast('Votre panier contient déjà 20 articles différents.', true);
      poserPanier([...l, { v: x.v, q: 1 }]); maj(); try { navigator.vibrate?.(12); } catch (y) { /* vibreur absent */ }
      UI.feuille(`<p>${esc(a.titre)}${[x.couleur, x.taille].filter(Boolean).length ? `, ${esc([x.couleur, x.taille].filter(Boolean).join(', '))}` : ''}</p><div class="actions"><a class="btn btn-p" href="#/panier" data-ui-action="fermer">Voir le panier</a><button class="btn" type="button" data-ui-action="fermer">Continuer</button></div>`, { titre: 'Ajouté au panier' });
    };
    const piste = document.querySelector('.piste');
    // photo en hauteur : elle remplit le cadre ; objet sur fond blanc : on le voit en entier
    piste.querySelectorAll('img').forEach(im => { const juger = () => im.closest('.cadre')?.classList.toggle('haute', im.naturalHeight > im.naturalWidth * 1.2); if (im.complete && im.naturalWidth) juger(); else im.addEventListener('load', juger, { once: true }); });
    $('#galerie').onclick = e => {
      if (e.target.closest('.lever')) { e.currentTarget.classList.add('vue'); e.currentTarget.querySelectorAll('.cadre').forEach(c => c.classList.add('levee')); return; }
      const b = e.target.closest('[data-voir]'); if (b) piste.scrollTo({ left: piste.clientWidth * Number(b.dataset.voir), behavior: 'smooth' });
    };
    piste.onscroll = () => { const i = Math.round(piste.scrollLeft / piste.clientWidth); document.querySelectorAll('[data-voir]').forEach(b => { if (Number(b.dataset.voir) === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); const c = document.querySelector('.compte-p'); if (c) c.textContent = `${i + 1} / ${piste.children.length}`; };
  }

  // ================================================================ panier et commande sur une seule page
  async function pagePanier() {
    if (!panier().length) return vue(vide('Votre panier est vide', 'Les articles que vous choisissez restent sur ce téléphone.', '#/rayon/tout', 'Voir les rayons'));
    const d = await infos(); compter('panier');
    const zones = d.zones.map(z => z.zone), etat = { zone: zones.includes(lire('zone')) ? lire('zone') : zones.includes('Martinique') ? 'Martinique' : zones[0], mode: lire('mode'), code: lire('code') || '' }, garde = lire('adresse') || {};
    let r = null, tour = 0;
    const champ = (nom, titre, o = {}) => `<label>${titre}<input name="${nom}" value="${esc(garde[nom] || '')}" ${o.type ? `type="${o.type}"` : ''} ${o.clavier ? `inputmode="${o.clavier}"` : ''} autocomplete="${o.auto}" maxlength="${o.max}" ${o.libre ? '' : 'required'} ${o.motif ? `pattern="${o.motif}"` : ''}>${o.aide ? `<span class="aide">${o.aide}</span>` : ''}</label>`;
    vue(`<div class="wrap tete"><h1>Panier</h1><div class="caisse">
      <section class="bloc"><ul class="lignes" id="pLignes" aria-busy="true"></ul><div id="pAlertes"></div></section>
      <section class="bloc"><h2>Livraison</h2><div class="f"><label>Où livrer<select id="pZone">${zones.map(z => `<option ${z === etat.zone ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select></label></div><div class="modes" id="pModes" style="margin-top:14px"></div></section>
      <form class="bloc f" id="fCom"><h2 style="margin:0">Vos coordonnées</h2>
        ${champ('email', 'E-mail', { type: 'email', auto: 'email', max: 180, aide: 'Pour le lien de paiement et le suivi. Aucune publicité.' })}${champ('nom', 'Nom sur le colis', { auto: 'name', max: 80 })}${champ('adresse', 'Adresse', { auto: 'address-line1', max: 200 })}${champ('complement', 'Bâtiment, étage, repère (facultatif)', { auto: 'address-line2', max: 120, libre: true })}
        <div class="ligne2">${champ('cp', 'Code postal', { auto: 'postal-code', clavier: 'numeric', max: 5, motif: '[0-9]{5}' })}${champ('ville', 'Ville', { auto: 'address-level2', max: 80 })}</div>${champ('tel', 'Téléphone (facultatif)', { type: 'tel', auto: 'tel', max: 20, libre: true, aide: 'Utile pour la remise en main propre.' })}
        <label class="coche"><input type="checkbox" name="garder" ${garde.email ? 'checked' : ''}><span>Garder ces coordonnées sur ce téléphone</span></label>
        <label class="coche"><input type="checkbox" name="cgv" required><span>J’ai 18 ans ou plus et j’accepte les <a href="cgv.html" target="_blank" rel="noopener">conditions de vente</a>.</span></label>
        <label class="coche"><input type="checkbox" name="consentement" required><span>J’accepte que ma commande soit enregistrée. Elle peut révéler ma vie intime : elle est <a href="confidentialite.html" target="_blank" rel="noopener">protégée, puis effacée</a>.</span></label></form>
      <aside class="recap bloc" aria-live="polite"><h2>Total</h2><form class="recherche" id="fCode" style="margin-bottom:14px"><input class="champ" name="code" value="${esc(etat.code)}" placeholder="Code de remise" aria-label="Code de remise" maxlength="16" autocapitalize="characters"><button class="btn">Appliquer</button></form><div id="pTotal"></div>
        <button class="btn btn-p btn-g btn-plein" form="fCom" id="commander" style="margin-top:16px" disabled>Commander avec obligation de paiement</button><p class="muted petit" id="pNote" style="margin:12px 0 0"></p></aside></div></div>`);
    const nomOpt = version;
    const enPlace = f => {
      const x = document.activeElement, z = x && x.closest('#pLignes, #pModes'), v = z && x.dataset.v, nom = z && x.getAttribute('aria-label'); f(); if (!z) return;
      const l = v ? [...z.querySelectorAll(`[data-v="${v}"]`)].filter(b => !b.disabled) : [], b = v ? l.find(y => y.getAttribute('aria-label') === nom) || l[0] || z.querySelector('button:not(:disabled)') : z.querySelector('input:checked');
      if (b) b.focus({ preventScroll: true });
    };
    const peindre = () => enPlace(dessinerPanier);
    function dessinerPanier() {
      $('#pLignes').removeAttribute('aria-busy');
      $('#pLignes').innerHTML = r.lignes.map(l => `<li>${cadre(l)}<a class="nom" href="#/a/${encodeURIComponent(l.ref)}">${esc(l.titre)}${nomOpt(l) ? `<small>${esc(nomOpt(l))}</small>` : ''}</a><span class="prix">${prix(l.total)}</span>
        <div class="bas-l"><span class="qte"><button type="button" data-q="${l.q - 1}" data-v="${l.v}" aria-label="Enlever un exemplaire" ${l.q > 1 ? '' : 'disabled'}>−</button><output>${l.q}</output><button type="button" data-q="${l.q + 1}" data-v="${l.v}" aria-label="Ajouter un exemplaire" ${l.q < l.max ? '' : 'disabled'}>+</button></span><button class="lien" type="button" data-q="0" data-v="${l.v}">Retirer</button></div></li>`).join('');
      $('#pAlertes').innerHTML = r.alertes.map(t => `<div class="annonce" role="alert"><p>${esc(t)}</p></div>`).join('');
      const m0 = r.modes.find(m => m.code === r.mode);
      $('#pModes').innerHTML = r.modes.map(m => `<label><input type="radio" name="mode" value="${esc(m.code)}" ${m.code === r.mode ? 'checked' : ''} ${m.possible ? '' : 'disabled'}><span><b>${esc(m.nom)}</b><small>${esc(m.delai)}. ${esc(m.possible ? m.explication : m.source === 'local' ? 'Un article de votre panier n’est pas encore sur l’île.' : 'Impossible pour ces articles.')}${m.possible && m.franco && m.prix > 0 ? ` Offerte dès ${prix(m.franco)} d’articles.` : ''}</small></span><b>${m.possible ? m.prix > 0 ? prix(m.prix) : 'Offerte' : ''}</b></label>`).join('') || '<p class="muted">Aucune livraison vers cette zone pour le moment.</p>';
      $('#pTotal').innerHTML = `<dl class="totaux"><dt>${s(r.lignes.reduce((n, l) => n + l.q, 0), 'article')}</dt><dd>${prix(r.articles)}</dd>${r.remise > 0 ? `<dt>Code ${esc(r.code.code)}</dt><dd>− ${prix(r.remise)}</dd>` : ''}<dt>Livraison</dt><dd>${m0 ? m0.prix > 0 ? prix(m0.prix) : 'Offerte' : 'À choisir'}</dd><dt class="fin">À payer</dt><dd class="fin">${prix(r.total)}</dd></dl>${r.code && !r.code.ok ? `<p class="erreur-c" role="alert">${esc(r.code.message)}</p>` : ''}`;
      const b = $('#commander'); b.disabled = !r.ouvert || !m0 || b.hasAttribute('aria-busy');
      $('#pNote').textContent = !r.ouvert ? 'La boutique n’est pas encore ouverte. Votre panier reste ici.' : !m0 ? 'Choisissez une livraison possible pour ces articles.' : 'Vous recevez ensuite un lien de paiement sécurisé. TVA non applicable, article 293 B du CGI.';
    }
    async function maj() {
      const t = ++tour, avant = panier(); if (!avant.length) return rendre();
      try {
        const x = await lecture('nuit_panier', { d: { majeur: true, lignes: avant, zone: etat.zone, mode: etat.mode, code: etat.code } }); if (t !== tour) return;
        // ce qui n'est plus vendu disparaît, ce qui manque est ramené au stock : on le dit, puis on recalcule
        const apres = avant.map(l => { const y = x.lignes.find(z => z.v === l.v); return y ? { v: l.v, q: Math.min(l.q, y.max) } : null; }).filter(l => l && l.q > 0);
        if (apres.length !== avant.length || apres.some((l, i) => l.q !== avant.find(y => y.v === l.v).q)) { poserPanier(apres); toast(apres.length !== avant.length ? 'Un article n’est plus en vente : il a été retiré du panier.' : 'Il n’en reste pas autant : la quantité a été ajustée.', true); return maj(); }
        r = x; etat.mode = x.mode; peindre();
      } catch (e) { if (t === tour) toast(erreur(e), true); }
    }
    $('#pLignes').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const n = Number(b.dataset.q), v = Number(b.dataset.v); poserPanier(panier().map(l => l.v === v ? { v, q: n } : l).filter(l => l.q > 0)); maj(); };
    $('#pZone').onchange = e => { etat.zone = e.target.value; etat.mode = null; ecrire('zone', etat.zone); ecrire('mode', null); maj(); };
    $('#pModes').onchange = e => { etat.mode = e.target.value; ecrire('mode', etat.mode); maj(); };
    $('#fCode').onsubmit = e => { e.preventDefault(); etat.code = e.target.code.value.trim().toUpperCase(); ecrire('code', etat.code); maj(); };
    $('#fCom').addEventListener('focusin', () => compter('caisse'), { once: true });
    $('#fCom').onsubmit = async e => {
      e.preventDefault(); const f = e.target, c = Object.fromEntries(new FormData(f)), b = $('#commander'); if (b.disabled || !r) return;
      b.disabled = true; b.setAttribute('aria-busy', 'true');
      const co = { email: c.email, nom: c.nom, adresse: c.adresse, complement: c.complement, cp: c.cp, ville: c.ville, tel: c.tel };
      try {
        const x = await envoi('nuit_commander', { d: { ...co, lignes: panier(), zone: etat.zone, mode: r.mode, code: etat.code || null, total: r.total, majeur: true, consentement: !!(c.consentement && c.cgv), cgv: Number(CGV), provenance: session('src') || null } });
        retenir(x.numero, x.jeton); ecrire('adresse', c.garder ? co : null); ecrire('code', null); poserPanier([]); oublier('');
        session('j', x.jeton); session('merci', '1'); location.replace('#/commande');
      } catch (err) { b.disabled = false; toast(erreur(err), true); maj(); } finally { b.removeAttribute('aria-busy'); }
    };
    await maj();
  }

  // ================================================================ suivi d'une commande (lien secret : le jeton est après « # », il n'est jamais envoyé avec l'adresse de la page)
  const ETAPES = [['a_payer', 'Commande enregistrée', 'date'], ['payee', 'Paiement reçu', 'payee'], ['preparation', 'En préparation', 'preparation'], ['expediee', 'En route vers vous', 'expediee'], ['livree', 'Reçue', 'livree']];
  const VENDEUR = 'Vendeur : Erwan Labiche, entrepreneur individuel (EI), SIRET 104 702 436 00015, Route de Duchesne, 97231 Le Robert, Martinique';
  let veille = null;
  // une demande : renonciation du client, ou article que la boutique ne peut pas fournir
  function demande(d, i, c) {
    const quoi = d.tout && c.demandes.length === 1 ? 'Toute la commande' : enumerer(d.lignes.map(l => esc(nomLigne(l)))), client = d.origine === 'client';
    const suite = d.rembourse_at ? `${prix(d.rembourse)} vous ont été rendus le ${jour(d.rembourse_at)}.` : d.avant_envoi ? `Rien ne part, et ${prix(d.montant)} vous sont rendus sous 14 jours.`
      : `Renvoyez-les sous 14 jours : l’adresse de retour vous est envoyée à ${esc(c.email)}. Nous vous rendons ensuite ${prix(d.montant)}${d.lignes.some(l => l.hygiene) ? ', si les emballages de protection ne sont pas ouverts' : ''}.`;
    return `<div class="annonce"><p><b>${client ? `Renonciation reçue le ${jourHeure(d.at)}.` : 'Un article n’est plus disponible.'}</b> ${quoi}. ${suite}</p>${client ? `<p style="margin-top:8px"><button class="lien" type="button" data-accuse="${i}">Télécharger l’accusé de réception</button></p>` : ''}</div>`;
  }
  // retour de la page de Stripe (#/commande?n=ABC-234&paiement=ok) : le lien secret, lui, n'est jamais parti chez Stripe
  function retourPaiement() {
    const p = param(); if (!p.paiement) return;
    const k = commandes().find(x => x.n === p.n); if (k) session('j', k.j);
    session('retour', p.paiement === 'ok' ? p.n : null); history.replaceState(history.state, '', '#/commande'); pageEnCours = location.hash;
  }
  async function payerParCarte(b, c, j) {
    b.disabled = true; b.setAttribute('aria-busy', 'true');
    const libre = () => { b.disabled = false; b.removeAttribute('aria-busy'); };
    try {
      const { data, error } = await sb.functions.invoke('nuit-paiement/payer', { body: { code: c.numero, secret: j } });
      let dit = ''; if (error) { try { dit = (await error.context.json()).erreur; } catch (e) { /* réponse illisible */ } }
      if (error || !/^https:\/\/([a-z0-9-]+\.)*stripe\.com\//.test(data?.url || '')) throw new Error(dit || 'Le paiement ne répond pas, réessayez dans un instant');
      addEventListener('pageshow', libre, { once: true });   // retour par « précédent » : le bouton redevient actif
      location.assign(data.url);
    } catch (e) { toast(erreur(e), true); libre(); }
  }
  function aPayer(c, retour) {
    if (c.paiement_attente) return '<p><b>Votre paiement est en cours de validation par la banque.</b> Ne payez pas une seconde fois : cette page se mettra à jour.</p>';
    if (retour) return '<p role="status"><b>Nous vérifions votre paiement…</b> Quelques secondes suffisent en général.</p>';
    if (c.paiement_auto) return `<p><b>Il reste à payer ${prix(c.total)}.</b> Vos articles sont réservés jusqu’au ${jour(c.payer_avant)}.</p><button class="btn btn-p btn-g" type="button" id="payerCarte">Payer par carte</button><p class="muted">Page sécurisée de Stripe. Seul votre numéro de commande y figure, aucun article.</p>`;
    return c.lien_paiement ? `<p><b>Il reste à payer ${prix(c.total)}.</b> Vos articles sont réservés jusqu’au ${jour(c.payer_avant)}.</p><a class="btn btn-p btn-g" href="${esc(c.lien_paiement)}" rel="noopener noreferrer">Payer ${prix(c.total)}</a>`
      : `<p><b>Le lien de paiement se prépare.</b> Il s’affichera sur cette page, et nous vous l’envoyons à ${esc(c.email)}. Vos articles sont réservés jusqu’au ${jour(c.payer_avant)}.</p>`;
  }
  async function commande() {
    retourPaiement();
    const j = jeton('#/commande'); if (!j) return suivi();
    const c = await lecture('nuit_suivi', { j });
    if (!c) return vue(vide('Commande introuvable', 'Le lien est incomplet, ou la commande a été effacée.', '#/suivi', 'Retrouver ma commande'));
    if (!commandes().some(x => x.j === j) && !c.effacee) retenir(c.numero, j);
    const fin = ['annulee', 'remboursee'].includes(c.statut), merci = session('merci') && c.statut === 'a_payer', rendu = c.demandes.reduce((n, d) => n + Number(d.rembourse || 0), 0); session('merci', null);
    const retour = session('retour') === c.numero, verifie = retour && c.statut === 'a_payer' && !c.paiement_attente;
    if (retour && c.statut !== 'a_payer') session('retour', null);
    vue(`<div class="wrap tete"><div class="caisse"><section class="bloc"><h1>${merci ? 'Merci. Votre commande est réservée.' : 'Votre commande'}</h1><p class="numero">${esc(c.numero)}</p><p class="muted">Passée le ${jour(c.date)}. Ce numéro et votre e-mail suffisent pour la retrouver.</p>
        ${c.statut === 'a_payer' ? `<div class="payer" id="zonePayer">${aPayer(c, retour)}</div>` : ''}
        ${retour && c.dates.payee && !fin ? '<div class="annonce" role="status"><p><b>Paiement reçu.</b> Merci, nous préparons votre commande.</p></div>' : ''}${retour && c.statut === 'annulee' ? '<div class="annonce"><p>Si votre carte a été débitée, la somme vous sera rendue.</p></div>' : ''}
        ${fin ? `<div class="annonce"><p>${c.statut === 'annulee' ? `Commande annulée${c.dates.annulee ? ' le ' + jour(c.dates.annulee) : ''}. Rien ne vous sera demandé.` : `Commande remboursée le ${jour(c.dates.remboursee)}, par le moyen de paiement que vous aviez utilisé.`}</p></div>`
          : `<div style="margin-top:22px">${UI.etapes(ETAPES.map(([code, libelle, k]) => ({ code, libelle: code === 'expediee' && c.source !== 'fournisseur' ? 'En cours de remise' : libelle, heure: k === 'date' ? jour(c.date) : c.dates[k] ? jour(c.dates[k]) : '' })), c.statut)}</div>`}
        ${c.suivi ? `<p>Colis ${esc(c.transporteur || '')} : <b>${esc(c.suivi)}</b></p>` : ''}
        ${c.demandes.map((d, i) => d.origine === 'boutique' && d.tout ? '' : demande(d, i, c)).join('')}
        <p class="actions" style="margin-top:18px">${c.statut === 'a_payer' && !c.paiement_attente && !verifie ? '<button class="btn" type="button" id="annuler">Annuler la commande</button>' : ''}${c.peut_renoncer ? `<a class="btn" href="#/renoncer/commande">Renoncer au contrat ici</a>` : ''}${c.contact_email ? `<a class="btn" href="mailto:${esc(c.contact_email)}?subject=${encodeURIComponent('Commande ' + c.numero)}">Nous écrire</a>` : ''}${c.effacee ? '' : '<button class="btn" type="button" id="recap">Télécharger la confirmation</button>'}<button class="btn" type="button" id="oublierC">Retirer de ce téléphone</button></p></section>
      <aside class="recap bloc"><h2>Détail</h2><dl class="totaux">${c.lignes.map(l => `<dt${l.retire ? ' class="retire"' : ''}>${esc(l.titre)}${version(l) ? ` <small class="muted">${esc(version(l))}</small>` : ''}${l.qte > 1 ? `\u00a0×\u00a0${l.qte}` : ''}</dt><dd${l.retire ? ' class="retire"' : ''}>${prix(l.prix * l.qte)}</dd>`).join('')}
        ${c.remise > 0 ? `<dt>Remise</dt><dd>− ${prix(c.remise)}</dd>` : ''}<dt>${esc(c.mode)}</dt><dd>${c.port > 0 ? prix(c.port) : 'Offerte'}</dd><dt class="fin">Total</dt><dd class="fin">${prix(c.total)}</dd>${rendu > 0 ? `<dt>Déjà rendu</dt><dd>− ${prix(rendu)}</dd>` : ''}</dl>
        <h3 style="margin-top:24px">Livraison</h3><p>${[c.nom, c.adresse, c.complement, `${c.cp} ${c.ville}`].filter(Boolean).map(esc).join('<br>')}</p><p class="muted">${esc(c.mode)}, ${esc(c.delai)}.</p></aside></div></div>`);
    if ($('#payerCarte')) $('#payerCarte').onclick = e => payerParCarte(e.currentTarget, c, j);
    $('#oublierC').onclick = () => { ecrire('commandes', commandes().filter(x => x.j !== j)); session('j', null); toast('Commande retirée de ce téléphone. Elle suit son cours.'); aller('#/'); };
    if ($('#recap')) $('#recap').onclick = () => confirmation(c);
    if ($('#annuler')) $('#annuler').onclick = async () => { if (!await UI.confirmer('Vos articles seront remis en vente.', { titre: 'Annuler la commande ?', oui: 'Annuler la commande', non: 'La garder' })) return; try { await envoi('nuit_annuler', { j }); toast('Commande annulée.'); rendre(); } catch (e) { toast(erreur(e), true); } };
    document.querySelectorAll('[data-accuse]').forEach(b => { b.onclick = () => accuse(c, c.demandes[Number(b.dataset.accuse)]); });
    // en attente du lien de paiement ou du paiement : la page se relit seule toutes les 30 s, 40 fois au plus
    const change = x => x && ['statut', 'lien_paiement', 'paiement_auto', 'paiement_attente'].some(k => x[k] !== c[k]);
    const veiller = () => { let n = 0; clearInterval(veille); veille = setInterval(async () => { if (document.hidden) return; if (++n > 40) return clearInterval(veille); try { const x = await envoi('nuit_suivi', { j }); if (change(x)) rendre(); } catch (e) { /* réseau absent : on réessaie */ } }, 30000); };
    if (c.statut !== 'a_payer') return;
    if (!verifie) return veiller();
    // retour de Stripe : la base confirme en quelques secondes ; quelques essais espacés, puis un message clair
    const zone = $('#zonePayer'), DELAIS = [1500, 2500, 4000, 6000, 10000]; let k = 0;
    const voir = async () => {
      try { const x = await envoi('nuit_suivi', { j }); if (!zone.isConnected) return; if (change(x)) return rendre(); } catch (e) { /* réseau absent : on réessaie */ }
      if (!zone.isConnected) return; if (++k < DELAIS.length) return void (veille = setTimeout(voir, DELAIS[k]));
      zone.innerHTML = '<p role="status"><b>La confirmation tarde.</b> Si vous avez payé, ne payez pas une seconde fois : cette page se mettra à jour. Sinon, revenez au paiement.</p><button class="btn" type="button" id="pasPaye">Je n’ai pas payé</button>';
      $('#pasPaye').onclick = () => { session('retour', null); rendre(); };
      veiller();
    };
    clearInterval(veille); veille = setTimeout(voir, DELAIS[0]);
  }
  const accuse = (c, d) => deposer(`accuse-${c.numero}.txt`, [`${NOM} : accusé de réception de votre renonciation`, '', `Commande : ${c.numero}, passée le ${jour(c.date)}`, `Au nom de : ${c.nom}`, `Renonciation reçue le ${jourHeure(d.at)}`, '', 'Articles concernés :', ...d.lignes.map(l => '- ' + nomLigne(l)), '',
    d.avant_envoi ? `Rien n’était parti : ${prix(d.montant)} vous sont rendus sous 14 jours.` : `Renvoyez les articles sous 14 jours. ${prix(d.montant)} vous sont ensuite rendus, à la réception du retour ou de sa preuve d’envoi${d.lignes.some(l => l.hygiene) ? ', si les emballages de protection ne sont pas ouverts' : ''}.`, '', VENDEUR]);
  // la preuve d'achat que la loi demande de pouvoir garder (article L221-13) : elle reste sur l'appareil du client
  const confirmation = c => deposer(`commande-${c.numero}.txt`, [`${NOM} : confirmation de commande`, '', `Commande ${c.numero}, passée le ${jourHeure(c.date)}`, `Livrée à : ${[c.nom, c.adresse, c.complement, `${c.cp} ${c.ville}`].filter(Boolean).join(', ')}`, `Livraison : ${c.mode}, ${c.delai}`, '',
    ...c.lignes.map(l => `- ${nomLigne(l)} : ${prix(l.prix * l.qte)}`), ...(c.remise > 0 ? [`Remise : − ${prix(c.remise)}`] : []), `Livraison : ${c.port > 0 ? prix(c.port) : 'offerte'}`, `Total : ${prix(c.total)}. TVA non applicable, article 293 B du CGI.`, '',
    'Changer d’avis : 14 jours après la réception, sur la page de votre commande (« Renoncer au contrat ici ») ou en nous écrivant.', ...c.lignes.filter(l => l.hygiene).map(l => `Repris seulement si l’emballage de protection est intact : ${l.titre}`),
    `Conditions de vente, garanties et modèle de renonciation : ${new URL('cgv.html', location.href.split('#')[0]).href}`, ...(c.contact_email ? [`Nous écrire : ${c.contact_email}`] : []), '', VENDEUR]);

  const listeCommandes = vers => commandes().length ? `<ul class="menu-l">${commandes().map(c => `<li><a href="${vers}" data-j="${c.j}"><b>${esc(c.n)}</b><small>Commande gardée sur ce téléphone</small></a></li>`).join('')}</ul>` : '';
  const formRetrouver = `<form class="f" id="fRet" style="max-width:480px"><label>Numéro de commande<input name="numero" required maxlength="9" autocapitalize="characters" autocomplete="off" placeholder="ABC-234"></label><label>E-mail ou téléphone de la commande<input name="contact" required maxlength="180" autocomplete="email"></label><button class="btn btn-p btn-g">Retrouver</button></form>`;
  const brancherRetrouver = vers => { $('#fRet').onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'); b.disabled = true;
    try { const r = await envoi('nuit_retrouver', { numero_c: d.numero, contact_c: d.contact }); if (!r.ok) throw new Error(r.message); session('j', r.jeton); aller(vers); } catch (err) { toast(erreur(err), true); b.disabled = false; } }; };
  async function suivi() {
    vue(`<div class="wrap tete"><h1>Suivre ma commande</h1>${listeCommandes('#/commande')}<section class="section"><h2>${commandes().length ? 'Retrouver une autre commande' : 'Retrouver une commande'}</h2>${formRetrouver}</section></div>`);
    brancherRetrouver('#/commande');
  }

  // ================================================================ renoncer au contrat : deux étapes, puis un accusé daté (obligatoire depuis le 19 juin 2026)
  async function renoncer(quoi) {
    const j = quoi || param().j ? jeton('#/renoncer/commande') : '';
    if (!j) {
      vue(`<div class="wrap tete"><h1>Renoncer au contrat ici</h1><p style="max-width:60ch">Vous pouvez changer d’avis jusqu’à 14 jours après avoir reçu votre commande, sans donner de raison. Choisissez la commande, puis les articles.</p>${listeCommandes('#/renoncer/commande')}<section class="section"><h2>Retrouver la commande</h2>${formRetrouver}</section></div>`);
      return brancherRetrouver('#/renoncer/commande');
    }
    const c = await lecture('nuit_suivi', { j });
    if (!c) return vue(vide('Commande introuvable', 'Le lien est incomplet, ou la commande a été effacée.', '#/renoncer', 'Retrouver ma commande'));
    const l0 = c.lignes.filter(l => !l.retire); if (!l0.length) return location.replace('#/commande');   // tout est déjà rendu : la page de la commande montre l'accusé
    if (!c.peut_renoncer) return vue(vide('Cette commande ne peut plus être annulée ici', c.statut === 'a_payer' ? 'Elle n’est pas payée : annulez-la simplement depuis sa page.' : c.statut === 'livree' ? `Le délai de 14 jours s’est terminé le ${jour(c.renoncer_avant + 'T12:00:00Z')}.` : 'Elle est déjà close.', '#/commande', 'Voir la commande'));
    vue(`<div class="wrap tete"><h1>Renoncer au contrat ici</h1><p>Commande <b>${esc(c.numero)}</b>, au nom de ${esc(c.nom)}.</p>
      <form class="f" id="fRen" style="max-width:560px"><fieldset class="choix"><legend>Articles que vous rendez</legend>${l0.map(l => `<label class="coche" style="padding:8px 0"><input type="checkbox" name="l" value="${l.id}" checked><span>${esc(l.titre)}${version(l) ? `, ${esc(version(l))}` : ''}\u00a0×\u00a0${l.qte}${l.hygiene ? '<small class="muted" style="display:block">Repris seulement si l’emballage ou l’étiquette est intact.</small>' : ''}</span></label>`).join('')}</fieldset>
        <label>Votre remarque (facultatif)<textarea name="motif" maxlength="300" style="min-height:80px"></textarea></label><button class="btn btn-p btn-g">Continuer</button></form></div>`);
    $('#fRen').onsubmit = async e => {
      e.preventDefault(); const ids = [...e.target.querySelectorAll('[name=l]:checked')].map(x => Number(x.value)); if (!ids.length) return toast('Choisissez au moins un article.', true);
      const nb = ids.length === c.lignes.length ? 'toute la commande' : ids.length === l0.length ? 'tout ce qui reste' : s(ids.length, 'article');
      if (!await UI.confirmer(`Vous renoncez à ${nb === 'toute la commande' ? nb + ' ' : nb + ' de la commande '}${c.numero}. Un accusé de réception daté s’affiche aussitôt.`, { titre: 'Confirmer la renonciation', oui: 'Confirmer la renonciation', non: 'Revenir' })) return;
      try { await envoi('nuit_renoncer', { j, lignes_c: ids, motif_c: e.target.motif.value }); location.replace('#/commande'); } catch (err) { toast(erreur(err), true); }
    };
  }

  // ================================================================ livraison, conseils, aide
  async function livraison() {
    const d = await infos(), scelles = d.familles.filter(f => f.hygiene && !d.familles.some(x => x.parent === f.code)).map(f => esc(f.nom));   // même liste que les conditions de vente : nuit_familles.hygiene
    vue(`<div class="wrap tete"><h1>Livraison et colis</h1><div class="texte">
      <h2>Prix et délais</h2><table class="tarifs">${d.zones.map(z => `<tbody><tr><th colspan="2" scope="colgroup">${esc(z.zone)}</th></tr>${z.modes.map(m => `<tr><td>${esc(m.nom)}, ${esc(m.delai)}<small>${esc(m.explication)}</small></td><td>dès ${prix(m.des)}${m.franco ? `<small>offerte dès ${prix(m.franco)}</small>` : ''}</td></tr>`).join('')}</tbody>`).join('')}</table>
      ${d.prochain_colis ? `<p>Prochain colis groupé vers la Martinique : départ le ${jour(d.prochain_colis + 'T12:00:00Z')}.</p>` : ''}
      ${d.groupe ? `<p>Le colis groupé réunit les commandes de plusieurs clients : c’est ce qui évite le prix de l’avion. Il part dès qu’il est plein, et au plus tard ${s(d.groupe.attente, 'jour')} après la première commande${d.groupe.pct ? `. En ce moment, il est rempli à ${d.groupe.pct} %` : ''}.</p>` : ''}
      <h2>Ce qui est écrit sur le colis</h2><p>Jamais le nom de cette boutique. Un colis envoyé depuis l’Hexagone porte le nom de l’entrepôt.</p>
      <p>Pour un envoi direct vers la Martinique, la Guadeloupe, la Guyane ou La Réunion, <a href="https://aide.laposte.fr/contenu/comment-realiser-ma-declaration-en-douane-cn23" rel="noopener noreferrer">La Poste impose une déclaration de douane</a> qui décrit le contenu. Le colis groupé et les articles déjà en Martinique l’évitent : nous vous les remettons nous-mêmes, dans un emballage neutre.</p>
      <h2>Taxes à l’arrivée</h2><p>Pour un envoi direct vers l’outre-mer, La Poste peut vous demander <a href="https://aide.laposte.fr/contenu/de-l-etranger-ou-la-metropole-vers-l-outre-mer-quels-sont-les-droits-et-taxes-a-payer-a-l-importation" rel="noopener noreferrer">l’octroi de mer et la TVA</a>. Elles s’ajoutent au prix payé ici. Avec le colis groupé ou un article déjà en Martinique, vous n’avez rien d’autre à payer.</p>
      <h2>Changer d’avis</h2><p>Vous avez 14 jours après la réception, sans donner de raison. ${scelles.length ? `Par hygiène, un article fermé par un emballage ou une étiquette de protection n’est pas repris s’il a été ouvert. Rayons concernés : ${enumerer(scelles)}. ` : ''}<a href="#/renoncer">Renoncer au contrat ici</a></p></div></div>`);
  }
  const SOURCES = { dgccrf: '<a href="https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/preservatifs-choisissez-une-protection-sure" rel="noopener noreferrer">Répression des fraudes, « Préservatifs »</a>', sante: '<a href="https://www.sante.fr/node/1268431" rel="noopener noreferrer">Santé.fr</a>' };
  const CONSEILS = {
    latex: ['Latex, gel et huile', 'Ce qui va ensemble, ce qui ne va pas', `<div class="regle"><div><b>Avec le latex</b>Gel à base d’eau. Gel à base de silicone.</div><div class="non"><b>Jamais</b>Huile de massage, huile de coco, vaseline, crème, bougie de massage.</div></div>
      <p>Une huile abîme le latex : le préservatif peut craquer. Après un massage à l’huile, lavez-vous les mains avant d’ouvrir l’étui, ou choisissez un préservatif sans latex en lisant sa notice.</p>
      <h2>Avant d’ouvrir l’étui</h2><ul><li>Le marquage CE est imprimé sur la boîte.</li><li>La date n’est pas dépassée.</li><li>L’étui n’a pas passé l’après-midi dans une voiture au soleil, ni des mois dans un portefeuille.</li><li>Un neuf à chaque fois, un seul à la fois.</li></ul><h2>Moins de 26 ans</h2><p>Des préservatifs sont gratuits en pharmacie, sans ordonnance. <a href="https://www.service-public.gouv.fr/particuliers/actualites/A16208" rel="noopener noreferrer">Voir sur Service-Public</a></p><p class="muted">Sources : ${SOURCES.dgccrf} ; ${SOURCES.sante}.</p>`],
    tailles: ['Choisir sa taille', 'Un mètre ruban et deux minutes', `<p>Mesurez-vous debout, sans serrer, sur la peau ou un vêtement fin.</p><ul><li><b>Poitrine :</b> à l’endroit le plus fort.</li><li><b>Dessous de poitrine :</b> juste sous les seins, ruban bien à plat.</li><li><b>Taille :</b> au creux.</li><li><b>Hanches :</b> à l’endroit le plus large.</li></ul>
      <h2>Tour de dos</h2><table class="tarifs"><thead><tr><th scope="col">Dessous de poitrine</th><th scope="col">Taille française</th><th scope="col">Taille européenne</th></tr></thead><tbody>${[[63, 67, 80, 65], [68, 72, 85, 70], [73, 77, 90, 75], [78, 82, 95, 80], [83, 87, 100, 85], [88, 92, 105, 90]].map(l => `<tr><td>${l[0]} à ${l[1]} cm</td><td>${l[2]}</td><td>${l[3]}</td></tr>`).join('')}</tbody></table>
      <h2>Bonnet</h2><p>Retirez le dessous de poitrine du tour de poitrine : 13 cm donnent un bonnet A, 15 cm un B, 17 cm un C, 19 cm un D, 21 cm un E.</p><p>Entre deux tailles, regardez la matière : une dentelle extensible pardonne, un satin non. La fiche de l’article passe avant ce tableau.</p>`],
    massage: ['Huiles et bougies de massage', 'Les bons gestes pour la peau', `<ul><li>Essayez une goutte à l’intérieur du bras et attendez un jour, surtout si votre peau réagit facilement.</li><li>Bougie : soufflez la flamme, laissez tiédir, versez d’abord dans votre main.</li><li>Jamais sur une peau abîmée ni sur les muqueuses, sauf si le flacon dit le contraire.</li><li>Rangez le flacon à l’ombre : la chaleur d’une voiture le fait tourner.</li></ul>
      <p>Une huile n’est pas un gel : avec un préservatif en latex, elle est à éviter. <a href="#/conseils/latex">Lire pourquoi</a></p>`]
  };
  async function conseils(cle) {
    const c = CONSEILS[cle];
    if (!c) return vue(`<div class="wrap tete"><h1>Conseils</h1><ul class="menu-l">${Object.entries(CONSEILS).map(([k, x]) => ligneMenu('#/conseils/' + k, x[0], x[1])).join('')}</ul></div>`);
    vue(`<div class="wrap tete"><article class="texte" style="padding-top:0"><h1>${c[0]}</h1>${c[2]}</article></div>`);
  }
  async function aide() {
    const d = await infos().catch(() => ({})), on = !!lire('discret');
    vue(`<div class="wrap tete"><h1>Aide et discrétion</h1>${blocInstallation()}<ul class="menu-l">
      <li><label><b>Mode discret</b><input type="checkbox" id="aDiscret" ${on ? 'checked' : ''} aria-describedby="aDiscretT"><small id="aDiscretT">Les volets se ferment sur toutes les photos.</small></label></li>
      <li><button type="button" id="aEffacer"><b>Effacer mes traces</b><small>Panier, commandes et réglages gardés sur cet appareil. Vos commandes en cours continuent.</small></button></li>
      ${ligneMenu('#/suivi', 'Suivre ma commande', 'Avec son numéro et votre e-mail')}${ligneMenu('#/livraison', 'Livraison et colis', 'Prix, délais, ce qui est écrit sur le colis')}${ligneMenu('#/conseils', 'Conseils', 'Latex et huile, tailles, massage')}${ligneMenu('#/renoncer', 'Renoncer au contrat ici', '14 jours pour changer d’avis')}
      ${d.contact_email ? ligneMenu('mailto:' + esc(d.contact_email), 'Nous écrire', esc(d.contact_email)) : ''}${ligneMenu('cgv.html', 'Conditions de vente', 'Paiement, retours, garanties')}${ligneMenu('confidentialite.html', 'Confidentialité', 'Ce que nous gardons, et jusqu’à quand')}</ul>
      <p class="muted" style="margin-top:18px">Au clavier, appuyez deux fois sur Échap pour quitter la boutique.</p></div>`);
    $('#aDiscret').onchange = e => poserDiscret(e.target.checked);
    $('#aEffacer').onclick = async () => { if (await UI.confirmer('Notez d’abord le numéro de vos commandes en cours : il faudra ce numéro et votre e-mail pour les retrouver. L’historique du navigateur et nos e-mails, eux, s’effacent à part.', { titre: 'Effacer mes traces ?', oui: 'Effacer et sortir', non: 'Revenir' })) effacer(); };
  }

  // ================================================================ discrétion
  function poserDiscret(on) {
    ecrire('discret', on || null); document.documentElement.toggleAttribute('data-discret', on); $('#discretB').setAttribute('aria-pressed', on); if ($('#aDiscret')) $('#aDiscret').checked = on;
    document.querySelectorAll('.levee, .galerie.vue').forEach(x => x.classList.remove('levee', 'vue'));
  }
  const sortir = () => { session('majeur', null); session('j', null); location.replace(SORTIE); };
  async function effacer() {
    try { Object.keys(localStorage).filter(k => k.startsWith('n.') || k === 'ilInstallNon').forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) { /* stockage refusé */ }
    try { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* appli jamais installée */ }
    location.replace(SORTIE);
  }
  const brancherCommun = () => { ouvrirVolets(); document.querySelectorAll('[data-chercher]').forEach(f => { f.onsubmit = e => { e.preventDefault(); const m = f.q.value.trim(); aller('#/rayon/tout' + (m ? '?q=' + encodeURIComponent(m) : '')); }; }); };
  document.addEventListener('click', e => { if (e.target.closest('[data-sortir]')) sortir(); const a = e.target.closest('a[data-j]'); if (a) session('j', a.dataset.j); }, true);
  $('#discretB').addEventListener('click', () => { const on = !lire('discret'); poserDiscret(on); toast(on ? 'Volets fermés sur les photos.' : 'Volets ouverts.'); });
  let echap = 0;
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (Date.now() - echap < 700) sortir(); echap = Date.now(); });
  // image absente chez le fournisseur : la silhouette de l'objet prend sa place
  document.addEventListener('error', e => { const i = e.target; if (i && i.tagName === 'IMG' && i.dataset.dessin) { const c = i.closest('.cadre'); if (c && !(c.closest('#galerie') && retirerPhoto([...c.parentNode.children].indexOf(c)))) c.innerHTML = dessin(i.dataset.dessin); }
    const m = i && i.closest && i.closest('.vignettes button'); if (m) retirerPhoto([...m.parentNode.children].indexOf(m)); }, true);
  // la fenêtre touchée s'agrandit jusqu'à la page suivante, qui se charge dès l'appui
  document.addEventListener('pointerdown', e => { const f = e.target.closest('a.fen[data-code]'), a = e.target.closest('a.art[data-ref]'); if (f) liste(filtreDe(f.dataset.code)).catch(() => {}); else if (a) article(a.dataset.ref).catch(() => {}); });
  document.addEventListener('click', e => {
    const x = e.target.closest('a.fen, a.art'); if (!x) return;
    if (x.matches('.art')) touche = { ref: x.dataset.ref, cadre: x.querySelector('.cadre').outerHTML, titre: x.querySelector('.art-t').textContent, prix: x.querySelector('.art-p b').textContent };
    if (!document.startViewTransition) return;
    const nom = x.matches('.fen') ? 'fenetre' : 'photo'; document.querySelectorAll('.baie, .cadre').forEach(y => { y.style.viewTransitionName = 'none'; }); x.querySelector('.baie, .cadre').style.viewTransitionName = nom;
  }, true);

  // ================================================================ navigation
  window.APP = {
    nom: NOM, titre: NOM, sansInscription: true, texteConnexion: 'Espace réservé à la gestion de la boutique.', accueilConnecte: '#/gestion',
    pages: Object.fromEntries(Object.entries({ '': accueil, rayon, a: fiche, panier: pagePanier, commande, suivi, renoncer, livraison, conseils, aide }).map(([k, f]) => [k, annoncer(f)])),
    differes: { gestion: ['catalogue-import.js?v=1', 'gestion.js?v=4'] },
    menu: () => [], menuBas: () => [['#/', I.accueil, 'Accueil'], ['#/rayon/tout', I.rayons, 'Rayons'], ['#/panier', I.panier, 'Panier', nbPanier()], ['#/aide', I.aide, 'Aide']],
    icones: () => I, ongletDe: h => { const p = h.split('?')[0].split('/')[1] || ''; return p === '' ? '#/' : p === 'rayon' || p === 'a' ? '#/rayon/tout' : p === 'panier' ? '#/panier' : '#/aide'; },
    parent: h => /^#\/a\//.test(h) ? '#/rayon/tout' : /^#\/conseils\//.test(h) ? '#/conseils' : '#/',
    quitter: () => { champTenu = document.activeElement?.id || ''; clearInterval(veille); $('#app').onclick = null; document.querySelectorAll('dialog[open]').forEach(d => d.close()); },
    pageErreur: e => /Could not find the function|does not exist/i.test(String(e && e.message)) ? vide('La boutique ouvre bientôt', 'Les derniers réglages sont en cours.') : `<div class="wrap tete">${UI.erreur(erreur(e))}</div>`,
    apresNav: () => { const n = nbPanier(), h = APP.ongletDe(location.hash || '#/'); $('#navLarge').innerHTML = [['#/rayon/tout', 'Rayons'], ['#/conseils', 'Conseils'], ['#/suivi', 'Suivre ma commande'], ['#/panier', 'Panier']].map(([l, t]) => `<a href="${l}"${h === l || (location.hash || '').startsWith(l) ? ' class="on" aria-current="page"' : ''}>${t}${l === '#/panier' && n ? `<span class="badge">${n}</span>` : ''}</a>`).join(''); }
  };
  window.NUIT = { lecture, envoi, infos, cadre, vide, s, jour, I, prix, version, nomLigne, enumerer, annoncer };

  // ================================================================ la porte : à chaque ouverture, volets fermés
  const porte = $('#porte'), fond = () => document.querySelectorAll('body > header, body > main, body > footer, body > .bas');
  const rouvrir = duree => { porte.classList.add('ouvre'); setTimeout(() => { porte.classList.remove('ouvre', 'rideau'); }, duree); };
  try { const src = new URLSearchParams(location.search).get('src'); if (src && /^[a-z0-9_-]{1,40}$/.test(src)) session('src', src); if (location.search) history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { /* adresse gardée telle quelle */ }
  $('#discretB').setAttribute('aria-pressed', !!lire('discret'));
  const entrer = () => { document.documentElement.dataset.majeur = '1'; document.body.classList.remove('porte-fermee'); fond().forEach(x => { x.inert = false; }); };
  if (document.documentElement.dataset.majeur) { entrer(); demarrer(); }
  else {
    fond().forEach(x => { x.inert = true; }); $('#entrer').focus({ preventScroll: true });
    $('#entrer').addEventListener('click', async e => {
      e.currentTarget.disabled = true; session('majeur', '1');
      demarrer(); if (PRET) await Promise.race([infos().catch(() => {}), new Promise(r => setTimeout(r, 1200))]);   // la façade est prête avant l'ouverture des volets
      porte.classList.add('ouvre'); entrer(); setTimeout(() => porte.classList.remove('ouvre'), 1000); $('#app').tabIndex = -1; $('#app').focus({ preventScroll: true });
    }, { once: true });
  }
  // page rappelée par le bouton « précédent » après « Quitter vite » : elle se referme
  addEventListener('pageshow', e => { if (e.persisted && session('majeur') !== '1') location.reload(); });
  // appli installée ou mode discret : les volets se ferment quand on change d'appli (l'aperçu du téléphone ne montre rien) et se rouvrent au retour
  document.addEventListener('visibilitychange', () => {
    if (session('majeur') !== '1' || !(installee() || lire('discret'))) return;
    if (document.hidden) { porte.classList.remove('ouvre'); porte.classList.add('rideau'); } else if (porte.classList.contains('rideau')) requestAnimationFrame(() => rouvrir(450));
  });
})();

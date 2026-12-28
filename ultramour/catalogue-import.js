// Lecture du catalogue d'un fournisseur (fichier CSV) pour la boutique. Sert dans la gestion (navigateur) et dans les essais (node tests/test_nuit_import.js).
// BusyX annonce un CSV « au format Shopify » : ses colonnes sont reconnues, ainsi que les noms français courants. Rien n'est deviné en silence :
//   * sans colonne de prix d'achat, l'article entre sans prix et ne peut pas être vendu ;
//   * un article qui ressemble à un accessoire va dans le rayon fermé « Accessoires » ; un article non reconnu va dans « À classer ». Les deux sont cachés du public.
(function (racine) {
  'use strict';
  const simple = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

  // ---------------------------------------------------------------- fichier → tableau
  const WIN = '€ ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘’“”•–—˜™š›œ žŸ';   // 0x80 à 0x9f en Windows-1252 : certaines versions de node les laissent illisibles (« € » compris)
  function decoder(octets) {
    const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
    if (u[0] === 0x50 && u[1] === 0x4b) throw new Error('Ce fichier est un classeur Excel ou un zip : enregistrez-le en CSV, puis redéposez-le');
    if ((u[0] === 0xff && u[1] === 0xfe) || (u[0] === 0xfe && u[1] === 0xff)) return new TextDecoder(u[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(u);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { return new TextDecoder('windows-1252').decode(u).replace(/[\u0080-\u009f]/g, c => WIN[c.charCodeAt(0) - 128]); }
  }
  function separateur(texte) {   // le plus fréquent hors guillemets sur la première ligne
    const n = { ';': 0, ',': 0, '\t': 0, '|': 0 }; let g = false;
    for (const c of texte) { if (c === '"') g = !g; else if (!g && (c === '\n' || c === '\r')) break; else if (!g && c in n) n[c]++; }
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  }
  function lire(texte) {
    texte = texte.replace(/^\ufeff/, ''); const sep = separateur(texte), t = []; let l = [], c = '', g = false;
    for (let i = 0; i < texte.length; i++) {
      const x = texte[i];
      if (g) { if (x === '"') { if (texte[i + 1] === '"') { c += '"'; i++; } else g = false; } else c += x; }
      else if (x === '"' && c.trim() === '') { g = true; c = ''; }
      else if (x === sep) { l.push(c); c = ''; }
      else if (x === '\n' || x === '\r') { if (x === '\r' && texte[i + 1] === '\n') i++; l.push(c); c = ''; if (l.some(y => y.trim() !== '')) t.push(l); l = []; }
      else c += x;
    }
    l.push(c); if (l.some(y => y.trim() !== '')) t.push(l);
    if (t.length < 2) throw new Error('Ce fichier ne contient aucun article');
    return { entetes: t[0].map(x => x.trim()), rangs: t.slice(1) };
  }

  // ---------------------------------------------------------------- colonnes : nom affiché et noms reconnus, du plus précis au plus large
  const CHAMPS = {
    groupe: ['Article (regroupe les tailles)', ['handle', 'reference parent', 'ref parent', 'parent sku', 'id produit', 'id du produit', 'product id', 'code produit']],
    ref: ['Référence de la variante', ['variant sku', 'sku', 'reference', 'ref', 'reference fournisseur', 'code article', 'reference article']],
    titre: ['Nom', ['title', 'nom', 'nom produit', 'designation', 'libelle', 'libel', 'titre', 'name', 'product name']],
    description: ['Description', ['body html', 'body', 'description', 'description longue', 'description html', 'long description']],
    marque: ['Marque', ['vendor', 'marque', 'brand', 'fabricant', 'manufacturer']],
    categorie: ['Rayon du fournisseur', ['type', 'product category', 'categorie', 'category', 'famille', 'rayon', 'categories', 'categorie libel', 'categorie libelle']],
    mots: ['Mots-clés', ['tags', 'mots cles', 'keywords']],
    cout: ['Prix d’achat HT', ['cost per item', 'prix achat ht', 'prix d achat ht', 'prix revendeur ht', 'prix revendeur', 'prix ht', 'prix unitaire ht', 'prix net ht', 'tarif ht', 'wholesale price', 'cost', 'prix d achat', 'prix achat']],
    conseille2: ['', ['variant price', 'price', 'prix ttc', 'prix public ttc', 'prix conseille ttc']],   // sert seulement aux lignes où la colonne ci-dessus est vide
    conseille: ['Prix conseillé TTC', ['variant compare at price', 'compare at price', 'prix conseille ttc', 'prix public ttc', 'prix public conseille', 'ppc', 'pvc', 'prix ttc', 'prix conseille', 'rrp', 'variant price', 'price']],
    stock: ['Stock', ['variant inventory qty', 'inventory quantity', 'stock', 'quantite', 'qty', 'quantity', 'stock disponible', 'en stock', 'dispo', 'disponibilite']],
    ean: ['Code-barres', ['variant barcode', 'barcode', 'ean', 'ean13', 'gtin', 'code barre', 'code barres']],
    poids: ['Poids', ['variant grams', 'grams', 'poids', 'poids g', 'poids kg', 'weight', 'variant weight', 'poids en grammes']],
    photo2: ['', ['url image 2']], photo3: ['', ['url image 3']], photo4: ['', ['url image 4']],
    photo: ['Photo', ['image src', 'image', 'photo', 'image url', 'url image', 'image 1', 'photo 1', 'images', 'photos', 'product image url']],
    photoV: ['Photo de la variante', ['variant image', 'image variante']],
    taille: ['Taille', ['taille', 'size', 'tailles']], couleur: ['Couleur', ['couleur', 'color', 'colour', 'coloris']],
    matiere: ['Matière', ['matiere', 'composition', 'material', 'materiau', 'matieres']],
    n1: ['', ['option1 name', 'option 1 name']], v1: ['', ['option1 value', 'option 1 value']], n2: ['', ['option2 name', 'option 2 name']], v2: ['', ['option2 value', 'option 2 value']], n3: ['', ['option3 name', 'option 3 name']], v3: ['', ['option3 value', 'option 3 value']]
  };
  // une colonne reconnue mais entièrement vide ne compte pas (« Variant Compare At Price » de Shopify, souvent vide, cachait le vrai prix)
  function colonnes(entetes, rangs = null) {
    const e = entetes.map(simple), pleine = e.map((x, k) => !rangs || rangs.some(l => String(l[k] ?? '').trim() !== '')), r = {}, prises = new Set();
    for (const champ of [...Object.keys(CHAMPS).filter(c => c !== 'conseille2'), 'conseille2']) { r[champ] = -1; for (const n of CHAMPS[champ][1]) { const i = e.findIndex((x, k) => x === n && pleine[k] && !prises.has(k)); if (i >= 0) { r[champ] = i; prises.add(i); break; } } }
    return r;
  }

  // ---------------------------------------------------------------- valeurs
  function nombre(t) {   // « 1 234,50 € », « 12.9 », « 1,234.50 » ; illisible = null
    let s = String(t ?? '').replace(/[\s\u00a0\u202f€]/g, '').replace(/ht|ttc|eur/gi, ''); if (!s || !/\d/.test(s)) return null;
    if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else s = s.replace(',', '.');
    const n = Number(s); return Number.isFinite(n) ? n : null;
  }
  const stockDe = t => { const n = nombre(t); if (n !== null) return Math.max(0, Math.min(Math.trunc(n), 9999)); return /^(oui|en stock|disponible|yes|true|ok)$/.test(simple(t)) ? 5 : 0; };
  function poidsDe(t, entete) { const n = nombre(String(t ?? '').replace(/k?g(rammes?)?/gi, '')); if (n === null || n <= 0) return null; const kg = /kg/i.test(String(t)) || /\bkg\b/.test(simple(entete)); return Math.min(30000, Math.max(1, Math.round(kg ? n * 1000 : n))); }
  const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', iuml: 'ï', ugrave: 'ù', ucirc: 'û', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', euro: '€', oelig: 'œ', deg: '°', ndash: '–', mdash: '—', times: '×' };
  function texte(html) {
    return String(html ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<li[^>]*>/gi, '\n- ').replace(/<(br|\/p|\/div|\/h\d|\/tr|\/ul)[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')
      .replace(/&#(\d+);/g, (m, n) => n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ').replace(/&#x([0-9a-f]+);/gi, (m, n) => { const c = parseInt(n, 16); return c > 31 && c < 0x110000 ? String.fromCodePoint(c) : ' '; }).replace(/&([a-z]+);/gi, (m, n) => ENTITES[n.toLowerCase()] ?? ' ')
      .replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  const code = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  function empreinte(t) { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  const court = t => { const c = code(t); return c.length <= 40 ? c : c.slice(0, 32) + '-' + empreinte(t).slice(0, 7); };   // 40 signes au plus, sans jamais confondre deux références longues

  // ---------------------------------------------------------------- rayon : le doute ferme toujours
  // sexe, vibration, contrainte… : demande un vrai contrôle d'âge (nuit_reglages.controle_age). Un seul de ces mots suffit, même dans les mots-clés.
  const FERME = /\b(vibr\w*|gode\w*|dildos?|plugs?|sex ?toys?|toys?|masturbat\w*|stimulat\w*|clitorid\w*|suceur|succion|satisfyer|womanizer|lelo|boules? (de |du )?(geisha|kegel|love)|geisha|kegel|cock ?rings?|anneaux?|masseurs?|jouets?|bullets?|gaines? (penien|de penis)\w*|extensions? de penis|penis|vagin\w*|anal\w*|prostat\w*|menottes?|bondage|bdsm|sm|sado\w*|maso\w*|fouets?|martinets?|cravaches?|paddles?|harnais|strap ?ons?|baillons?|colliers? et laisse|laisses?|pompes?|poupees?|chastete|fetish\w*|electro\w*|pinces? a? ?(tetons?|seins?)|oeufs?|wands?|rabbits?|ejacul\w*|poppers?|aphrodisia\w*|retardants?|erection\w*|erectil\w*|gelules?|stimulants?|dvd|films?)\b/;
  const RAYONS = [
    ['preservatifs', /\b(preservatifs?|condoms?)\b/], ['bougies', /\b(bougies?|candles?)\b/], ['coffrets', /\b(coffrets?|kits? (de )?massage|boites? cadeaux?)\b/], ['gels', /\b(lubrifiants?|gels?|lubes?)\b/], ['huiles', /\b(huiles?|oils?)\b/],
    ['entretien', /\b(nettoyants?|desinfectants?|cleaners?|lingettes?)\b/], ['rangement', /\b(pochettes?|sacs? de rangement|trousses?|etuis? de rangement)\b/], ['jeux', /\b(jeux?|cartes?|defis?)\b/],
    ['grandes-tailles', /\b(grandes? tailles?|plus size|queen size|curvy)\b/], ['homme', /\b(hommes?|boxers?|jocks?|jockstraps?|calecons?|for men|masculin)\b/],
    ['nuisettes', /\b(nuisettes?|deshabilles?|baby ?dolls?|chemises? de nuit|kimonos?|peignoirs?|robes? de chambre)\b/], ['bodies', /\b(body|bodies|bodys|combinaisons?|bodystockings?|catsuits?)\b/],
    ['bas', /\b(bas|collants?|porte jarretelles?|jarretieres?|jarretelles?|autofixants?|resilles?)\b/], ['ensembles', /\b(ensembles?|parures?|soutiens? gorges?|bustiers?|corsets?|guepieres?|sets?|bralettes?|2 pieces|deux pieces|3 pieces|trois pieces)\b/],
    ['culottes', /\b(culottes?|strings?|tangas?|shortys?|shorties|slips?|panty|panties)\b/], ['lingerie', /\blingeries?\b/], ['massage', /\bmassages?\b/]
  ];
  function rayonDe(titre, categorie = '', mots = '') {
    const t = simple(titre), c = simple(categorie), m = simple(mots);
    if (FERME.test(`${t} ${c} ${m}`)) return 'accessoires';
    if (/(^|[^\p{L}])dés?([^\p{L}]|$)/iu.test(titre)) return 'jeux';   // « dés » avec son accent : sans lui, le mot « des » serait pris pour un jeu
    for (const x of [t, c, m]) for (const [r, motif] of RAYONS) if (motif.test(x)) return r;   // le nom d'abord, puis le rayon du fournisseur, puis les mots-clés
    return 'a-classer';
  }
  function natureDe(rayon, ...morceaux) {
    const t = simple(morceaux.join(' '));
    if (rayon === 'preservatifs') return /\b(sans latex|polyisoprene|polyurethane|latex free|non latex)\b/.test(t) ? 'sans-latex' : 'latex';
    if (rayon === 'huiles' || rayon === 'bougies') return 'huile';
    if (rayon === 'gels') return /\b(base d? ?huile|oil based|huileux)\b/.test(t) ? 'huile' : /\bsilicones?\b/.test(t) ? 'silicone' : /\b(base d? ?eau|water|aqua|eau)\b/.test(t) ? 'eau' : null;
    return rayon === 'coffrets' && /\b(huiles?|bougies?)\b/.test(t) ? 'huile' : null;
  }

  // ---------------------------------------------------------------- tableau → articles pour nuit_admin_importer
  function articles(table, col, fournisseur = 'BusyX') {
    const val = (l, c) => col[c] >= 0 ? String(l[col[c]] ?? '').trim() : '', par = new Map(), notes = { sans_nom: 0, sans_ref: 0, sans_prix: 0, sans_photo: 0, sans_stock: col.stock < 0, fermes: 0, a_classer: 0 };
    let dernier = null;
    for (const l of table.rangs) {
      // Shopify : « Handle » regroupe les tailles. Sinon : même nom et même marque = un seul article, si le fichier a une colonne taille ou couleur
      const nom = val(l, 'titre'), cle = val(l, 'groupe') || (!nom ? dernier : col.groupe < 0 && (col.taille >= 0 || col.couleur >= 0) ? `${simple(nom)}|${simple(val(l, 'marque'))}` : val(l, 'ref') || nom); if (!cle) { notes.sans_ref++; continue; }
      dernier = cle; if (!par.has(cle)) par.set(cle, []); par.get(cle).push(l);
    }
    const sortie = [], vues = new Set();
    for (const [cle, lignes] of par) {
      const un = c => { for (const l of lignes) { const v = val(l, c); if (v) return v; } return ''; };
      const titre = texte(un('titre')).replace(/\s+/g, ' ').slice(0, 140); if (titre.length < 3) { notes.sans_nom++; continue; }
      const noms = [simple(un('n1')), simple(un('n2')), simple(un('n3'))], option = (l, re, direct) => { const d = val(l, direct); if (d) return d; const i = noms.findIndex(n => re.test(n)); return i >= 0 ? val(l, 'v' + (i + 1)) : ''; };
      const photos = [...new Set(lignes.flatMap(l => [...val(l, 'photo').split(/[|,;\s]+(?=https?:)/), val(l, 'photo2'), val(l, 'photo3'), val(l, 'photo4'), val(l, 'photoV')]).map(u => u.trim().replace(/^http:/, 'https:')).filter(u => /^https:\/\/[^\s<>"]{4,490}$/.test(u)))].slice(0, 8);
      const variantes = [];
      lignes.forEach((l, i) => {
        const r = val(l, 'ref'), t = option(l, /^(taille|size|tailles|pointure)$/, 'taille'), k = option(l, /^(couleur|color|colour|coloris)$/, 'couleur');
        if (!r && !val(l, 'v1') && !t && !k && i > 0) return;                       // ligne Shopify qui n'apporte qu'une photo
        const seul = simple(t) === 'default title' ? '' : t, propre = (r || `${cle}-${seul || k || i + 1}`).slice(0, 80), barre = val(l, 'ean').replace(/\D/g, '');
        const f = !r && barre && variantes.some(v => v.ref_f === propre) ? `${cle}-${barre}`.slice(0, 80) : propre;   // même taille en deux couleurs, sans référence : le code-barres les distingue
        if (variantes.some(v => v.ref_f === f)) return;
        variantes.push({ ref_f: f, ean: val(l, 'ean').replace(/\D/g, '').slice(0, 20), taille: seul.slice(0, 30), couleur: k.slice(0, 40), stock: col.stock < 0 ? null : stockDe(val(l, 'stock')) });   // null = inconnu : la base garde le stock qu'elle a
      });
      if (!variantes.length) { notes.sans_ref++; continue; }
      let ref = court(col.groupe >= 0 ? cle : variantes[0].ref_f); if (ref.length < 2) ref = 'A-' + empreinte(cle); while (vues.has(ref.toLowerCase())) ref = ref.slice(0, 32) + '-' + empreinte(cle + ref).slice(0, 7); vues.add(ref.toLowerCase());
      const couts = lignes.map(l => nombre(val(l, 'cout'))).filter(n => n > 0), cons = lignes.map(l => nombre(val(l, 'conseille')) || (col.conseille >= 0 ? nombre(val(l, 'conseille2')) : null)).filter(n => n > 0), poids = lignes.map(l => poidsDe(val(l, 'poids'), col.poids >= 0 ? table.entetes[col.poids] : '')).filter(Boolean);
      const descr = texte(un('description')), rayon = rayonDe(titre, un('categorie'), un('mots')), matiere = texte(un('matiere')).slice(0, 300);
      if (!couts.length) notes.sans_prix++; if (!photos.length) notes.sans_photo++; if (rayon === 'accessoires') notes.fermes++; if (rayon === 'a-classer') notes.a_classer++;
      sortie.push({ ref, titre, marque: texte(un('marque')).slice(0, 60), description: descr.slice(0, 3000), matiere, famille: rayon, photos, poids_g: poids.length ? Math.max(...poids) : 150,
        cout_ht: couts.length ? Math.max(...couts) : null, prix_conseille: cons.length ? Math.max(...cons) : null, nature: natureDe(rayon, titre, un('mots'), matiere, descr.slice(0, 400)), fournisseur, variantes });   // tailles à prix différents : le plus cher, jamais à perte
    }
    return { articles: sortie, notes };
  }
  const lots = (l, n = 60) => Array.from({ length: Math.ceil(l.length / n) }, (x, i) => l.slice(i * n, i * n + n));

  const API = { decoder, lire, colonnes, CHAMPS, articles, lots, nombre, texte, rayonDe, natureDe, simple };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else racine.CATALOGUE = API;
})(typeof window !== 'undefined' ? window : globalThis);

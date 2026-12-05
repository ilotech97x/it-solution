// Boutique, Digital et Marketing (/digital/) et espace client dans le gabarit unique (generer-site.js), 05/12/2026.
// À lancer APRÈS source/build.py (qui réécrit digital/index.html). Idempotent : si digital/index.html est déjà dans le gabarit,
// on relit la copie de travail source/site/digital-brut.html (écrite à la première lecture de la sortie de build.py).
const fs = require('fs');
const path = require('path');
const G = require('./generer-site.js');
const { dir, ecrire, esc } = G;
const src = path.join(dir, '..', '..', 'source', 'site');
const lire = f => fs.readFileSync(f, 'utf8');
const vDe = f => (lire(path.join(dir, f)).length % 9973) + 1;   // version : change avec le fichier

// CSP identiques à celles des pages d'origine
const CSP_SUPABASE = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co https://script.google.com https://script.googleusercontent.com https://formsubmit.co; form-action 'self' https://formsubmit.co; object-src 'none'; base-uri 'self'; upgrade-insecure-requests";

// ---------- boutique ----------
{
  const corps = '<div id="contenu" tabindex="-1"></div>\n' + lire(path.join(src, 'boutique-corps.html'));
  const scripts = [['data.js', vDe('data.js')], ['outils.js', vDe('outils.js')], ['boutique.js', vDe('boutique.js')]].map(([f, v]) => `<script src="/${f}?v=${v}" defer></script>`).join('\n');
  ecrire('boutique.html', { url: 'boutique.html',
    titre: 'Boutique IloTech — vélos et trottinettes électriques, Starlink, caméras, onduleurs | Martinique',
    desc: 'Boutique IloTech en Martinique : vélos à assistance électrique, trottinettes et motos électriques sur commande, kits Starlink, Wi-Fi mesh, caméras, alarmes, onduleurs, PC reconditionnés. Retrait à Ducos ou au Robert, livraison et pose possibles.',
    ogTitre: 'Boutique IloTech — mobilité électrique et matériel tech en Martinique',
    ogDesc: 'Vélos, trottinettes et motos électriques sur commande, Starlink, caméras, onduleurs, PC reconditionnés. Retrait à Ducos ou au Robert.',
    csp: CSP_SUPABASE, cssAvant: ['/boutique.css?v=' + vDe('boutique.css')], css: '/boutique-clair.css?v=' + vDe('boutique-clair.css'),
    corps: corps + '\n' + scripts });
  console.log('boutique.html');
}

// ---------- espace client (page statique, liens légaux gardés par le pied du gabarit) ----------
{
  ecrire('espace-client.html', { url: 'espace-client.html', titre: 'Espace client | IloTech',
    desc: 'Votre espace client IloTech : suivre une demande, ouvrir un devis ou une facture, valider vos publications.',
    csp: CSP_SUPABASE, cssAvant: ['/style.css?v=' + vDe('style.css')], css: '/devis-clair.css?v=' + vDe('devis-clair.css'),
    corps: lire(path.join(src, 'espace-corps.html')).replace('<main class="doc doc-wide" id="main">', '<main class="doc doc-wide" id="contenu">') });
  console.log('espace-client.html');
}

// ---------- /digital/ : sortie de build.py (page « Digital & Marketing »), CSS limité à <main class="dg"> ----------
// Met en portée .dg tous les sélecteurs d'une feuille (sans @keyframes) ; :root → .dg ; body/html ignorés.
function portee(css, p) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const scoper = sel => sel.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    if (/^(body|html)\b/.test(s)) return null;
    if (s === ':root') return p;
    if (/^(header|footer)\b|^\.(haut|marque)\b|^nav\.menu/.test(s)) return null;   // en-tête et pied de l'ancienne page : remplacés par le gabarit
    if (/^[.]cfg-barre/.test(s)) return s;   // barre collante ajoutée par devis.js directement dans <body> : hors .dg
    return p + ' ' + s;
  }).filter(Boolean).join(',');
  let sortie = '', i = 0;
  const bloc = (deb) => { let n = 1, j = deb; while (n && j < css.length) { if (css[j] === '{') n++; else if (css[j] === '}') n--; j++; } return j; };
  while (i < css.length) {
    const o = css.indexOf('{', i); if (o < 0) break;
    const sel = css.slice(i, o).trim();
    const f = bloc(o + 1);
    if (sel.startsWith('@media') || sel.startsWith('@supports')) sortie += sel + '{' + portee(css.slice(o + 1, f - 1), p) + '}\n';
    else if (sel.startsWith('@')) sortie += sel + '{' + css.slice(o + 1, f - 1) + '}\n';
    else { const s = scoper(sel); if (s) sortie += s + '{' + css.slice(o + 1, f - 1) + '}\n'; }
    i = f;
  }
  return sortie;
}
{
  const fp = path.join(dir, 'digital', 'index.html'), brut = path.join(src, 'digital-brut.html');
  let h = lire(fp);
  if (/data-gabarit="site"/.test(h)) h = lire(brut); else fs.writeFileSync(brut, h);
  const un = (re, d) => { const m = h.match(re); if (!m) throw new Error('digital : ' + d + ' introuvable'); return m[1]; };
  const csp = un(/Content-Security-Policy" content="([^"]*)"/, 'CSP');
  const titre = un(/<title>([^<]*)<\/title>/, 'titre').replace(/&amp;/g, '&');
  const desc = un(/<meta name="description" content="([^"]*)"/, 'description').replace(/&amp;/g, '&');
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const tete = h.slice(0, h.indexOf('<body'));
  const css = [...tete.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const main = un(/(<main>[\s\S]*<\/main>)/, 'main');
  const apres = h.slice(h.indexOf('</footer>'));
  const scripts = [...apres.matchAll(/<script(?: src="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g)].filter(m => !/appli\.js/.test(m[1] || '')).map(m => m[0]);
  fs.writeFileSync(path.join(dir, 'digital', 'digital-portee.css'), '/* généré par generer-site-applis.js depuis la sortie de build.py : feuille de /digital/ limitée à .dg */\n' + portee(css, '.dg'));
  const v = n => (lire(path.join(dir, n)).length % 9973) + 1;
  ecrire('digital/index.html', { url: 'digital/', titre, desc,
    ogTitre: titre, ogDesc: desc, image: 'digital/img/studio.jpg', ld, csp,
    cssAvant: ['/digital/digital-portee.css?v=' + v('digital/digital-portee.css')], css: '/digital/digital-clair.css?v=' + v('digital/digital-clair.css'),
    corps: main.replace('<main>', '<main class="dg" id="contenu">') + '\n' + scripts.join('\n') });
  console.log('digital/index.html');
}

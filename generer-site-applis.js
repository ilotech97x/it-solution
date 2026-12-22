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
  ecrire('boutique.html', { url: 'boutique.html', manifeste: '/boutique-manifest.webmanifest', clairSeul: true,
    titre: 'Boutique IloTech — vélos et trottinettes électriques, Starlink, caméras, onduleurs | Martinique',
    desc: 'Boutique IloTech en Martinique : vélos à assistance électrique, trottinettes et motos électriques sur commande, kits Starlink, Wi-Fi mesh, caméras, alarmes, onduleurs, PC reconditionnés. Retrait à Ducos ou au Robert, livraison et pose possibles.',
    ogTitre: 'Boutique IloTech — mobilité électrique et matériel tech en Martinique',
    ogDesc: 'Vélos, trottinettes et motos électriques sur commande, Starlink, caméras, onduleurs, PC reconditionnés. Retrait à Ducos ou au Robert.',
    csp: CSP_SUPABASE, cssAvant: ['/boutique.css?v=' + vDe('boutique.css')], css: '/boutique-clair.css?v=' + vDe('boutique-clair.css'),
    corps: corps + '\n' + scripts });
  console.log('boutique.html');
}

// ---------- Mes demandes (espace client) : demandes envoyées depuis cet appareil, suivi par référence, devis et factures ----------
{
  const carte = (h, c, ico, titre, txt) => `<a class="esp-carte" href="${h}" style="--c:${c}"><span class="esp-ico">${G.ico(ico)}</span><span class="esp-txt"><b>${titre}</b><span>${txt}</span></span>${G.ico('fleche')}</a>`;
  const corps = `<main id="contenu" class="md-page">
  <div class="cadre">
    <div class="pn-tete"><h1>Mes demandes</h1><p>Vos demandes de devis et de rendez-vous, et où elles en sont. Aucun compte à créer.</p></div>
    <div class="md-grille">
      <section class="md-bloc" aria-labelledby="mdListe"><h2 id="mdListe">Envoyées depuis cet appareil</h2><ul class="md-liste" id="mesDemandes"><li class="md-vide">Chargement…</li></ul></section>
      <section class="md-bloc" aria-labelledby="mdSuivi"><h2 id="mdSuivi">Suivre une demande</h2>
        <form class="md-suivi" id="suiviForm" data-endpoint="${esc(G.CONFIG.endpoint)}" data-statuts="${esc(JSON.stringify(G.SUIVI))}">
          <div class="pn-champ"><label for="sRef">Numéro de suivi</label><input id="sRef" name="ref" autocapitalize="characters" autocomplete="off" placeholder="RDV-261204-AB12" required></div>
          <div class="pn-champ"><label for="sTel">4 derniers chiffres de votre téléphone</label><input id="sTel" name="tel" inputmode="numeric" maxlength="4" autocomplete="off" required></div>
          <button class="bt bt-plein" type="submit">Voir où en est ma demande</button>
        </form>
        <div id="suiviRes" aria-live="polite"></div>
      </section>
    </div>
    <div class="esp-grille">
      ${carte('/nexora/#/client', '#8067F5', 'document', 'Mon devis ou ma facture', 'Avec la référence et le code d’accès écrits sur votre document : le lire, le signer, suivre les paiements.')}
      ${carte('/digital/espace/', '#a855f7', 'partage', 'Mon espace Studio', 'Clients du Studio : relire et valider vos publications sur les réseaux sociaux.')}
      ${carte('/', '#22c55e', 'panier', 'Nouvelle demande', 'Choisissez vos services, puis un devis gratuit ou un rendez-vous.')}
    </div>
  </div>
</main>`;
  ecrire('espace-client.html', { url: 'espace-client.html', court: 'Mes demandes', titre: 'Mes demandes et suivi | IloTech',
    desc: 'Vos demandes IloTech : suivre un devis ou un rendez-vous avec votre numéro, ouvrir un devis ou une facture, valider vos publications.',
    csp: G.CSP_ENVOI, corps });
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
  // 22/12 : la page Digital se modifie DANS source/site/digital-brut.html (retouches du 18/12 : accessibilité, vitesse, WhatsApp). Avant, chaque build les effaçait.
  // Pour repartir du modèle de build.py : supprimer digital-brut.html puis relancer le build.
  if (fs.existsSync(brut)) h = lire(brut); else fs.writeFileSync(brut, h);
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
  ecrire('digital/index.html', { url: 'digital/', manifeste: '/digital/manifest.webmanifest', clairSeul: true, titre, desc,
    ogTitre: titre, ogDesc: desc, image: 'digital/img/studio.jpg', ld, csp,
    cssAvant: ['/digital/digital-portee.css?v=' + v('digital/digital-portee.css')], css: '/digital/digital-clair.css?v=' + v('digital/digital-clair.css'),
    corps: main.replace('<main>', '<main class="dg" id="contenu">') + '\n' + scripts.join('\n') });
  console.log('digital/index.html');
}

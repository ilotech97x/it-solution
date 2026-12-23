/* Pages de contenu d'ilo-tech.com dans le gabarit unique (refonte du 05/12/2026) :
   légales (textes dans source/site/legal-*.html), 404, conseils + 4 guides, services/tarifs, outils gratuits.
   Lancé par generer-pages.js (après generer-site.js) ; seul :  node generer-site-pages.js */
const fs = require('fs');
const path = require('path');
const G = require('./generer-site.js');
const { dir, ecrire, esc, ico, S, SITE, TEL, TEL_INT, WA, CONFIG, SERVICES, fil, filLd, faqLd, finale, lignesSvc, CHOIX_POLES, POLE_PAGE, V, CATALOGUE, PH_PAGE, PH_SVC, illuHero, illuCarte, collant, bandeConfiance } = G;
const { PAGES, GUIDES } = require('./contenu-pages.js');
// articles écrits à la main (pages à part, jamais régénérées) : seulement listés ici
const ARTICLES_SEULS = [
  ['pc-lent-martinique', 'PC lent en Martinique : 7 causes et solutions simples', 'Les causes les plus fréquentes, les gestes simples à essayer et quand appeler un technicien.'],
  ['wifi-chambre-martinique', 'Wi-Fi faible dans la chambre en Martinique : solutions', 'Placement de la box, bande 2,4 GHz, répéteur, point d’accès ou mesh : quoi choisir chez vous.'],
];
const SRC = path.join(dir, '..', '..', 'source', 'site');
const slugger = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- pages légales : contenu repris tel quel de source/site/legal-<nom>.html ----------
const LEGALES = {
  'cgv': { titre: 'Conditions générales de vente | IloTech', desc: 'Conditions générales de vente d’IloTech : devis, paiement, garanties légales, droit de rétractation, médiation.', court: 'Conditions générales de vente' },
  'confidentialite': { titre: 'Politique de confidentialité | IloTech', desc: 'Comment IloTech utilise les informations transmises via le site : données collectées, durée, destinataires, vos droits.', court: 'Politique de confidentialité' },
  'mentions-legales': { titre: 'Mentions légales | IloTech', desc: 'Mentions légales du site ilo-tech.com : éditeur, hébergement, médiation de la consommation, propriété intellectuelle.', court: 'Mentions légales' },
  'credits-photos': { titre: 'Crédits photos de la boutique | IloTech', desc: 'Auteurs et licences des photos libres de droits utilisées dans la boutique IloTech.', court: 'Crédits photos' },
};
const pageLegale = nom => {
  const o = LEGALES[nom];
  let c = fs.readFileSync(path.join(SRC, 'legal-' + nom + '.html'), 'utf8');
  const h1 = (c.match(/<h1>([\s\S]*?)<\/h1>/) || [0, o.court])[1];
  c = c.replace(/\s*<h1>[\s\S]*?<\/h1>/, '');
  const titres = [];
  c = c.replace(/<h2( id="([^"]+)")?>([\s\S]*?)<\/h2>/g, (m, a, id, t) => {
    id = id || 's-' + slugger(t.replace(/<[^>]+>/g, ''));
    titres.push([id, t]);
    return `<h2 id="${id}">${t}</h2>`;
  });
  const somm = titres.length > 4 ? `<nav class="sommaire" aria-label="Sommaire"><b>Sommaire</b><ol>${titres.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>` : '';
  const ariane = [[o.court]];
  const corps = `<main id="contenu">
  <section class="sp-ouv page-texte">
    <div class="cadre">
      ${fil(ariane)}
      <h1>${h1}</h1>
      ${somm}
      <div class="prose">
${c}
      </div>
    </div>
  </section>
</main>`;
  ecrire(nom + '.html', { url: nom + '.html', titre: o.titre, desc: o.desc, ld: [filLd(ariane)], corps });
};
Object.keys(LEGALES).forEach(pageLegale);

// ---------- 404 ----------
{
  const corps = `<main id="contenu">
  <section class="sp-ouv page-texte">
    <div class="cadre">
      <p class="sur">Erreur 404</p>
      <h1>Cette page n’existe pas</h1>
      <p class="chapo">Elle a peut-être été déplacée. Voici où trouver ce que vous cherchez.</p>
      <div class="actions"><a class="bt bt-plein" href="/">Retour à l’accueil</a><a class="bt bt-ligne" href="/panier.html?kind=devis">Demander un devis</a></div>
      <ul class="liens-detail">${['informatique', 'reseau', 'energie', 'securite', 'formation', 'entreprises', 'digital'].map(id => `<li><a href="${POLE_PAGE[id]}"><span>${esc(CHOIX_POLES.find(p => p.id === id).nom)}</span>${ico('fleche')}</a></li>`).join('')}</ul>
    </div>
  </section>
</main>`;
  ecrire('404.html', { url: '404.html', titre: 'Page introuvable | IloTech', desc: 'Cette page n’existe pas ou a été déplacée.', ld: [], corps, robots: 'noindex' });
}

// ---------- conseils + guides ----------
const guideDe = g => PAGES.find(p => p.slug === g.service);
{
  const ariane = [['Conseils']];
  const corps = `<main id="contenu">
  <section class="sp-ouv">
    <div class="cadre">
      ${fil(ariane)}
      <h1>Conseils et guides</h1>
      <p class="chapo">Des explications simples pour bien choisir, bien installer et rester en sécurité, pensées pour la Martinique.</p>
    </div>
  </section>
  <section class="bloc bloc-blanc"><div class="cadre">
    <ul class="cartes-detail">${GUIDES.map(g => `<li><a href="/${g.slug}.html">${PH_PAGE[g.service] ? illuCarte(PH_PAGE[g.service]) : ''}<span class="cd-txt"><b>${esc(g.h1)}</b><small>${esc(g.chapo)}</small></span>${ico('fleche')}</a></li>`).join('')}${ARTICLES_SEULS.map(([u, t, d]) => `<li><a href="/${u}.html"><span class="cd-txt"><b>${esc(t)}</b><small>${esc(d)}</small></span>${ico('fleche')}</a></li>`).join('')}</ul>
    <p class="suite-outils"><a href="/outils-gratuits.html">Outils gratuits : QR code, mot de passe, onduleur ${ico('fleche')}</a></p>
  </div></section>
  ${finale('Une question ? On vous répond.', '/panier.html?kind=devis')}
  ${collant()}
</main>`;
  ecrire('conseils.html', { url: 'conseils.html', court: 'Conseils', titre: 'Conseils informatique, Starlink et sécurité en Martinique | IloTech',
    desc: 'Guides pratiques IloTech : Starlink en Martinique, coupures de courant, arnaques par SMS. Des conseils simples pour vos appareils, votre internet et votre sécurité.', ld: [filLd(ariane)], corps });
}
GUIDES.forEach(g => {
  const url = g.slug + '.html', srv = guideDe(g), ariane = [['Conseils', '/conseils.html'], [g.h1]];
  const ld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, inLanguage: 'fr-FR', mainEntityOfPage: SITE + url, image: SITE + 'img/og-ilotech.jpg',
      datePublished: '2026-10-24', dateModified: '2026-12-18',
      author: { '@type': 'Organization', name: 'IloTech', url: SITE }, publisher: { '@type': 'Organization', name: 'IloTech', logo: { '@type': 'ImageObject', url: SITE + 'img/logo-ilo.png' } } },
    filLd(ariane), faqLd(g.faq)];
  const corps = `<main id="contenu">
  <section class="sp-ouv page-texte sp-v4">
    <div class="cadre">
      ${fil(ariane)}
      <div class="sp-haut${srv && PH_PAGE[srv.slug] ? ' avec-photo' : ''}"><div>
      <p class="sur">Guide pratique</p>
      <h1>${esc(g.h1)}</h1>
      <p class="chapo">${esc(g.chapo)}</p>
      ${srv ? `<div class="actions"><a class="bt bt-plein" href="/${srv.slug}.html">${esc(srv.h1)} ${ico('fleche')}</a><a class="bt bt-ligne" href="${srv.services ? '/panier.html?svc=' + srv.services[0] : '/panier.html?kind=devis'}">Demander un devis</a></div>` : ''}
      </div>${srv && PH_PAGE[srv.slug] ? illuHero(PH_PAGE[srv.slug], 'illu-hero') : ''}</div>
    </div>
  </section>
  ${bandeConfiance()}
  <article class="bloc bloc-blanc"><div class="cadre">
    <nav class="sommaire" aria-label="Sommaire"><b>Sommaire</b><ol>${g.sections.map(([t], i) => `<li><a href="#s${i + 1}">${esc(t)}</a></li>`).join('')}<li><a href="#faq">Questions fréquentes</a></li></ol></nav>
    <div class="prose">
      ${g.sections.map(([t, ps], i) => `<h2 id="s${i + 1}">${esc(t)}</h2>${ps.map(x => `<p>${esc(x)}</p>`).join('')}`).join('\n      ')}
      <h2 id="faq">Questions fréquentes</h2>
    </div>
    <div class="faq faq-prose">${g.faq.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}</div>
  </div></article>
  <section class="bloc"><div class="cadre">
    <div class="tete"><h2>Autres conseils</h2><p>D’autres guides pratiques, pensés pour la Martinique.</p></div>
    <ul class="liens-detail">${GUIDES.filter(x => x !== g).map(x => `<li><a href="/${x.slug}.html"><span>${esc(x.h1)}</span>${ico('fleche')}</a></li>`).join('')}<li><a href="/services.html"><span>Tous nos services et tarifs</span>${ico('fleche')}</a></li></ul>
  </div></section>
  ${finale(srv ? 'Besoin d’un coup de main ?' : 'Une question ? On vous répond.', srv && srv.services ? '/panier.html?svc=' + srv.services[0] : '/panier.html?kind=devis')}
  ${collant()}
</main>`;
  ecrire(url, { url, titre: g.titre, desc: g.desc, ld, corps });
});

// ---------- services et tarifs ----------
{
  const ariane = [['Services et tarifs']];
  const classes = new Set();
  const sections = CHOIX_POLES.map(p => {
    p.svc.forEach(id => classes.add(id));
    if (!p.svc.length) return `<section class="bloc${CHOIX_POLES.indexOf(p) % 2 ? ' bloc-blanc' : ''}" id="${p.id}" aria-labelledby="t-${p.id}"><div class="cadre">
      <div class="tete"><h2 id="t-${p.id}">${esc(p.nom)}</h2><p>Vélos et trottinettes électriques, kits Starlink, caméras, ordinateurs reconditionnés.</p></div>
      <p><a class="bt bt-ligne" href="/boutique.html">Voir la boutique ${ico('fleche')}</a></p></div></section>`;
    return `<section class="bloc${CHOIX_POLES.indexOf(p) % 2 ? ' bloc-blanc' : ''}" id="${p.id}" aria-labelledby="t-${p.id}" style="--t:${(CATALOGUE.find(x => x.id === p.id) || {}).couleur || ''}"><div class="cadre">
      <div class="tete tete-univ">${(d => d && d.photo ? illuCarte(d.photo.replace('-s.webp', ''), 'illu-carte illu-entete') : '')(CATALOGUE.find(x => x.id === p.id))}<h2 id="t-${p.id}">${esc(p.nom)}</h2><p>${p.svc.length} services. <a href="${POLE_PAGE[p.id]}">Voir la page ${esc(p.nom.toLowerCase())}</a>.</p></div>
      <table class="table table-svc"><tbody>${lignesSvc(p.svc)}</tbody></table></div></section>`;
  });
  const corps = `<main id="contenu">
  <section class="sp-ouv">
    <div class="cadre">
      ${fil(ariane)}
      <h1>Services et tarifs</h1>
      <p class="chapo">Tous nos services, avec le prix de départ. ${esc(CONFIG.mentionPrix)}. Le prix exact est annoncé sur le devis, avant l’intervention. Les petites photos sont des illustrations.</p>
      <ul class="ancres">${CHOIX_POLES.map(p => `<li><a href="#${p.id}">${esc(p.nom)}</a></li>`).join('')}</ul>
    </div>
  </section>
  ${bandeConfiance()}
  ${sections.join('\n  ')}
  ${finale('Pas sûr de ce qu’il vous faut ?', '/panier.html?kind=devis')}
  ${collant()}
</main>`;
  ecrire('services.html', { url: 'services.html', court: 'Services et tarifs', titre: 'Services et tarifs informatique en Martinique | IloTech',
    desc: 'Tous les services d’IloTech avec leurs prix : dépannage, installation Starlink, Wi-Fi, caméras, cours, maintenance entreprise, sites et marketing. Devis gratuit.',
    ld: [filLd(ariane), { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Services IloTech', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.nom })) }], corps });
}

// ---------- outils gratuits (outils-gratuits.js : QR code, mot de passe, onduleur) ----------
{
  const ariane = [['Conseils', '/conseils.html'], ['Outils gratuits']];
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  const corps = `<main id="contenu">
  <section class="sp-ouv page-texte">
    <div class="cadre">
      ${fil(ariane)}
      <h1>Outils gratuits</h1>
      <p class="chapo">Des outils simples pour le quotidien. Tout se passe dans votre navigateur : rien n’est envoyé ni enregistré chez nous.</p>
      <section class="outil" id="o1"><h2>Générateur de QR code</h2>
        <p class="muted">Pour votre carte de visite, votre vitrine, un menu ou le Wi-Fi des invités.</p>
        <div class="outil-ligne"><label>Adresse ou texte<input id="qrTexte" value="https://ilo-tech.com" maxlength="500"></label><button type="button" class="bt bt-plein" id="qrBtn">Créer le QR code</button></div>
        <div id="qrRendu" class="qr-rendu" aria-live="polite"></div><a id="qrDl" class="bt bt-ligne" hidden download="qr-code.png">Télécharger l’image</a></section>
      <section class="outil" id="o2"><h2>Générateur de mot de passe</h2>
        <p class="muted">Un mot de passe différent et solide pour chaque compte : c’est la meilleure protection contre le piratage.</p>
        <div class="outil-ligne"><label>Longueur <input id="mdpLong" type="number" min="12" max="64" value="16"></label>
          <label class="p-check"><input id="mdpSym" type="checkbox" checked> Symboles</label><button type="button" class="bt bt-plein" id="mdpBtn">Générer</button></div>
        <p class="mdp"><code id="mdpRes">—</code> <button type="button" class="bt bt-ligne bt-petit" id="mdpCopie">Copier</button></p></section>
      <section class="outil" id="o3"><h2>Quel onduleur me faut-il ?</h2>
        <p class="muted">Cochez ce que vous voulez garder allumé pendant une coupure de courant.</p>
        <div id="ondListe" class="ond-liste"></div>
        <p class="ond-res" id="ondRes" aria-live="polite"></p>
        <p class="muted small">Estimation indicative. <a href="/onduleur-coupure-courant-martinique.html">Nous choisissons et installons le bon modèle</a>.</p></section>
      <h2 class="h-suite">Besoin d’aide ?</h2>
      <ul class="liens-detail"><li><a href="/guide-arnaques-sms-martinique.html"><span>Reconnaître les arnaques</span>${ico('fleche')}</a></li><li><a href="/guide-coupures-courant-martinique.html"><span>Protéger son matériel des coupures</span>${ico('fleche')}</a></li><li><a href="/installation-starlink-martinique.html"><span>Installation Starlink</span>${ico('fleche')}</a></li><li><a href="/services.html"><span>Tous nos services et tarifs</span>${ico('fleche')}</a></li></ul>
    </div>
  </section>
</main>
<script src="${CDN}" integrity="sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
<script src="/outils-gratuits.js?v=${V}"></script>`;
  ecrire('outils-gratuits.html', { url: 'outils-gratuits.html', titre: 'Outils gratuits : QR code, mot de passe, onduleur | IloTech',
    desc: 'Outils gratuits IloTech : créer un QR code, générer un mot de passe solide, calculer l’onduleur qu’il vous faut contre les coupures de courant. Tout fonctionne dans votre navigateur.',
    csp: G.CSP.replace("script-src 'self'", "script-src 'self' https://cdnjs.cloudflare.com"),
    ld: [filLd(ariane), { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Outils gratuits IloTech', itemListElement: ['Générateur de QR code', 'Générateur de mot de passe', 'Calculateur d’onduleur'].map((n, i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: SITE + 'outils-gratuits.html#o' + (i + 1) })) }], corps });
}
console.log('pages de contenu : ' + Object.keys(LEGALES).length + ' légales, 404, conseils, ' + GUIDES.length + ' guides, services, outils gratuits');

// Page « Votre commerce répond même fermé » (02/01/2027, mission business de Muse, priorité 1) : démonstration personnalisée par commerce.
// Lancée par source/build.py après generer-site-applis.js. Aucun prix écrit ici : tout vient de data.js (déjà publié sur le site).
// Lien personnalisé : /commerces.html#n=Nom&a=activite&v=Commune (après le # : rien n'est envoyé au serveur). Liste des activités : commerces.js
const fs = require('fs');
const path = require('path');
const G = require('./generer-site.js');
const { dir, ecrire, esc } = G;
const v = f => require('crypto').createHash('md5').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 8);
const S = id => { const s = G.SERVICES.find(x => x.id === id); if (!s) throw new Error('service inconnu : ' + id); return s; };
const opt = (id, o) => { const x = S(id).options.find(y => y[0] === o); if (!x) throw new Error('option inconnue : ' + id + '/' + o); return x[2]; };
const eur = n => n.toLocaleString('fr-FR') + ' €';

// ce que l'on met en place, dans l'ordre où un client le rencontre
const ETAPES = [
  { ico: 'loupe', t: 'On vous trouve', d: 'Fiche Google complète : horaires, photos, itinéraire, avis.', prix: 'dès ' + eur(S('marketing').base + opt('marketing', 'google')), detail: 'bilan de visibilité compris', lien: '/panier.html?svc=marketing&opt=google' },
  { ico: 'partage', t: 'On a envie de venir', d: 'Vos réseaux publient chaque semaine, même quand vous êtes occupé.', prix: 'dès ' + eur(S('reseaux').base) + ' par mois', detail: 'sans engagement', lien: '/panier.html?svc=reseaux' },
  { ico: 'etincelle', t: 'On vous écrit, ça répond', d: 'L’assistant répond sur WhatsApp ou sur votre site avec vos informations, et vous passe la main.', prix: 'dès ' + eur(S('iapro').base + opt('iapro', 'assistant')), detail: 'bilan et formation compris', lien: '/panier.html?svc=iapro&opt=assistant' },
  { ico: 'document', t: 'Le devis part tout seul', d: 'Demandes rangées, devis préparés, relances faites. Vous relisez, vous validez.', prix: 'dès ' + eur(S('iapro').base + opt('iapro', 'auto')), detail: 'bilan et formation compris', lien: '/panier.html?svc=iapro&opt=auto' },
];
const QUESTIONS = [
  ['Est-ce que je perds la main ?', 'Non. L’assistant répond seulement avec les informations que vous lui donnez. Dès qu’une demande sort de là, il vous la transmet et prévient le client.'],
  ['Mes clients savent-ils qu’ils parlent à un assistant ?', 'Oui, il se présente comme l’assistant de votre commerce. C’est plus honnête, et cela évite les malentendus.'],
  ['Il me faut un site internet ?', 'Non. Un numéro WhatsApp suffit pour commencer. Si vous avez déjà un site, l’assistant peut aussi y répondre.'],
  ['Combien de temps avant que ça marche ?', 'Nous fixons la date avec vous après le bilan, quand vos horaires, vos prix et vos réponses sont prêts.'],
];

const corps = `<main id="contenu" class="co">
<section class="co-haut" aria-label="Démonstration">
  <div class="cadre co-grille">
    <div class="co-txt">
      <h1>Votre commerce répond, même fermé.</h1>
      <p class="co-intro">Écrivez le nom de votre commerce, puis posez-lui une question comme le ferait un client.</p>
      <form class="co-form" id="coForm" autocomplete="off">
        <div class="co-champ co-large"><label for="coNom">Nom du commerce</label><input id="coNom" name="n" maxlength="48" placeholder="Chez Léa"></div>
        <div class="co-champ"><label for="coAct">Activité</label><select id="coAct" name="a"></select></div>
        <div class="co-champ"><label for="coVille">Commune</label><input id="coVille" name="v" maxlength="30" placeholder="Ducos" list="coVilles"><datalist id="coVilles">${G.COMMUNES.map(c => `<option value="${esc(c[0])}">`).join('')}</datalist></div>
      </form>
      <div class="co-act"><a class="bt bt-wa" id="coWa" href="${esc(G.WA)}" target="_blank" rel="noopener" data-mesure="Commerces : WhatsApp">Je le veux pour mon commerce</a>
        <button type="button" class="bt bt-ligne" id="coPartage" data-mesure="Commerces : partager la démo">Envoyer cette démo</button></div>
      <p class="co-dit" id="coDit" role="status" aria-live="polite"></p>
    </div>
    <div class="co-tel" aria-label="Exemple de conversation">
      <div class="co-ecran">
        <div class="co-barre"><span class="co-heure">21:47</span><span class="co-ferme">Fermé</span></div>
        <div class="co-tete"><span class="co-rond" id="coRond" aria-hidden="true">C</span><span><b id="coTitre">Chez Léa</b><small>Assistant du commerce</small></span></div>
        <div class="co-fil" id="coFil" aria-live="polite"></div>
        <div class="co-choix" id="coChoix" aria-label="Questions à essayer"></div>
      </div>
      <p class="co-note">Exemple. Le vôtre répondra avec vos horaires, vos prix et vos mots.</p>
      <p class="co-note"><a class="bt bt-ligne" id="coVrai" href="/assistant/?demo=resto" target="_blank" rel="noopener" data-mesure="Commerces : écrire à l’assistant">Écrivez-lui vous-même</a></p>
    </div>
  </div>
</section>

<section class="bloc bloc-blanc" aria-labelledby="coChemin">
  <div class="cadre">
    <h2 id="coChemin">Du client qui cherche au client qui paie</h2>
    <p class="co-sous">Commencez par une seule étape. Les prix sont ceux du site, le devis est gratuit.</p>
    <ol class="co-etapes">${ETAPES.map(e => `<li><span class="co-ico">${G.ico(e.ico)}</span><h3>${e.t}</h3><p>${e.d}</p><p class="co-prix"><b>${e.prix}</b><small>${e.detail}</small></p><a href="${e.lien}" data-mesure="Commerces : ${e.t}">Ajouter au panier</a></li>`).join('')}</ol>
  </div>
</section>

<section class="bloc" aria-labelledby="coQ">
  <div class="cadre co-faq"><h2 id="coQ">Ce que les commerçants demandent</h2>
    <div>${QUESTIONS.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}</div>
  </div>
</section>
</main>`;
ecrire('commerces.html', { url: 'commerces.html', court: 'Commerces', titre: 'Votre commerce répond même fermé : assistant WhatsApp, réseaux et Google | IloTech Martinique',
  desc: 'Essayez la démonstration avec le nom de votre commerce : un assistant répond à vos clients sur WhatsApp, vos réseaux publient chaque semaine, vos devis se préparent. Martinique, devis gratuit.',
  ogTitre: 'Votre commerce répond, même fermé', ogDesc: 'Écrivez le nom de votre commerce et posez-lui une question comme un client.',
  css: '/commerces.css?v=' + v('commerces.css'), js: '/commerces.js?v=' + v('commerces.js'), corps,
  ld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QUESTIONS.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }] });

// plan du site : une ligne, une seule fois
const plan = path.join(dir, 'sitemap.xml'); let x = fs.readFileSync(plan, 'utf8');
if (!x.includes('/commerces.html<')) fs.writeFileSync(plan, x.replace('</urlset>', `  <url><loc>${G.CONFIG.siteUrl.replace(/\/?$/, '/')}commerces.html</loc><lastmod>2027-01-02</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>\n</urlset>`));
console.log('commerces.html');

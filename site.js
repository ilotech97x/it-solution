/* Page d'accueil d'ilo-tech.com (refonte du 05/12/2026).
   1) Anciens liens de l'outil de devis (/?cat=…, /?svc=…, /#filtre=…, /#suivi) : envoyés vers devis.html, qui les comprend toujours.
   2) Menu sur téléphone. 3) « Ouvert maintenant » ou prochain horaire d'ouverture, heure de Martinique. */
(function () {
  'use strict';
  var q = location.search, h = location.hash;
  if (/^\/(index\.html)?$/.test(location.pathname) && (/[?&](cat|svc|pole|ref|offre|q)=/.test(q) || /^#(filtre=|suivi|devis|rdv)/.test(h))) { location.replace('/devis.html' + q + h); return; }

  document.addEventListener('DOMContentLoaded', function () {
    var ent = document.getElementById('ent'), bt = ent && ent.querySelector('.burger');
    if (bt) {
      bt.addEventListener('click', function () {
        var ouvert = ent.classList.toggle('ouvert');
        bt.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        bt.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      });
      ent.addEventListener('click', function (e) { if (e.target.closest('.menu a')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ent.classList.contains('ouvert')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); bt.focus(); } });
    }

    selecteur();
    reparation();
    var d = document.querySelector('#dispo[data-horaires]');   // sur devis.html, #dispo appartient à app.js
    if (!d) return;
    var H; try { H = JSON.parse(d.getAttribute('data-horaires')); } catch (e) { return; }
    var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    var mq = new Date(Date.now() - 4 * 3600 * 1000);   // Martinique : UTC-4 toute l'année
    var j = mq.getUTCDay(), heure = mq.getUTCHours() + mq.getUTCMinutes() / 60, plage = H[j];
    var txt = d.querySelector('span');
    if (plage && heure >= plage[0] && heure < plage[1]) { txt.textContent = 'Ouvert maintenant, jusqu’à ' + plage[1] + ' h'; return; }
    d.classList.add('ferme');
    for (var k = 0; k < 8; k++) {
      var jj = (j + k) % 7, p = H[jj];
      if (!p || (k === 0 && heure >= p[0])) continue;
      txt.textContent = 'Fermé · ouvre ' + (k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : JOURS[jj]) + ' à ' + p[0] + ' h';
      return;
    }
  });

  /* Sélecteur rapide : on tape quelques mots (« pc lent », « wifi », « cambriolage »…) ou on choisit un domaine,
     la liste se met à jour tout de suite. Sans JavaScript : les domaines sont des liens et « les plus demandés » restent visibles. */
  function selecteur() {
    var bloc = document.getElementById('choix'), src = document.getElementById('choixDonnees');
    if (!bloc || !src) return;
    var D; try { D = JSON.parse(src.textContent); } catch (e) { return; }
    var champ = document.getElementById('choixQ'), liste = document.getElementById('choixRes'), aide = document.getElementById('choixAide');
    var boutons = bloc.querySelectorAll('.choix-pole'), depart = liste.innerHTML, pole = '';
    var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`-]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
    var ech = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var fleche = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var nomPole = {}; D.poles.forEach(function (p) { nomPole[p.id] = p.nom; });
    // index : pour chaque service, ses mots (nom, description, formulations de INTENTIONS)
    var index = {};
    Object.keys(D.svc).forEach(function (id) { index[id] = norm(D.svc[id][0] + ' ' + D.svc[id][1]); });
    D.mots.forEach(function (m) { m[1].forEach(function (id) { if (index[id] !== undefined) index[id] += ' ' + m[0].map(norm).join(' '); }); });
    // distance d'édition limitée (fautes de frappe : « camra », « strlink »)
    var proche = function (a, b) {
      if (Math.abs(a.length - b.length) > 1) return false;
      var i = 0, j = 0, ecarts = 0;
      while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++ecarts > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
      return ecarts + (a.length - i) + (b.length - j) <= 1;
    };
    var chercher = function (q) {
      var mots = norm(q).split(' ').filter(function (m) { return m.length > 1 && !/^(le|la|les|un|une|des|de|du|mon|ma|mes|je|veux|faire|pour|et|a|au|aux|en|sur|plus|pas|ne|est|il|elle|qui|que|on|me|se|avec)$/.test(m); });
      if (!mots.length) return [];
      var scores = [];
      Object.keys(index).forEach(function (id) {
        var txt = index[id], mt = txt.split(' '), sc = 0;
        mots.forEach(function (m, k) {
          var dernier = k === mots.length - 1;
          if ((' ' + txt + ' ').indexOf(' ' + m + ' ') >= 0) sc += 3;
          else if (mt.some(function (w) { return w.indexOf(m) === 0 && (dernier || m.length > 3); })) sc += 2;
          else if (m.length > 4 && mt.some(function (w) { return proche(m, w); })) sc += 1;
        });
        if (norm(D.svc[id][0]).indexOf(mots[0]) === 0) sc += 2;   // le nom du service commence par le premier mot
        D.mots.forEach(function (f) {   // formulation reconnue : le premier service de la liste est le plus probable
          var k = f[1].indexOf(id); if (k < 0) return;
          var qq = ' ' + norm(q) + ' ';
          if (f[0].some(function (x) { return x.indexOf(' ') > 0 && qq.indexOf(' ' + norm(x) + ' ') >= 0; })) sc += k === 0 ? 4 : 3;
          else if (f[0].some(function (x) { return x.indexOf(' ') < 0 && qq.indexOf(' ' + x + ' ') >= 0; })) sc += k === 0 ? 1 : 0;
        });
        if (sc) scores.push([sc, id]);
      });
      scores.sort(function (a, b) { return b[0] - a[0]; });
      var max = scores.length ? scores[0][0] : 0;
      return scores.filter(function (s) { return s[0] >= max / 2; }).slice(0, 6).map(function (s) { return s[1]; });
    };
    var ligne = function (id, avecPole) {
      var x = D.svc[id];
      return '<li><a href="' + ech(x[3]) + '" data-mesure="Sélecteur : ' + ech(x[0]).slice(0, 26) + '"><span>' + ech(x[0]) + '<small>' + ech(avecPole ? nomPole[x[4]] + ' · ' + x[1] : x[1]) + '</small></span>'
        + '<span class="px">' + (x[2] === 'Gratuit' ? '<b>Gratuit</b>' : 'dès <b>' + ech(x[2]) + '</b>') + '</span>' + fleche + '</a></li>';
    };
    var montrer = function (html, titre) { liste.innerHTML = html; aide.textContent = titre; };
    var appuyer = function (id) { for (var i = 0; i < boutons.length; i++) boutons[i].setAttribute('aria-pressed', boutons[i].getAttribute('data-pole') === id ? 'true' : 'false'); };
    var afficherPole = function (id) {
      pole = id; appuyer(id);
      if (!id) return montrer(depart, 'Les plus demandés :');
      if (id === 'boutique') return montrer(D.boutique.map(function (b) { return '<li><a href="boutique.html" data-mesure="Sélecteur : boutique"><span>' + ech(b[0]) + '<small>' + ech(b[1]) + '</small></span>' + fleche + '</a></li>'; }).join('') + '<li class="tout"><a href="boutique.html"><span>Ouvrir la boutique</span>' + fleche + '</a></li>', 'Boutique : retrait à Ducos ou au Robert');
      var p = D.poles.filter(function (x) { return x.id === id; })[0];
      montrer(p.svc.map(function (s) { return ligne(s, false); }).join(''), p.nom + ' : ' + p.svc.length + ' services');
    };
    var majRecherche = function () {
      var q = champ.value;
      if (!norm(q)) return afficherPole(pole);
      appuyer('');
      var r = chercher(q);
      if (!r.length) return montrer('<li class="choix-vide">Rien de précis pour « ' + ech(q) + ' ». <a href="devis.html">Décrivez-nous votre besoin</a>, on vous répond avec un prix.</li>', 'Aucun service trouvé');
      var repa = /(iphone|samsung|galaxy|xiaomi|redmi|huawei|oppo|pixel|ipad|tablette|telephone|smartphone|portable|macbook|ecran|batterie|charge)/.test(norm(q)) && document.querySelector('.choix-repa')
        ? '<li class="tout"><a href="#" data-ouvrir-repa="1"><span>Choisir mon modèle et ma panne<small>Le prix de la réparation tout de suite</small></span>' + fleche + '</a></li>' : '';
      montrer(repa + r.map(function (id) { return ligne(id, true); }).join(''), r.length === 1 ? '1 service correspond' : r.length + ' services correspondent');
    };
    for (var i = 0; i < boutons.length; i++) boutons[i].addEventListener('click', function (e) {
      e.preventDefault(); champ.value = '';
      var id = this.getAttribute('data-pole'); afficherPole(pole === id ? '' : id);
    });
    champ.addEventListener('input', majRecherche);
    liste.addEventListener('click', function (e) { var a = e.target.closest('[data-ouvrir-repa]'); if (a) { e.preventDefault(); champ.value = ''; var r = document.querySelector('.choix-repa'); if (r) r.click(); } });
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { champ.value = ''; afficherPole(''); }
      if (e.key === 'ArrowDown') { var a = liste.querySelector('a'); if (a) { e.preventDefault(); a.focus(); } }
    });
    liste.addEventListener('keydown', function (e) {
      var liens = [].slice.call(liste.querySelectorAll('a')), k = liens.indexOf(document.activeElement);
      if (k < 0) return;
      if (e.key === 'ArrowDown' && liens[k + 1]) { e.preventDefault(); liens[k + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (liens[k - 1] || champ).focus(); }
    });
    bloc.querySelector('form').addEventListener('submit', function (e) {   // Entrée : premier résultat
      var a = liste.querySelector('a:not([data-ouvrir-repa])'); e.preventDefault();
      location.href = norm(champ.value) && a ? a.href : 'devis.html';
    });
  }

  /* Réparation : appareil → modèle → panne → prix (données #repaDonnees, générées depuis appareils.js et data.js).
     Le prix affiché = service + option, comme dans le devis ; le lien final ouvre le devis avec tout déjà rempli. */
  function reparation() {
    var src = document.getElementById('repaDonnees');
    if (!src) return;
    var R; try { R = JSON.parse(src.textContent); } catch (e) { return; }
    var ech = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var eur = function (n) { return (Math.round(n * 100) / 100).toString().replace('.', ',') + ' €'; };
    var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

    var monter = function (zone, groupes, auRetour) {
      var st = { app: null, marque: '', modele: '', panne: null };
      var apps = R.appareils.filter(function (a) { return groupes.indexOf(a.id) >= 0; });
      if (apps.length === 1) st.app = apps[0];
      var nomAppareil = function () { return [st.app && (st.app.marque || st.marque), st.modele || (st.app && !st.app.marque && !st.marque ? st.app.nom : '')].filter(Boolean).join(' ') || (st.app ? st.app.nom : ''); };
      var etapes = function () {
        var l = [];
        if (st.app) l.push('<li>Appareil : <b>' + ech(st.app.nom) + '</b> <button type="button" data-retour="app">modifier</button></li>');
        if (st.modele || st.marque) l.push('<li>Modèle : <b>' + ech(st.modele || st.marque) + '</b> <button type="button" data-retour="modele">modifier</button></li>');
        if (st.panne) l.push('<li>Panne : <b>' + ech(st.panne[1]) + '</b> <button type="button" data-retour="panne">modifier</button></li>');
        return l.length ? '<ul class="repa-etapes">' + l.join('') + '</ul>' : '';
      };
      var question = function (t) { return '<p class="repa-q" tabindex="-1">' + t + '</p>'; };
      var afficher = function () {
        var h = (auRetour ? '<ul class="repa-etapes"><li><button type="button" data-fermer="1">← Revenir au choix des services</button></li></ul>' : '') + etapes();
        if (!st.app) {
          h += question('Quel appareil ?') + '<div class="repa-grille">' + apps.map(function (a) { return '<button type="button" data-app="' + a.id + '">' + ech(a.nom) + '</button>'; }).join('') + '</div>';
        } else if (!st.modele && !st.marque) {
          if (st.app.modeles) {
            h += question('Quel modèle de ' + ech(st.app.nom) + ' ?') + '<input class="repa-filtre" type="search" placeholder="Tapez quelques lettres : 13, S23, Air…" aria-label="Chercher le modèle">'
              + '<div class="repa-grille repa-modeles">' + st.app.modeles.map(function (m) { return '<button type="button" data-modele="' + ech(m) + '">' + ech(m) + '</button>'; }).join('')
              + '<button type="button" data-modele="?">Autre modèle / je ne sais pas</button></div>';
          } else {
            h += question('Quelle marque ?') + '<div class="repa-grille">' + (st.app.marques || []).map(function (m) { return '<button type="button" data-marque="' + ech(m) + '">' + ech(m) + '</button>'; }).join('')
              + '<button type="button" data-marque="?">Autre / je ne sais pas</button></div>';
          }
        } else if (!st.panne) {
          h += question('Quelle panne ?') + '<div class="repa-liste">' + R.pannes[st.app.pannes].map(function (p, i) { return '<button type="button" data-panne="' + i + '"><span>' + ech(p[1]) + '</span><span>dès <b>' + eur(p[2]) + '</b></span></button>'; }).join('') + '</div>';
        } else {
          var p = st.panne, app = nomAppareil();
          var lien = p[4] + '&app=' + encodeURIComponent(app) + '&panne=' + encodeURIComponent(p[1]);
          var msg = 'Bonjour IloTech, ' + p[1].toLowerCase() + ' sur mon ' + app + '. Pouvez-vous me dire le prix exact de la pièce ?';
          h += '<div class="repa-res"><h3 tabindex="-1">' + ech(app) + ' : ' + ech(p[1].toLowerCase()) + '</h3><dl>'
            + '<dt>Main-d’œuvre</dt><dd><b>' + eur(p[2]) + '</b></dd>'
            + '<dt>Pièce</dt><dd>' + (p[3] ? 'de ' + p[3][0] + ' à ' + p[3][1] + ' € selon le modèle, prix exact confirmé avant la réparation' : 'pas de pièce prévue (sauf si le diagnostic en montre une)') + '</dd>'
            + '<dt>Où</dt><dd>En agence à Ducos ou au Robert (sans frais), ou chez vous (déplacement selon la commune)</dd></dl>'
            + '<div class="actions"><a class="bt bt-plein" href="' + ech(lien) + '" data-mesure="Réparation : devis">Choisir une date ' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>'
            + '<a class="bt bt-wa" href="' + ech(R.wa + '?text=' + encodeURIComponent(msg)) + '" target="_blank" rel="noopener" data-mesure="Réparation : WhatsApp">Demander le prix de la pièce</a></div>'
            + '<p class="note">Devis gratuit. Rien n’est réparé sans votre accord sur le prix total.</p></div>';
        }
        zone.innerHTML = h;
        var f = zone.querySelector('.repa-res h3, .repa-q'); if (f && zone.getAttribute('data-actif')) f.focus({ preventScroll: false });
        zone.setAttribute('data-actif', '1');
        var filtre = zone.querySelector('.repa-filtre');
        if (filtre) filtre.addEventListener('input', function () {
          var q = norm(filtre.value).replace(/\s+/g, '');
          zone.querySelectorAll('[data-modele]').forEach(function (b) { b.hidden = q && b.getAttribute('data-modele') !== '?' && norm(b.textContent).replace(/\s+/g, '').indexOf(q) < 0; });
        });
      };
      zone.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-fermer')) { auRetour(); return; }
        if (b.hasAttribute('data-app')) { st.app = R.appareils.filter(function (a) { return a.id === b.getAttribute('data-app'); })[0]; }
        else if (b.hasAttribute('data-modele')) { var m = b.getAttribute('data-modele'); st.modele = m === '?' ? 'modèle à préciser' : m; }
        else if (b.hasAttribute('data-marque')) { var k = b.getAttribute('data-marque'); st.marque = k === '?' ? 'marque à préciser' : k; }
        else if (b.hasAttribute('data-panne')) { st.panne = R.pannes[st.app.pannes][+b.getAttribute('data-panne')]; }
        else if (b.hasAttribute('data-retour')) {
          var r = b.getAttribute('data-retour');
          if (r === 'app') { st.app = apps.length === 1 ? apps[0] : null; st.marque = st.modele = ''; st.panne = null; }
          if (r === 'modele') { st.marque = st.modele = ''; st.panne = null; }
          if (r === 'panne') st.panne = null;
        } else return;
        afficher();
      });
      afficher();
    };

    // pages de service et de domaine
    document.querySelectorAll('.repa').forEach(function (bloc) {
      if (bloc.closest('.choix')) return;
      monter(bloc.querySelector('.repa-zone'), bloc.getAttribute('data-groupes').split(','));
    });
    // accueil : le bouton « Réparer un téléphone ou un ordinateur » ouvre le choix dans le sélecteur
    var bt = document.querySelector('.choix-repa'), res = document.getElementById('choixRes'), aide = document.getElementById('choixAide');
    if (!bt || !res) return;
    var avant = null;
    bt.addEventListener('click', function () {
      avant = { html: res.innerHTML, aide: aide.textContent };
      var zone = document.createElement('li'); zone.className = 'repa';
      res.innerHTML = ''; res.appendChild(zone); aide.textContent = 'Réparation';
      bt.hidden = true;
      monter(zone, bt.getAttribute('data-repa').split(','), function () { res.innerHTML = avant.html; aide.textContent = avant.aide; bt.hidden = false; bt.focus(); });
    });
  }
})();

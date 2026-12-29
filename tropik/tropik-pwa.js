/* Karibazar — l'appli s'installe et se met à jour sans surprise (13/12/2026).
   Le service worker est déjà posé par commun/pwa.js ; ici, ce qui manque au client :
   proposer l'installation quand le navigateur l'autorise, et passer à la nouvelle version sans rien demander. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);

  // ---------------------------------------------------------------- installation
  let invite = null;   // événement beforeinstallprompt, gardé pour le bouton du pied de page
  const bouton = () => $('#installeTropik');

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    invite = e;
    const b = bouton(); if (b) b.hidden = false;
  });
  addEventListener('appinstalled', () => {
    const b = bouton(); if (b) b.hidden = true;
    invite = null;
  });

  // iPhone et iPad : pas de beforeinstallprompt, donc on montre la marche à suivre
  const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installe = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (iOS && !installe()) {
    const b = bouton();
    if (b) { b.hidden = false; b.dataset.astuce = 'iPhone'; }
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('#installeTropik');
    if (!b) return;
    if (b.dataset.astuce) {
      b.insertAdjacentHTML('afterend', '<p class="astuce-installe">Touchez <b>Partager</b> en bas de Safari, puis <b>Sur l’écran d’accueil</b>.</p>');
      b.dataset.astuce = '';
      return;
    }
    if (!invite) return;
    invite.prompt();
    const choix = await invite.userChoice.catch(() => null);
    if (choix && choix.outcome === 'accepted') b.hidden = true;
    invite = null;
  });

  // ---------------------------------------------------------------- mise à jour (sans bandeau, 21/12)
  // Le HTML est servi réseau d'abord et chaque fichier porte son ?v= : la page ouverte est presque toujours déjà la bonne.
  // Quand un nouveau service worker prend la main, on relit la page d'accueil en ligne et on compare ses fichiers (?v=)
  // avec ceux de la page affichée. S'ils diffèrent, la page se recharge d'elle-même au prochain changement d'écran :
  // jamais de message à lire, jamais de rechargement au milieu d'une saisie. Rien à monter à la main.
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    const versions = html => [...html.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)].map(m => m[1]).sort().join('|');
    let perimee = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      fetch('./', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(html => {
        if (html && versions(html) && versions(html) !== versions(document.documentElement.outerHTML)) perimee = true;
      }).catch(() => { /* hors connexion : on garde la page */ });
    });
    addEventListener('hashchange', () => { if (perimee) location.reload(); });
  }
})();

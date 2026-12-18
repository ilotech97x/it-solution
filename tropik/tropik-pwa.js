/* Tropik — l'appli s'installe et se met à jour sans surprise (13/12/2026).
   Le service worker est déjà posé par commun/pwa.js ; ici, ce qui manque au client :
   proposer l'installation quand le navigateur l'autorise, et prévenir quand une nouvelle version est prête. */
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

  // ---------------------------------------------------------------- mise à jour
  // Bandeau seulement si la page ouverte est vraiment plus ancienne que le nouveau
  // service worker. Le HTML est servi réseau d'abord : après une publication, la page
  // est souvent déjà la nouvelle version quand le SW prend la main (controllerchange),
  // donc on compare les versions avant d'afficher quoi que ce soit.
  const VERSION_PAGE = 'tropik-v37';   // à monter avec CACHE dans sw.js à chaque publication
  if ('serviceWorker' in navigator) {
    const avaitUnSW = !!navigator.serviceWorker.controller;
    let dejaReload = false;
    try { dejaReload = sessionStorage.getItem('tropik-maj-rechargee') === VERSION_PAGE; } catch (e) { /* stockage refusé */ }

    const versionDuSW = sw => new Promise(resolve => {
      if (!sw) return resolve(null);
      const canal = new MessageChannel();
      const minuteur = setTimeout(() => resolve(null), 800);
      canal.port1.onmessage = e => { clearTimeout(minuteur); resolve(e.data && e.data.cache || null); };
      try { sw.postMessage({ type: 'version' }, [canal.port2]); } catch (e) { clearTimeout(minuteur); resolve(null); }
    });

    navigator.serviceWorker.addEventListener('controllerchange', async () => {
      if (!avaitUnSW || dejaReload) return;   // première installation ou déjà rechargée : rien à annoncer
      const versionSW = await versionDuSW(navigator.serviceWorker.controller);
      if (!versionSW || versionSW === VERSION_PAGE) return;   // déjà la nouvelle version (ou inconnue) : pas de bandeau
      try { if (sessionStorage.getItem('tropik-maj-vue') === versionSW) return; } catch (e) { /* stockage refusé */ }
      previens(versionSW);
    });

    function previens(versionSW) {
      const existant = $('#majTropik');
      if (existant) { existant.hidden = false; return; }
      const d = document.createElement('div');
      d.id = 'majTropik';
      d.setAttribute('role', 'status');
      d.innerHTML = '<span>Nouvelle version de Tropik.</span><button type="button" id="majRecharger">Recharger</button><button type="button" id="majFermer" aria-label="Fermer">×</button>';
      document.body.appendChild(d);
      $('#majRecharger').addEventListener('click', () => {
        dejaReload = true;
        try { sessionStorage.setItem('tropik-maj-rechargee', versionSW || VERSION_PAGE); } catch (e) { /* stockage refusé */ }
        location.reload();
      });
      $('#majFermer').addEventListener('click', () => {
        d.hidden = true;
        try { sessionStorage.setItem('tropik-maj-vue', versionSW || VERSION_PAGE); } catch (e) { /* stockage refusé */ }
      });
    }
  }
})();

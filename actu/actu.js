// Heure de chaque île, couleur du jour ou de la nuit là-bas ; ?ile=MQ ouvre directement la chaîne WhatsApp de l'île (et la met en tête de liste).
(() => {
  const liens = [...document.querySelectorAll('#iles a')];
  const regler = () => liens.forEach(a => {
    const t = a.querySelector('time');
    const h = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: a.dataset.zone }).format(new Date());
    t.textContent = h.replace(':', ' h ');
    const n = parseInt(h, 10);
    a.className = n < 5 || n >= 19 ? 'nuit' : n < 7 || n >= 17 ? 'aube' : '';
  });
  regler(); setInterval(regler, 20000);
  const code = (new URLSearchParams(location.search).get('ile') || '').toUpperCase();
  const mienne = liens.find(a => a.dataset.ile === code);
  // anciennes légendes et bios (?ile=MQ) : tout droit vers la chaîne WhatsApp, sans choisir ; la page reste là si WhatsApp ne s'ouvre pas
  const direct = mienne || (/^(HT|JM|DO|EU|OM)$/.test(code) && document.querySelector('a[href*="0029Vb9gVVGBvvseCb3E5N1n"]'));
  if (direct) setTimeout(() => location.assign(direct.href), 60);
  if (mienne) { const li = mienne.parentElement; li.classList.add('mienne'); li.parentElement.prepend(li); }
})();

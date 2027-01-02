/* À poser sur le site du commerce :  <script src="https://ilo-tech.com/assistant/bouton.js" data-commerce="son-adresse" defer></script>
   Ajoute un bouton en bas à droite, qui ouvre l'assistant dans un cadre. Ne lit rien sur la page du commerce. */
(() => {
  'use strict';
  const moi = document.currentScript || document.querySelector('script[data-commerce]'); if (!moi || window.__assistantIlo) return; window.__assistantIlo = true;
  const code = String(moi.dataset.commerce || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40); if (!code) return;
  const base = new URL('.', moi.src).href, teinte = /^#[0-9a-f]{6}$/i.test(moi.dataset.couleur || '') ? moi.dataset.couleur : '#14202b', texte = (moi.dataset.texte || 'Une question ?').slice(0, 30);
  const style = (e, s) => { Object.assign(e.style, s); return e; };
  const b = style(document.createElement('button'), { position: 'fixed', right: '16px', bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 2147483000, minHeight: '52px', padding: '0 22px', border: '0', borderRadius: '26px', background: teinte, color: '#fff', font: '600 17px/1 system-ui, sans-serif', boxShadow: '0 6px 20px rgba(0,0,0,.28)', cursor: 'pointer' });
  b.type = 'button'; b.textContent = texte; b.setAttribute('aria-expanded', 'false'); let cadre = null;
  const taille = () => cadre && style(cadre, innerWidth < 560 ? { inset: '0', width: '100%', height: '100%', borderRadius: '0' } : { inset: 'auto 16px 84px auto', width: '390px', height: 'min(640px, calc(100vh - 110px))', borderRadius: '18px' });
  const fermer = () => { cadre.hidden = true; cadre.style.display = 'none'; b.textContent = texte; b.setAttribute('aria-expanded', 'false'); style(b, { bottom: 'calc(16px + env(safe-area-inset-bottom))', top: 'auto' }); b.focus(); };
  b.onclick = () => {
    if (cadre && cadre.style.display !== 'none') return fermer();
    if (!cadre) { cadre = style(document.createElement('iframe'), { position: 'fixed', border: '0', zIndex: 2147482999, background: '#eef1f4', boxShadow: '0 12px 40px rgba(0,0,0,.35)' }); cadre.title = 'Assistant'; cadre.src = base + '?c=' + code + '&i=1'; document.body.append(cadre); }
    cadre.style.display = 'block'; taille(); b.textContent = 'Fermer'; b.setAttribute('aria-expanded', 'true'); if (innerWidth < 560) style(b, { top: '10px', bottom: 'auto' });
  };
  addEventListener('resize', () => cadre && cadre.style.display !== 'none' && taille()); addEventListener('keydown', e => { if (e.key === 'Escape' && cadre && cadre.style.display !== 'none') fermer(); });
  (document.body ? Promise.resolve() : new Promise(f => addEventListener('DOMContentLoaded', f))).then(() => document.body.append(b));
})();

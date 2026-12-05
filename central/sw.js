// central a déménagé sur https://central.ilo-tech.com/ : l'ancien service worker vide son cache, se retire et emmène les pages ouvertes
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('https://central.ilo-tech.com/' + new URL(c.url).hash);
})()));

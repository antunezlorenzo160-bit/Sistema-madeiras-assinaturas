// Cache only the public application shell and its modules, never company/API data.
const RELEASE = '413e90f056a1c9583651';
const CACHE = 'sm-offline-current-release-' + RELEASE;
const SDK = 'https://www.gstatic.com/firebasejs/12.2.1/';
const CORE = ['/', '/toras.mjs', ...['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(file => SDK + file)];
async function prepareCore(force = false) {
  const cache = await caches.open(CACHE);
  await Promise.all(CORE.map(async url => {
    if (!force && await cache.match(url)) return;
    if(!force&&url.startsWith(SDK)&&typeof caches.match==='function'){const previous=await caches.match(url);if(previous?.ok){await cache.put(url,previous);return;}}
    const response = await fetch(new Request(new URL(url, self.location.origin).href, {cache:'no-store'}));
    if (!response.ok || response.type === 'opaque') throw Error('offline-asset-unavailable');
    await cache.put(url, response.clone());
  }));
  return true;
}
self.addEventListener('install', event => {
  event.waitUntil(prepareCore().then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await prepareCore();
    for (const key of await caches.keys()) if (key.startsWith('sm-offline-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
    if(self.clients.matchAll)for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true}))client.postMessage({type:'SM_RELEASE_AVAILABLE',release:RELEASE});
  })());
});
self.addEventListener('message', event => {
  if(event.data?.type==='SM_RELEASE_STATUS'){event.ports[0]?.postMessage({type:'SM_RELEASE_STATUS',release:RELEASE});return;}
  if (event.data?.type !== 'SM_PREPARE_OFFLINE') return;
  event.waitUntil(prepareCore(event.data.force === true).then(
    () => event.ports[0]?.postMessage({ok:true,revision:5}),
    () => event.ports[0]?.postMessage({ok:false,revision:5})
  ));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET') return;
  const local = url.origin === self.location.origin;
  const allowedQuery = [...url.searchParams.keys()].every(key => key === 'atualizacao' || key === 'revisao' || key === 'versao_atual');
  const navigation = local && request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname) && allowedQuery;
  const module = local && url.pathname === '/toras.mjs' && !url.search;
  const sdk = url.href.startsWith(SDK) && url.pathname.endsWith('.js') && !url.search;
  if (!navigation && !module && !sdk) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE), key = navigation ? '/' : request;
    const saved = await cache.match(key);
    // No network probe is needed to return a known public file while offline.
    if (saved && (self.navigator?.onLine === false || sdk)) return saved;
    const refresh = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch(request, {signal:controller.signal,cache:'no-store'});
        if (response.ok && response.type !== 'opaque') {
          await cache.put(key, response.clone()); return response;
        }
        return saved || response;
      } catch (error) {
        if (saved) return saved;
        throw error;
      } finally { clearTimeout(timeout); }
    })();
    // Prefer the current release online. Fall back only if the network fails
    // or takes over five seconds; explicit offline launches remain immediate.
    if (saved) {
      event.waitUntil(refresh.catch(() => {}));
      let fallbackTimer;
      try {
        return await Promise.race([refresh,new Promise(resolve => {
          fallbackTimer = setTimeout(() => resolve(saved),5000);
        })]);
      } finally { clearTimeout(fallbackTimer); }
    }
    return refresh;
  })());
});

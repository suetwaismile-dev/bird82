// 小鸟重案组：让网页没网时也能打开（现场离线记录用）
// 先从网上拿最新的，拿不到才用这台设备上存过的版本；只存本站自己的文件，不存数据库和附件。
const C = 'bird82-shell-v3';
const SHELL = ['./', './index.html', './config.js', './vendor/supabase.js', './manifest.webmanifest', './img/icon-180.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\/room(?:\/|$)/.test(u.pathname)) return;
  e.respondWith((async () => {
    try {
      // 网页本身和几个小文件每次都跟网站确认一下有没有新版本（没变的话只回一个很小的“没变”），这样更新马上就能看到
      const fresh = r.mode === 'navigate' || /\/(index\.html|config\.js|sw\.js)?$/.test(u.pathname) || /\.(html|webmanifest)$/.test(u.pathname);
      const res = fresh ? await fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : await fetch(r);
      if (res.status === 200 && res.type === 'basic') { const c = await caches.open(C); c.put(r, res.clone()); }
      return res;
    } catch (err) {
      const hit = await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await caches.match('./index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});

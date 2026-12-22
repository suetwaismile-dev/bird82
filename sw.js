// 只为了让浏览器能把网页装成 app；不缓存任何东西，每次都从网上拿最新的
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});

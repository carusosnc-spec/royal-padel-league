// RPL release v.11.9 — coefficiente live di difficoltà nel calendario
const CACHE_NAME = "rpl-v50";
const APP_SHELL = ["./", "./index.html", "./apple-touch-icon.png", "./favicon-32x32.png", "./manifest.webmanifest", "./rpl-header-bg.webp", "./rpl-vote-alert.js", "./royal-pay.js", "./rpl-ranking-evolution.js", "./rpl-last-sets.js", "./rpl-ranking-movement.js?v=11.7", "./rpl-player-logos.js", "./rpl-official-fasce.js", "./rpl-voting-live-fasce.js", "./rpl-db-timestamp.js", "./rpl-offline-cache.js", "./rpl-fip-podium.js", "./rpl-calendar-difficulty.js?v=11.9", "./paolo-cavallaro.webp"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async c => {
    await Promise.all(APP_SHELL.map(path => c.add(path).catch(() => null)));
    for (const path of ["./index.html", "./"]) {
      const cachedPage = await c.match(path);
      if (cachedPage) {
        const enhancedPage = await injectRoyalPay(cachedPage, new URL(path, self.location.href).href);
        if (enhancedPage && enhancedPage.ok) await c.put(path, enhancedPage);
      }
    }
  }));
  self.skipWaiting();
});
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("rpl-v") && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
    if (CACHE_NAME === "rpl-v50") {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(windows
        .filter(client => client.url.startsWith(self.registration.scope))
        .map(client => client.navigate(client.url).catch(() => null)));
    }
  })());
});

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    try { payload = { body: event.data ? event.data.text() : "" }; } catch (_) {}
  }
  const title = typeof payload.title === "string" && payload.title.trim() ? payload.title.trim() : "Royal Padel League";
  const body = typeof payload.body === "string" && payload.body.trim() ? payload.body.trim() : "Hai una nuova comunicazione RPL.";
  const tag = typeof payload.tag === "string" && payload.tag.trim() ? payload.tag.trim() : "rpl-notification";
  let targetUrl = new URL("./index.html#player", self.location.href).href;
  try {
    const candidate = new URL(typeof payload.url === "string" ? payload.url : targetUrl, self.location.href);
    if (candidate.origin === self.location.origin) targetUrl = candidate.href;
  } catch (_) {}
  event.waitUntil(self.registration.showNotification(title, {
    body, tag,
    icon: new URL("./apple-touch-icon.png", self.location.href).href,
    badge: new URL("./favicon-32x32.png", self.location.href).href,
    data: { url: targetUrl }, renotify: true
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  let targetUrl = new URL("./index.html#player", self.location.href).href;
  try {
    const candidate = new URL(event.notification.data && event.notification.data.url ? event.notification.data.url : targetUrl, self.location.href);
    if (candidate.origin === self.location.origin) targetUrl = candidate.href;
  } catch (_) {}
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "navigate" in client) {
        await client.navigate(targetUrl);
        return client.focus();
      }
    }
    return self.clients.openWindow(targetUrl);
  })());
});

async function injectRoyalPay(response, requestUrl) {
  if (!response || !response.ok) return response;
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return response;
  const path = new URL(requestUrl).pathname;
  if (!(path.endsWith("/") || path.endsWith("/index.html"))) return response;
  let html = await response.text();
  html = html.replace(/(\.\/royal-pay\.js\?v=)[^"\s>]+/g, '$1' + '10.0.2');
  const injectedScripts = [
    ['rpl-ranking-evolution.js', '<script src="./rpl-ranking-evolution.js?v=1" defer></script>'],
    ['rpl-last-sets.js', '<script src="./rpl-last-sets.js?v=2" defer></script>'],
    ['rpl-ranking-movement.js', '<script src="./rpl-ranking-movement.js?v=11.7" defer></script>'],
    ['rpl-vote-alert.js', '<script src="./rpl-vote-alert.js?v=1" defer></script>'],
    ['rpl-player-logos.js', '<script src="./rpl-player-logos.js?v=1" defer></script>'],
    ['rpl-official-fasce.js', '<script src="./rpl-official-fasce.js?v=11.5" defer></script>'],
    ['rpl-voting-live-fasce.js', '<script src="./rpl-voting-live-fasce.js?v=1" defer></script>'],
    ['rpl-calendar-difficulty.js', '<script src="./rpl-calendar-difficulty.js?v=11.8" defer></script>'],
    ['rpl-db-timestamp.js', '<script src="./rpl-db-timestamp.js?v=2" defer></script>'],
    ['rpl-fip-podium.js', '<script src="./rpl-fip-podium.js?v=1" defer></script>']
  ];
  for (const [needle, script] of injectedScripts) {
    if (!html.includes('src="./' + needle) && !html.includes("src='./" + needle)) {
      if (/<\/body\s*>/i.test(html)) html = html.replace(/<\/body\s*>/i, script + "</body>");
      else html += script;
    }
  }

  // RPL 11.4: rimuove il vecchio pulsante e mostra la legenda statica sotto i social.
  const fasciaLegendLayout = `<style id="rpl-fascia-legend-inline-style">
    .rpl-fascia-legend-inline{display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:clamp(7px,2.1vw,18px);width:max-content;max-width:100%;margin:12px auto 0;padding:7px 12px;border:1px solid rgba(148,173,198,.22);border-radius:999px;background:rgba(7,22,37,.88);box-shadow:0 5px 16px rgba(0,0,0,.24);color:#f8fafc}
    .rpl-fascia-legend-item{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;font-size:clamp(8px,2.2vw,12px);font-weight:900;letter-spacing:.015em}
    .rpl-fascia-legend-dot{display:inline-block;flex:0 0 16px;width:16px;height:16px;border:3px solid;border-radius:50%;box-sizing:border-box}
    .rpl-fascia-legend-dot.f1{border-color:#D6A52B}.rpl-fascia-legend-dot.f2{border-color:#18C8F0}.rpl-fascia-legend-dot.f3{border-color:#16B86A}.rpl-fascia-legend-dot.f4{border-color:#A99BD8}
    @media(max-width:420px){.rpl-fascia-legend-inline{gap:6px;padding:7px 8px}.rpl-fascia-legend-item{gap:4px;font-size:8px}.rpl-fascia-legend-dot{flex-basis:13px;width:13px;height:13px;border-width:2px}}
  </style>
  <script id="rpl-fascia-legend-inline">
  (function(){
    function install(){
      var oldButton=document.getElementById('rplFasciaLegendBtn');
      if(oldButton)oldButton.remove();
      var oldOverlay=document.getElementById('rplFasciaLegendOverlay');
      if(oldOverlay)oldOverlay.remove();
      var version=document.getElementById('rplVersionBadge');if(version)version.textContent='RPL v.11.4';
      var social=document.querySelector('.rpl-social-links');
      if(!social||document.querySelector('.rpl-fascia-legend-inline'))return;
      var bar=document.createElement('div');
      bar.className='rpl-fascia-legend-inline';
      bar.setAttribute('role','group');
      bar.setAttribute('aria-label','Colori delle quattro fasce');
      bar.innerHTML='<div class="rpl-fascia-legend-item"><span class="rpl-fascia-legend-dot f1"></span><span>1ª FASCIA</span></div><div class="rpl-fascia-legend-item"><span class="rpl-fascia-legend-dot f2"></span><span>2ª FASCIA</span></div><div class="rpl-fascia-legend-item"><span class="rpl-fascia-legend-dot f3"></span><span>3ª FASCIA</span></div><div class="rpl-fascia-legend-item"><span class="rpl-fascia-legend-dot f4"></span><span>4ª FASCIA</span></div>';
      social.insertAdjacentElement('afterend',bar);
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
    window.addEventListener('load',install,{once:true});
  })();
  </script>`;
  if (!html.includes('id="rpl-fascia-legend-inline"')) {
    if (/<\/body\s*>/i.test(html)) html = html.replace(/<\/body\s*>/i, fasciaLegendLayout + "</body>");
    else html += fasciaLegendLayout;
  }

  const bootPattern = /\(async\s*\(\)\s*=>\s*\{\s*await\s+loadPlayers\(\)\s*;\s*buildSets\(\)\s*;\s*await\s+loadRanking\(\)\s*\}\)\s*\(\)\s*;?/;
  const bootMatch = html.match(bootPattern);
  if (bootMatch) {
    const bootAt = bootMatch.index;
    const scriptAt = html.lastIndexOf("<script", bootAt);
    if (scriptAt >= 0) {
      const preloader = '<script src="./rpl-offline-cache.js?v=3" onerror="document.getElementById(\'status\').textContent=\'Cache locale non disponibile: impossibile caricare la classifica salvata.\'"></script>';
      if (!html.includes('src="./rpl-offline-cache.js')) html = html.slice(0, scriptAt) + preloader + html.slice(scriptAt);
    }
    const offlineBoot = 'window.RPLOfflineBoot ? window.RPLOfflineBoot({loadPlayers,loadRanking,buildSets,fill,render,getPlayers:()=>dbPlayers,getStats:()=>stats,setPlayers:v=>{dbPlayers=v;window.dbPlayers=dbPlayers},setStats:v=>{stats=v},setHasSnapshot:v=>{window.__rplHasOfflineSnapshot=v},hasSnapshot:()=>!!window.__rplHasOfflineSnapshot}) : (document.getElementById("status").textContent="Cache locale non attiva: avvio connessione a Supabase…", (async()=>{await loadPlayers();buildSets();await loadRanking()})())';
    html = html.replace(bootMatch[0], offlineBoot);
  } else {
    const diagnostic = '<script>window.addEventListener("load",function(){if(!window.RPLOfflineBoot){var s=document.getElementById("status");if(s)s.textContent="Avvio offline non attivo: aggiorna la pagina con Internet."}});</script>';
    if (/<\/body\s*>/i.test(html)) html = html.replace(/<\/body\s*>/i, diagnostic + "</body>");
  }
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(html, {status: response.status, statusText: response.statusText, headers});
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const isAppDocument = url.pathname.endsWith("/index.html") || url.pathname.endsWith("/");
    if (isAppDocument) {
      const cached = await caches.match(req) || await caches.match("./index.html") || await caches.match("./");
      if (cached) return cached;
      try {
        const network = await fetch(req);
        const response = await injectRoyalPay(network, req.url);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(req, response.clone());
        }
        return response;
      } catch (_) {
        return Response.error();
      }
    }
    try {
      const network = await fetch(req);
      if (network && network.ok) {
        const copy = network.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return network;
    } catch (_) {
      const cached = await caches.match(req);
      return cached || Response.error();
    }
  })());
});

var CACHE='trc-fuel-operator-v2';
var SHELL=[
  '/fuel_operator.html',
  '/fuel-operator-manifest.json',
  '/icons/trc-fuel-192.png',
  '/icons/trc-fuel-512.png',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

// HTML documents (the app shell) must always be checked against the network first —
// a stale cached HTML/JS bundle silently freezes the app on old behavior since cache-first
// would never pick up a code fix until a second load.
function isHtmlRequest(req){
  return req.mode==='navigate' || (req.headers.get('accept')||'').indexOf('text/html')!==-1 || /\.html($|\?)/.test(req.url);
}

self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  if(isHtmlRequest(e.request)){
    e.respondWith(
      fetch(e.request).then(function(resp){
        if(resp && resp.status===200){
          caches.open(CACHE).then(function(c){c.put(e.request,resp.clone());});
        }
        return resp;
      }).catch(function(){return caches.match(e.request);})
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function(cached){
      var network=fetch(e.request).then(function(resp){
        if(resp && resp.status===200 && e.request.url.indexOf('firestore')===-1){
          caches.open(CACHE).then(function(c){c.put(e.request,resp.clone());});
        }
        return resp;
      }).catch(function(){return cached;});
      return cached || network;
    })
  );
});

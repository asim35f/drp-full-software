var CACHE='trc-fuel-v7';
var SHELL=[
  '/fuel_management.html',
  '/fuel-manifest.json',
  '/icons/trc-fuel-192.png',
  '/icons/trc-fuel-512.png',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL.filter(function(u){return u!='/icons/apple-touch-icon.png';}));}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

function shouldSkip(req){
  // Only handle GET from our own origin
  if(req.method!=='GET') return true;
  if(!req.url.startsWith(self.location.origin)) return true;
  // Skip Firebase / Firestore / Google APIs — streaming responses can't be cloned
  var u=req.url;
  if(u.indexOf('firestore')!==-1) return true;
  if(u.indexOf('firebase')!==-1) return true;
  if(u.indexOf('googleapis')!==-1) return true;
  if(u.indexOf('gstatic')!==-1) return true;
  // Only handle fuel_management page and its assets
  var path=u.replace(self.location.origin,'').split('?')[0];
  var fuelPaths=['/fuel_management.html','/fuel-manifest.json','/fuel-sw.js'];
  var isFuelAsset=path.startsWith('/icons/trc-fuel') || fuelPaths.indexOf(path)!==-1;
  if(!isFuelAsset) return true;
  return false;
}

function isHtmlRequest(req){
  return req.mode==='navigate' || (req.headers.get('accept')||'').indexOf('text/html')!==-1 || /\.html($|\?)/.test(req.url);
}

self.addEventListener('fetch',function(e){
  if(shouldSkip(e.request)) return;
  if(isHtmlRequest(e.request)){
    e.respondWith(
      fetch(e.request).then(function(resp){
        if(resp && resp.status===200){
          var toCache=resp.clone();
          caches.open(CACHE).then(function(c){c.put(e.request,toCache);});
        }
        return resp;
      }).catch(function(){return caches.match(e.request);})
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function(cached){
      var network=fetch(e.request).then(function(resp){
        if(resp && resp.status===200){
          var toCache=resp.clone();
          caches.open(CACHE).then(function(c){c.put(e.request,toCache);});
        }
        return resp;
      }).catch(function(){return cached;});
      return cached || network;
    })
  );
});

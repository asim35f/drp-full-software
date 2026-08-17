var CACHE='dpr-admin-v1';
var SHELL=[
  '/TARC_Admin_Firebase.html',
  '/dpr-admin-manifest.json',
  '/icons/dpr-admin-192.png',
  '/icons/dpr-admin-512.png',
  '/icons/dpr-admin-apple-touch-icon.png'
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

function shouldSkip(req){
  if(req.method!=='GET') return true;
  if(!req.url.startsWith(self.location.origin)) return true;
  var u=req.url;
  if(u.indexOf('firestore')!==-1) return true;
  if(u.indexOf('firebase')!==-1) return true;
  if(u.indexOf('googleapis')!==-1) return true;
  if(u.indexOf('gstatic')!==-1) return true;
  var path=u.replace(self.location.origin,'').split('?')[0];
  var adminPaths=['/TARC_Admin_Firebase.html','/dpr-admin-manifest.json','/dpr-admin-sw.js'];
  var isAdminAsset=path.startsWith('/icons/dpr-admin') || adminPaths.indexOf(path)!==-1;
  if(!isAdminAsset) return true;
  return false;
}

function isHtmlRequest(req){
  return req.mode==='navigate' || (req.headers.get('accept')||'').indexOf('text/html')!==-1 || /\.html($|\?)/.test(req.url);
}

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(shouldSkip(req)) return;
  if(isHtmlRequest(req)){
    e.respondWith(
      fetch(req).then(function(res){
        caches.open(CACHE).then(function(c){c.put('/TARC_Admin_Firebase.html',res.clone());});
        return res;
      }).catch(function(){return caches.match('/TARC_Admin_Firebase.html');})
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function(cached){
      if(cached) return cached;
      return fetch(req).then(function(res){
        caches.open(CACHE).then(function(c){c.put(req,res.clone());});
        return res;
      });
    })
  );
});

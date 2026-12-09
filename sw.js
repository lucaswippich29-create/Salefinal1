self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={title:'Sale',body:'Du hast einen Verkauf!'};try{d=e.data.json()}catch(x){}
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title,{body:d.body,icon:'icon-192.png',badge:'icon-192.png',tag:'sale-'+Date.now()}),
    self.clients.matchAll({type:'window'}).then(l=>l.forEach(c=>c.postMessage(d)))
  ]));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')));});

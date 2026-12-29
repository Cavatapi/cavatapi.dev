// The build substitutes a content version and complete asset list. Scope is
// restricted to this game directory, including on a personal developer website.
const VERSION="3a60e90a680779b6",FILES=["./Music/Pumpkinwatch_Title.mp3","./Music/pumpkin_watch-boss-phase-2.mp3","./Music/pumpkinwatch-night-calm.mp3","./Music/pumpkinwatch_boss-fight.mp3","./Music/pumpkinwatch_night-intense.mp3","./Music/pumpkinwatch_post-night.mp3","./Music/pumpkinwatch_shop.mp3","./app.js","./apple-touch-icon.png","./art.js","./assets/assets.txt","./assets/cards/cats/base-5d33296343cb99ccdd3b4ebf7464bb3f.png","./assets/cards/cats/bat-878b05792d834c1ac43c457206bd36a7.png","./assets/cards/cats/candy-60f61dfce3bb7932e85f468cad37c65f.png","./assets/cards/cats/corn-e2da28b608a6fd5833fabdbbc538226a.png","./assets/cards/cats/feral-0a4dd9776324e61c0bb804fa69779b02.png","./assets/cards/cats/ghost-bc75ac6d4c037cb57ed53bd3166bc27c.png","./assets/cards/cats/jack-o-caturn-583811b3035ec0f349e06bda7ebc10d7.png","./assets/cards/cats/moon-914fc8750e7bf45f7da85d4d20fada45.png","./assets/cards/cats/seeds-ddd73e877c4b29e0df2dafb8003a869f.png","./assets/cards/templates/purple-68877d25de5fafea2982bba772eddd37.png","./assets/cards/unused/cat-in-pumpkin-9ff644f3ca50f2f1f8095e0196f9c044.png","./assets/default.fragment-e1c018bd48044c8b67c7bbc53145e540.glsl","./assets/default.vertex-28b7e77ea3f282ebd5b066ba256692c3.glsl","./assets/depth.fragment-8341d5ce47fc398da575c9e294b6821b.glsl","./assets/depth.vertex-98a450f1f747c05eedb7122779187316.glsl","./assets/farm-a24af43e6336a9688e2af2645ec8ab18.png","./assets/font-0529c7b70f19e1eec38144c1e32d688d.fnt","./assets/font-8e00ff5b9dd15a3c18c1eb75f68c695a.png","./assets/lsans-15-5143ae9583bc43b1084f98062e054ae8.fnt","./assets/lsans-15-8e00ff5b9dd15a3c18c1eb75f68c695a.png","./assets/mockups/game-over/a-claimed-farm-1fce453d66aee3e3901a4a1d504587dc.png","./assets/mockups/game-over/a-claimed-farm-v2-81396d584193cf74c4670514cad57778.png","./assets/mockups/game-over/b-victory-pose-fd733e77ae5078550c6825dbc9ab633f.png","./assets/mockups/game-over/b-victory-pose-v2-f6e39d48085b1c7f81d6c8853ba2858b.png","./assets/particles.fragment-b90524761fdf09b0a836056d590c30b8.glsl","./assets/particles.vertex-f25b8b2fae10b9bfa09bfdd484923148.glsl","./assets/witch-88a2483f8704f6bac42ae15eeffa7b11.png","./assets/zombie-94c2efa88307f7bcc430c57d47b76353.png","./audio-check.html","./audio-check.js","./bandwidth.css","./bandwidth.js","./bone-maze.js","./boss.css","./boss.js","./camera.js","./card-art.js","./card-details.js","./card-motion.js","./cards/cats/base.png","./cards/cats/bat.png","./cards/cats/candy.png","./cards/cats/corn.png","./cards/cats/feral.png","./cards/cats/ghost.png","./cards/cats/jack-o-caturn.png","./cards/cats/moon.png","./cards/cats/seeds.png","./cards/tarot/00.png","./cards/tarot/01.png","./cards/tarot/02.png","./cards/tarot/03.png","./cards/tarot/04.png","./cards/tarot/05.png","./cards/tarot/06.png","./cards/tarot/07.png","./cards/tarot/08.png","./cards/tarot/09.png","./cards/tarot/10.png","./cards/tarot/11.png","./cards/tarot/12.png","./cards/tarot/13.png","./cards/tarot/14.png","./cards/tarot/15.png","./cards/tarot/16.png","./cards/tarot/17.png","./cards/tarot/18.png","./cards/tarot/19.png","./cards/tarot/20.png","./cards/tarot/21.png","./cards/tarot/back.png","./cards/templates/purple.png","./chat.js","./controls-menu.js","./controls.js","./decks.js","./favicon.svg","./highscores.js","./index.html","./manifest.webmanifest","./menus.css","./menus.js","./mobile.css","./motion.js","./music.js","./network.js","./obstacles.js","./offline-install.js","./offline-runtime.js","./offline-worker.js","./offline.css","./persistence.css","./pumpkin/clear.cache.gif","./pumpkin/gwt/chrome/chrome.css","./pumpkin/gwt/chrome/chrome_rtl.css","./pumpkin/gwt/chrome/images/corner.png","./pumpkin/gwt/chrome/images/corner_ie6.png","./pumpkin/gwt/chrome/images/hborder.png","./pumpkin/gwt/chrome/images/hborder_ie6.png","./pumpkin/gwt/chrome/images/ie6/corner_dialog_topleft.png","./pumpkin/gwt/chrome/images/ie6/corner_dialog_topright.png","./pumpkin/gwt/chrome/images/ie6/hborder_blue_shadow.png","./pumpkin/gwt/chrome/images/ie6/hborder_gray_shadow.png","./pumpkin/gwt/chrome/images/ie6/vborder_blue_shadow.png","./pumpkin/gwt/chrome/images/ie6/vborder_gray_shadow.png","./pumpkin/gwt/chrome/images/splitPanelThumb.png","./pumpkin/gwt/chrome/images/vborder.png","./pumpkin/gwt/chrome/images/vborder_ie6.png","./pumpkin/logo.png","./pumpkin/pumpkin.nocache.js","./resolve.js","./rotation.js","./run-ui.css","./shop-price.js","./shop.css","./simulation.js","./sounds.js","./sounds/CREDITS.md","./sounds/aggro.wav","./sounds/bat.wav","./sounds/boss.wav","./sounds/bramble.wav","./sounds/building-hit.wav","./sounds/building-lost.wav","./sounds/burst.wav","./sounds/candle.wav","./sounds/candy.wav","./sounds/cannon-hit.wav","./sounds/cannon.wav","./sounds/clear.wav","./sounds/click.wav","./sounds/corn.wav","./sounds/danger.wav","./sounds/deal.wav","./sounds/denied.wav","./sounds/down.wav","./sounds/ecto.wav","./sounds/flower.wav","./sounds/ghost.wav","./sounds/grave.wav","./sounds/hammer.wav","./sounds/hurt.wav","./sounds/join.wav","./sounds/lantern.wav","./sounds/magic.wav","./sounds/magnet.wav","./sounds/manifest.json","./sounds/night.wav","./sounds/over.wav","./sounds/plant-lost.wav","./sounds/plant.wav","./sounds/purchase.wav","./sounds/ready.wav","./sounds/repair.wav","./sounds/respawn.wav","./sounds/score.wav","./sounds/seed.wav","./sounds/skeleton.wav","./sounds/spores.wav","./sounds/sweep.wav","./sounds/throw.wav","./sounds/upgrade.wav","./sounds/vine.wav","./style.css","./touch.js","./tutorial.js","./"];
const PREFIX='pumpkin-offline:'+new URL('./',self.location.href).pathname+':';
const CACHE=PREFIX+VERSION,COMPLETE=new URL('./__offline_complete__',self.location.href).href;
const url=path=>new URL(path,self.location.href).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);let done=0;
  try{
    for(const path of FILES){
      const response=await fetch(new Request(url(path),{cache:'reload'}));
      if(!response.ok||response.type==='opaque')throw new Error('Download failed: '+path);
      await cache.put(url(path),response);
      done++;
      for(const client of await self.clients.matchAll({includeUncontrolled:true}))client.postMessage({type:'offline-progress',done,total:FILES.length});
    }
    await cache.put(COMPLETE,new Response(VERSION));
  }catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);if(!await cache.match(COMPLETE))throw new Error('Incomplete offline download');
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data.type==='status')event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);event.ports[0]?.postMessage({ready:!!await cache.match(COMPLETE),version:VERSION});
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,target=new URL(request.url),base=new URL('./',self.location.href);
  if(request.method!=='GET'||target.origin!==base.origin||!target.pathname.startsWith(base.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(request,{ignoreSearch:true})||(request.mode==='navigate'?await cache.match(url('./index.html')):null);
    if(!cached)return fetch(request);
    const range=request.headers.get('range');
    if(range){
      const bytes=await cached.arrayBuffer(),match=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
      const start=match[1]?Number(match[1]):Math.max(0,bytes.byteLength-Number(match[2]));
      const end=match[1]?(match[2]?Math.min(Number(match[2]),bytes.byteLength-1):bytes.byteLength-1):bytes.byteLength-1;
      if(start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
      const headers=new Headers(cached.headers);headers.set('Content-Range',`bytes ${start}-${end}/${bytes.byteLength}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');headers.delete('Content-Encoding');
      return new Response(bytes.slice(start,end+1),{status:206,headers});
    }
    return cached;
  })());
});

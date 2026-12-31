'use strict';
const BUILD='v1.5.0';
const SCOPE=self.registration.scope;
const PREFIX='liquid-sensory:'+SCOPE+':';
const CACHE=PREFIX+BUILD;
const local=path=>new URL(path,SCOPE).href;
const SHELL=local('index.html');
const ROOT=local('./');
const ASSETS=[
 'app.js','data.js','p1.webp','p2.webp','p3.webp','p4.webp','p5.webp','p8.webp','p9.webp','index.html','manifest.webmanifest','icons/icon-192.png',
 'icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'
].map(local);
const STATIC=new Set(ASSETS);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin!==new URL(SCOPE).origin)return;
 const path=url.origin+url.pathname;
 // Only intercept the app shell or known static assets, not other pages,
 // external links, upload requests or other applications on the same origin.
 const shell=event.request.mode==='navigate'&&(path===ROOT||path===SHELL);
 if(!shell&&!STATIC.has(path))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const response=await cache.match(shell?SHELL:path);
  return response||fetch(event.request);
 })());
});

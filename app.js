'use strict';
const $=id=>document.getElementById(id), wheel=$('wheel'), info=$('info'),core=$('core')
const groups=[0,1,6,7,8,2,3,5,4]
const names=[['Фрукты','Fruit'],['Цветы','Floral'],['Прочее','Other'],['Зелень','Green'],['Кислоты','Acids'],['Сладость','Sweet'],['Орехи\nи какао','Nuts &\ncocoa'],['Обжарка','Roast'],['Специи','Spices']]
const palettes=[
'ff185b c22b87 ff5736 ffab19','ed56ff 9e46ff','7354ff 398cff','11d69d 81db36','b6ea2a e3cd1e','ffca24 ff8f31 ffbd66','ff9526 da5934','ff6021 d83c29','ff253b ff6424']
const rootColors=palettes.map(p=>p.split(' ')[0])
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let lang=0,group=-1,sub=-1,leaf=-1,current=null,ticket=0
const tr=(a,b)=>lang?b:a
const el=(tag,cls)=>{let v=document.createElement(tag);v.className=cls;return v}
const makeBtn=(label,fn)=>{const b=el('button','');b.textContent=label;b.onclick=e=>{e.stopPropagation();fn(e)};return b}
const mark='<svg viewBox="0 0 32 32" fill="#fff"><path d="M25 3C20 0 11 4 6 11S2 26 7 28c6-1 7-7 8-12C16 9 20 5 25 3Z M26 4C20 7 19 11 18 17S15 27 9 29C15 32 23 27 27 20S31 8 26 4Z"/></svg>'
const back='<svg viewBox="0 0 32 32" fill="white"><path d="M20 5Q21 4 22 5T22 7L13 16L22 25Q23 26 22 27T20 27L10 17Q9 16 10 15Z"/></svg>'
const tap='<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="#ffffff0e"/><circle cx="18" cy="18" r="10" fill="#ffffff20"/><circle cx="18" cy="18" r="4" fill="white"/></svg>'
rootColors.forEach((v,i)=>{const p=el('i','');p.style.cssText='--c:#'+v+';transform:rotate('+i*40+'deg)';$('logo').append(p)})
function animate(node,frames,duration,delay=0){
 if(!reduced.matches&&node.animate)return node.animate(frames,{duration,delay,easing:'cubic-bezier(.19,.74,.23,1)',fill:'backwards'})
}
// The wave front follows the contact point. Its attenuation field stays
// centered on the flower, even while the next family unfolds.
const ripples=(()=>{
 let surface,ctx,falloff,frame=0,width,height,scale,started=0
 const waves=[]
 function clear(){
  cancelAnimationFrame(frame);frame=0;waves.length=0
  if(surface)surface.remove()
  surface=ctx=falloff=null
 }
 function prepare(box){
  width=innerWidth;height=innerHeight
  scale=Math.min(1,Math.sqrt(420000/(width*height)))
  surface=el('canvas','ripple-field')
  surface.setAttribute('aria-hidden','true')
  surface.width=Math.ceil(width*scale);surface.height=Math.ceil(height*scale)
  ctx=surface.getContext('2d')
  if(!ctx){clear();return false}
  ctx.scale(scale,scale)
  document.body.append(surface)
  const cx=box.left+box.width/2,cy=box.top+box.height/2,r=box.width/2
  const far=Math.hypot(Math.max(cx,width-cx),Math.max(cy,height-cy))
  falloff=ctx.createRadialGradient(cx,cy,r*.78,cx,cy,Math.max(far,r))
  for(const [t,a] of [[0,1],[.14,.91],[.36,.63],[.64,.33],[1,.09]])
   falloff.addColorStop(t,'rgba(255,255,255,'+a+')')
  return true
 }
 function paint(now){
  frame=0
  ctx.clearRect(0,0,width,height)
  ctx.globalCompositeOperation='lighter'
  for(let i=waves.length-1;i>=0;i--){
   const w=waves[i],age=Math.max(0,now-w.time),t=age/w.life
   if(t>=1){waves.splice(i,1);continue}
   const r=9+w.range*(1-Math.pow(1-t,1.42))
   const spread=Math.min(r*.78,15+r*.21)
   const light=ctx.createRadialGradient(w.x,w.y,Math.max(0,r-spread*1.72),w.x,w.y,r+spread)
   const echo=r<42?0:Math.min(1,(r-42)/80)
   for(const [pos,a] of [[0,0],[.15,.17*echo],[.31,.055],[.49,.27],[.605,.59],[.64,.65],[.72,.38],[.87,.08],[1,0]]){
    const c=pos===.64?w.glow:w.rgb
    light.addColorStop(pos,'rgba('+c+','+a+')')
   }
   // Cross-fade older rings instead of stepping their intensity down on contact.
   const fade=w.retired===null?1:Math.max(0,1-(now-w.retired)/320)**2
   if(!fade){waves.splice(i,1);continue}
   ctx.globalAlpha=w.power*fade*(1-.64*t)*Math.min(1,(1-t)*4)
   ctx.fillStyle=light
   const extent=r+spread
   ctx.fillRect(w.x-extent,w.y-extent,2*extent,2*extent)
  }
  if(!waves.length){clear();return}
  ctx.globalAlpha=1
  ctx.globalCompositeOperation='destination-in'
  ctx.fillStyle=falloff
  ctx.fillRect(0,0,width,height)
  frame=requestAnimationFrame(paint)
 }
 function emit(x,y,color,box,sliding=false,center=false){
  if(reduced.matches||!color)return
  const now=performance.now()
  if(sliding&&now-started<125)return
  if(!surface&&!prepare(box))return
  const rapid=waves.length>0&&now-started<215
  started=now
  const range=Math.hypot(Math.max(x,width-x),Math.max(y,height-y))
  const rgb=color.match(/../g).map(h=>parseInt(h,16))
  const glow=rgb.map(v=>Math.round(v+(255-v)*.32))
  for(const w of waves)if(w.retired===null)w.retired=now
  if(waves.length>=3)waves.shift()
  const power=(center?.68:sliding?.58:.93)*(rapid?.72:1)
  waves.push({x,y,rgb,glow,range,time:now,retired:null,life:Math.min(1580,1020+range*.65),power})
  if(!frame)paint(now)
 }
 window.addEventListener('resize',clear)
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 if(reduced.addEventListener)reduced.addEventListener('change',clear)
 return emit
})()

// One short tactile cue per gesture. WebKit's native switch can produce
// a system tick, but its strength and availability are device controlled.
let hapticsEnabled=true
const touchCue=(()=>{
 let last=-Infinity,control=null
 function systemTick(){
  if(!control){
   const input=document.createElement('input')
   input.type='checkbox'
   if(!('switch' in input))return false
   input.setAttribute('switch','')
   input.tabIndex=-1
   input.autocomplete='off'
   const host=document.createElement('label')
   host.setAttribute('aria-hidden','true')
   host.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
   host.append(input)
   document.body.append(host)
   control=host
  }
  control.click()
  return true
 }
 return function tick(kind='tap'){
  const now=performance.now()
  if(!hapticsEnabled||document.hidden||(kind!=='test'&&now-last<(kind==='slide'?125:65)))return false
  try{
   if(typeof navigator.vibrate==='function'){
    if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return false
    const ms=kind==='slide'?6:kind==='back'?8:kind==='flavor'?10:13
    if(!navigator.vibrate(ms))return false
   }else{
    // Use the activation granted on release, never a timer or touchmove.
    if(kind==='slide'||(navigator.userActivation&&!navigator.userActivation.isActive))return false
    if(!systemTick())return false
   }
   last=now
   return true
  }catch{return false}
 }
})()

const toggle=$('haptic'),feedback=$('feedback')
let feedbackTimer
function syncHaptic(){
 toggle.setAttribute('aria-label',tr('Виброотклик','Haptic feedback'))
 toggle.setAttribute('aria-pressed',String(hapticsEnabled))
}
function dismissFeedback(){
 clearTimeout(feedbackTimer)
 feedback.classList.remove('visible')
 feedback.textContent=''
}
toggle.hidden=!(typeof navigator.vibrate==='function'||'switch' in document.createElement('input'))
toggle.onclick=()=>{
 hapticsEnabled=!hapticsEnabled
 syncHaptic()
 const sent=hapticsEnabled&&touchCue('test')
 const message=!hapticsEnabled?tr('Виброотклик выключен','Haptics off'):sent?
  tr('Виброотклик включен','Haptics on'):tr('Отклик недоступен','Haptics unavailable')
 if(hapticsEnabled&&!sent){hapticsEnabled=false;syncHaptic()}
 clearTimeout(feedbackTimer)
 feedback.textContent=message
 feedback.classList.add('visible')
 feedbackTimer=setTimeout(()=>feedback.classList.remove('visible'),1450)
 animate(toggle.querySelector('svg'),[{transform:'scale(.88)'},{transform:'scale(1)'}],300)
}
const maps={}
function texture(n){
 if(!maps[n])maps[n]=new Promise(resolve=>{
 const img=new Image()
 img.onload=()=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
 const pixels=ctx.getImageData(0,0,c.width,c.height).data
 const gray=new Uint8Array(c.width*c.height)
 for(let i=0;i<gray.length;i++)gray[i]=pixels[4*i]
 resolve({w:c.width,h:c.height,gray})}
 img.onerror=()=>{delete maps[n];resolve(null)}
 img.src='p'+n+'.webp'
 })
 return maps[n]
}
function paint(node,source,color){
 const canvas=el('canvas','')
 if(!source){node.style.background='radial-gradient(ellipse 20% 30% at 50% 29%,#'+color+',transparent)';return}
 const {w,h,gray}=source
 canvas.setAttribute('aria-hidden','true');canvas.style.setProperty('--base',46000/h+'%');canvas.width=w;canvas.height=h;canvas.style.width=w/9.2+'%'
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h),lut=new Uint32Array(256)
 const rgb=color.match(/../g).map(a=>parseInt(a,16)/255)
 for(let i=1;i<256;i++){
 const t=i/255
 const [r,g,b]=rgb.map(c=>Math.round(255*Math.min(1,c**1.49*1.42*t**.8+(.14+.42*c)*t**2.5+.61*t**6+.055*t)))
 lut[i]=(255<<24)|(b<<16)|(g<<8)|r
 }
 const out=new Uint32Array(im.data.buffer)
 for(let i=0;i<gray.length;i++)out[i]=lut[gray[i]]
 ctx.putImageData(im,0,0);node.append(canvas)
}
function tint(hex,deg){
 const a=hex.match(/../g).map(x=>parseInt(x,16)),m=Math.min(...a),M=Math.max(...a),d=M-m
 let h=(M==a[0]?(a[1]-a[2])/d:M==a[1]?2+(a[2]-a[0])/d:4+(a[0]-a[1])/d)+deg/60
 return [5,3,1].map(x=>{const k=(h+x+12)%6;return Math.round(M-d*Math.max(0,Math.min(k,4-k,1))).toString(16).padStart(2,'0')}).join('')
}
function state(){
 if(group<0)return {items:names,colors:rootColors}
 const section=data[groups[group]][3],palette=palettes[group].split(' ')
 if(sub<0)return {items:section,colors:palette}
 const items=section[sub][2]
 let colors=items.map((_,i)=>tint(palette[sub],(i/(items.length-1||1)-.5)*44))
 if(group===0)colors=[['9234df','ff1f69','4f61ff','ff3936'],['ef8339','aa38cc'],['ffb176','ff1a53','e91249','ffcd14','b83fe1','95da27','ff8951','c6ee32'],['ff5d52','ff9521','ffdc23','9ee42d']][sub]
 return {items,colors}
}
function centerPulse(color){
 if(!current||reduced.matches)return
 const box=wheel.getBoundingClientRect()
 ripples(box.left+box.width/2,box.top+box.height/2,color,box,false,true)
}
function parent(){
 if(group<0)return
 centerPulse(sub<0?rootColors[group]:palettes[group].split(' ')[sub])
 const i=sub>=0?sub:group
 if(sub>=0)sub=-1;else group=-1
 leaf=-1;render(360*i/state().items.length,true)
}
function home(){
 const from=group
 centerPulse(from<0?'ffebdf':rootColors[from])
 group=sub=leaf=-1
 render(from<0?0:from*40,from>=0)
}
function hint(){
 info.replaceChildren()
 if(leaf>=0){
 const item=state().items[leaf],strong=el('strong','')
 strong.textContent=item[lang]
 if(state().items.length>1)info.append(strong)
 info.append(sensoryHints[[groups[group],sub,leaf].join('-')][lang])
 }else{
 info.innerHTML=tap
 info.append(sub>=0?tr('Коснитесь вкуса, чтобы узнать его аромат','Tap a flavor to discover its aroma'):group>=0?tr('Коснитесь лепестка, чтобы раскрыть вкусы','Tap a petal to reveal flavors'):tr('Коснитесь лепестка, чтобы раскрыть группу','Tap a petal to explore a family'))
 }
 animate(info,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],460)
}
function heading(translateOnly=false){
 const path=$('path');path.replaceChildren()
 const root=tr('Круг вкусов','Flavor wheel')
 let title=root
 if(group<0){const t=el('small','');t.textContent=tr('Кофе','Coffee');path.append(t)}
 else{
 path.append(makeBtn(root,home))
 const g=names[group][lang].replace('\n',' ')
 title=group===4?tr('Кислоты и ферментация','Sour & fermented'):g
 if(sub>=0){
  const branch=data[groups[group]][3][sub]
  if(branch[2].length>1||branch[lang]!==branch[2][0][lang]){
   path.append('·',makeBtn(g,parent));title=branch[lang]
  }else{
   title=g
  }
 }
 }
 $('title').textContent=title;wheel.setAttribute('aria-label',title)
 if(!translateOnly){
  core.innerHTML=group<0?mark:back
  animate(core.querySelector('svg'),[
   {opacity:.48,transform:'scale(.78)'},
   {opacity:1,transform:'scale(1)'}
  ],420)
 }
 core.setAttribute('aria-label',group<0?tr('Раскрыть круг заново','Replay bloom'):tr('Назад','Back'))
 $('brand').setAttribute('aria-label',tr('Liquid Sensory, к началу','Liquid Sensory, home'))
 syncHaptic();dismissFeedback()
 $('lang').textContent=tr('EN','RU')
 document.documentElement.lang=tr('ru','en');document.title='Liquid Sensory · '+title
 if(translateOnly)animate($('intro'),[{opacity:.4},{opacity:1}],270)
 else animate($('intro'),[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],450)
 hint()
}
let lastRelease=-Infinity,gesture=null
function gleam(petal,delay=0){
 if(!petal||reduced.matches||!petal.animate)return
 const old=petal.querySelector('.glint')
 if(old)old.remove()
 const shine=el('div','glint')
 petal.append(shine)
 const sweep=shine.animate([
  {transform:'translateY(31%) scale(.36)',opacity:0},
  {transform:'translateY(4%) scale(.88)',opacity:.43,offset:.46},
  {transform:'translateY(-21%) scale(1.13)',opacity:0}
 ],{duration:880,delay,easing:'cubic-bezier(.27,.42,.29,1)',fill:'both'})
 sweep.onfinish=()=>shine.remove()
}
function explore(i,angle,point){
 if(current){
  const petals=current.querySelectorAll('.petal')
  const petal=petals[i]
  if(petal)animate(petal,[{filter:'brightness(1.16)'},{filter:'brightness(1.04)'}],430)
 }
 if(group<0){group=i;render(angle,false,point)}
 else if(sub<0){sub=i;if(state().items.length===1)leaf=0;render(angle,false,point)}
 else{
 leaf=i;hint()
 gleam(current.querySelectorAll('.petal')[i])
 current.querySelectorAll('.petal').forEach((p,k)=>{p.classList.toggle('reading',k===i&&state().items.length>1)})
 }
}
function wrap(s,n){
 if(n>=8||s.length<11)return s
 return s.replace(' / ','\n').replace(' и ','\nи ').replace(' and ','\nand ').replace(/^(\S+) (?!и |and )/,'$1\n')
}
const measure=document.createElement('canvas').getContext('2d')
function typeset(button,i,items){
 const n=items.length,rad=i*2*Math.PI/n
 const label=wrap(items[i][lang],n)
 const r=n===1?24:n>=8?30.7:n===5?28.2:27
 const x=50+Math.sin(rad)*r,y=50-Math.cos(rad)*r
 button.textContent=label
 measure.font='500 100px '+getComputedStyle(wheel).fontFamily
 const em=Math.max(...label.split('\n').map(line=>measure.measureText(line).width))/100
 const room=Math.min(n>=8?20.5:n===5?34:42,2*Math.min(x-2,98-x))
 const size=Math.min(n===1?5:n>=8?3.61:n===5?4.12:4.55,room/(em+.09))
 button.style.cssText='left:'+x+'%;top:'+y+'%;--size:clamp(11px,'+size+'cqw,20px)'
}
function translateWheel(){
 if(gesture)gesture.cancel()
 lang=1-lang
 if(!current||current.dataset.view!==group+':'+sub){render();return}
 heading(true)
 const {items}=state()
 current.querySelectorAll('.tag').forEach((b,i)=>{
  typeset(b,i,items)
  animate(b,[{opacity:.3},{opacity:1}],260,i*10)
 })
}
function gather(layer,origin,x,y){
 const petals=layer.querySelectorAll('.petal')
 petals.forEach((p,i)=>{
  const angle=360*i/petals.length
  const delta=(origin-angle+540)%360-180
  const turn=angle+delta*.63
  const computed=getComputedStyle(p),from=computed.transform
  const motion=animate(p,[
   {transform:from==='none'?'rotate('+angle+'deg)':from,opacity:computed.opacity},
   {transform:'translate('+x*.42+'%,'+y*.42+'%) rotate('+(angle+delta*.18)+'deg) scale(.51,.68)',opacity:.69,offset:.49},
   {transform:'translate('+x+'%,'+y+'%) rotate('+turn+'deg) scale(.04,.09)',opacity:0}
  ],515,(180-Math.abs(delta))*.39)
  if(motion)motion.effect.updateTiming({easing:'cubic-bezier(.36,.06,.21,1)',fill:'forwards'})
 })
}
async function render(origin=0,reverse=false,point=null){
 if(gesture)gesture.cancel()
 const id=++ticket,{items,colors}=state(),n=items.length,shape=n
 const src=await texture(shape)
 if(id!==ticket)return
 const prev=current,layer=el('div','layer'),light=el('div','light')
 // Retain at most the foreground and a single receding layer.
 for(const old of wheel.querySelectorAll('.layer[aria-hidden]')){
  old.getAnimations?.({subtree:true}).forEach(a=>a.cancel())
  old.remove()
 }
 if(n===1)layer.classList.add('single')
 layer.dataset.view=group+':'+sub
 light.style.background='conic-gradient(#'+[...colors,colors[0]].join(',#')+')'
 layer.append(light)
 const theta=origin*Math.PI/180
 const ring=n>=8?30.7:n===5?28.2:27
 const anchorX=point?point.x:ring*Math.sin(theta),anchorY=point?point.y:-ring*Math.cos(theta)
 animate(light,[{opacity:0},{opacity:.22}],730)
 for(let i=0;i<shape;i++){
 const angle=i*360/shape,p=el('div','petal')
 p.style.setProperty('--angle',angle+'deg')
 p.style.setProperty('--beam',Math.min(31,96/shape)+'%')
 if(i===leaf&&n>1)p.classList.add('reading')
 paint(p,src,colors[i%n])
 p.style.setProperty('--phase',(-8.6*i/shape)+'s')
 layer.append(p)
 if(n===1)gleam(p,520)
 const delta=((origin-angle+540)%360)-180
 if(reverse&&Math.abs(delta)<1)gleam(p,410)
 const seed=prev&&(!reverse||Math.abs(delta)<1)?'translate('+anchorX+'%,'+anchorY+'%) ':''
 const start=angle+(reverse?5:delta*.64-7)
 const motion=animate(p,[
  {transform:seed+'rotate('+start+'deg) scale(.075,.12)',opacity:0},
  {transform:'translate(0%,0%) rotate('+(angle-1.6)+'deg) scale(.91,.96)',opacity:.95,offset:.71},
  {transform:'translate(0%,0%) rotate('+angle+'deg) scale(1)',opacity:1}
 ],reverse?810:940,prev?(reverse?178:74)+Math.abs(delta)*(reverse?.98:.79):i*32)
 if(motion)motion.effect.updateTiming({easing:'cubic-bezier(.24,.62,.22,1)'})
 }
 for(let i=0;i<n;i++){
 const angle=i*360/n
 const b=makeBtn('',e=>{
  if(id!==ticket||(e.detail&&performance.now()-lastRelease<=480))return
  touchCue(sub>=0?'flavor':'tap')
  const bounds=e.currentTarget.getBoundingClientRect()
  ripples(bounds.left+bounds.width/2,bounds.top+bounds.height/2,colors[i],wheel.getBoundingClientRect())
  explore(i,angle)
 })
 b.className='tag'
 typeset(b,i,items)
 layer.append(b)
 animate(b,[{opacity:0,transform:'translate(-50%,-35%)'},{opacity:1,transform:'translate(-50%,-50%)'}],430,(reverse?378:252)+Math.abs((origin-angle+540)%360-180)*.64)
 }
 if(prev){
 prev.setAttribute('aria-hidden','true');prev.inert=true
 prev.querySelectorAll('button').forEach(b=>b.style.pointerEvents='none')
 prev.querySelectorAll('.tag').forEach(b=>animate(b,[{opacity:getComputedStyle(b).opacity},{opacity:0}],160)?.effect.updateTiming({fill:'forwards'}))
 if(reverse)gather(prev,origin,anchorX,anchorY)
 const end='translate('+(anchorX*.55)+'%,'+(anchorY*.55)+'%) scale(.45) rotate(3deg)'
 const anim=reverse?animate(prev,[{opacity:1},{opacity:.95,offset:.43},{opacity:0}],610):animate(prev,[{opacity:1,transform:'none'},{opacity:0,transform:end}],460)
 if(anim)anim.onfinish=()=>prev.remove();else prev.remove()
 }
 current=layer;wheel.insertBefore(layer,core)
 const petals=layer.querySelectorAll('.petal'),tags=layer.querySelectorAll('.tag')
 function hit(e,box=wheel.getBoundingClientRect()){
 if(id!==ticket)return
 const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
 const radius=Math.hypot(x,y)*2/box.width
 if(radius>1.02||radius<.17)return
 let i=Math.round((Math.atan2(x,-y)/(2*Math.PI)+1)*n)%n
 // Follow the visible curled edge, including the small overlap between neighbors.
 if(src&&n===1){
  const u=Math.floor(x*920/box.width+460),v=Math.floor(y*920/box.width+460)
  if(u<0||u>=920||v<0||v>=920||!src.gray[v*920+u])return
 }
 if(src&&n>1){
  const u=x*920/box.width,v=y*920/box.width
  let best=0
  for(const k of [i,(i+1)%n,(i+n-1)%n]){
   const angle=k*2*Math.PI/n,c=Math.cos(angle),s=Math.sin(angle)
   const col=Math.floor(src.w/2+u*c+v*s),row=Math.floor(460-u*s+v*c)
   if(col<0||row<0||col>=src.w||row>=src.h)continue
   const value=src.gray[row*src.w+col]
   if(value>best){best=value;i=k}
  }
 }
 return {i,x:x*100/box.width,y:y*100/box.width}
 }
 wheel.onpointerdown=e=>{
  if(id!==ticket||!e.isPrimary||e.button!==0||core.contains(e.target)||gesture)return
  const box=wheel.getBoundingClientRect(),start=hit(e,box)
  if(!start)return
  const label=Array.from(tags).indexOf(e.target)
  if(label>=0)start.i=label
  const pointer=e.pointerId
  const touch=e.pointerType==='touch'||e.pointerType==='pen'
  const cue=sub>=0?'flavor':'tap'
  let gaveCue=touch&&typeof navigator.vibrate==='function'&&touchCue(cue)
  let active=-1
  function show(k){
   if(active===k)return
   if(active>=0){petals[active].classList.remove('lift');tags[active].classList.remove('lit')}
   active=k
   if(k>=0){petals[k].classList.add('lift');tags[k].classList.add('lit')}
  }
  function position(ev){
   return Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<9?start:hit(ev,box)
  }
  function move(ev){
   if(ev.pointerId!==pointer)return
   const pt=position(ev)
   if(pt&&pt.i!==active){
    if(touch&&touchCue('slide'))gaveCue=true
    ripples(ev.clientX,ev.clientY,colors[pt.i],box,true)
   }
   show(pt?pt.i:-1)
  }
  function cancel(){
   show(-1);gesture=null
   window.removeEventListener('pointermove',move)
   window.removeEventListener('pointerup',finish)
   window.removeEventListener('pointercancel',finish)
   window.removeEventListener('blur',cancel)
  }
  function finish(ev){
   if(ev.pointerId!==pointer)return
   const pt=position(ev)
   cancel()
   lastRelease=performance.now()
   if(ev.type==='pointerup'&&pt&&id===ticket){
    if(touch&&!gaveCue)touchCue(cue)
    explore(pt.i,360*pt.i/n,pt)
   }
  }
  gesture={cancel}
  ripples(e.clientX,e.clientY,colors[start.i],box)
  show(start.i)
  window.addEventListener('pointermove',move,{passive:true})
  window.addEventListener('pointerup',finish)
  window.addEventListener('pointercancel',finish)
  window.addEventListener('blur',cancel)
 }
 wheel.onclick=e=>{
  if(id!==ticket||performance.now()-lastRelease<480)return
  const pt=hit(e)
  if(pt){touchCue(sub>=0?'flavor':'tap');ripples(e.clientX,e.clientY,colors[pt.i],wheel.getBoundingClientRect());explore(pt.i,360*pt.i/n,pt)}
 }
 heading()
 if(!prev)setTimeout(()=>[1,2,3,4,5,8].forEach((k,i)=>setTimeout(()=>texture(k),140*i)),1200)
}
// The central return and breadcrumb buttons are outside the petal gesture flow.
document.querySelector('main').addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(button&&button!==toggle&&!button.classList.contains('tag')&&e.isTrusted)touchCue('back')
},true)
core.onclick=e=>{e.stopPropagation();group<0?home():parent()}
$('brand').onclick=home
$('lang').onclick=translateWheel
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&group>=0)parent()})
render()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})

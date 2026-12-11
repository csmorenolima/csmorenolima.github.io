/* Orbital homepage: native links and canvas perspective, no WebGL dependency. */
(()=>{

'use strict';
const iconKeys=['speaker','hex','headphones','bulb','health','bicycle','game','bot'];
const shortLabels={'/ProductDesign/scaar/':'NOMAD','/Engineering/scrolls-of-odyssey/':'Scrolls of Odyssey'};
const projects=Array.from(document.getElementById('orbit-project-data').content.querySelectorAll('.project-card')).map((card,i)=>{
 const link=card.querySelector('a[href]'),url=link.getAttribute('href');
 return {name:card.querySelector('.featured-title').textContent.trim().replace(/\s+/g,' '),label:shortLabels[url]||card.querySelector('.featured-title').textContent.trim(),type:card.dataset.psCat,desc:card.querySelector('.featured-description').textContent.trim().replace(/\s+/g,' '),url,icon:iconKeys[i]||'box',orbitTier:[0,-1,1,-1,1,0,-1,1][i%8]};
});
const icons={speaker:'<rect x="5" y="2" width="14" height="20" rx="4"/><circle cx="12" cy="15" r="4"/><circle cx="12" cy="7" r="1.5"/>',hex:'<path d="M7 3h10l5 9-5 9H7l-5-9z"/><path d="M9 7h6l3 5-3 5H9l-3-5z"/><circle cx="12" cy="12" r="1"/>',headphones:'<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="2" y="12" width="5" height="9" rx="2"/><rect x="17" y="12" width="5" height="9" rx="2"/>',bulb:'<path d="M9 18c0-2-1-3-2.2-4.2a7 7 0 1 1 10.4 0C16 15 15 16 15 18zM9 21h6m-4 2h2M2 9h2m16 0h2M4 2l2 2m14-2-2 2"/>',health:'<path d="M12 21 3.5 12.5C-1 7 6 2 12 8c6-6 13-1 8.5 4.5z"/><path d="M8 13h8m-4-4v8"/>',box:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',bicycle:'<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="m5.5 17.5 5-8 4 8h-9m9 0 3-12h3m-12 4h7M8.5 7h4"/>',game:'<path d="M7 7h10c3 0 5 3 5 8s-3 6-6 2H8c-3 4-6 3-6-2s2-8 5-8zM7 10v6m-3-3h6m6 0h.1m3 2h.1"/>',bot:'<rect x="3" y="6" width="18" height="14" rx="4"/><path d="M12 2v4M8 15h8M8 11h.1m8 0h.1M1 11v4m22-4v4"/>'};
const scene=document.getElementById('scene'),canvas=document.getElementById('mesh'),portrait=document.getElementById('portrait'),nodes=document.getElementById('nodes'),list=document.getElementById('project-list');
if(!scene||!canvas||!projects.length)return;
const displayCtx=canvas.getContext('2d');if(!displayCtx)return;let ctx=displayCtx;
const backLayer=document.createElement('canvas'),frontLayer=document.createElement('canvas');
const backCtx=backLayer.getContext('2d'),frontCtx=frontLayer.getContext('2d');
const nearMesh=document.createElement('canvas');nearMesh.id='orbit-near-mesh';nearMesh.setAttribute('aria-hidden','true');nearMesh.style.zIndex='6';nearMesh.style.pointerEvents='none';scene.insertBefore(nearMesh,nodes);
const nearCtx=nearMesh.getContext('2d');
let sceneKey='',pixelRatio=1;
const detail=document.getElementById('detail'),drawer=document.getElementById('orbit-index'),toggle=document.getElementById('index-toggle'),closeIndex=document.getElementById('index-close');
let userPreview=false;
function setDrawer(open,restore=false){drawer.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){closeIndex.focus();}else if(restore){toggle.focus();}}
toggle.onclick=()=>setDrawer(drawer.hidden,!drawer.hidden);closeIndex.onclick=()=>setDrawer(false,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!drawer.hidden)setDrawer(false,true);else {detail.hidden=true;userPreview=false;}}});
const nav=document.querySelector('.header');if(nav&&'ResizeObserver' in window)new ResizeObserver(()=>document.body.style.setProperty('--orbit-nav-height',nav.getBoundingClientRect().height+'px')).observe(nav);
const local=location.protocol==='file:';if(local)document.getElementById('local-note').textContent+=' Project URLs are site-relative and work when deployed.';
// Profile hologram: extract the real foreground once, then derive all effects
// from that same alpha mask. No generic silhouette or rectangular image glow.
const portraitSrc=portrait.dataset.cutout||document.querySelector('#about .about-image img')?.getAttribute('src');
const portraitSurface=portrait.querySelector('.portrait-surface');
const portraitProjection=portrait.querySelector('.portrait-projection');
const profileMotion=matchMedia('(prefers-reduced-motion: reduce)');
const W=840,PH=1050;
// Fit the subject, not the original image's transparent canvas, to the world.
let portraitAspect=.88;
function subjectBounds(matte,rect){
 let left=W,right=0,top=PH,bottom=0;
 for(let y=0;y<PH;y++){
  let count=0,l=W,r=0;
  for(let x=0;x<W;x++)if(matte[y*W+x]>.48){count++;l=Math.min(l,x);r=Math.max(r,x);}
  if(count<Math.max(5,W*.012))continue;
  left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(right<=left||bottom<=top){left=rect.x;right=rect.x+rect.w-1;top=rect.y;bottom=rect.y+rect.h-1;}
 const pad=24;
 const x=Math.max(0,left-pad),y=Math.max(0,top-pad);
 return {x,y,w:Math.min(W,right+pad+1)-x,h:Math.min(PH,bottom+pad+1)-y,top,bottom};
}
function cropLayer(c,b,cls){const out=makeCanvas(b.w,b.h);out.className=cls;out.getContext('2d').drawImage(c,b.x,b.y,b.w,b.h,0,0,b.w,b.h);return out;}

const makeCanvas=(w=W,h=PH)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function loadPhoto(src){return new Promise((resolve,reject)=>{const im=new Image();im.decoding='async';im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
function fitPhoto(im){const c=makeCanvas(),g=c.getContext('2d',{willReadFrequently:true});const scale=Math.min((W-24)/im.naturalWidth,(PH-20)/im.naturalHeight);const w=im.naturalWidth*scale,h=im.naturalHeight*scale;g.drawImage(im,(W-w)/2,12,w,h);return {canvas:c,data:g.getImageData(0,0,W,PH).data,rect:{x:Math.floor((W-w)/2),y:12,w:Math.ceil(w),h:Math.ceil(h)}};}
// Offline fallback for studio-style portraits. Estimate the background from
// upper/side borders, then remove only matching pixels connected to the edge.
// Never draw a synthetic outline when a reliable matte cannot be made.
function studioMatte(source){const {data,rect}=source;const a=new Float32Array(W*PH),seen=new Uint8Array(W*PH),q=new Int32Array(W*PH);let head=0,tail=0;
 const x0=rect.x+2,x1=Math.min(W-1,rect.x+rect.w-3),y0=rect.y+2,y1=Math.min(PH-1,rect.y+rect.h-3);
 const samples=[];for(let x=x0;x<=x1;x+=8)samples.push((y0*W+x)*4);for(let y=y0;y<y0+(y1-y0)*.53;y+=8)samples.push((y*W+x0)*4,(y*W+x1)*4);
 const med=k=>{const s=samples.map(i=>data[i+k]).sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};const bg=[med(0),med(1),med(2)];
 const distance=i=>Math.sqrt((data[i*4]-bg[0])**2+(data[i*4+1]-bg[1])**2+(data[i*4+2]-bg[2])**2);
 const dev=samples.map(i=>distance(i/4)).sort((a,b)=>a-b);const tolerance=Math.max(32,Math.min(100,dev[Math.floor(dev.length*.8)]+28));
 if(dev[Math.floor(dev.length*.7)]>90)return null;
 const push=i=>{if(i<0||i>=W*PH||seen[i])return;seen[i]=1;if(data[i*4+3]<20||distance(i)<tolerance){q[tail++]=i;}};
 for(let x=0;x<W;x++){push(x);push((PH-1)*W+x);}for(let y=0;y<PH;y++){push(y*W);push(y*W+W-1);}
 while(head<tail){const i=q[head++],x=i%W,y=(i/W)|0;if(x>0)push(i-1);if(x<W-1)push(i+1);if(y>0)push(i-W);if(y<PH-1)push(i+W);a[i]=-1;}
 // Preserve the foreground and only close small holes in its interior.
 let coverage=0;for(let i=0;i<a.length;i++){a[i]=a[i]===-1?0:data[i*4+3]/255;coverage+=a[i];}
 if(coverage/a.length<.07||coverage/a.length>.78)return null;
 return a;
}
const segmentBase='https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/';
function segmentModel(im,source){return new Promise((resolve,reject)=>{
 let done=false,segmenter,timer;const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);if(segmenter)setTimeout(()=>{try{Promise.resolve(segmenter.close()).catch(()=>{});}catch{}},0);error?reject(error):resolve(value);};
 timer=setTimeout(()=>finish(new Error('Segmentation timed out')),12000);
 const start=async()=>{if(done)return;try{
  segmenter=new window.SelfieSegmentation({locateFile:file=>segmentBase+file});segmenter.setOptions({modelSelection:0});
  segmenter.onResults(results=>{if(done)return;try{const c=makeCanvas(),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(results.segmentationMask,0,0,W,PH);const d=g.getImageData(0,0,W,PH).data;let lo=255,hi=0;for(let i=3;i<d.length;i+=4){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i]);}const channel=hi-lo>80?3:0;const matte=new Float32Array(W*PH);let cover=0;for(let i=0;i<matte.length;i++){matte[i]=smooth(.23,.72,d[i*4+channel]/255)*source.data[i*4+3]/255;cover+=matte[i];}if(cover/matte.length<.06||cover/matte.length>.85)throw Error('Invalid foreground mask');finish(null,matte);}catch(e){finish(e);}});
  // Fit into the same raster used by the effect, so mask coordinates match.
  await segmenter.send({image:source.canvas});
 }catch(e){finish(e);}};
 if(window.SelfieSegmentation){start();return;}
 const script=document.createElement('script');script.src=segmentBase+'selfie_segmentation.js';script.crossOrigin='anonymous';script.async=true;script.onload=start;script.onerror=()=>finish(new Error('Segmentation library unavailable'));document.head.append(script);
 });}
function maskCanvas(matte,fade=false){const c=makeCanvas(),g=c.getContext('2d'),d=g.createImageData(W,PH);for(let i=0;i<matte.length;i++){const y=(i/W)|0;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=255;d.data[i*4+3]=Math.round(255*matte[i]*(fade?1-smooth(PH*.72,PH*.98,y):1));}g.putImageData(d,0,0);return c;}
function renderHologram(source,matte,mode){
 // A photographic luminance pass, a delicate edge pass and a separate
 // particle pass. All three use the same subject matte, never a rectangle.
 const bounds=subjectBounds(matte,source.rect),hard=maskCanvas(matte);
 const soft=makeCanvas(),sg=soft.getContext('2d');sg.filter='blur(.45px)';sg.drawImage(hard,0,0);
 const alpha=sg.getImageData(0,0,W,PH).data;
 const base=makeCanvas(),g=base.getContext('2d'),d=g.createImageData(W,PH);
 const edge=makeCanvas(),eg=edge.getContext('2d'),ed=eg.createImageData(W,PH);
 const particles=makeCanvas(),pg=particles.getContext('2d');
 const finalMask=new Float32Array(W*PH),lum=new Float32Array(W*PH),hist=new Uint32Array(256);
 let total=0;
 for(let i=0;i<lum.length;i++){const k=i*4;lum[i]=(source.data[k]*.2126+source.data[k+1]*.7152+source.data[k+2]*.0722)/255;
  if(matte[i]>.85){hist[Math.round(lum[i]*255)]++;total++;}}
 const percentile=p=>{let n=0;for(let j=0;j<256;j++){n+=hist[j];if(n>=total*p)return j/255;}return 1;};
 // Keep the original photographic luminance and geometry. Reserve headroom
 // for bright skin reflections instead of mapping them to near-white cyan.
 const lo=percentile(.035),hi=Math.max(lo+.40,percentile(.998),.86);
 const palette=[[0,2,9,26],[.18,3,22,62],[.38,5,63,137],[.58,8,112,190],[.78,24,162,218],[.93,75,197,235],[1,135,223,246]];
 const lut=Array.from({length:1024},(_,i)=>{const t=i/1023;let j=0;while(j<palette.length-2&&t>palette[j+1][0])j++;const a=palette[j],b=palette[j+1],f=(t-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f];});
 const noise=(x,y)=>{let n=Math.imul(x+139,374761393)+Math.imul(y+71,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 const span=Math.max(1,bounds.bottom-bounds.top),get=(x,y)=>alpha[(Math.max(0,Math.min(PH-1,y))*W+Math.max(0,Math.min(W-1,x)))*4+3]/255;
 for(let y=bounds.y;y<bounds.y+bounds.h;y++)for(let x=bounds.x;x<bounds.x+bounds.w;x++){
  const i=y*W+x,k=i*4,m=alpha[k+3]/255,v=(y-bounds.top)/span;
  if(m<.006)continue;
  const n=noise(x,y),wave=.022*Math.sin(x*.035)+.016*Math.sin(x*.093);
  const dissolve=smooth(.66,.99,v+wave+(n-.5)*.045),fade=1-dissolve;
  finalMask[i]=m*fade;
  let l=lum[i];if(x>2&&x<W-3&&y>2&&y<PH-3&&m>.95){const avg=(lum[i-2]+lum[i+2]+lum[i-W*2]+lum[i+W*2])*.25;l+=.12*(l-avg);}
  let t=Math.max(0,Math.min(1,(l-lo)/(hi-lo)));
  // Mild contrast plus a continuous highlight shoulder. No facial reshaping,
  // spatial blur, skin replacement, or changes to the alpha/contour.
  t=.55*t+.45*t*t*(3-2*t);
  if(t>.58)t=.58+(t-.58)/(1+1.5*(t-.58));
  const col=lut[Math.round(t*1023)];
  const scan=y%5===0?.95:1,grain=.98+.04*n;
  d.data[k]=col[0]*scan*grain;d.data[k+1]=col[1]*scan*grain;d.data[k+2]=col[2]*scan*grain;
  d.data[k+3]=Math.round(255*m*fade);
  // Very fine dots in the face; stronger blue point detail across clothing.
  // Rasterised separately so the photograph isn't multiplied by a grid.
  if(x%3===0&&y%3===0&&m>.55){const lower=smooth(.52,.82,v),spark=noise(x+43,y+19);
   const opacity=(.025+.15*lower)*(.25+.75*t)*fade;
   if(spark<.88&&opacity>.006){pg.fillStyle=`rgba(78,195,255,${opacity})`;pg.fillRect(x,y,1,1);}
   if(v>.64&&spark<dissolve*.65){const a=(.18+.55*noise(x+3,y+7))*Math.sin(Math.PI*Math.min(1,dissolve)) *m;pg.fillStyle=`rgba(30,166,255,${a})`;pg.fillRect(x+(n-.5)*5,y+Math.round(n*5),spark<.09?2:1,1);}
  }
  // One-pixel alpha gradient with a tiny blue penumbra; no thick white halo.
  const gx=get(x+1,y)-get(x-1,y),gy=get(x,y+1)-get(x,y-1);
  const rim=smooth(.12,.78,Math.hypot(gx,gy))*(1-smooth(.68,.95,v));
  ed.data[k]=149;ed.data[k+1]=239;ed.data[k+2]=255;ed.data[k+3]=Math.round(255*rim);
 }
 g.putImageData(d,0,0);eg.putImageData(ed,0,0);
 // Saturated blue emission outside the subject, with a crisp cyan core.
 const blue=makeCanvas(),bg=blue.getContext('2d');bg.drawImage(edge,0,0);bg.globalCompositeOperation='source-in';bg.fillStyle='#0085ff';bg.fillRect(0,0,W,PH);
 const outline=makeCanvas(),og=outline.getContext('2d');og.filter='blur(7px)';og.globalAlpha=.62;og.drawImage(blue,0,0);og.filter='blur(2px)';og.globalAlpha=.95;og.drawImage(blue,0,0);
 const copy=(c,cls)=>cropLayer(c,bounds,cls);
 const mask=copy(maskCanvas(finalMask),'').toDataURL();portraitSurface.style.setProperty('--profile-mask',`url("${mask}")`);
 portraitAspect=bounds.w/bounds.h;
 portraitSurface.replaceChildren(copy(outline,'portrait-contour'),copy(base,'portrait-base'),copy(particles,'portrait-particles'),copy(base,'portrait-glitch portrait-glitch-cyan'),copy(base,'portrait-glitch portrait-glitch-red'),copy(edge,'portrait-rim'));
 portrait.classList.add('has-photo');portrait.dataset.matte=mode;
}
async function buildProfile(){if(!portraitSrc||!portraitSurface)return;try{
 const im=await loadPhoto(portraitSrc);const source=fitPhoto(im);
 // If the source is already a transparent cutout, use its exact alpha.
 let transparent=0;const r=source.rect;for(let y=r.y+3;y<r.y+r.h-3;y+=4)for(let x=r.x+3;x<r.x+r.w-3;x+=4)if(source.data[(y*W+x)*4+3]<100)transparent++;
 if(transparent>r.w*r.h/16*.04){const matte=new Float32Array(W*PH);for(let i=0;i<matte.length;i++)matte[i]=source.data[i*4+3]/255;renderHologram(source,matte,'source-alpha');return;}
 const fallback=studioMatte(source);if(fallback)renderHologram(source,fallback,'studio');
 try{const matte=await segmentModel(im,source);renderHologram(source,matte,'model');}catch(e){if(!fallback){portrait.dataset.matte='unavailable';portraitSurface.textContent='';}console.info('Profile segmentation fallback:',e.message);}
 }catch(e){portrait.dataset.matte='unavailable';console.info('Profile photo unavailable');}}
// Give the interface a chance to paint before preparing the portrait.
setTimeout(buildProfile, 100);
let rotation=.35,yaw=0,pitch=.23,zoom=1,panX=0,panY=0,width=0,height=0,filter='all',hover=false,focused=false,drag=null,panMode=false,selected=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0;
let hoverClock=0;
let visible=projects.slice();const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function show(p,preview=true){selected=p;if(preview){userPreview=true;detail.hidden=false;}document.getElementById('kind').textContent=p.type==='product'?'Product design':'Engineering';document.getElementById('project-title').textContent=p.name;document.getElementById('description').textContent=p.desc;const link=document.getElementById('open-project');link.href=p.url;link.hidden=false;for(const el of [...nodes.children,...list.children])el.classList.toggle('selected',el.dataset.name===p.name);}
function makeLink(p,orbit){let a=document.createElement('a');a.href=p.url;a.dataset.name=p.name;a.setAttribute('aria-label','View '+p.name);if(orbit){a.className='node';a.style.setProperty('--accent',p.type==='product'?'#67e8f9':'#b5a0ff');a.innerHTML=`<span class="orb"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[p.icon]}</svg></span><span class="node-label"></span>`;a.lastElementChild.textContent=p.label;a.addEventListener('pointerenter',()=>{hover=true;show(p)});a.addEventListener('pointerleave',e=>{hover=false;if(!a.matches(':focus-visible')&&e.pointerType!=='touch'){detail.hidden=true;userPreview=false;}});}else{a.innerHTML='<span></span><span aria-hidden="true">↗</span>';a.firstChild.textContent=p.label;a.addEventListener('pointerenter',()=>show(p));}a.addEventListener('focus',()=>{focused=true;show(p)});a.addEventListener('blur',()=>focused=false);a.addEventListener('click',e=>{show(p);});return a;}
function rebuild(){sceneKey='';hover=false;focused=false;visible=projects.filter(p=>filter==='all'||p.type===filter);nodes.replaceChildren(...visible.map(p=>makeLink(p,true)));list.replaceChildren(...visible.map(p=>makeLink(p,false)));document.getElementById('count').textContent=String(visible.length).padStart(2,'0')+' PROJECTS';if(selected&&!visible.includes(selected)){selected=null;document.getElementById('kind').textContent='Orbit navigator';document.getElementById('project-title').textContent='Select a project';document.getElementById('description').textContent='Hover or select a project to explore.';document.getElementById('open-project').hidden=true;}if(selected)show(selected,userPreview);else if(visible.length)show(visible[0],userPreview);}
function resize(){const r=scene.getBoundingClientRect();if(!r.width||!r.height)return;
 const d=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2200000/(r.width*r.height)));
 if(width===r.width&&height===r.height&&pixelRatio===d)return;
 width=r.width;height=r.height;pixelRatio=d;
 for(const [layer,g] of [[canvas,displayCtx],[backLayer,backCtx],[frontLayer,frontCtx],[nearMesh,nearCtx]]){layer.width=Math.round(width*d);layer.height=Math.round(height*d);g.setTransform(d,0,0,d,0,0);}sceneKey='';}

if('ResizeObserver' in window)new ResizeObserver(resize).observe(scene);else window.addEventListener('resize',resize);rebuild();show(projects[2]||projects[0],false);detail.hidden=true;
const stars=Array.from({length:420},(_,i)=>({x:((Math.sin(i*127.1+2)*43758.5453)%1+1)%1,y:((Math.sin(i*311.7+7)*17634.634)%1+1)%1,r:i%19===0?1.5:.5+(i%3)*.18,a:.15+(i%7)*.07}));
// A ground-level camera, world-space objects and true perspective projection.
// Canvas renders the world mesh; DOM anchors remain native, accessible links.
const R=5.8, keys=new Set();
let profileLayout=null, profileLayoutKey="";
let camera={};
function updateCamera(){
 const mobile=width<680, d=(mobile?18.0:13.0)/zoom;
 camera={x:Math.sin(yaw)*d+panX,z:Math.cos(yaw)*d+panY,y:1.55,
  sy:Math.sin(yaw),cy:Math.cos(yaw),sp:Math.sin(pitch),cp:Math.cos(pitch),
  f:Math.min(height*(mobile?1.04:1.07),width*(mobile?1.16:.86)),cx:width*.5,cy0:height*(mobile?.47:.48)};
}
// Cylindrical billboard: keep the hologram upright at the world origin,
// turning its face toward the actual camera position through a full revolution.
// Only the already-rasterised portrait wrapper moves; no canvas effects are rebuilt.
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
let profileBearing=0, lastProfileTransform='';
function updateProfileFacing(dt){
 if(!portraitProjection)return;
 const bearing=Math.atan2(camera.x,camera.z);
 const delta=wrapAngle(bearing-profileBearing);
 // A short, bounded follow-through makes the turn visible without showing
 // an edge-on photograph or flipping it when the camera crosses +/- pi.
 if(profileMotion.matches){profileBearing=bearing;}
 else {
  profileBearing=wrapAngle(profileBearing+delta*(1-Math.exp(-12*dt)));
  const lag=wrapAngle(bearing-profileBearing);
  if(Math.abs(lag)>.24)profileBearing=wrapAngle(bearing-Math.sign(lag)*.24);
  if(Math.abs(lag)<.0008)profileBearing=bearing;
 }
 const relative=wrapAngle(profileBearing-yaw);
 const angle=clamp(relative,-.72,.72);
 const transform=`perspective(${Math.max(320,camera.f).toFixed(1)}px) rotateY(${angle.toFixed(4)}rad)`;
 if(transform!==lastProfileTransform){portraitProjection.style.transformOrigin='50% 50%';portraitProjection.style.transform=transform;lastProfileTransform=transform;}
}
function point(x,y,z){const c=camera,dx=x-c.x,dy=y-c.y,dz=z-c.z;
 const side=dx*c.cy-dz*c.sy,forward=-dx*c.sy-dz*c.cy;
 const depth=forward*c.cp+dy*c.sp,up=dy*c.cp-forward*c.sp;
 if(depth<.35)return null;
 return {x:c.cx+c.f*side/depth,y:c.cy0-c.f*up/depth,z:depth,s:c.f/depth};}
// Derive the portrait and orbital centre from the same stable world-space
// layout. Match the optical midpoint of the main ellipse to the photo midpoint
// at the default camera. Camera movement then projects that fixed geometry.
function getProfileLayout(){
 const k=[width,height,portraitAspect].join('|');if(k===profileLayoutKey&&profileLayout)return profileLayout;
 const mobile=width<680,d=mobile?18:13,p=.23,sp=Math.sin(p),cp=Math.cos(p),f=Math.min(height*(mobile?1.04:1.07),width*(mobile?1.16:.86)),cy=height*(mobile?.47:.48);
 const projectY=(y,z=0)=>{const dy=y-1.55,forward=d-z;return cy-f*(dy*cp-forward*sp)/(forward*cp+dy*sp);};
 const worldY=screenY=>{const q=(cy-screenY)/f;return 1.55+d*(sp+q*cp)/(cp-q*sp);};
 const low=projectY(mobile?.8:.95),high=projectY(mobile?9.6:8.75);
 const cameraScale=d/(d*cp+(4.3-1.55)*sp);
 const ph=Math.min(Math.abs(low-high)*1.025,width*(mobile?.57:width<1100?.38:.29)*cameraScale/portraitAspect);
 const bottom=low+Math.min(height*.035,ph*.055),top=bottom-ph;
 const mid=(top+bottom)/2;
 // Perspective makes the near half of an elevated ellipse appear higher.
 // Solve for its visual centre rather than using an unrelated constant height.
 let lo=1.6,hi=8.8;
 for(let i=0;i<24;i++){const y=(lo+hi)/2;let min=Infinity,max=-Infinity;for(let j=0;j<72;j++){const a=j/72*Math.PI*2,py=projectY(y+.16*Math.sin(a*2),Math.sin(a)*R);min=Math.min(min,py);max=Math.max(max,py);}if((min+max)/2>mid)lo=y;else hi=y;}
 const orbitY=(lo+hi)/2,headY=worldY(top),footY=worldY(bottom);
 profileLayout={headY,footY,orbitY,centerY:(headY+footY)/2,tierGap:Math.min(1.24,(headY-footY)*.24)};profileLayoutKey=k;return profileLayout;
}
// Three world-space paths: sparse high/low satellites around the central mesh.
// A shared angular clock keeps the projects evenly distributed around the world.
// Each project retains its level even when the category filter changes.
const orbitTracks={
 '-1':{r:R+.22,tilt:.18,offset:1.1},
 '0':{r:R,tilt:.16,offset:0},
 '1':{r:R-.24,tilt:.22,offset:2.0}
};
function trackPoint(a,tier,dr=0,dh=0){const t=orbitTracks[tier]||orbitTracks[0],r=t.r+dr;
 const layout=profileLayout,x=Math.cos(a)*r,z=Math.sin(a)*r;
 const p=point(x,layout.orbitY+tier*layout.tierGap+dh+t.tilt*Math.sin(a*2+t.offset),z);
 // Compare radial depth at the same elevation, not a fixed centre depth.
 if(p)p.near=x*camera.sy+z*camera.cy>=0;return p;
}
function line(a,b,color,w=1){if(!a||!b)return;ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
function pathWorld(fn,n,color,w=1){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();let prev=false;for(let i=0;i<=n;i++){let p=fn(i/n*Math.PI*2);if(!p){prev=false;continue;}if(prev)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);prev=true;}ctx.stroke();}
function dot(p,r,col){if(!p)return;ctx.fillStyle=col;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}
function move(dx,dz){panX=clamp(panX+dx*Math.cos(yaw)+dz*Math.sin(yaw),-3.5,3.5);panY=clamp(panY-dx*Math.sin(yaw)+dz*Math.cos(yaw),-3.5,3.5);}
// Rasterise the two binary glyphs and their glow once, instead of applying
// a shadow filter to hundreds of individual text calls on every frame.
const glyphs=new Map();
function glyphSprite(digit,purple,glow){const key=`${digit}:${purple}:${glow}`;if(glyphs.has(key))return glyphs.get(key);
 const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');g.scale(2,2);g.textAlign='center';g.textBaseline='middle';g.font='12px monospace';g.fillStyle=purple?'#a23eff':'#16a1ff';
 if(glow){g.shadowColor=purple?'#a940ff':'#008bff';g.shadowBlur=16;}g.fillText(digit,16,16);glyphs.set(key,c);return c;}
function paintLayer(g,fn){ctx=g;g.clearRect(0,0,width,height);fn();ctx=displayCtx;}
// Both halves use identical world coordinates. The front half is composited
// over the portrait with a restrained opacity; rear nodes stay behind it.
function orbitArc(tier,dr,dh,near,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();let prev=null;
 for(let i=0;i<=180;i++){const p=trackPoint(i/180*Math.PI*2,tier,dr,dh);if(p&&prev){if(p.near===near&&prev.near===near){ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y);}else if(p.near!==prev.near){const x=(p.x+prev.x)/2,y=(p.y+prev.y)/2;if(prev.near===near){ctx.moveTo(prev.x,prev.y);ctx.lineTo(x,y);}else{ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);}}}prev=p;}ctx.stroke();}
function drawOrbitMesh(near){
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=near?.54:1;
 for(let j=-2;j<=2;j++){
  const dr=j*.075,dh=j*.10;orbitArc(0,dr,dh,near,j===0?'rgba(41,193,255,.86)':'rgba(22,115,255,.31)',j===0?1.2:.65);
  const points=[],links=[];for(let k=0;k<144;k++){const a=k/144*Math.PI*2,p=trackPoint(a,0,dr,dh);if(!p||p.near!==near)continue;points.push(p);if(k%8===0&&j<2){const q=trackPoint(a+.035,0,dr+.075,dh+.10);if(q&&q.near===near)links.push([p,q]);}}
  const rad=j===0?1.1:.65;ctx.beginPath();ctx.fillStyle=near?'rgba(110,231,255,.62)':'rgba(99,162,230,.25)';for(const p of points){ctx.moveTo(p.x+rad,p.y);ctx.arc(p.x,p.y,rad,0,Math.PI*2);}ctx.fill();
  ctx.beginPath();ctx.strokeStyle='rgba(96,192,230,.23)';ctx.lineWidth=.65;for(const [p,q] of links){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);}ctx.stroke();
 }
 for(const tier of [-1,1]){const upper=tier===1;orbitArc(tier,0,0,near,upper?'rgba(57,177,255,.075)':'rgba(166,107,255,.065)',.65);
  ctx.beginPath();ctx.fillStyle=upper?(near?'rgba(80,216,255,.22)':'rgba(60,154,220,.09)'):(near?'rgba(190,122,255,.22)':'rgba(143,91,220,.09)');
  for(let k=0;k<60;k++){const p=trackPoint(k/60*Math.PI*2,tier);if(!p||p.near!==near)continue;const r=k%10===0?1.45:.7;ctx.moveTo(p.x+r,p.y);ctx.arc(p.x,p.y,r,0,Math.PI*2);}ctx.fill();
 }ctx.restore();
}
// Homepage cursor wake: an independent viewport overlay, not part of the 3D world.
// One fixed-size pool; no pointer interception, no scroll-height canvas, idle when empty.
function initHomepageCursorTrail(){
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let overlay=null,ctx=null,raf=0,viewWidth=0,viewHeight=0,dpr=1;
const cursorSpecks=Array.from({length:64},()=>({born:-Infinity,x:0,y:0,vx:0,vy:0,r:1,life:0,bright:false}));
let speckSlot=0,cursorLast=null;

function emitCursorSpeck(x,y,now){
 const p=cursorSpecks[speckSlot];speckSlot=(speckSlot+1)%cursorSpecks.length;
 const a=Math.random()*Math.PI*2,spread=Math.random()*5,speed=6+Math.random()*15;
 p.x=x+Math.cos(a)*spread;p.y=y+Math.sin(a)*spread;
 p.vx=Math.cos(a)*speed;p.vy=Math.sin(a)*speed-6;
 p.born=now;p.life=420+Math.random()*330;p.r=1.25+Math.random()*1.65;p.bright=Math.random()<.18;
}

 function resizeOverlay(){
  if(!overlay)return;
  viewWidth=window.innerWidth;viewHeight=window.innerHeight;
  dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2200000/Math.max(1,viewWidth*viewHeight)));
  overlay.width=Math.max(1,Math.round(viewWidth*dpr));overlay.height=Math.max(1,Math.round(viewHeight*dpr));
  ctx.setTransform(overlay.width/Math.max(1,viewWidth),0,0,overlay.height/Math.max(1,viewHeight),0,0);
 }
 function ensureOverlay(){
  if(overlay)return !!ctx;
  overlay=document.createElement('canvas');overlay.id='homepage-cursor-trail';overlay.setAttribute('aria-hidden','true');
  Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'1100',display:'none'});
  ctx=overlay.getContext('2d');if(!ctx)return false;
  document.body.appendChild(overlay);resizeOverlay();return true;
 }
 function clearCursorSpecks(){
  cursorLast=null;for(const p of cursorSpecks)p.born=-Infinity;
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(ctx){ctx.clearRect(0,0,viewWidth,viewHeight);overlay.style.display='none';}
 }
 function tick(now){
  raf=0;if(motion.matches||document.hidden){clearCursorSpecks();return;}
  ctx.clearRect(0,0,viewWidth,viewHeight);
  if(drawCursorSpecks(now))raf=requestAnimationFrame(tick);
  else overlay.style.display='none';
 }
 function wake(){if(!raf){overlay.style.display='block';raf=requestAnimationFrame(tick);}}
 document.addEventListener('pointermove',e=>{
  if(motion.matches||document.hidden||!e.isPrimary||(e.pointerType!=='mouse'&&e.pointerType!=='pen')||e.buttons){cursorLast=null;return;}
  const x=e.clientX,y=e.clientY,now=performance.now();
  if(x<0||x>window.innerWidth||y<0||y>window.innerHeight){cursorLast=null;return;}
  if(!ensureOverlay())return;
  if(!cursorLast||now-cursorLast.time>150){cursorLast={x,y,time:now};emitCursorSpeck(x,y,now);wake();return;}
  const dx=x-cursorLast.x,dy=y-cursorLast.y,d=Math.hypot(dx,dy);
  if(d<7)return;
  const count=Math.min(8,Math.max(1,Math.floor(d/8)));
  for(let i=1;i<=count;i++){const t=i/count;emitCursorSpeck(x-dx*(1-t),y-dy*(1-t),now);}
  cursorLast={x,y,time:now};wake();
 },{passive:true,capture:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)cursorLast=null;},{passive:true});
 document.addEventListener('pointerdown',()=>{cursorLast=null;},{passive:true,capture:true});
 window.addEventListener('scroll',()=>{cursorLast=null;},{passive:true});
 window.addEventListener('resize',()=>{clearCursorSpecks();resizeOverlay();},{passive:true});
 window.addEventListener('blur',clearCursorSpecks);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearCursorSpecks();});
 motion.addEventListener?.('change',clearCursorSpecks);
function drawCursorSpecks(now){

 // Batch hollow squares into four fade levels and two colours. No per-particle shadows.
 const active=[];for(const p of cursorSpecks){const age=Math.max(0,now-p.born);if(age>=p.life)continue;const t=age/p.life;active.push({p,age:age/1000,t,bucket:Math.min(3,Math.floor(t*4))});}
 if(!active.length)return false;
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const bright of [false,true])for(let b=0;b<4;b++){
  ctx.beginPath();let found=false;
  for(const {p,age,t,bucket} of active){if(p.bright!==bright||bucket!==b)continue;const x=p.x+p.vx*age,y=p.y+p.vy*age,r=p.r*(1-.45*t);ctx.rect(x-r,y-r,r*2,r*2);found=true;}
  if(found){ctx.strokeStyle=bright?'#82e8ff':'#20a2ff';ctx.lineWidth=.75;ctx.globalAlpha=(bright?.78:.56)*(1-b*.23);ctx.stroke();}
 }
 ctx.restore();
 return true;
}

}
initHomepageCursorTrail();
function draw(now){frame=0;if(!running||document.hidden)return;const dt=Math.min((now-last)/1000||0,.10);last=now;
 if(!paused&&!hover&&!focused&&!drag&&!profileMotion.matches){rotation+=dt*.12;hoverClock+=dt;}
 if(keys.has('w'))move(0,-dt*2.5);if(keys.has('s'))move(0,dt*2.5);if(keys.has('a'))move(-dt*2.5,0);if(keys.has('d'))move(dt*2.5,0);
 updateCamera();
 updateProfileFacing(dt);
 const key=[width,height,yaw,pitch,zoom,panX,panY,portraitAspect].join('|');
 const dirty=key!==sceneKey;sceneKey=key;
 if(!dirty&&profileMotion.matches&&paused&&!keys.size&&!drag){frame=requestAnimationFrame(draw);return;}
 const phase=profileMotion.matches?0:now*.00032;
 const layout=getProfileLayout();
 const base=point(0,.05,0),head=point(0,layout.headY,0),foot=point(0,layout.footY,0),center=point(0,layout.centerY,0);
 if(dirty)paintLayer(backCtx,()=>{
 // Distant atmospheric field and horizon. Star positions respond to camera yaw.
 for(const star of stars){ctx.globalAlpha=star.a*.72;dot({x:((star.x*width-yaw*90)%width+width)%width,y:star.y*height*.8},star.r,'#b7d7ff');}ctx.globalAlpha=1;
 const horizon=camera.cy0+camera.f*Math.tan(pitch);
 const floor=ctx.createLinearGradient(0,Math.min(height,Math.max(0,horizon)),0,height+1);floor.addColorStop(0,'rgba(4,13,27,0)');floor.addColorStop(1,'rgba(3,15,39,.98)');ctx.fillStyle=floor;ctx.fillRect(0,Math.max(0,horizon),width,height);
 // Projected floor tiles, segmented to avoid near-plane streaking.
 ctx.beginPath();ctx.strokeStyle='rgba(42,128,246,.19)';ctx.lineWidth=.75;
 // Straight grid lines remain straight under perspective. Clip to the near
 // plane once per line rather than projecting every individual tile.
 const floorSegment=(x1,z1,x2,z2)=>{const depth=(x,z)=>(-(x-camera.x)*camera.sy-(z-camera.z)*camera.cy)*camera.cp-camera.y*camera.sp;
 let a=depth(x1,z1),b=depth(x2,z2);const near=.36;if(a<near&&b<near)return;
 if(a<near){const t=(near-a)/(b-a);x1+=(x2-x1)*t;z1+=(z2-z1)*t;}else if(b<near){const t=(near-b)/(a-b);x2+=(x1-x2)*t;z2+=(z1-z2)*t;}
 const p=point(x1,0,z1),q=point(x2,0,z2);if(p&&q){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);}};
 for(let x=-34;x<=34;x+=2)floorSegment(x,-34,x,32);
 for(let z=-34;z<=34;z+=2)floorSegment(-34,z,32,z);ctx.stroke();
 // Vertical streams and blue light connect the hologram to its pedestal.
 if(base&&head&&foot&&center){
  const ph=Math.abs(foot.y-head.y),pw=ph*portraitAspect;
  const left=center.x-pw/2,top=Math.min(head.y,foot.y);
  portrait.style.opacity='1';portrait.style.width=`${pw}px`;portrait.style.height=`${ph}px`;
  portrait.style.transform=`translate(${left}px,${top}px)`;
  // Localised, soft projection cone and floor bloom; no photo-shaped rectangle.
  ctx.save();ctx.globalCompositeOperation='screen';
  const beam=ctx.createLinearGradient(0,foot.y,0,base.y);beam.addColorStop(0,'rgba(0,96,255,0)');beam.addColorStop(.38,'rgba(0,105,255,.08)');beam.addColorStop(.78,'rgba(0,139,255,.20)');beam.addColorStop(1,'rgba(72,224,255,.38)');
  ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(base.x-pw*.08,base.y);ctx.lineTo(base.x-pw*.37,foot.y-ph*.12);ctx.lineTo(base.x+pw*.37,foot.y-ph*.12);ctx.lineTo(base.x+pw*.08,base.y);ctx.closePath();
  ctx.save();ctx.filter='blur(14px)';ctx.fill();ctx.restore();
  // Removed the filled inner floor bloom so the central platform reads as an outline-only ring.
  ctx.restore(); // End the soft projection cone; no vertical reflection shaft.
 }else portrait.style.opacity='0';
 });
 ctx.clearRect(0,0,width,height);ctx.drawImage(backLayer,0,0,width,height);
 // Coherent binary columns, rather than scattered isolated digits.
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalCompositeOperation='screen';
 for(let j=0;j<42;j++){
  const x=(j%21-10)*.48+Math.sin(j*4.1)*.15,z=-.9-(j%2)*2.1;
  const speed=.48+(j%5)*.12,travel=((phase*speed+j*1.81)%11+11)%11;
  const topY=12.8-travel;const purple=j%4===0||j%7===0;
  for(let k=0;k<19;k++){
   const yy=topY+k*.31;if(yy<.22||yy>12.6)continue;
   const p=point(x,yy,z);if(!p)continue;
   const falloff=Math.exp(-k*.11),a=(.09+.88*falloff)*Math.min(1,yy/.65)*Math.min(1,(12.8-yy)/.65)*(j%3===0?.48:1);
   const size=Math.max(7,Math.min(14,p.s*.19))*32/12;
   if(p.x<-size||p.x>width+size||p.y<-size||p.y>height+size)continue;
   ctx.globalAlpha=Math.min(1,a);ctx.drawImage(glyphSprite((j+k+Math.floor(phase*.35))%2?'1':'0',purple,k<5),p.x-size/2,p.y-size/2,size,size);
  }
 }ctx.restore();
 if(dirty)paintLayer(frontCtx,()=>{
 // Projection pedestal: bright core, wide outer rings and radial ticks.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const [r,col,w,blur] of [[1.85,'#006dff',4.5,17],[1.85,'#00c6ff',2.3,7],[1.85,'#c8faff',1.15,2],[2.05,'#1caaff',1.1,5],[2.8,'#168cff',1.2,7],[3.5,'#1169d9',.85,3]]){ctx.shadowColor=col;ctx.shadowBlur=blur;pathWorld(a=>point(Math.cos(a)*r,.025,Math.sin(a)*r),160,col,w);}
 ctx.shadowBlur=0;
 for(let i=0;i<72;i++){let a=i*Math.PI/36;line(point(Math.cos(a)*2.08,.03,Math.sin(a)*2.08),point(Math.cos(a)*(i%6===0?2.28:2.18),.03,Math.sin(a)*(i%6===0?2.28:2.18)),'rgba(96,218,255,.66)',1);}
 ctx.restore();
 // Rear half of the orbital mesh belongs behind the hologram.
 drawOrbitMesh(false);
 });
 if(dirty)paintLayer(nearCtx,()=>drawOrbitMesh(true));
 ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(frontLayer,0,0,width,height);ctx.restore();
 // Removed the lower-body floating specks so the hologram pedestal reads cleaner.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const tier of [-1,0,1])for(let i=0;i<(tier===0?4:2);i++){let a=rotation*.65+i*Math.PI/(tier===0?2:1)+tier*.58;dot(trackPoint(a,tier),tier===0?2.3:1.2,tier===0?'rgba(157,248,255,.95)':tier===-1?'rgba(213,166,255,.34)':'rgba(157,248,255,.34)');}
 // Small intermittent pulses travel beside the hologram, not across its face.
 // A few ordinary dots, no extra canvas, blur pass or per-frame mesh rebuild.
 if(!profileMotion.matches&&!paused){for(let i=0;i<3;i++){const t=(hoverClock*.18+i*.33)%1;if(t>.34)continue;const u=t/.34,a=i*2.4+u*.9,r=1.3+u*.8,y=layout.footY+(layout.headY-layout.footY)*(.16+u*.56);const p=point(Math.cos(a)*r,y,Math.sin(a)*r);const fade=Math.sin(u*Math.PI);if(p){dot(p,3.2,`rgba(25,134,255,${fade*.13})`);dot(p,1.3,`rgba(129,232,255,${fade*.68})`);}}}
 ctx.restore();
 visible.forEach((p,i)=>{const el=nodes.children[i],a=rotation+i*2*Math.PI/visible.length,seed=projects.indexOf(p)*1.73,bob=profileMotion.matches?0:Math.sin(hoverClock*.92+seed)*.13,drift=profileMotion.matches?0:Math.sin(hoverClock*.61+seed)*.035,pt=trackPoint(a,p.orbitTier,drift,bob);el.dataset.orbitLevel=String(p.orbitTier);if(!pt){el.style.visibility='hidden';return;}el.style.visibility='visible';const scale=clamp(pt.s/(width<680?52:65),.55,1.85);el.style.transform=`translate(${pt.x-48}px,${pt.y-50}px) scale(${scale})`;el.style.zIndex=pt.near?10+Math.max(0,Math.round(25-pt.z)):3;el.style.opacity=pt.near?'1':'.77';});
 frame=requestAnimationFrame(draw);
}
const pause=document.getElementById('pause');function updatePause(){pause.textContent=paused?'Resume orbit':'Pause orbit';pause.setAttribute('aria-pressed',String(paused));}updatePause();pause.addEventListener('click',()=>{paused=!paused;updatePause()});
const setZoom=v=>zoom=clamp(v,.72,1.27);document.getElementById('plus').onclick=()=>setZoom(zoom+.1);document.getElementById('minus').onclick=()=>setZoom(zoom-.1);
const panButton=document.getElementById('pan');panButton.onclick=()=>{panMode=!panMode;panButton.setAttribute('aria-pressed',String(panMode))};document.getElementById('reset').onclick=()=>{rotation=.35;yaw=0;pitch=.23;zoom=1;panX=panY=0;profileBearing=0;hoverClock=0;panMode=false;panButton.setAttribute('aria-pressed','false');keys.clear();};
scene.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;scene.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.shiftKey||panMode};scene.setPointerCapture(e.pointerId);scene.classList.add('dragging')});
scene.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.pan)move(-dx*.012,-dy*.012);else{yaw-=dx*.004;pitch=clamp(pitch+dy*.003,-.12,.54);}drag.x=e.clientX;drag.y=e.clientY;});function endDrag(){drag=null;scene.classList.remove('dragging')}scene.addEventListener('pointerup',endDrag);scene.addEventListener('pointercancel',endDrag);scene.addEventListener('lostpointercapture',endDrag);scene.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom-e.deltaY*.0008)}, {passive:false});
scene.addEventListener('keydown',e=>{if(e.target!==scene)return;const k=e.key.toLowerCase();if(['w','a','s','d'].includes(k)){keys.add(k);e.preventDefault();return;}switch(e.key){case 'ArrowLeft':yaw-=.12;break;case 'ArrowRight':yaw+=.12;break;case 'ArrowUp':pitch=clamp(pitch+.06,-.12,.54);break;case 'ArrowDown':pitch=clamp(pitch-.06,-.12,.54);break;case '+':case '=':setZoom(zoom+.1);break;case '-':setZoom(zoom-.1);break;case ' ':paused=!paused;updatePause();break;default:return;}e.preventDefault();});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));scene.addEventListener('blur',()=>keys.clear());window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;hover=focused=false;for(const x of document.querySelectorAll('[data-filter]'))x.setAttribute('aria-pressed',String(x===b));rebuild()};

const workspace=document.getElementById('orbital-workspace'),topbar=document.getElementById('orbit-topbar'),bottom=document.getElementById('orbit-bottom');
let frame=0,running=false,onscreen=true;
function syncFrame(){running=onscreen&&!document.hidden;if(running&&!frame){last=0;sceneKey='';frame=requestAnimationFrame(draw);}else if(!running){if(frame){cancelAnimationFrame(frame);frame=0;}}}
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;syncFrame();}).observe(scene);
document.addEventListener('visibilitychange',syncFrame);
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{paused=e.matches;updatePause();});
topbar.hidden=false;workspace.hidden=false;resize();syncFrame();

})();

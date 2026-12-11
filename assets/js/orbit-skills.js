/* Independent, low-speed marquee. Native scrolling remains available. */
(()=>{
'use strict';
const band=document.querySelector('.orbit-skills');
const track=band?.querySelector('.orbit-skills-track');
if(!track||!track.children.length)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=false,hover=false,focused=false,visible=true,raf=0,last=0,carry=0,manualTimer=0,manual=false;
const originals=[...track.children];
// Duplicate only for seamless visual looping; assistive technology reads originals once.
for(const item of originals){const clone=item.cloneNode(true);clone.setAttribute('aria-hidden','true');track.append(clone);}
const period=()=>track.children[originals.length].offsetLeft-originals[0].offsetLeft;
function frame(now){raf=0;if(!eligible())return;
 if(last){carry+=Math.min(now-last,50)*.018;const delta=Math.floor(carry);carry-=delta;
  if(delta){const width=period();if(width>0){track.scrollLeft+=delta;if(track.scrollLeft>=width)track.scrollLeft-=width;}}}
 last=now;raf=requestAnimationFrame(frame);
}
function eligible(){return !paused&&!reduced.matches&&!hover&&!focused&&!manual&&visible&&!document.hidden;}
function sync(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(eligible())raf=requestAnimationFrame(frame);}
function suspend(){manual=true;sync();clearTimeout(manualTimer);manualTimer=setTimeout(()=>{manual=false;sync();},4000);}
band.addEventListener('mouseenter',()=>{hover=true;sync();});
band.addEventListener('mouseleave',()=>{hover=false;sync();});
track.addEventListener('focus',()=>{focused=true;sync();});
track.addEventListener('blur',()=>{focused=false;sync();});
track.addEventListener('pointerdown',suspend,{passive:true});
track.addEventListener('pointerup',suspend,{passive:true});
track.addEventListener('wheel',suspend,{passive:true});
track.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();paused=!paused;sync();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();track.scrollBy({left:(e.key==='ArrowLeft'?-1:1)*180,behavior:reduced.matches?'auto':'smooth'});suspend();}});
function motion(){for(const item of [...track.children].slice(originals.length))item.hidden=reduced.matches;if(reduced.matches)track.scrollLeft=0;sync();}
reduced.addEventListener('change',motion);
document.addEventListener('visibilitychange',sync);
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}).observe(band);
motion();
})();

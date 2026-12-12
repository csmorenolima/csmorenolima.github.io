/* Quiet skills marquee: mouse clicks are inert; hover and keyboard/touch browsing remain. */
(()=>{
'use strict';
const band=document.querySelector('.orbit-skills');
const track=band?.querySelector('.orbit-skills-track');
if(!track||!track.children.length)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const originals=[...track.children];
for(const item of originals){const clone=item.cloneNode(true);clone.setAttribute('aria-hidden','true');track.append(clone);}
let paused=false,raf=0,last=0,carry=0,until=0,point=null,ignoreHover=false;
const period=()=>track.children[originals.length].offsetLeft-originals[0].offsetLeft;
track.style.setProperty('scroll-behavior','auto','important');
function inside(){if(!point)return false;const r=band.getBoundingClientRect();return point.x>=r.left&&point.x<r.right&&point.y>=r.top&&point.y<r.bottom;}
function frame(now){
 raf=0;
 if(!inside())ignoreHover=false;
 if(!paused&&!reduced.matches&&!document.hidden&&last&&now>=until&&(!inside()||ignoreHover)){
  carry+=Math.min(now-last,50)*.018;
  const delta=Math.floor(carry);carry-=delta;
  const width=period();
  if(delta&&width>0){let next=track.scrollLeft+delta;if(next>=width)next%=width;track.scrollLeft=next;}
 }
 last=now;
 if(!reduced.matches&&!document.hidden)raf=requestAnimationFrame(frame);
}
function sync(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(!reduced.matches&&!document.hidden)raf=requestAnimationFrame(frame);}
function interaction(){until=performance.now()+4000;ignoreHover=true;sync();}
function move(e){if(e.pointerType==='touch')return;point={x:e.clientX,y:e.clientY};if(!inside())ignoreHover=false;}
// Capture at document level, not just the ribbon: no dependency on pointerleave.
document.addEventListener('pointermove',move,{capture:true,passive:true});
document.addEventListener('mousemove',move,{capture:true,passive:true});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget){point=null;ignoreHover=false;}},{capture:true,passive:true});
window.addEventListener('blur',()=>{point=null;ignoreHover=false;});
// A mouse or pen press must not focus the ribbon or change its animation state.
function blockPress(e){if(e.pointerType==='touch')return;e.preventDefault();e.stopPropagation();}
band.addEventListener('pointerdown',blockPress,{capture:true,passive:false});
band.addEventListener('mousedown',blockPress,{capture:true,passive:false});
// All clicks on the decorative ribbon are inert, including synthesized touch clicks.
function blockClick(e){e.preventDefault();e.stopImmediatePropagation();}
for(const type of ['click','dblclick','auxclick','contextmenu'])band.addEventListener(type,blockClick,{capture:true});
// Native touch swiping stays available, without treating a tap as a pause.
let touchStart=null;
track.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchStart={id:e.pointerId,x:e.clientX};},{passive:true});
track.addEventListener('pointermove',e=>{if(touchStart?.id===e.pointerId&&Math.abs(e.clientX-touchStart.x)>8)interaction();},{passive:true});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{if(touchStart?.id===e.pointerId)touchStart=null;},{capture:true,passive:true});
track.addEventListener('wheel',interaction,{passive:true});
track.addEventListener('keydown',e=>{
 if(e.key===' '){e.preventDefault();paused=!paused;if(!paused){until=0;ignoreHover=true;}sync();}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();track.scrollLeft+=(e.key==='ArrowLeft'?-1:1)*180;interaction();}
});
function motion(){for(const item of [...track.children].slice(originals.length))item.hidden=reduced.matches;if(reduced.matches)track.scrollLeft=0;sync();}
reduced.addEventListener('change',motion);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
motion();
})();

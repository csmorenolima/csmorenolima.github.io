(() => {
  "use strict";
  const mobileButton = document.querySelector(".mobile-menu-btn");
  const navLinks = document.querySelector(".nav-links");
  // One Work gallery replaces the old category dropdown on existing case studies.
  if (navLinks) {
    const oldMenu = navLinks.querySelector(".nav-projects-dropdown");
    const categoryLinks = oldMenu && Array.from(oldMenu.querySelectorAll("a[href]"));
    if (categoryLinks && categoryLinks.some(a => /\/Landing\/(product-design|engineering)-landing\.html(?:[?#]|$)/i.test(a.href))) {
      const existingWork = Array.from(navLinks.querySelectorAll(":scope > li > a")).find(a => /^(my\s+)?work$/i.test(a.textContent.trim()));
      if (existingWork) {
        existingWork.href = "/work/";
        oldMenu.remove();
      } else {
        const link = document.createElement("a");
        link.href = "/work/";
        link.textContent = "Work";
        oldMenu.classList.remove("nav-projects-dropdown", "is-open");
        oldMenu.replaceChildren(link);
      }
      // Legacy case-study files may still point at portfolioHome.html.
      for (const link of navLinks.querySelectorAll(":scope > li > a")) {
        const label = link.textContent.trim().toLowerCase();
        if (label === "home") link.href = "/";
        if (label === "about") link.href = "/#about";
        if (label === "connect") link.href = "/#contact";
      }
      const logo = document.querySelector(".header .logo");
      if (logo) logo.href = "/";
    }
  }
  const dropdown = document.querySelector(".nav-projects-dropdown");
  const dropdownButton = document.querySelector(".dropdown-toggle");
  const dropdownMenu = document.querySelector(".dropdown-menu");

  const closeMobile = () => {
    if (!mobileButton || !navLinks) return;
    navLinks.classList.remove("is-open");
    mobileButton.setAttribute("aria-expanded", "false");
    mobileButton.setAttribute("aria-label", "Open navigation menu");
  };
  const closeDropdown = () => {
    if (!dropdown || !dropdownButton) return;
    dropdown.classList.remove("is-open");
    dropdownButton.setAttribute("aria-expanded", "false");
  };

  if (mobileButton && navLinks) {
    mobileButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = navLinks.classList.toggle("is-open");
      mobileButton.setAttribute("aria-expanded", String(open));
      mobileButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    });
  }

  if (dropdown && dropdownButton && dropdownMenu) {
    dropdownButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = dropdown.classList.toggle("is-open");
      dropdownButton.setAttribute("aria-expanded", String(open));
    });
    dropdownMenu.addEventListener("click", (event) => event.stopPropagation());
  }

  document.addEventListener("click", () => { closeDropdown(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closeDropdown(); closeMobile(); }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) closeMobile();
  }, { passive: true });

  document.querySelectorAll("#current-year").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
})();

/* Shared cursor trail for Work and other pages. The orbital homepage already
   initializes its identical effect in orbital-home.js. */
(() => {
  "use strict";
  if (document.getElementById("orbital-workspace")) return;
  if (document.documentElement.dataset.portfolioCursorTrail === "ready") return;
  document.documentElement.dataset.portfolioCursorTrail = "ready";
function initSharedCursorTrail(){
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
  overlay=document.createElement('canvas');overlay.id='portfolio-cursor-trail';overlay.setAttribute('aria-hidden','true');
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
initSharedCursorTrail();
})();

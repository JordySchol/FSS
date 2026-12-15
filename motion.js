/* FSS Motion Story: a scroll-led, accessible reinterpretation of the dots in the FSS logo.
   No external animation library, tracking, network calls, or persistent state. */
(() => {
  'use strict';
  let cleanup = () => {};
  const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
  const smooth = (a,b,v) => { const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); };
  const lerp = (a,b,t) => a+(b-a)*t;



  // SHAPE GEOMETRY: coordinates for the S, spine, brain, smile and other dot patterns.
  function buildHeroShapes(count){
    const range=(n)=>Array.from({length:n},(_,i)=>i);
    const mapPoint=(x,y)=>({x:220 + x*1.9,y:160 + y*1.65});
    const makeS=()=>range(count).map(i=>{
      const t=i/(count-1);
      const y=-95 + 190*t;
      const x=42*Math.sin((t*2 - 1)*Math.PI*0.95) + 9*Math.sin((t*4 + .2)*Math.PI);
      return mapPoint(x,y);
    });
    const makeSpine=()=>range(count).map(i=>{
      const t=i/(count-1);
      const y=-102 + 204*t;
      const x=16*Math.sin((t*2 - 1)*Math.PI*1.18) + 4*Math.sin(t*6.2*Math.PI);
      return mapPoint(x,y);
    });
    const makeBrain=()=>{
      const pts=[];
      for(let i=0;i<count;i++){
        const a=(-Math.PI*0.12) + (i/(count))*Math.PI*2;
        const r=48 + 11*Math.sin(2*a) + 8*Math.sin(5*a + .65) + (Math.sin(a)>0?10:0);
        const x=(r*Math.cos(a))*(Math.cos(a)<0?1.06:.94);
        const y=(r*Math.sin(a))*1.02 - 6;
        pts.push(mapPoint(x,y));
      }
      return pts;
    };
    const makeSmiley=()=>{
      const pts=[];
      const outer=10;
      for(let i=0;i<outer;i++){
        const a=-Math.PI/2 + (i/outer)*Math.PI*2;
        pts.push(mapPoint(Math.cos(a)*62, Math.sin(a)*62 - 4));
      }
      pts.push(mapPoint(-26,-18));
      pts.push(mapPoint(26,-18));
      const mouthCount=count-outer-2;
      for(let i=0;i<mouthCount;i++){
        const t=i/Math.max(1,mouthCount-1);
        const a=(0.15 + 0.70*t)*Math.PI;
        pts.push(mapPoint(Math.cos(a)*34, Math.sin(a)*22 + 18));
      }
      return pts;
    };
    return [
      {name:'S',points:makeS()},
      {name:'SPINE',points:makeSpine()},
      {name:'BRAIN',points:makeBrain()},
      {name:'SMILE',points:makeSmiley()}
    ];
  }

  // LOOPING HERO ANIMATION: continuously morph the homepage dots between recognizable shapes.
  function mountHeroMorph(){
    const hero = document.querySelector('.hero-visual');
    const dots = Array.from(document.querySelectorAll('[data-hero-dot]'));
    if(!hero || !dots.length) return () => {};
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const shapes = buildHeroShapes(dots.length);
    let removed=false;
    let heroRaf=0;
    let phaseStart=performance.now();
    const stageDuration=3200;
    const holdDuration=520;
    const segmentDuration=stageDuration+holdDuration;
    const blueIndices=[3,8,13,18];
    const brightIndices=[5,11,16];

    const setDot=(dot, point, extra=0, sizeMul=1)=>{
      dot.setAttribute('cx', point.x.toFixed(2));
      dot.setAttribute('cy', point.y.toFixed(2));
      const base=Number(dot.getAttribute('data-base-r')) || Number(dot.getAttribute('r')) || 10;
      if(!dot.hasAttribute('data-base-r')) dot.setAttribute('data-base-r', String(base));
      dot.setAttribute('r', (base*sizeMul).toFixed(2));
      dot.style.opacity=String(0.88 + extra*0.05);
    };

    const onPointerMove = e => {
      const r=hero.getBoundingClientRect();
      const dx=clamp((e.clientX-r.left)/r.width,0,1)-.5;
      const dy=clamp((e.clientY-r.top)/r.height,0,1)-.5;
      hero.style.setProperty('--parallax-x',`${(dx*12).toFixed(2)}px`);
      hero.style.setProperty('--parallax-y',`${(dy*11).toFixed(2)}px`);
    };
    const onPointerLeave = () => {
      hero.style.setProperty('--parallax-x','0px');
      hero.style.setProperty('--parallax-y','0px');
    };

    function renderFrame(now){
      if(removed) return;
      if(reducedQuery.matches){
        const stable=shapes[1].points;
        dots.forEach((dot,i)=>setDot(dot,stable[i],0, blueIndices.includes(i)?1.06:1));
        heroRaf=window.requestAnimationFrame(renderFrame);
        return;
      }
      const elapsed = now - phaseStart;
      const segment = elapsed / segmentDuration;
      const baseIndex = Math.floor(segment) % shapes.length;
      const local = elapsed % segmentDuration;
      const moving = local < stageDuration;
      const t = moving ? (local / stageDuration) : 1;
      const eased = t*t*(3 - 2*t);
      const from = shapes[baseIndex].points;
      const to = shapes[(baseIndex + 1) % shapes.length].points;
      dots.forEach((dot,i)=>{
        const a=from[i], b=to[i];
        const dx=b.x-a.x, dy=b.y-a.y;
        const dist=Math.hypot(dx,dy) || 1;
        const nx=-dy/dist, ny=dx/dist;
        const wiggle = moving ? Math.sin((eased + i*0.11)*Math.PI) * Math.sin((eased*1.2 + i*0.07)*Math.PI) * Math.min(18, dist*0.18) : 0;
        const orbit = moving ? Math.sin((now*0.0022) + i*0.7) * 1.8 : Math.sin((now*0.0016) + i*0.7) * 0.8;
        const x=lerp(a.x,b.x,eased) + nx*wiggle + orbit;
        const y=lerp(a.y,b.y,eased) + ny*wiggle + Math.cos((now*0.002) + i*0.6) * (moving ? 1.2 : 0.55);
        const accent = blueIndices.includes(i) ? 1.07 : 1;
        const bright = brightIndices.includes(i) ? 1.12 : accent;
        const pulse = 1 + (brightIndices.includes(i) ? 0.05*Math.sin(now*0.004 + i) : 0.02*Math.sin(now*0.003 + i));
        setDot(dot,{x,y}, brightIndices.includes(i)?1:.4, bright*pulse);
      });
      const label = hero.querySelector('.visual-tag strong');
      if(label) label.textContent = ['Toward awareness.','Toward alignment.','Toward cognition.','Toward joy.'][baseIndex];
      heroRaf=window.requestAnimationFrame(renderFrame);
    }

    if(canHover){
      hero.addEventListener('pointermove',onPointerMove,{passive:true});
      hero.addEventListener('pointerleave',onPointerLeave);
    }
    heroRaf=window.requestAnimationFrame(renderFrame);
    return ()=>{
      removed=true;
      if(heroRaf) window.cancelAnimationFrame(heroRaf);
      if(canHover){
        hero.removeEventListener('pointermove',onPointerMove);
        hero.removeEventListener('pointerleave',onPointerLeave);
      }
    };
  }

  // SCROLL SCENE: animate the larger concept illustration as visitors move down the home page.
  function mount(){
    cleanup();
    const heroCleanup = mountHeroMorph();
    const section = document.querySelector('#motion-story');
    if(!section) { cleanup=heroCleanup; return; }
    const pin = section.querySelector('.motion-pin');
    const guide = section.querySelector('.motion-path');
    const dots = Array.from(section.querySelectorAll('[data-dot]'));
    const chapters = Array.from(section.querySelectorAll('[data-motion-chapter]'));
    const counter = section.querySelector('.motion-count');
    const sceneLabel = section.querySelector('.motion-scene-label');
    const numeral = section.querySelector('.motion-art-numeral');
    const progressRail = section.querySelector('.motion-rail-fill');
    const hero = document.querySelector('.hero-visual');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const length = guide.getTotalLength();

    // Get the shape from an SVG path, so the forms can be changed by a designer
    // without rewriting 29 absolute point coordinates.
    const settled = dots.map((_,i) => {
      const point = guide.getPointAtLength(length * i / (dots.length-1));
      return {x:point.x,y:point.y};
    });
    const scattered = dots.map((_,i) => {
      const angle=i*2.399963229728653 + 0.32;
      const radius=125 + Math.sqrt((i+.5)/dots.length)*220;
      return {x:500+Math.cos(angle)*radius*1.13,y:397+Math.sin(angle)*radius*.85};
    });
    // FINAL STAGE: position dots around a clean ring centered on the target artwork.
    // Change ringRadius to match a different concentric background circle.
    const ringCenter = {x:515, y:399};
    const ringRadius = 170;
    const quiet = dots.map((_,i) => {
      const angle = -Math.PI / 2 + i * 2 * Math.PI / dots.length;
      return {
        x: ringCenter.x + Math.cos(angle) * ringRadius,
        y: ringCenter.y + Math.sin(angle) * ringRadius
      };
    });

    const isBlue = i => [4,11,19,25].includes(i);
    let raf = 0;
    let removed = false;
    let lastStage = -1;

    // DRAW FRAME: place each dot at the interpolated position for the current scroll progress.
    function draw(progress, reduced=false){
      const form = reduced ? 1 : smooth(.075,.445,progress);
      const hush = reduced ? 0 : smooth(.64,.92,progress);
      dots.forEach((dot,i) => {
        const p0=scattered[i],p1=settled[i],p2=quiet[i];
        const x=lerp(lerp(p0.x,p1.x,form),p2.x,hush);
        const y=lerp(lerp(p0.y,p1.y,form),p2.y,hush);
        const baseRadius=Number(dot.getAttribute('data-radius')) || Number(dot.getAttribute('r')) || 14;
        if(!dot.hasAttribute('data-radius')) dot.setAttribute('data-radius',String(baseRadius));
        dot.setAttribute('cx',x.toFixed(2));
        dot.setAttribute('cy',y.toFixed(2));
        dot.setAttribute('r',(baseRadius*(1-.49*hush)).toFixed(2));
        dot.style.opacity=String(lerp(lerp(.78,1,form),isBlue(i)?.55:.18,hush));
      });
      guide.style.opacity=String(reduced?.23:(.03 + .35*form*(1-hush)));
      section.style.setProperty('--morph-progress', String(progress));
      if(progressRail) progressRail.style.transform=`scaleX(${progress.toFixed(4)})`;
      const alpha = reduced ? [1,1,1] : [1-smooth(.22,.36,progress),smooth(.26,.39,progress)*(1-smooth(.60,.73,progress)),smooth(.64,.77,progress)];
      chapters.forEach((chapter,i) => {
        chapter.style.opacity=String(alpha[i]);
        chapter.style.transform=`translate3d(0,${((1-alpha[i])*20).toFixed(2)}px,0)`;
        chapter.style.pointerEvents=alpha[i]>.7?'auto':'none';
      });
      const stage = reduced ? 1 : progress < .33 ? 0 : progress < .70 ? 1 : 2;
      if(stage!==lastStage){
        lastStage=stage;
        counter.textContent=`0${stage+1} / 03`;
        numeral.textContent=`0${stage+1}`;
        sceneLabel.textContent=['UNSTRUCTURED','FORMING THE PATTERN','A QUIETER PRESENCE'][stage];
        section.setAttribute('data-stage',String(stage+1));
      }
    }
    function update(){
      raf=0;
      if(removed) return;
      if(reducedQuery.matches){draw(.5,true);return;}
      const rect=section.getBoundingClientRect();
      const distance=Math.max(1,rect.height-pin.getBoundingClientRect().height);
      const p=clamp(-rect.top/distance);
      draw(p);
    }
    function schedule(){if(!raf)raf=window.requestAnimationFrame(update);}
    const onPointerMove = e => {
      if(reducedQuery.matches) return;
      const r=hero.getBoundingClientRect();
      const dx=clamp((e.clientX-r.left)/r.width,0,1)-.5;
      const dy=clamp((e.clientY-r.top)/r.height,0,1)-.5;
      hero.style.setProperty('--parallax-x',`${(dx*14).toFixed(2)}px`);
      hero.style.setProperty('--parallax-y',`${(dy*13).toFixed(2)}px`);
    };
    const onPointerLeave = () => {
      hero.style.setProperty('--parallax-x','0px');
      hero.style.setProperty('--parallax-y','0px');
    };
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    reducedQuery.addEventListener?.('change',schedule);
    if(hero && canHover){
      hero.addEventListener('pointermove',onPointerMove,{passive:true});
      hero.addEventListener('pointerleave',onPointerLeave);
    }
    update();
    // TEARDOWN: remove listeners and cancel animation frames when changing pages.
    cleanup=()=>{
      removed=true;
      if(raf)window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      reducedQuery.removeEventListener?.('change',schedule);
      if(hero && canHover){
        hero.removeEventListener('pointermove',onPointerMove);
        hero.removeEventListener('pointerleave',onPointerLeave);
      }
      heroCleanup?.();
    };
  }
  window.FSSMotion={mount,unmount(){cleanup();cleanup=()=>{};}};
})();
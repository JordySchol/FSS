/* FSS Motion Story: a scroll-led, accessible reinterpretation of the dots in the FSS logo.
   No external animation library, tracking, network calls, or persistent state. */
(() => {
  'use strict';
  let cleanup = () => {};
  const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
  const smooth = (a,b,v) => { const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); };
  const lerp = (a,b,t) => a+(b-a)*t;



  // SHAPE GEOMETRY: high-contrast, low-detail symbols designed for only 20 dots.
  // Edit the return array at the bottom to change the order of the looping animation.
  function buildHeroShapes(count){
    const range=Array.from({length:count},(_,i)=>i);
    const point=(x,y)=>({x:220+x*1.9,y:160+y*1.65});

    // Distribute all dots evenly along a connected outline or waveform.
    const samplePolyline=(vertices,closed=false)=>{
      const path=closed?[...vertices,vertices[0]]:vertices;
      const lengths=path.slice(1).map((v,i)=>Math.hypot(v[0]-path[i][0],v[1]-path[i][1]));
      const total=lengths.reduce((a,b)=>a+b,0);
      return range.map(i=>{
        let at=total*i/(closed?count:Math.max(1,count-1));
        for(let j=0;j<lengths.length;j++){
          if(at<=lengths[j]||j===lengths.length-1){
            const u=lengths[j]?at/lengths[j]:0;
            return point(lerp(path[j][0],path[j+1][0],u),
                         lerp(path[j][1],path[j+1][1],u));
          }
          at-=lengths[j];
        }
        return point(0,0);
      });
    };

    // Branding: the FSS letter S.
    const s=()=>range.map(i=>{
      const t=i/Math.max(1,count-1);
      return point(42*Math.sin((t*2-1)*Math.PI*.95)+9*Math.sin((t*4+.2)*Math.PI),-95+190*t);
    });
    // Spine: a gently curved vertical column.
    const spine=()=>range.map(i=>{
      const t=i/Math.max(1,count-1);
      return point(15*Math.sin((t*2-1)*Math.PI*1.12)+4*Math.sin(t*6*Math.PI),-100+200*t);
    });
    // Heart: the silhouette works well with a sparse constellation of dots.
    const heart=()=>range.map(i=>{
      const t=2*Math.PI*i/count;
      const x=3.7*16*Math.sin(t)**3;
      const y=-3.4*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));
      return point(x,y-2);
    });
    // ECG: baseline, P wave, QRS complex and T wave.
    const ecg=()=>samplePolyline([
      [-92,10],[-70,10],[-56,2],[-45,10],[-24,10],
      [-10,28],[0,-68],[14,42],[28,10],[48,10],
      [63,-15],[80,10],[95,10]
    ]);
    // Research: a double-stranded DNA silhouette plus four connecting rungs.
    const dna=()=>{
      const sideCount=Math.max(2,Math.floor((count-4)/2));
      const strand=(side)=>Array.from({length:sideCount},(_,i)=>{
        const t=i/(sideCount-1);
        return point(side*31*Math.sin(t*2*Math.PI+Math.PI/3),-94+188*t);
      });
      const dots=[...strand(1),...strand(-1)];
      const rungCount=count-dots.length;
      for(let i=0;i<rungCount;i++){
        const t=(i+.5)/rungCount;
        dots.push(point(0,-94+188*t));
      }
      return dots;
    };
    // Innovation: an eight-pointed spark simplified into a clean starburst.
    const spark=()=>samplePolyline([
      [0,-62],[12,-16],[56,0],[12,16],
      [0,62],[-12,16],[-56,0],[-12,-16]
    ],true);
    // Happiness: circular smiling face, two eyes and a curved mouth.
    const smile=()=>{
      const ringCount=Math.min(12,count-2);
      const pts=Array.from({length:ringCount},(_,i)=>{
        const a=-Math.PI/2+i/ringCount*2*Math.PI;
        return point(Math.cos(a)*58,Math.sin(a)*58-4);
      });
      pts.push(point(-18,-16),point(18,-16));
      for(let i=0;i<count-ringCount-2;i++){
        const t=i/Math.max(1,count-ringCount-3);
        const a=Math.PI*(.18+.64*t);
        // Raise only the mouth by 10 shape units (about 16.5 SVG pixels), leaving the face and eyes unchanged.
        pts.push(point(Math.cos(a)*32,Math.sin(a)*20+8));
      }
      return pts;
    };
    return [
      {name:'HEART',points:heart()},
      {name:'ECG',points:ecg()},
      {name:'DNA',points:dna()},
      {name:'SPARK',points:spark()},
      {name:'SMILE',points:smile()},
      {name:'SPINE',points:spine()},
      {name:'S',points:s()}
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
    // Move for 2.8 seconds, then hold each completed icon for 0.7 seconds.
    // All motion is calculated from absolute time to prevent accumulated frame drift.
    const phaseStart=performance.now();
    const stageDuration=2550;
    const holdDuration=900;
    const segmentDuration=stageDuration+holdDuration;
    const blueIndices=[3,8,13,18];
    const brightIndices=[5,11,16];
    // Cursor interaction is deliberately restrained so the constellation stays
    // recognizable. All positions are in the SVG's 440 x 320 coordinate space.
    const cursor={x:220,y:160,targetX:220,targetY:160,active:false,mix:0};
    const svg=hero.querySelector('.hero-morph-svg');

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
      // Use the SVG's actual on-screen rectangle so cursor tracking stays aligned
      // after responsive resizing, including the 1.5x larger hero constellation.
      if(svg){
        const box=svg.getBoundingClientRect();
        if(box.width>0 && box.height>0){
          cursor.targetX=clamp((e.clientX-box.left)/box.width,0,1)*440;
          cursor.targetY=clamp((e.clientY-box.top)/box.height,0,1)*320;
          if(!cursor.active && cursor.mix<.02){
            cursor.x=cursor.targetX;
            cursor.y=cursor.targetY;
          }
          cursor.active=true;
        }
      }
    };
    const onPointerLeave = () => {
      cursor.active=false;
      hero.style.setProperty('--parallax-x','0px');
      hero.style.setProperty('--parallax-y','0px');
    };

    function renderFrame(now){
      if(removed) return;
      if(reducedQuery.matches){
        // Static, accessible version: show the S without running a perpetual loop.
        const stable=shapes[0].points;
        dots.forEach((dot,i)=>setDot(dot,stable[i],0,blueIndices.includes(i)?1.06:1));
        heroRaf=0;
        return;
      }
      const elapsed=Math.max(0,now-phaseStart);
      const segment=Math.floor(elapsed/segmentDuration);
      const baseIndex=segment%shapes.length;
      const local=elapsed-segment*segmentDuration;
      const t=clamp(local/stageDuration);
      const eased=t*t*(3-2*t);
      const from=shapes[baseIndex].points;
      const to=shapes[(baseIndex+1)%shapes.length].points;
      // Motion envelope is zero at both endpoints. This prevents the jump that
      // previously occurred when the moving dots entered or left their hold.
      const envelope=Math.sin(Math.PI*t)**2;
      // A springy, slightly delayed mouse-follow with deterministic per-dot
      // variation; it relaxes back to the unmodified shape after pointer exit.
      cursor.mix+=((cursor.active?1:0)-cursor.mix)*.075;
      cursor.x+=(cursor.targetX-cursor.x)*.105;
      cursor.y+=(cursor.targetY-cursor.y)*.105;
      dots.forEach((dot,i)=>{
        const a=from[i],b=to[i];
        const dx=b.x-a.x,dy=b.y-a.y;
        const dist=Math.hypot(dx,dy);
        const nx=dist>0.001?-dy/dist:0;
        const ny=dist>0.001?dx/dist:0;
        const curved=5.25*Math.sin(i*2.39996)*envelope;
        let x=lerp(a.x,b.x,eased)+nx*curved;
        let y=lerp(a.y,b.y,eased)+ny*curved;
        if(cursor.mix>.001){
          const towardX=cursor.x-x;
          const towardY=cursor.y-y;
          const distance=Math.hypot(towardX,towardY);
          const influence=clamp(1-distance/390,0,1);
          const personality=.72+.26*Math.sin(i*2.39996);
          // Each dot approaches the pointer by a different amount, with a
          // gentle orbital shimmer. Cap displacement to avoid flattening shapes.
          const pull=cursor.mix*personality*influence*Math.min(62,distance*.32);
          const swirl=cursor.mix*influence*(3+3*Math.sin(i*1.7+now*.0012));
          const angle=now*.00165+i*2.39996;
          x+=(distance>0.01?towardX/distance*pull:0)+Math.cos(angle)*swirl;
          y+=(distance>0.01?towardY/distance*pull:0)+Math.sin(angle)*swirl;
        }
        const accent=blueIndices.includes(i)?1.07:1;
        const bright=brightIndices.includes(i)?1.12:accent;
        // Radius breathing is continuous, but dots do not wobble in position.
        const pulse=1+(brightIndices.includes(i)?0.025:0.012)*Math.sin(now*.0023+i);
        setDot(dot,{x,y},brightIndices.includes(i)?1:.4,bright*pulse);
      });
      heroRaf=window.requestAnimationFrame(renderFrame);
    }

    // If motion preferences change, immediately switch between the static and
    // animated versions without keeping a second animation loop alive.
    const onReducedMotionChange=()=>{
      if(heroRaf)window.cancelAnimationFrame(heroRaf);
      heroRaf=window.requestAnimationFrame(renderFrame);
    };
    reducedQuery.addEventListener?.('change',onReducedMotionChange);

    if(canHover){
      hero.addEventListener('pointermove',onPointerMove,{passive:true});
      hero.addEventListener('pointerleave',onPointerLeave);
    }
    heroRaf=window.requestAnimationFrame(renderFrame);
    return ()=>{
      removed=true;
      if(heroRaf) window.cancelAnimationFrame(heroRaf);
      reducedQuery.removeEventListener?.('change',onReducedMotionChange);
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
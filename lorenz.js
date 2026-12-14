(() => {
  const orbit = document.querySelector('#orbit');
  const marker = document.querySelector('#marker');
  const ctx = orbit.getContext('2d');
  const dot = marker.getContext('2d');
  if (!ctx || !dot) return;
  const play = document.querySelector('#play');
  const reset = document.querySelector('#reset');
  const hint = document.querySelector('#hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const figure = orbit.closest('figure');
  figure.hidden = false;

  // Classical Lorenz system. Integrate with fourth-order Runge–Kutta.
  const dt = 0.006;
  const flow = ([x,y,z]) => [10*(y-x), x*(28-z)-y, x*y-8*z/3];
  function step(p) {
    const shift = (v, h) => p.map((c,i) => c + h*v[i]);
    const a = flow(p);
    const b = flow(shift(a,dt/2));
    const c = flow(shift(b,dt/2));
    const d = flow(shift(c,dt));
    return p.map((v,i) => v + dt*(a[i]+2*b[i]+2*c[i]+d[i])/6);
  }
  let p = [1,1,1];
  for (let i=0; i<3500; i++) p=step(p);
  const points = Array.from({length:28500}, () => (p=step(p)));
  const x = new Float32Array(points.length), y = new Float32Array(points.length);
  const startAngle = .73, startTilt = -.26;
  let angle = startAngle, tilt = startTilt, position = 1040;
  let width, height, ink, accent, page;
  let running = !reduced.matches, visible = false, prev = 0, frame;
  function paintPoint() {
    dot.clearRect(0,0,width,height);
    const i = Math.floor(position), f = position - i;
    const px=x[i]*(1-f)+x[i+1]*f, py=y[i]*(1-f)+y[i+1]*f;
    dot.beginPath();
    dot.arc(px,py,width>400?5:4,0,Math.PI*2);
    dot.strokeStyle=page;
    dot.lineWidth=2;
    dot.stroke();
    dot.fillStyle=ink;
    dot.fill();
  }
  function draw() {
    const a=Math.cos(angle), b=Math.sin(angle), c=Math.cos(tilt), d=Math.sin(tilt);
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
    for (let i=0; i<points.length; i++) {
      const [u,v,w]=points[i];
      const h=u*a+v*b, k=(u*b-v*a)*d-w*c;
      x[i]=h*.972+k*.235;
      y[i]=k*.972-h*.235;
      left=Math.min(x[i],left); right=Math.max(x[i],right);
      top=Math.min(y[i],top); bottom=Math.max(y[i],bottom);
    }
    const scale=Math.min(width*.972/(right-left), height*.946/(bottom-top));
    ctx.clearRect(0,0,width,height);
    ctx.strokeStyle=accent;
    ctx.lineWidth=width>400?.82:.68;
    ctx.globalAlpha=.52;
    ctx.lineJoin='round';
    ctx.beginPath();
    for (let i=0; i<points.length; i++) {
      x[i]=width/2+(x[i]-(left+right)/2)*scale;
      y[i]=height/2+(y[i]-(top+bottom)/2)*scale;
      ctx.lineTo(x[i],y[i]);
      if (i%115===114) {
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x[i],y[i]);
      }
    }
    ctx.stroke();
    paintPoint();
  }
  function resize() {
    const css = getComputedStyle(document.documentElement);
    ink=css.getPropertyValue('--ink');
    accent=css.getPropertyValue('--orange');
    page=css.getPropertyValue('--bg');
    const ratio = Math.min(3,Math.max(2,window.devicePixelRatio || 1));
    width=orbit.clientWidth; height=orbit.clientHeight;
    for (const canvas of [orbit,marker]) {
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      canvas.getContext('2d').scale(ratio,ratio);
    }
    draw();
  }
  new ResizeObserver(resize).observe(orbit);
  window.addEventListener('themechange',resize);
  function tick(now) {
    if (prev) position+=Math.min(now-prev,65)*.00048/dt;
    prev=now;
    if (position>=points.length-1) position=0;
    paintPoint();
    frame=requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    prev=0;
    play.classList.toggle('paused',!running);
    play.setAttribute('aria-label',running?'Pause trajectory':'Play trajectory');
    if (running && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>{running=!running;update()};
  reduced.addEventListener('change',()=>{running=!reduced.matches;update()});
  document.addEventListener('visibilitychange',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(orbit);
  update();

  let drag, redraw;
  function rotate(yaw,pitch) {
    angle=yaw;
    tilt=Math.max(-1.55,Math.min(1.55,pitch));
    reset.hidden=angle===startAngle && tilt===startTilt;
    hint.hidden=!reset.hidden;
    cancelAnimationFrame(redraw);
    redraw=requestAnimationFrame(draw);
  }
  orbit.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    drag={x:e.clientX,y:e.clientY,angle,tilt,id:e.pointerId};
    orbit.setPointerCapture(e.pointerId);
  };
  orbit.onpointermove=e=>{
    if (drag?.id!==e.pointerId) return;
    rotate(drag.angle+(e.clientX-drag.x)*4/width,drag.tilt+(e.clientY-drag.y)*3/height);
  };
  orbit.onlostpointercapture=()=>{drag=null};
  reset.onclick=()=>{rotate(startAngle,startTilt);orbit.focus({preventScroll:true})};
  orbit.onkeydown=e=>{
    const keys={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
    if (e.key==='Home') reset.click();
    else if (keys[e.key]) rotate(angle+keys[e.key][0],tilt+keys[e.key][1]);
    else return;
    e.preventDefault();
  };
})();

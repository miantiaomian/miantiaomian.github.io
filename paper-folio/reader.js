// The exported book embeds this function, its cover and flattened page art only.
async function mountBook(coverURL, art) {
  const canvas = document.querySelector('canvas');
  const g = canvas.getContext('2d');
  const W = 1080, H = 1440, B = W + 32, D = H + 44;
  const end = art.length/2 + 1, pi = Math.PI;
  const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const sheet = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const image = url => {const i = new Image(); i.src = url; return i};
  const cover = image(coverURL);
  await cover.decode();
  const pageNumber = Number(location.hash.match(/^#page-(\d+)$/)?.[1]);
  let pos = pageNumber >= 1 && pageNumber <= art.length ? Math.ceil(pageNumber/2) : 0;
  let moving = false, drag = null, unit, offset;
  const pictures = [];
  const cache = new Map();
  // Load the adjacent spreads while the reader is looking at the current one.
  function preload(k) {
    if(!art[k] || pictures[k]) return;
    const pic = pictures[k] = new Image();
    pic.onload=()=>{
      cache.delete(k);
      if(!moving && !drag && (k===pos*2-1 || k===pos*2-2)) render(pos);
    };
    pic.onerror=()=>{ pictures[k]=null; cache.delete(k) };
    pic.src=art[k];
  }
  function prepare(spread) {
    for(const n of [spread,spread+1,spread-1,spread+2]){
      preload(n*2-2);preload(n*2-1);
    }
    for(let n=0;n<pictures.length;n++){
      if(n<spread*2-8 || n>=spread*2+6) pictures[n]=null;
    }
  }
  function gradient(ctx,x,y,X,Y,stops) {
    const grd = ctx.createLinearGradient(x,y,X,Y);
    for(const [t,c] of stops) grd.addColorStop(t,c);
    return grd;
  }
  function rect(ctx,x,y,w,h,r,color) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
  }
  const board = sheet(B,D);
  const b = board.getContext('2d');
  b.beginPath(); b.roundRect(0,0,B,D,[19,16,16,19]); b.clip();
  b.drawImage(cover,0,0,B,D);
  // A shallow hinge crease and a softly rounded spine in the same ivory paper.
  b.fillStyle='#dcc58920'; b.fillRect(0,0,B,D);
  b.fillStyle=gradient(b,0,0,B,0,[
    [0,'#61544080'],[.008,'#76664940'],[.024,'#fffdf453'],[.043,'#fff0'],
    [.062,'#8b764f16'],[.072,'#69573843'],[.081,'#fffffb70'],[.102,'#fff0'],
    [.978,'#fff0'],[.994,'#fffdf859'],[1,'#73674e44']]);
  b.fillRect(0,0,B,D);
  b.fillStyle=gradient(b,0,0,0,D,[
    [0,'#897e652f'],[.004,'#ffffff66'],[.012,'#fff0'],[.99,'#fff0'],[1,'#6e62493a']]);
  b.fillRect(0,0,B,D);
  const back = sheet(B,D), bc=back.getContext('2d');
  bc.translate(B,0);bc.scale(-1,1);bc.drawImage(board,0,0);
  // Alternate the paper grain direction between leaves.
  function page(n) {
    if(n<0) return board;
    if(n>=art.length) return back;
    preload(n);
    if(cache.has(n)) return cache.get(n);
    const p=sheet(W,H), c=p.getContext('2d'), left=n%2===0;
    c.beginPath();c.roundRect(0,0,W,H,left?[13,0,0,12]:[0,11,15,0]);c.clip();
    c.fillStyle='#fefdf9'; c.fillRect(0,0,W,H);
    c.save();
    if(left){c.translate(W,0); c.scale(-1,1)}
    if(n%4<2){c.translate(0,H); c.scale(1,-1)}
    c.globalAlpha=.4;
    c.drawImage(cover,0,0,W,H);
    c.restore();
    const pic=pictures[n];
    if(pic && pic.naturalWidth) c.drawImage(pic,0,0,W,H);
    c.save();
    if(left){c.translate(W,0);c.scale(-1,1)}
    c.fillStyle=gradient(c,0,0,W,0,[
      [0,'#443c3194'],[.007,'#574e415b'],[.023,'#665c4a30'],[.06,'#75675012'],
      [.14,'#fffefd1a'],[.36,'#fff0'],[.91,'#97632603'],[.992,'#887c640d'],[1,'#695f4a30']]);
    c.fillRect(0,0,W,H);c.restore();
    if(cache.size>=6) cache.delete(cache.keys().next().value);
    cache.set(n,p);return p;
  }
  // Stationary page blocks, with a layered fore edge and contact shadows.
  const blocks = new Map();
  function block(side,closed=false) {
    const id=side+':'+closed;
    if(!blocks.has(id)) {
      const layer=sheet(B+240,D+260), c=layer.getContext('2d');
      c.translate(110,103);
      const dx=closed ? 7 : 0, dy=closed ? 30 : 6;
      for(const [blur,ox,oy,opacity] of [[68,14,34,.17],[18,5,12,.18],[6,1,4,.17]]){
        c.shadowColor='rgba(47,43,33,'+opacity+')';c.shadowBlur=blur;
        c.shadowOffsetX=ox;c.shadowOffsetY=oy;
        rect(c,dx,dy,B,D,18,'#b3a993');
      }
      c.shadowColor='transparent';
      rect(c,dx,dy-5,B,D,18,'#d9d1bc');
      c.drawImage(side<0?back:board,dx,dy-12,B,D);
      const colors=['#ccc6b6','#ded8c8','#f8f5ed','#eae4d4','#faf8f2','#d9d3c4','#fffdf6'];
      for(let i=28;i>0;i--){
        const edge=closed?i*.94:i*.66;
        const x=side<0?B-W-edge:edge;
        rect(c,x+(i%3)*.6,(D-H)/2+i*(closed?1.55:.6),W,H,10,colors[(i*11)%7]);
      }
      if(closed) {
        rect(c,0,4,B,D,18,'#bdb49e');
        c.drawImage(side===1?board:back,0,0);
      }
      blocks.set(id,layer);
    }
    g.drawImage(blocks.get(id),(side<0?-B:0)-110,-D/2-103);
  }
  function still(side,n) {
    block(side);
    g.drawImage(page(n),side<0?-W:0,-H/2);
  }
  // Integrate tangent directions along the sheet. Project the deformed strip
  // vertices through a perspective camera, switching sides at the silhouette.
  function turn(k,t) {
    const hard = k===0 || k===end-1;
    const boardFraction=k===0 ? 1-t : k===end-1 ? t : 0;
    const w=W+(B-W)*boardFraction, h=H+(D-H)*boardFraction;
    const a=page(k*2-1), b=page(k*2);
    const count=128, step=w/count, lift=Math.sin(pi*t);
    let x=0,z=0;
    const points=[{x:0,h:h}];
    for(let i=1;i<=count;i++){
      const s=(i-.5)/count;
      const theta=t*pi+(hard?0:lift*(.83-1.56*s));
      x+=Math.cos(theta)*step; z+=Math.sin(theta)*step;
      const mag=1/(1-z/7800);
      points.push({x:x*mag,h:h*mag});
    }
    const side=t<.5?1:-1;
    g.save();g.scale(side,1);
    const span=Math.abs(x)*.97 + 150*lift;
    g.fillStyle=gradient(g,0,0,span,0,[[0,'#39261035'],[.72,'#39261022'],[1,'#39261000']]);
    g.globalAlpha=lift; g.fillRect(0,-H/2,span,H);
    g.restore();
    // Paint from spine outwards, so the higher outer edge occludes the fold.
    for(let i=0;i<count;i++){
      const u=points[i],v=points[i+1], dx=v.x-u.x;
      if(Math.abs(dx)<.005) continue;
      const facing=dx>0, tex=facing?a:b;
      const sx=facing?i*tex.width/count:(count-1-i)*tex.width/count;
      const height=(u.h+v.h)/2, left=Math.min(u.x,v.x), width=Math.abs(dx)+.85;
      g.drawImage(tex,sx,0,tex.width/count,tex.height,left,-height/2,width,height);
      const shade=lift*(.09+.19*(1-Math.min(1,Math.abs(dx)/step))+.09*Math.cos(pi*i/count));
      g.fillStyle='rgba(58,38,12,'+shade+')';
      g.fillRect(left,-height/2,width-.85,height);
    }
  }
  function render(p) {
    const closed=1-clamp(p)+clamp(p-end+1);
    const size=Math.min(canvas.width/(2.46-closed*.95)/B, canvas.height/(D*1.38));
    offset=(clamp(p-end+1)-1+clamp(p))*B/2;
    unit=size;
    g.resetTransform(); g.clearRect(0,0,canvas.width,canvas.height);
    g.imageSmoothingQuality=Number.isInteger(p)?'high':'low';
    g.translate(canvas.width/2,canvas.height/2);g.scale(size,size);g.translate(offset,0);
    if(Number.isInteger(p)) prepare(p);
    if(p===0 || p===end) {block(p===0?1:-1,true);return}
    const k=Math.floor(p), t=p-k;
    if(k>0) still(-1,2*k-2);
    if(!t) still(1,2*k-1);
    else {
      if(k<end-1) still(1,2*k+1);
      if(k===0 || k===end-1) {
        // Ease the inside board and its contact shadow into view as it settles.
        g.save();
        g.globalAlpha=clamp(((k===0?t:1-t)-.84)/.16);
        if(g.globalAlpha>0)block(k===0?-1:1);
        g.restore();
      }
      turn(k,t);
    }
  }
  function resize(){
    const dpr=Math.min(devicePixelRatio||1,2.5);
    canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
    render(pos);
  }
  function flip(to,from=pos) {
    if(moving || to<0 || to>end || (pos===to && from===pos))return;
    moving=true;
    const start=performance.now(),ms=matchMedia('(prefers-reduced-motion: reduce)').matches?1:
      (to===0||to===end||pos===0||pos===end?880:790)*Math.max(.27,Math.abs(to-from));
    function frame(now) {
      const t=clamp((now-start)/ms);
      if(t===1){pos=to;moving=false;render(pos);return}
      render(from+(to-from)*(.5-.5*Math.cos(pi*t)));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function hit(e){
    const x=(e.clientX/innerWidth-.5)*canvas.width/unit, y=(e.clientY/innerHeight-.5)*canvas.height/unit;
    const px=x-offset, py=y;
    const dir=px>=0?1:-1;
    return Math.abs(px)<=B+22 && Math.abs(py)<=D/2+20 && pos+dir>=0 && pos+dir<=end?dir:0;
  }
  canvas.onpointerdown=e=>{
    const dir=hit(e);
    if(moving||drag||!dir||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,span:unit*W*innerWidth/canvas.width,dir,f:0};
  };
  canvas.onpointermove=e=>{
    if(!drag){canvas.style.cursor=hit(e)?'pointer':'default';return}
    if(drag.id!==e.pointerId)return;
    drag.f=clamp((drag.x-e.clientX)*drag.dir/(1.45*drag.span),0,.999);
    render(pos+drag.dir*drag.f);
  };
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;
    const go=e.type==='pointerup' && (Math.abs(e.clientX-d.x)<9||d.f>.12);
    flip(pos+(go?d.dir:0),pos+d.f*d.dir);
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
  addEventListener('keydown',e=>{
    if(drag||moving)return;
    if(['ArrowRight',' '].includes(e.key))flip(pos+1);
    if(e.key==='ArrowLeft')flip(pos-1);
    if(e.key==='Home'){pos=0;render(0)}
  });
  addEventListener('resize',resize);resize();
}
const artwork = Array.from({length:31},(_,i)=>'pages/'+String(i+1).padStart(2,'0')+'.webp');
if (artwork.length % 2) artwork.push(null);
mountBook('cover.webp', artwork);

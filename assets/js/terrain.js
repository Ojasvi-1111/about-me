/* Hero contour map (build spec section 5). Classic script, no libraries. */
(function(){
'use strict';
var cv=document.querySelector('canvas[data-terrain]'),
 ctx=cv&&cv.getContext&&cv.getContext('2d'),
 hero=ctx&&cv.closest&&cv.closest('.hero');
if(!hero)return;
var M=Math,TAU=M.PI*2,WAMP=.42,
 // cell s step fps sigma aMinor aIndex dprCap, wander x xAmp y yAmp
 DESK=[20,1/300,.065,0,150,.10,.20,2,.64,.24,.30,.15],
 SMALL=[16,1/205,.10,30,110,.08,.17,1.5,.60,.28,.24,.12],
 // marching squares edge pairs (0 top 1 right 2 bottom 3 left)
 SEG=[[],[3,2],[2,1],[3,1],[0,1],[0,1,3,2],[0,2],[0,3],[0,3],[0,2],[0,3,2,1],[0,1],[3,1],[2,1],[3,2]],
 GX=[1,-1,1,-1,1,-1,0,0],GY=[1,1,-1,-1,0,0,1,-1],P=new Uint8Array(512),
 C,cell,s,step,fps,sig,R,dpr,W=0,H=0,cols,rows,
 field,gxW,gyW,gxP,gyP,grad,cMin,cIdx,pMin,pIdx,pLW,pLP,
 t=0,last=0,raf=0,mode='',vis=true,warned=false,n=0,sum=0,phase=0,bump=0,ex=0,ey=0,
 wx=0,wy=0,sx=0,sy=0,tx=0,ty=0,amp=0,px0=0,py0=0,act=false;

function mm(q){return matchMedia(q).matches;}
function now(){return performance.now();}
function state(v){cv.dataset.state=v;}
function safe(fn){return function(a){if(mode==='dead')return;try{fn(a);}catch(e){fail(e);}};}
function fail(e){
 stop();mode='dead';
 cv.classList.remove('is-live');hero.classList.remove('has-terrain');state('frozen');
 if(!warned){warned=true;console.warn('[terrain]',e);}
}

// P: 0..255 shuffled by mulberry32(20261213), repeated once
(function(){
 var a=20261213,i,j,v;
 function rnd(){a|=0;a=a+0x6D2B79F5|0;var q=M.imul(a^a>>>15,1|a);q=q+M.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296;}
 for(i=0;i<256;i++)P[i]=i;
 for(i=255;i>0;i--){j=M.floor(rnd()*(i+1));v=P[i];P[i]=P[j];P[j]=v;}
 for(i=0;i<256;i++)P[i+256]=P[i];
})();
function fade(f){return f*f*f*(f*(f*6-15)+10);}
function perlin(x,y){
 var xi=M.floor(x),yi=M.floor(y),xf=x-xi,yf=y-yi;xi&=255;yi&=255;
 var u=fade(xf),v=fade(yf),A=P[xi],B=P[xi+1],
  aa=P[A+yi]&7,ab=P[A+yi+1]&7,ba=P[B+yi]&7,bb=P[B+yi+1]&7,
  n00=GX[aa]*xf+GY[aa]*yf,n10=GX[ba]*(xf-1)+GY[ba]*yf,
  n01=GX[ab]*xf+GY[ab]*(yf-1),n11=GX[bb]*(xf-1)+GY[bb]*(yf-1),
  x1=n00+(n10-n00)*u;
 return x1+(n01+(n11-n01)*u-x1)*v;
}

function setup(){
 C=mm('(max-width: 719px)')||mm('(pointer: coarse)')?SMALL:DESK;
 cell=C[0]+bump;s=C[1];step=C[2];fps=bump?30:C[3];sig=C[4];R=2.2*sig;
 var ink='rgba(43,20,48,';cMin=ink+C[5]+')';cIdx=ink+C[6]+')';
 W=hero.clientWidth;H=hero.clientHeight;
 dpr=M.min(window.devicePixelRatio||1,C[7]);
 while(W*H*dpr*dpr>2200000&&dpr>1)dpr=M.max(1,dpr-.25);
 cv.width=M.round(W*dpr);cv.height=M.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 cols=M.ceil(W/cell)+1;rows=M.ceil(H/cell)+1;
 var F=Float32Array;field=new F(cols*rows);gxW=new F(cols);gxP=new F(cols);gyW=new F(rows);gyP=new F(rows);
 // one gradient at 0,0; lit paths are summit-relative and stroked translated
 grad=ctx.createRadialGradient(0,0,0,0,0,R);
 [[0,.9],[.55,.4],[1,0]].forEach(function(z){grad.addColorStop(z[0],'rgba(210,140,0,'+z[1]+')');});
}

function wander(){wx=W*(C[8]+C[9]*M.sin(t*.11));wy=H*(C[10]+C[11]*M.sin(t*.083+1.7));}
function follow(dt){
 if(act){
  var r=hero.getBoundingClientRect();tx=px0-r.left;ty=py0-r.top;
  if(amp<=.01){sx=tx;sy=ty;} // a faded hill restarts at the finger
 }
 var k=1-M.exp(-dt*8);sx+=(tx-sx)*k;sy+=(ty-sy)*k;
 amp+=((act?.5:0)-amp)*(1-M.exp(-dt*(act?6:2.2)));
}
// separable Gaussian, 0 beyond 3 sigma
function gauss(g,len,c){
 for(var i=0,d;i<len;i++){d=i*cell-c;g[i]=M.abs(d)>3*sig?0:M.exp(-d*d/(2*sig*sig));}
}
function heights(on){
 var i,j,x,y,o,h,gw,gp,s2=s*2.3,ax=t*.020,ay=-t*.012,bx=40-t*.031,by=17+t*.024;
 gauss(gxW,cols,wx);gauss(gyW,rows,wy);
 if(on){gauss(gxP,cols,sx);gauss(gyP,rows,sy);}
 for(j=0;j<rows;j++){
  y=j*cell;o=j*cols;gw=WAMP*gyW[j];gp=on?amp*gyP[j]:0;
  for(i=0;i<cols;i++){
   x=i*cell;
   h=.5+.48*perlin(x*s+ax,y*s+ay)+.22*perlin(x*s2+bx,y*s2+by);
   if(gw)h+=gw*gxW[i];
   if(gp)h+=gp*gxP[i];
   field[o+i]=h;
  }
 }
}
function edge(e,x0,y0,L,a,b,c,d){
 if(e===0){ex=x0+cell*(L-a)/(b-a);ey=y0;}
 else if(e===1){ex=x0+cell;ey=y0+cell*(L-b)/(c-b);}
 else if(e===2){ex=x0+cell*(L-d)/(c-d);ey=y0+cell;}
 else{ex=x0;ey=y0+cell*(L-a)/(d-a);}
}
function contours(on){
 pMin=new Path2D();pIdx=new Path2D();pLW=new Path2D();pLP=on?new Path2D():null;
 var i,j,o,a,b,c,d,lo,hi,k,kE,L,id,sg,m,x0,y0,x1,y1,lw,lp,p,h=cell/2;
 for(j=0;j<rows-1;j++){
  y0=j*cell;o=j*cols;
  for(i=0;i<cols-1;i++){
   a=field[o+i];b=field[o+i+1];c=field[o+cols+i+1];d=field[o+cols+i];
   lo=a<b?a:b;if(c<lo)lo=c;if(d<lo)lo=d;
   hi=a>b?a:b;if(c>hi)hi=c;if(d>hi)hi=d;
   k=M.ceil(lo/step);if(k<1)k=1;kE=M.floor(hi/step);
   if(k>kE)continue;
   x0=i*cell;
   lw=M.abs(x0+h-wx)<R&&M.abs(y0+h-wy)<R;
   lp=on&&M.abs(x0+h-sx)<R&&M.abs(y0+h-sy)<R;
   for(;k<=kE;k++){
    L=k*step;
    id=(a>L?8:0)|(b>L?4:0)|(c>L?2:0)|(d>L?1:0);
    if(id===0||id===15)continue;
    sg=SEG[id];p=k%4===0?pIdx:pMin;
    for(m=0;m<sg.length;m+=2){
     edge(sg[m],x0,y0,L,a,b,c,d);x1=ex;y1=ey;
     edge(sg[m+1],x0,y0,L,a,b,c,d);
     p.moveTo(x1,y1);p.lineTo(ex,ey);
     if(lw){pLW.moveTo(x1-wx,y1-wy);pLW.lineTo(ex-wx,ey-wy);}
     if(lp){pLP.moveTo(x1-sx,y1-sy);pLP.lineTo(ex-sx,ey-sy);}
    }
   }
  }
 }
}
function lit(p,x,y,al){ctx.globalAlpha=al;ctx.setTransform(dpr,0,0,dpr,x*dpr,y*dpr);ctx.stroke(p);}
function render(){
 var on=amp>.01;
 heights(on);contours(on);
 ctx.clearRect(0,0,W,H);
 ctx.lineWidth=1;ctx.strokeStyle=cMin;ctx.stroke(pMin);
 ctx.lineWidth=1.25;ctx.strokeStyle=cIdx;ctx.stroke(pIdx);
 ctx.lineWidth=1.5;ctx.strokeStyle=grad;
 lit(pLW,wx,wy,1); // min(1, .42/.42)
 if(on)lit(pLP,sx,sy,M.min(1,amp/WAMP));
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
 ctx.fillStyle='#D28C00';ctx.beginPath();ctx.arc(wx,wy,3,0,TAU);ctx.fill();
 ctx.lineWidth=1;ctx.strokeStyle='rgba(210,140,0,.5)';ctx.beginPath();ctx.arc(wx,wy,7,0,TAU);ctx.stroke();
}

function stop(){if(raf){cancelAnimationFrame(raf);raf=0;}}
function sync(){
 if(mode!=='live')return;
 if(vis&&!document.hidden){if(!raf){last=now();raf=requestAnimationFrame(frame);}state('running');}
 else{stop();state('paused');}
}
// self-check, frames 11..50: >9 ms: cell+6, 30 fps; then >14 ms: freeze
function check(ms){
 if(phase>1)return;
 if(++n>10)sum+=ms;
 if(n<50)return;
 var avg=sum/40;n=0;sum=0;
 if(phase===0&&avg>9){phase=1;bump=6;setup();wander();render();return;}
 if(phase===1&&avg>14){stop();mode='frozen';state('frozen');}
 phase=2;
}
function frame(ts){
 raf=requestAnimationFrame(frame);
 try{
  if(fps&&ts-last<1000/fps-1)return;
  var dt=M.min(M.max((ts-last)/1000,0),.1),t0;
  last=ts;t+=dt;t0=now();
  wander();follow(dt);render();
  check(now()-t0);
 }catch(e){fail(e);}
}
function pon(e){px0=e.clientX;py0=e.clientY;act=true;}
function poff(){act=false;}

function init(){
 if(mode)return;
 setup();
 if(!W||!H)return;
 mode=mm('(prefers-reduced-motion: reduce)')||(navigator.connection&&navigator.connection.saveData===true)?'static':'live';
 if(mode==='static')t=12;
 wander();render();
 cv.classList.add('is-live');hero.classList.add('has-terrain');
 if(mode==='static')state('static');
 else{
  var o={passive:true};
  'down move up cancel leave'.split(' ').forEach(function(e,i){hero.addEventListener('pointer'+e,i<2?pon:poff,o);});
  if(window.IntersectionObserver)new IntersectionObserver(safe(function(es){vis=es[es.length-1].isIntersecting;sync();}),{threshold:0}).observe(hero);
  document.addEventListener('visibilitychange',safe(sync));
  sync();
 }
 var tm=0,rebuild=safe(function(){
  var w=hero.clientWidth,h=hero.clientHeight;
  if(!w||!h||(w===W&&M.abs(h-H)<=120))return;
  setup();wander();render(); // also redraws static/frozen
 });
 function onResize(){clearTimeout(tm);tm=setTimeout(rebuild,150);}
 if(window.ResizeObserver)new ResizeObserver(onResize).observe(hero);
 else window.addEventListener('resize',onResize);
}

try{
 var go=safe(init);
 if(window.requestIdleCallback)requestIdleCallback(go,{timeout:2000});else setTimeout(go,200);
}catch(e){fail(e);}
})();

/* The museum: every project in one building, six floors, joined by the stair.
   ROOMS.space({level, start}) opens a floor in the room of one project; what hangs where is in floors.js.
   Each floor: a City Gallery corridor behind a curved, leaning façade with oak window bays,
   galleries behind it (vaulted lit ceilings, or flat ceilings with track slots), and an oak stair at the end.
   Proportions follow the published plan of level 4. Lighting, frames, mats, benches and hanging come from rooms.js / kit.js. */
(function(){
const K=window.KIT,R=window.ROOMS;
function dims(a,L){return a>=1?[L,Math.round(L/a)]:[Math.round(L*a),L];}
function sized(w,L){const [pw,ph]=dims(w.a,L||60);return Object.assign({},w,{size:{w:pw,h:ph,mat:L>80?8:5,mould:L>80?2:1.25}});}
/* one row, always large (60 in on the long side); a series longer than its walls hangs its first prints in site order */
function hangAll(S,plan,works,Y){Y=Y||1.72;const raw=works.map(w=>w.asIs?w:Object.assign({},w,{size:null}));
  const segsOf=(cell,side)=>{const c=S.cells[cell];if(!c)return [];const wl=(c.walls||{})[side]||{};if(wl.none)return [];
    const a0=(side==='N'||side==='S')?c.x0:c.z0,a1=(side==='N'||side==='S')?c.x1:c.z1;let free=[[a0+.9,a1-.9]];
    (wl.open||[]).forEach(o=>{const l=o.at-o.w/2-.45,r=o.at+o.w/2+.45;free=free.flatMap(([x,y])=>{const out=[];if(l>x)out.push([x,Math.min(y,l)]);if(r<y)out.push([Math.max(x,r),y]);return out;});});
    return free.filter(([x,y])=>y-x>1.2).map(([x,y])=>({cell,side,x,y,len:y-x,items:[]}));};
  const seen=new Set();const order=[];plan.forEach(([c,sd])=>{seen.add(c+sd);order.push([c,sd]);});
  const extra=[];Object.keys(S.cells).forEach(c=>['N','E','S','W'].forEach(sd=>{if(!seen.has(c+sd))extra.push([c,sd]);}));
  const fw=(w,L)=>w.asIs?w.size.w*.0254+.1:((w.a>=1?L:L*w.a)+12.5)*.0254, GAP=1.2;
  // one row only, always large (60 in long side). If the whole series does not fit, hang the first ones in site order that do.
  let placed=0;function pack(segs,L,partial){placed=0;segs.forEach(g=>{g.items=[];g.used=0;});
    for(const w of raw){const need=fw(w,L);let best=null;for(const g of segs){const add=need+(g.items.length?GAP:0);if(g.used+add<=g.len&&(!best||g.used/g.len<best.used/best.len))best=g;}
      if(!best){if(partial)return true;return false;}best.used+=need+(best.items.length?GAP:0);best.items.push(w);placed++;}return true;}
  let segs=order.flatMap(([c,sd])=>segsOf(c,sd)),L=60,rows=1;
  if(!pack(segs,L,false)){segs=segs.concat(extra.flatMap(([c,sd])=>segsOf(c,sd)));pack(segs,L,true);}
  segs.forEach(g=>{if(!g.items.length)return;const ws=g.items.map(w=>fw(w,L));const tot=ws.reduce((a,b)=>a+b,0)+GAP*(ws.length-1);
    const room=g.len-tot, gap=GAP+(g.items.length>1?Math.min(room/(g.items.length-1),1.0):0);const tot2=ws.reduce((a,b)=>a+b,0)+gap*(ws.length-1);
    let x=(g.x+g.y)/2-tot2/2;g.items.forEach((w,k)=>{const at=x+ws[k]/2;x+=ws[k]+gap;
      if(w.pair){const dy=(L*.0254+.32)/2+.06;w.pair.forEach((pw,j)=>S.hang(g.cell,g.side,at,Y+(w.pair.length>1?(j?-dy:dy):0),sized(pw,L)));}
      else S.hang(g.cell,g.side,at,Y,w.asIs?w:sized(w,L));});});
  return placed;}
/* ---------- wall text: a statement lettered straight onto the wall, like vinyl in a museum ----------
   st = {title, paras:[...], credit}. Centred on (at, y) of the wall, w metres wide. */
function wallText(ctx,S,cell,side,at,y,st,o){const THREE=ctx.THREE;o=o||{};
  const W=o.w||1.5,PPM=1400,cw=Math.round(W*PPM),pad=8,ink=o.ink||'#34312d',grey=o.grey||'#77726b';
  const fam='"Helvetica Neue",Helvetica,Arial,sans-serif',body=54,lh=Math.round(body*1.6),tsz=50,csz=40;
  const c=document.createElement('canvas'),g=c.getContext('2d');
  const wrap=(t,font)=>{g.font=font;const out=[];let line='';t.split(/\s+/).forEach(w=>{const tr=line?line+' '+w:w;if(g.measureText(tr).width>cw-2*pad&&line){out.push(line);line=w;}else line=tr;});if(line)out.push(line);return out;};
  const bf=`300 ${body}px ${fam}`,cf=`italic 300 ${csz}px ${fam}`;
  const P=st.paras.map(t=>wrap(t,bf)),C=st.credit?wrap(st.credit,cf):[];
  let h=tsz*1.2+lh*1.1;P.forEach((L,i)=>{h+=L.length*lh+(i<P.length-1?lh*.55:0);});if(C.length)h+=lh*.9+C.length*csz*1.5;
  c.width=cw;c.height=Math.ceil(h+2*pad);
  g.textBaseline='top';let yy=pad;
  g.fillStyle=ink;g.font=`400 ${tsz}px ${fam}`;if('letterSpacing' in g)g.letterSpacing='12px';g.fillText((st.title||'').toUpperCase(),pad,yy);if('letterSpacing' in g)g.letterSpacing='0px';
  yy+=tsz*1.2+lh*1.1;g.font=bf;
  P.forEach((L,i)=>{L.forEach(l=>{g.fillText(l,pad,yy);yy+=lh;});if(i<P.length-1)yy+=lh*.55;});
  if(C.length){yy+=lh*.9;g.font=cf;g.fillStyle=grey;C.forEach(l=>{g.fillText(l,pad,yy);yy+=csz*1.5;});}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ctx.renderer&&ctx.renderer.capabilities?ctx.renderer.capabilities.getMaxAnisotropy():8;t.minFilter=THREE.LinearMipmapLinearFilter;
  const H=c.height/PPM,m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));
  m.renderOrder=2;m.raycast=()=>{};S.place(m,S.frame(S.cells[cell],side),at,y,.012);ctx.scene.add(m);
  // the same words as a quiet reading panel, for small screens
  const esc=v=>String(v).replace(/[&<>]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[ch]);
  if(!document.getElementById('rm-st-css')){const css=document.createElement('style');css.id='rm-st-css';css.textContent='.rm-st{position:fixed;inset:0;display:grid;place-items:center;padding:72px 16px 16px;pointer-events:none;z-index:5}.rm-st[hidden]{display:none}.rm-st .box{pointer-events:auto;position:relative;width:min(560px,100%);max-height:calc(100vh - 110px);overflow:auto;background:rgba(246,243,238,.94);color:#34312d;border-radius:4px;padding:34px 34px 28px;box-shadow:0 10px 40px rgba(0,0,0,.18);font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;font-weight:300}.rm-st h2{margin:0 0 18px;font-weight:400;font-size:13px;letter-spacing:.3em;text-transform:uppercase}.rm-st p{margin:0 0 12px;font-size:16px;line-height:1.65}.rm-st .cr{margin-top:18px;font-size:13px;font-style:italic;color:#77726b}.rm-st .x{position:absolute;top:8px;right:8px;width:34px;height:34px;padding:0;border:0;background:none;color:#34312d;font-size:22px;line-height:1;cursor:pointer;border-radius:50%}.rm-st .x:focus-visible{outline:2px solid #8a7b66}';document.head.appendChild(css);}
  const ov=document.createElement('div');ov.className='rm-st';ov.hidden=true;ov.setAttribute('role','dialog');ov.setAttribute('aria-label',(st.title||'Statement'));
  ov.innerHTML='<div class="box"><button class="x" type="button" aria-label="Close">×</button><h2>'+esc(st.title||'')+'</h2>'+st.paras.map(t=>'<p>'+esc(t)+'</p>').join('')+(st.credit?'<p class="cr">'+esc(st.credit)+'</p>':'')+'</div>';
  document.body.appendChild(ov);const close=()=>{ov.hidden=true;};ov.querySelector('.x').onclick=close;
  addEventListener('keydown',e=>{if(e.key==='Escape')close();});document.addEventListener('pointerdown',e=>{if(!ov.hidden&&!e.target.closest('.rm-st .box'))close();},true);
  return {mesh:m,open:()=>{setTimeout(()=>{ov.hidden=false;},1300);}};}

const IN=.0254;
/* maple strip floor: narrow boards, random lengths, satin */
const maple=()=>K.mat({tile:2.4,px:2048,rough:.42,draw:(g,w,h)=>{const r=K.rnd,rows=40,bh=h/rows;g.fillStyle='#b99a78';g.fillRect(0,0,w,h);
  for(let i=0;i<rows;i++){let x=-r(0,w*.5);const y=i*bh;while(x<w){const L=r(w*.16,w*.5);const l=r(-4,4),hue=r(27,32);g.fillStyle=`hsl(${hue},${r(25,31)}%,${74+l*.8}%)`;g.fillRect(x,y,L,bh);
      if(x+L>w){g.fillRect(x-w,y,L,bh);}
      for(let k=0;k<7;k++){g.globalAlpha=r(.03,.09);g.strokeStyle=Math.random()<.6?'#7d5b3a':'#efdcc2';g.lineWidth=r(.6,2);const yy=y+r(3,bh-3);g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+L*.3,yy+r(-4,4),x+L*.7,yy+r(-4,4),x+L,yy);g.stroke();}
      g.globalAlpha=.3;g.fillStyle='#6f543a';g.fillRect(x,y,2,bh);g.globalAlpha=1;x+=L;}
    g.globalAlpha=.26;g.fillStyle='#6f543a';g.fillRect(0,y,w,1.6);g.globalAlpha=1;}
  K.noise(g,w,h,6);}});
/* laminated oak of the window bays and stair boxes */
const oak=()=>K.mat({tile:1.6,rough:.55,draw:(g,w,h)=>{const r=K.rnd,n=18,bh=h/n;for(let i=0;i<n;i++){let x=-r(0,w*.4);while(x<w){const L=r(w*.25,w*.7);g.fillStyle=`hsl(${r(31,35)},${r(32,38)}%,${r(62,67)}%)`;g.fillRect(x,i*bh,L,bh+1);
      for(let k=0;k<12;k++){g.globalAlpha=r(.04,.12);g.strokeStyle='#6b4a28';g.lineWidth=r(.5,1.6);const y=i*bh+r(1,bh-1);g.beginPath();g.moveTo(x,y);g.lineTo(x+L,y+r(-2,2));g.stroke();}
      g.globalAlpha=.3;g.fillStyle='#5d4226';g.fillRect(x,i*bh,1.5,bh);g.globalAlpha=1;x+=L;}g.globalAlpha=.22;g.fillStyle='#5d4226';g.fillRect(0,i*bh,w,1.2);g.globalAlpha=1;}K.noise(g,w,h,6);}});
const paint=()=>{const m=K.mat({tile:3,rough:.95,draw:(g,w,h)=>{g.fillStyle='#efede8';g.fillRect(0,0,w,h);K.blots(g,w,h,30,['#f3f1ed','#e9e6e1'],80,260,.14);K.noise(g,w,h,4);}});m.userData.keep=true;return m;};

/* ---------- the time of day: the museum keeps the visitor's own clock ----------
   Only the browser's clock is read, never a location. The height of the sun is worked out for a middle latitude and the time of year.
   By day everything is as it was hung. As the sun goes down the windows turn gold, then night; inside, the daylight fades, the lamps warm
   and the photographs keep their light. ?time=21:30 in the address shows any hour. */
const TOD={night:{value:0},dusk:{value:0},lamps:{value:0},day:[],mats:[],asked:(()=>{try{const m=/^(\d{1,2})[:.h]?(\d{2})?$/.exec(new URLSearchParams(location.search).get('time')||'');return m&&+m[1]<24?+m[1]+(+(m[2]||0))/60:null;}catch(e){return null;}})()};
// an hour asked for in the address stays with you from room to room
const stay=u=>TOD.asked==null?u:u+(u.includes('?')?'&':'?')+'time='+String(Math.floor(TOD.asked)).padStart(2,'0')+':'+String(Math.round(TOD.asked%1*60)).padStart(2,'0');
const up01=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
TOD.state=function(){const d=new Date(),y=d.getFullYear(),h=TOD.asked!=null?TOD.asked:d.getHours()+d.getMinutes()/60,off=m=>-new Date(y,m,1).getTimezoneOffset(),jan=off(0),jul=off(6),R=Math.PI/180;
  const lat=(jan===jul?22:jan>jul?-33:33)*R,noon=12.2+(-d.getTimezoneOffset()>Math.min(jan,jul)?1:0),n=(d-new Date(y,0,1))/864e5,dec=-23.44*R*Math.cos(2*Math.PI*(n+10)/365);
  const alt=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos((h-noon)*15*R))/R;
  // evening hours are quieter inside even when the summer sun is still up
  const late=h<12?1-up01(h,5,6.5):up01(h,18.5,20.5);
  return {alt,sun:up01(alt,0,11),sky:up01(alt,-7,11),night:1-up01(alt,-10,1),dusk:up01(alt,-9,-1)*(1-up01(alt,4,12)),lamps:1-up01(alt,-5,6),room:Math.min(up01(alt,-8,11),1-.6*late),deep:1-up01(alt,-40,-12)};};
TOD.start=function(THREE,scene){const C=(r,g,b)=>new THREE.Color(r,g,b),W=C(1,1,1),mix=(a,b,k)=>a.clone().lerp(b,k);
  const L=TOD.day.map(o=>Object.assign(o,{i0:o.l.intensity,c0:o.l.color.clone()})),M=TOD.mats.map(o=>Object.assign(o,{c0:o.m.color.clone(),o0:o.m.opacity}));
  scene.traverse(o=>{const m=o.material;if(o.isMesh&&m&&m.isMeshBasicMaterial&&m.blending===THREE.AdditiveBlending&&!o.userData.tod)M.push({m,c0:m.color.clone(),o0:m.opacity,k:o.renderOrder===1?'spill':'pool'});});
  // a little of each picture light falls on the floor in front of it; it only shows once the daylight has gone
  const wk=R.works||[],fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:0xffdcae,map:(()=>{const c=K.canvas(128,128,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,.8)');r.addColorStop(.45,'rgba(255,255,255,.34)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);});return new THREE.CanvasTexture(c);})()}),wk.length);
  {const o=new THREE.Object3D();const put=[];wk.forEach((w,i)=>{const near=put.some(q=>Math.hypot(q.x-w.center.x,q.z-w.center.z)<1.4);if(!near)put.push(w.center);o.position.set(w.center.x+w.normal.x*.85,.007,w.center.z+w.normal.z*.85);o.rotation.set(-Math.PI/2,0,Math.abs(w.normal.x)>.5?Math.PI/2:0);o.scale.set(near?0:w.FW*1.6+1.5,near?0:2.7,1);o.updateMatrix();fl.setMatrixAt(i,o.matrix);});fl.frustumCulled=false;fl.renderOrder=1;fl.raycast=()=>{};fl.userData.tod=true;scene.add(fl);}
  const glass=new Set();scene.traverse(o=>{if(o.userData.glass&&o.material)glass.add(o.material);});glass.forEach(m=>M.push({m,c0:m.color.clone(),o0:m.opacity,k:'glass'}));
  const lamp=C(1,.76,.50),blue=C(.45,.6,1),gold=C(1,.62,.34);
  TOD.apply=function(s){TOD.now=s;TOD.night.value=s.night;TOD.dusk.value=s.dusk;TOD.lamps.value=s.lamps;const r=s.room,q=1-r,low=.30-.09*s.deep;
    L.forEach(o=>{const l=o.l;if(o.k==='sun'){l.intensity=o.i0*s.sun;l.color.copy(o.c0).lerp(gold,s.dusk*.8);}
      else if(o.k==='fill'){l.intensity=o.i0*(low+(1-low)*r);l.color.copy(o.c0).multiply(mix(W,lamp,q));}
      else if(o.k==='window'){l.intensity=o.i0*(.05+.95*s.sky);l.color.copy(o.c0).lerp(gold,s.dusk*.6).lerp(blue,s.night);}
      else if(o.k==='sky'){l.intensity=o.i0*(.16+.84*Math.min(r,s.sky));l.color.copy(o.c0).multiply(mix(W,lamp,q*.6));}
      else{l.intensity=o.i0*(.6+.4*r);l.color.copy(o.c0).multiply(mix(W,lamp,q*.4));}});
    M.forEach(o=>{const m=o.m;if(o.k==='spill'){m.opacity=o.o0*s.sky;m.color.copy(o.c0).lerp(gold,s.dusk*.7);}
      else if(o.k==='pool'){m.opacity=o.o0*(1+.75*q);m.color.copy(o.c0).multiply(mix(W,C(1,.85,.66),q));}
      else if(o.k==='words')m.opacity=.27*q;
      else if(o.k==='glass')m.opacity=o.o0*(1-.72*s.night);
      else if(o.k==='shade')m.opacity=o.o0*(o.night?s.night:1-s.night);
      else m.color.copy(o.c0).multiply(mix(W,C(...o.dark),o.k==='out'?1-s.sky:q));
      if(o.k==='skylight')m.color.copy(o.c0).lerp(C(1,.62,.42),s.dusk*.55).lerp(C(.010,.017,.042),s.night);});
    fl.material.opacity=.19*q;fl.visible=q>.01;};
  TOD.apply(TOD.state());
  // with the page left open, the light moves on with the clock. The bounce light was taken once when the doors opened, so it is only turned up or down
  let pr=null;scene.traverse(o=>{if(o.isLightProbe)pr=o;});const f=s=>.3+.7*s.room,p0=pr&&pr.intensity,f0=f(TOD.now);TOD.follow=s=>{TOD.apply(s);if(pr)pr.intensity=p0*f(s)/f0;};
  if(TOD.asked==null)setInterval(()=>{const s=TOD.state();if(Math.abs(s.alt-TOD.now.alt)>.05||Math.abs(s.room-TOD.now.room)>.002)TOD.follow(s);},15000);};

/* the city through the glass: the photograph is placed at infinity and looked up by direction, so it shifts as a real view does */
const VS='#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vP;varying vec3 vC;uniform mat4 inv;void main(){vP=(inv*modelMatrix*vec4(position,1.)).xyz;vC=(inv*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}';
const FS='#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 vP;varying vec3 vC;uniform sampler2D map;uniform sampler2D nmap;uniform vec2 half_;uniform vec2 c;uniform float b;uniform float night;uniform float dusk;uniform float lamps;float sq(float t){return sign(t)*.24*log(1.+abs(t)/.24);}void main(){\n#include <logdepthbuf_fragment>\nvec3 d=vP-vC;float z=max(.0001,-d.z);vec2 t=vec2(d.x,d.y)/z;vec2 uv=c+vec2(sq(.5*t.x/half_.x),sq(.5*t.y/half_.y));uv.x=1.-abs(1.-mod(uv.x,2.));uv.y=clamp(uv.y,.003,.997);vec3 col=texture2D(map,uv).rgb*b;'+
  // after sunset: the same photograph with a new sky, its walls sunk into blue, and the windows and the street lit
  'if(night+dusk+lamps>.001){vec3 k=texture2D(nmap,uv).rgb;vec3 a=pow(col,vec3(2.2));float l=dot(a,vec3(.3,.5,.2)),h=clamp((uv.y-.45)/.55,0.,1.);'+
  'vec3 sd=mix(vec3(1.05,.40,.13),vec3(.17,.20,.42),pow(h,.5))*(.5+.8*l);vec3 sn=mix(vec3(.030,.030,.050),vec3(.004,.008,.026),pow(h,.8));vec3 sky=mix(mix(a,sd,dusk*.92),sn,night);'+
  'vec3 g=mix(a*mix(vec3(1.),vec3(.62,.44,.38),dusk),mix(vec3(l),a,.35)*vec3(.022,.030,.058),night);g+=lamps*k.b*a*vec3(.42,.22,.08);a=mix(g,sky,k.r)+lamps*k.g*vec3(1.,.58,.24)*1.05;col=pow(a,vec3(1./2.2));}'+
  'gl_FragColor=vec4(col,1.);}';
function cityView(THREE,src,o,mgr){const t=new THREE.TextureLoader().load(src);t.anisotropy=8;t.generateMipmaps=true;
  const n=new THREE.TextureLoader().load(src.replace('.jpg','-night.jpg'));n.anisotropy=8;
  return (inv)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,uniforms:{map:{value:t},nmap:{value:n},night:TOD.night,dusk:TOD.dusk,lamps:TOD.lamps,half_:{value:new THREE.Vector2(...(o.half||[.42,.56]))},c:{value:new THREE.Vector2(...(o.c||[.5,.5]))},b:{value:o.b||.95},inv:{value:inv}}});}

function floorplan(ctx,cfg){const THREE=ctx.THREE,scene=ctx.scene;const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const flat=cfg.ceiling==='slots';
  const wall=paint(),floor=maple(),oakM=oak(),oakV=oak();oakV.map.center.set(.5,.5);oakV.map.rotation=Math.PI/2;
  const dark=new THREE.MeshStandardMaterial({color:0x0d0d0d,roughness:.6}),steel=new THREE.MeshStandardMaterial({color:0x8d8c88,roughness:.35,metalness:.8}),alu=new THREE.MeshStandardMaterial({color:0x161718,roughness:.45,metalness:.3});
  oakM.side=oakV.side=THREE.DoubleSide;
  const L=42,CH=4.2,H=4.6,HV=5.25,WZ=-3.35;
  const mesh=(g,m,o)=>{const q=new THREE.Mesh(g,m);q.receiveShadow=true;q.castShadow=!(o&&o.nocast);scene.add(q);return q;};
  const box=(w,h,d,m,x,y,z,o)=>{const b=mesh(new THREE.BoxGeometry(w,h,d),m,o);b.position.set(x,y,z);return b;};
  // quad from four points with uv in metres
  function quads(list,m,o){const P=[],U=[];list.forEach(([a,b,c,d,flip])=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);const t=m.userData.tile||1;
      const u=flip?[[0,0],[0,w/t],[h/t,w/t],[h/t,0]]:[[0,0],[w/t,0],[w/t,h/t],[0,h/t]];
      [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]].forEach(([p,i])=>{P.push(...p);U.push(...u[i]);});});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();return mesh(g,m,o);}

  // ---------- plan ----------
  const D=(at)=>({at,w:2.4,y0:0,y1:3.15,kind:'door'}),t=.6;
  const zA0=.6,zA1=8.4,zB0=9,zB1=17;
  const hc=flat?H:HV;
  const cell=(id,x0,x1,z0,z1,walls)=>({id,x0,x1,z0,z1,h:hc,wall,floor,ceil:false,aoWall:.12,aoFloor:.2,aoCeil:.1,walls:Object.fromEntries(['N','S','W','E'].map(s=>[s,Object.assign({t},walls[s]?{open:walls[s]}:{})])),dress:gallery});
  const cells=[
    {id:'CG',x0:0,x1:L,z0:-6.6,z1:0,h:CH,wall,floor,ceil:false,ao:false,mz:.7,walls:{N:{none:true},W:{none:true},E:{},S:{t,open:[D(5.2),D(16),D(26.6),D(37.1)]}},dress:trim},
    cell('A',0,10.4,zA0,zA1,{N:[D(5.2)],S:[D(5.2)]}),cell('C',11,21,zA0,zA1,{N:[D(16)],S:[D(16)]}),
    cell('F',21.6,31.6,zA0,zA1,{N:[D(26.6)]}),cell('G',32.2,42,zA0,zA1,{N:[D(37.1)],S:[D(37.1)]}),
    cell('B',0,14,zB0,zB1,{N:[D(5.2)],E:[D(13)]}),cell('D',14.6,28.6,zB0,zB1,{N:[D(16)],W:[D(13)],E:[D(13)]}),cell('E',29.2,42,zB0,zB1,{N:[D(37.1)],W:[D(13)]})];
  // the atrium of the older building, reached through gallery B
  if(cfg.atrium){cells.find(c=>c.id==='B').walls.S={t,open:[D(7)]};
    cells.push({id:'H',x0:0,x1:14,z0:17.6,z1:31.6,h:7.2,wall,floor,ceil:false,aoWall:.12,aoFloor:.2,walls:{N:{t,open:[D(7)]},S:{t},W:{t},E:{t}},dress:atrium});}

  // shadow gap: the thin black line where every wall meets the floor (and the ceiling)
  function trim(ctx,c){['N','S','W','E'].forEach(s=>{const w=(c.walls||{})[s]||{};if(w.none)return;const ns=s==='N'||s==='S';const a0=ns?c.x0:c.z0,a1=ns?c.x1:c.z1;let a=a0;const runs=[];
      (w.open||[]).slice().sort((p,q)=>p.at-q.at).forEach(o=>{runs.push([a,o.at-o.w/2]);a=o.at+o.w/2;});runs.push([a,a1]);
      const pos=s==='N'?c.z0+.006:s==='S'?c.z1-.006:s==='W'?c.x0+.006:c.x1-.006;
      runs.forEach(([p,q])=>{const len=q-p,m=(p+q)/2;ns?box(len,.03,.012,dark,m,.016,pos,{nocast:1}):box(.012,.03,len,dark,pos,.016,m,{nocast:1});});
      const hh=c.id==='CG'?CH:c.id==='H'?c.h:H,len=a1-a0,m=(a0+a1)/2;ns?box(len,.022,.012,dark,m,hh-.02,pos,{nocast:1}):box(.012,.022,len,dark,pos,hh-.02,m,{nocast:1});});}
  function gallery(ctx,c){trim(ctx,c);cfg.ceiling==='open'?openCeiling(c):flat?slotCeiling(c):vault(c);}

  // the atrium: a round, banded drum rising to a skylight, with a steel bridge across it
  function atrium(ctx,c){const cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2,R0=4.3,DH=5.4,h=c.h;
    const sh=new THREE.Shape();sh.moveTo(-7,-7);sh.lineTo(7,-7);sh.lineTo(7,7);sh.lineTo(-7,7);sh.closePath();const ho=new THREE.Path();ho.absarc(0,0,R0,0,Math.PI*2,true);sh.holes.push(ho);
    const cl=mesh(new THREE.ShapeGeometry(sh,64),new THREE.MeshStandardMaterial({color:0xf1efeb,roughness:1,side:THREE.DoubleSide}));cl.rotation.x=Math.PI/2;cl.position.set(cx,h,cz);
    const N=9,bh=DH/N;for(let i=0;i<N;i++){const m=new THREE.MeshBasicMaterial({color:new THREE.Color(i%2?0xd9d5cd:0x35332f).convertSRGBToLinear().multiplyScalar(.62+.38*i/(N-1)),side:THREE.DoubleSide});const q=new THREE.Mesh(new THREE.CylinderGeometry(R0,R0,bh,72,1,true),m);q.position.set(cx,h+bh*(i+.5),cz);q.castShadow=true;scene.add(q);TOD.mats.push({m,dark:[.26,.21,.16]});}
    const sky=new THREE.Mesh(new THREE.CircleGeometry(R0,72),new THREE.MeshBasicMaterial({color:0xe9eef2,side:THREE.DoubleSide}));sky.rotation.x=Math.PI/2;sky.position.set(cx,h+DH,cz);sky.castShadow=true;scene.add(sky);TOD.mats.push({m:sky.material,k:'skylight',dark:[1,1,1]});
    for(let k=0;k<8;k++){const b=box(R0*2,.09,.07,alu,cx,h+DH-.08,cz,{nocast:1});b.rotation.y=k*Math.PI/8;}
    [1.5,3].forEach(r=>{const t=mesh(new THREE.TorusGeometry(r,.04,6,64),alu,{nocast:1});t.rotation.x=Math.PI/2;t.position.set(cx,h+DH-.08,cz);});
    const rim=mesh(new THREE.TorusGeometry(R0,.05,8,96),dark,{nocast:1});rim.rotation.x=Math.PI/2;rim.position.set(cx,h,cz);
    // an outer shell, so no daylight slips in at the corners
    [[cx,c.z1+.45,15.4,.3],[c.x0-.45,cz,.3,14.6],[c.x1+.45,cz,.3,14.6]].forEach(([x,z,w,d])=>box(w,h+.6,d,dark,x,h/2,z));box(14.6,.3,.3,dark,cx,h+.18,c.z0-.1);
    box(R0*2,.14,1.5,steel,cx,h+2.5,cz,{nocast:1});[-.72,.72].forEach(z=>{box(R0*2,.04,.04,steel,cx,h+3.55,cz+z,{nocast:1});for(let k=-3;k<=3;k++)box(.03,1,.03,steel,cx+k*1.15,h+3.05,cz+z,{nocast:1});});
    trim(ctx,c);
    const l=new THREE.PointLight(0xf6f7f6,1.6,17,2);l.position.set(cx,h+1.2,cz);scene.add(l);TOD.day.push({l,k:'sky'});}
  // the top floor: the ceiling left open to its steel, all painted one dark warm grey
  function openCeiling(c){const g=new THREE.MeshStandardMaterial({color:0x6a6762,roughness:.95}),d=new THREE.MeshStandardMaterial({color:0x57544f,roughness:.9});const W=c.x1-c.x0,Dz=c.z1-c.z0,cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2;
    const p=K.uvPlane(W,Dz,g,0,0);p.rotation.x=Math.PI/2;p.position.set(cx,HV-.02,cz);p.castShadow=true;scene.add(p);
    for(let x=c.x0+.35;x<c.x1;x+=.62)box(.09,.07,Dz,d,x,HV-.06,cz,{nocast:1});
    const n=Math.round(W/3.3);for(let k=1;k<n;k++){const x=c.x0+k*W/n;box(.22,.03,Dz,d,x,HV-.48,cz,{nocast:1});box(.22,.03,Dz,d,x,HV-.12,cz,{nocast:1});box(.03,.36,Dz,d,x,HV-.3,cz,{nocast:1});}
    [[.28,.17],[.62,.05],[.72,.035]].forEach(([k,r])=>{const q=mesh(new THREE.CylinderGeometry(r,r,W,16),r>.1?steelD:d,{nocast:1});q.rotation.z=Math.PI/2;q.position.set(cx,HV-.62-r,c.z0+Dz*k);});
    [.2,.5,.8].forEach(k=>box(W-1,.045,.045,dark,cx,H,c.z0+Dz*k,{nocast:1}));}
  const steelD=new THREE.MeshStandardMaterial({color:0x8b8984,roughness:.6,metalness:.35});

  // ---------- ceilings ----------
  // smooth vaults that catch the light at their crest, a flat soffit between them carrying the track
  function vault(c){const W=c.x1-c.x0,n=Math.round(W/1.95),p=W/n,P=[],Cc=[];
    const prof=[];const S=.42;prof.push([0,0,0]);prof.push([S,0,0]);
    for(let i=1;i<=6;i++){const k=i/6;prof.push([S+.3*k,.56*Math.sin(k*Math.PI/2),Math.pow(k,1.2)]);}
    for(let i=1;i<=14;i++){const k=i/14;prof.push([S+.3+(p-S-.3)*k,.56*Math.pow(Math.cos(k*Math.PI/2),1.25),Math.pow(1-k,1.6)*.96]);}
    const base=[.36,.335,.3],lit=[1.0,.965,.9],col=v=>base.map((b,i)=>b+(lit[i]-b)*v);
    for(let m=0;m<n;m++)for(let i=0;i+1<prof.length;i++){const a=prof[i],b=prof[i+1],x0=c.x0+m*p+a[0],x1=c.x0+m*p+b[0],y0=H+a[1],y1=H+b[1],ca=col(a[2]),cb=col(b[2]);
      const q=[[x0,y0,c.z0,ca],[x1,y1,c.z0,cb],[x1,y1,c.z1,cb],[x0,y0,c.z1,ca]];[0,1,2,0,2,3].forEach(k=>{P.push(q[k][0],q[k][1],q[k][2]);Cc.push(...q[k][3]);});}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));m.castShadow=true;scene.add(m);TOD.mats.push({m:m.material,dark:[.34,.27,.20]});
    for(let k=0;k<n;k++)box(.035,.012,(c.z1-c.z0)*.82,dark,c.x0+k*p+S/2,H-.004,(c.z0+c.z1)/2,{nocast:1});}
  // flat ceiling with broken black track slots, as in the photography galleries
  function slotCeiling(c){const m=K.uvPlane(c.x1-c.x0,c.z1-c.z0,new THREE.MeshStandardMaterial({color:0xf1efeb,roughness:1}),0,0);m.rotation.x=Math.PI/2;m.position.set((c.x0+c.x1)/2,H,(c.z0+c.z1)/2);m.receiveShadow=true;m.castShadow=true;scene.add(m);
    let k=0;for(let x=c.x0+1.3;x<c.x1-.8;x+=1.55,k++){let z=c.z0+.5+(k%2)*.7;while(z<c.z1-1.2){const l=Math.min(k%2?2.6:3.4,c.z1-.4-z);box(.03,.01,l,dark,x,H-.004,z+l/2,{nocast:1});z+=l+.55;}}}

  // ---------- the stairs: in a narrow slot between the façade and a thin wall, as on SFMOMA's plans ----------
  // One flight joins each pair of floors and they turn about: it leaves one floor by the middle window and reaches the next at the far end.
  // foot = where the lowest step stands, dir = which way it climbs (+1 east), rise = floor to floor
  const RISE=5,NS=30,RUN=.29,REST=1.1,FLEN=NS*RUN+REST;
  const E_={foot:27.3,dir:1},W_={foot:24.0,dir:-1},FLIGHT={2:E_,3:W_,4:E_,5:W_,6:E_};
  const lvl=cfg.level,up=FLIGHT[lvl],down=FLIGHT[lvl-1];
  const span=(f,e)=>{const a=f.foot,b=f.foot+f.dir*(FLEN+(e||0));return [Math.min(a,b),Math.max(a,b)];};
  const upS=up&&span(up,1.6),dnS=down&&span(down);
  const S=K.space(ctx,{frameMat:alu,cells});
  scene.traverse(o=>{if(o.isMesh&&o.material.color&&o.material.color.getHex()===0xb9b2a6){o.material.map=floor.map;o.material.color.setHex(0xffffff);}});

  // ---------- the façade: gently curved in plan, leaning out as it rises ----------
  const zf=x=>-4.0-1.55*Math.sin(Math.PI*Math.min(1,Math.max(0,x/L)));
  const lean=.09,fz=(x,y)=>zf(x)-lean*y;
  const bays=cfg.bays||[],gw=cfg.glassWall;const FT=7.6;
  {const xs=new Set();for(let x=0;x<=L;x+=.75)if(!bays.some(b=>Math.abs(Math.abs(x-b.x)-1.4)<.35))xs.add(x);xs.add(L);bays.forEach(b=>{xs.add(b.x-1.32);xs.add(b.x+1.32);});if(gw){xs.add(gw[0]);xs.add(gw[1]);}
    const X=[...xs].sort((a,b)=>a-b).filter((x,i,A)=>!i||x-A[i-1]>.001);const P=[],U=[],N=[];const ys=[0,.42,3.2,CH,FT];
    for(let i=0;i+1<X.length;i++)for(let j=0;j+1<ys.length;j++){const x0=X[i],x1=X[i+1],y0=ys[j],y1=ys[j+1],xm=(x0+x1)/2;
      if(j===1&&bays.some(b=>Math.abs(b.x-xm)<1.31))continue;if(gw&&j<3&&xm>gw[0]&&xm<gw[1])continue;
      const q=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];[0,1,2,0,2,3].forEach(k=>{let [x,y]=q[k];bays.forEach(b=>{const e=x-b.x;if(Math.abs(Math.abs(e)-1.32)<.002)x=b.x+Math.sign(e)*(y<.6?1.28:1.47);});P.push(x,y,fz(x,y));U.push(x/3,y/3);const s=(zf(x+.01)-zf(x-.01))/.02,n=new THREE.Vector3(-s,lean,1).normalize();N.push(n.x,n.y,n.z);});}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    const fm=wall.clone();fm.map=wall.map;fm.userData={keep:true};fm.side=THREE.DoubleSide;fm.shadowSide=THREE.DoubleSide;mesh(g,fm);
    // shadow gap at the foot
    for(let x=0;x<L;x+=.75){const x1=Math.min(L,x+.75);if(gw&&x1>gw[0]&&x<gw[1])continue;if(dnS&&x1>dnS[0]&&x<dnS[1])continue;const b=box(Math.hypot(x1-x,zf(x1)-zf(x))+.01,.03,.012,dark,(x+x1)/2,.016,(zf(x)+zf(x1))/2+.006,{nocast:1});b.rotation.y=-Math.atan2(zf(x1)-zf(x),x1-x);}}
  // west end wall, and the corridor ceiling, open above the flight that goes up
  const wm=Object.assign(wall.clone(),{userData:{tile:3},side:THREE.DoubleSide});
  quads([[[0,0,0],[0,0,-6],[0,CH,-6],[0,CH,0]]],wm);
  const ceilM=new THREE.MeshStandardMaterial({color:0xf1efeb,roughness:1,side:THREE.DoubleSide});
  const cq=(x0,x1,za,zb,y)=>quads([[[x0,y||CH,zb],[x1,y||CH,zb],[x1,y||CH,za],[x0,y||CH,za]]],ceilM);
  cq(0,L,WZ,0);if(upS){cq(0,upS[0],-6.6,WZ);cq(upS[1],L,-6.6,WZ);}else cq(0,L,-6.6,WZ);
  [-1.1,-2.0].forEach((z,k)=>{for(let x=1.2+k*2;x<L-2;x+=5.2)box(3.4,.01,.03,dark,x+1.7,CH-.004,z,{nocast:1});});

  // ---------- the flights ----------
  const treadM=maple();const stairMeshes={up:[],down:[]};
  const slab=(x0,x1,z0,z1,y,name)=>{const t=floor.userData.tile||1,P=[],U=[];[[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0]].forEach(([x,z])=>{P.push(x,y,z);U.push(x/t,-z/t);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();const m=mesh(g,floor,{nocast:1});if(name)m.name=name;return m;};
  // the floor of the corridor, with an opening over the flight that goes down
  if(dnS){let old=null;scene.traverse(o=>{if(o.name==='floor'&&Math.abs(o.position.z+3.3)<.2)old=o;});const fm0=old.material;old.parent.remove(old);
    [[0,L,WZ,0],[0,dnS[0],-6.6,WZ],[dnS[1],L,-6.6,WZ]].forEach(q=>{const m=slab(...q,0,'floor');m.material=fm0;});}
  const face=(x0,x1,y0,y1)=>{const q=[];const n=Math.ceil((x1-x0)/.75);for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;q.push([[a,y0,fz(a,y0)],[b,y0,fz(b,y0)],[b,y1,fz(b,y1)],[a,y1,fz(a,y1)]]);}return quads(q,wm);};
  function flight(f,y0,which){const d=f.dir,X=k=>f.foot+d*k,keep=m=>{stairMeshes[which].push(m);return m;};const sAt=i=>(i-1)*RUN+(i>NS/2?REST:0);
    const zb=-6.2,zm=(WZ+zb)/2-.05,W=WZ-.07-zb,rise=RISE/NS;
    for(let i=1;i<=NS;i++){const long=i===NS/2?RUN+REST:RUN,x=X(sAt(i)+long/2),y=y0+i*rise;
      const tr=keep(box(long+.03,.04,W,treadM,x,y-.02,zm)),ri=keep(box(.02,rise,W,treadM,X(sAt(i)+.01),y-rise/2-.02,zm));
      const p=tr.geometry.attributes.uv;for(let k=0;k<p.count;k++)p.setXY(k,p.getX(k)*long/2.4+i*.27,p.getY(k)*W/2.4);const q=ri.geometry.attributes.uv;for(let k=0;k<q.count;k++)q.setXY(k,q.getX(k)*W/2.4,q.getY(k)*.07+i*.31);}
    // a darker strip on the edge of every step, so the flight reads clearly from above
    const no=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.012,W-.02),new THREE.MeshStandardMaterial({color:0x5a4a3a,roughness:.7}),NS),m4=new THREE.Matrix4();
    for(let i=1;i<=NS;i++)no.setMatrixAt(i-1,m4.makeTranslation(X(sAt(i)+.012),y0+i*rise-.001,zm));no.frustumCulled=false;scene.add(no);
    // handrails on both sides, following the two runs and the landing between them
    const pts=[[-.05,0],[sAt(NS/2)+RUN,RISE/2],[sAt(NS/2)+RUN+REST-.29,RISE/2],[FLEN-.05,RISE]].map(([s,y])=>[X(s),y0+y+.95]);
    const rail=(z0)=>{for(let k=0;k<3;k++){const [a,b]=[pts[k],pts[k+1]],z=z0||0,za=z0?z:fz(a[0],a[1])+.12,zc=z0?z:fz(b[0],b[1])+.12;const A=V(a[0],a[1],za),B=V(b[0],b[1],zc),l=A.distanceTo(B);
        const h=mesh(new THREE.CylinderGeometry(.02,.02,l,10),steel);h.position.copy(A).add(B).multiplyScalar(.5);h.quaternion.setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize());}};
    rail(WZ-.07-.08);rail(0);}
  const wallT=.14;
  const thin=(x0,x1,y0,y1)=>{const b=box(x1-x0,y1-y0,wallT,wall,(x0+x1)/2,(y0+y1)/2,WZ);const uv=b.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*(k>=16?(x1-x0)/3:.05),uv.getY(k)*(y1-y0)/3);
    if(y1>0)box(x1-x0,.03,.012,dark,(x0+x1)/2,.016,WZ+wallT/2+.006,{nocast:1});return b;};
  // an oak lining at the way in, as the wood-lined passages have
  const portal=x=>{box(.09,CH,.3,oakV,x,CH/2,WZ);};
  if(up){flight(up,0,'up');const [a,b]=upS,far=up.dir>0?b:a,top=up.foot+up.dir*FLEN;
    thin(a,b,0,FT);portal(up.foot-up.dir*.045);
    slab(Math.min(top,far),Math.max(top,far),-6.4,WZ,RISE);
    quads([[[far,RISE-.2,WZ],[far,RISE-.2,-6.8],[far,FT,-6.8],[far,FT,WZ]],[[up.foot,CH,WZ],[up.foot,CH,-6.8],[up.foot,FT,-6.8],[up.foot,FT,WZ]]],wm);
    const lid=new THREE.Mesh(new THREE.PlaneGeometry(b-a,4),new THREE.MeshBasicMaterial({color:0x8f8c86,side:THREE.DoubleSide}));lid.rotation.x=Math.PI/2;lid.position.set((a+b)/2,FT-.01,WZ-2);lid.castShadow=true;scene.add(lid);TOD.mats.push({m:lid.material,dark:[.45,.38,.3]});
    // the oak-clad underside of the next flight, crossing overhead
    const ox=up.foot+up.dir*6.4;box(1.7,1.0,3.2,oakM,ox,FT-.35,WZ-1.65);
    const l=new THREE.PointLight(0xfff4e6,1.3,9,2);l.position.set(up.foot+up.dir*5.5,5.9,WZ-1);scene.add(l);TOD.day.push({l,k:'lamp'});}
  if(down){flight(down,-RISE,'down');const [a,b]=dnS,ft=down.foot,o=-down.dir,end=ft+o*3.4,lo=Math.min(end,ft),hi=Math.max(end,ft);
    if(up){thin(a,b,-RISE,CH);portal(down.foot+down.dir*(FLEN+.045));}
    else{ // the top floor has only this flight, so its stairwell is open to the corridor behind glass
      thin(a,b,-RISE,0);const g=new THREE.Mesh(new THREE.BoxGeometry(b-a,1.05,.02),new THREE.MeshBasicMaterial({color:0xdfe8e6,transparent:true,opacity:.16,depthWrite:false}));g.userData.glass=true;g.position.set((a+b)/2,.56,WZ);scene.add(g);
      box(b-a,.04,.05,steel,(a+b)/2,1.1,WZ);box(b-a,.06,.16,oakV,(a+b)/2,.03,WZ,{nocast:1});for(let k=0;k<=6;k++)box(.03,1.06,.03,steel,a+.02+(b-a-.04)*k/6,.56,WZ,{nocast:1});}
    face(Math.min(a,lo),Math.max(b,hi),-RISE-.05,0);
    slab(Math.min(lo,a),Math.max(hi,b),-6.8,0,-RISE);
    // the end of the slot on this floor, and the corridor of the floor below beyond the last step
    // the closed end is a glass balustrade, so the stairs can be seen from the middle of the corridor
    {const zf0=zf(ft)+.05,w=WZ-zf0,zm=(WZ+zf0)/2,g=new THREE.Mesh(new THREE.BoxGeometry(.02,1.05,w),new THREE.MeshBasicMaterial({color:0xdfe8e6,transparent:true,opacity:.16,depthWrite:false}));g.userData.glass=true;g.position.set(ft,.56,zm);scene.add(g);
      box(.05,.04,w,steel,ft,1.1,zm);box(.05,.06,w,steel,ft,.03,zm);}
    quads([[[end,-RISE,0],[end,-RISE,-6.8],[end,-.3,-6.8],[end,-.3,0]],[[lo,-RISE,-.02],[hi,-RISE,-.02],[hi,-.3,-.02],[lo,-.3,-.02]],[[ft,-RISE,0],[ft,-RISE,WZ],[ft,-.3,WZ],[ft,-.3,0]]],wm);
    cq(lo,hi,-6.8,0,-.3);
    box(.12,.3,3.4,wall,ft,-.15,WZ-1.7);
    const l=new THREE.PointLight(0xfff4e6,1.3,9,2);l.position.set(ft+o*.6,-1.3,WZ-.6);scene.add(l);TOD.day.push({l,k:'lamp'});}

  // ---------- oak window bays ----------
  bays.forEach(b=>{const s=(zf(b.x+.3)-zf(b.x-.3))/.6,G=new THREE.Group();G.position.set(b.x,0,zf(b.x));G.rotation.y=-Math.atan(s);G.updateMatrixWorld(true);
    const lz=y=>-lean*y,p=.2;
    const Rm=[[-1.22,.44],[1.22,.44],[1.42,3.16],[-1.42,3.16]].map(([x,y])=>[x,y,p+(y<1?.1:lz(y))]);          // room side, wider at the top
    const Gl=[[-1.08,.5],[1.08,.5],[1.16,2.96],[-1.16,2.96]].map(([x,y])=>[x,y,-1.0+lz(y)]);                    // glass side
    const O=[[-1.31,.36],[1.31,.36],[1.51,3.25],[-1.51,3.25]].map(([x,y],i)=>[x,y,Rm[i][2]]),W=O.map(q=>[q[0],q[1],lz(q[1])-.02]);
    const ring=(A,B,m,fl)=>[0,1,2,3].map(i=>{const j=(i+1)%4;return [A[i],A[j],B[j],B[i],fl&&i%2];});
    const add=(l,m)=>{const q=quads(l,m);scene.remove(q);G.add(q);return q;};
    const inner=ring(Rm,Gl);add([inner[0],inner[2]],oakM);add([inner[1],inner[3]],oakM);add(ring(Rm,O),oakM);add(ring(O,W),oakM);
    const bar=(x,y,w,h)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,.07),alu);q.position.set(x,y,-1.0+lz(y));q.rotation.x=-Math.atan(lean);q.castShadow=true;G.add(q);};
    bar(0,.53,2.2,.06);bar(0,2.93,2.34,.06);bar(-1.09,1.73,.07,2.5);bar(1.09,1.73,.07,2.5);bar(-.42,1.73,.05,2.5);
    const inv=new THREE.Matrix4().copy(G.matrixWorld).invert();const pm=cityView(THREE,b.view,b)(inv);
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.7),pm);pane.position.set(0,1.73,-1.09+lz(1.7));pane.rotation.x=-Math.atan(lean);G.add(pane);
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.45),new THREE.MeshBasicMaterial({transparent:true,opacity:.05}));gl.userData.glass=true;gl.position.set(0,1.73,-1.02+lz(1.7));G.add(gl);
    scene.add(G);
    // daylight on the oak and on the floor in front
    const sp=new THREE.PointLight(0xeaf1f8,1.5,5.5,2);sp.position.set(b.x,1.9,zf(b.x)-.25);scene.add(sp);TOD.day.push({l:sp,k:'window'});
    K._windows.push({f:{o:[0,0,zf(b.x)+.25],u:[1,0,0],n:[0,0,1]},o:{at:b.x,w:2.5,y0:.1,y1:3.1},c:null});});

  // ---------- level 3: the sculpture terrace and the living wall behind a wall of glass ----------
  if(gw){const [g0,g1]=gw,zc=x=>zf(x),n=5,gt=3.75;
    for(let k=0;k<=n;k++){const x=g0+(g1-g0)*k/n;box(.05,gt,.09,alu,x,gt/2,zc(x));if(k<n){const x1=g0+(g1-g0)*(k+1)/n,xm=(x+x1)/2,l=Math.hypot(x1-x,zc(x1)-zc(x)),r=-Math.atan2(zc(x1)-zc(x),x1-x);
        [[.04,.02],[.05,gt]].forEach(([h,y])=>{const b=box(l,h,.09,alu,xm,y,(zc(x)+zc(x1))/2);b.rotation.y=r;});
        const gl=new THREE.Mesh(new THREE.PlaneGeometry(l,gt),new THREE.MeshBasicMaterial({transparent:true,opacity:.05}));gl.userData.glass=true;gl.position.set(xm,gt/2,(zc(x)+zc(x1))/2);gl.rotation.y=r;scene.add(gl);
        const hd=box(l+.02,CH-gt+.02,.14,wall,xm,(CH+gt)/2,(zc(x)+zc(x1))/2-.02);hd.rotation.y=r;}}
    const xm=(g0+g1)/2,zw=-11.6;
    // the white rippled panels of the façade carry on past the end of the glass
    {const m=new THREE.Mesh(new THREE.PlaneGeometry(14,9),new THREE.MeshBasicMaterial({color:0x9a9893,side:THREE.DoubleSide}));m.position.set(-7,4.5,-4.05);m.rotation.y=Math.PI;scene.add(m);const m2=m.clone();m2.position.set(L+7,4.5,-4.05);scene.add(m2);TOD.mats.push({m:m.material,k:'out',dark:[.10,.10,.12]});}
    const pave=new THREE.MeshBasicMaterial({map:K.ctex(K.canvas(1024,512,(g,w,h)=>{g.fillStyle='#8b8a86';g.fillRect(0,0,w,h);K.blots(g,w,h,60,['#96958f','#7f7e7a'],30,120,.2);g.strokeStyle='rgba(50,50,48,.55)';g.lineWidth=2;for(let x=0;x<w;x+=w/4){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<h;y+=h/2){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}K.noise(g,w,h,16);})),color:new THREE.Color(.5,.5,.49)});pave.map.repeat.set(9,3);
    const pg=new THREE.Mesh(new THREE.PlaneGeometry(44,8),pave);pg.rotation.x=-Math.PI/2;pg.position.set(xm,.004,zw+3.4);
    // only outside the glass: clip the terrace to the façade line
    {const P=[],U=[];for(let i=0;i<80;i++){const x0=xm-44+i*1.1,x1=x0+1.1;const a=[x0,.004,zf(x0)-.05],b=[x1,.004,zf(x1)-.05],c=[x1,.004,zw],d=[x0,.004,zw];[a,b,c,a,c,d].forEach(p=>{P.push(...p);U.push(p[0]/4.8,p[2]/2.4);});}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));pave.side=THREE.DoubleSide;scene.add(new THREE.Mesh(g,pave));TOD.mats.push({m:pave,k:'out',dark:[.16,.13,.10]});}
    const lt=new THREE.TextureLoader().load('img/pano/sf-living-wall-long.jpg');lt.encoding=THREE.sRGBEncoding;lt.anisotropy=8;lt.wrapS=lt.wrapT=THREE.MirroredRepeatWrapping;lt.repeat.set(2.2,1);lt.offset.set(.2,0);
    const lw=new THREE.Mesh(new THREE.PlaneGeometry(92,8.2),new THREE.MeshBasicMaterial({map:lt,toneMapped:false,color:new THREE.Color(.78,.86,.8)}));lw.position.set(xm,.55+4.1,zw);scene.add(lw);TOD.mats.push({m:lw.material,k:'out',dark:[.42,.36,.24]});
    const kb=new THREE.Mesh(new THREE.BoxGeometry(92,.55,.4),new THREE.MeshBasicMaterial({color:new THREE.Color(0x6d6c69).convertSRGBToLinear()}));kb.position.set(xm,.27,zw+.15);scene.add(kb);TOD.mats.push({m:kb.material,k:'out',dark:[.18,.15,.11]});
    // daylight falling down the wall from the open sky above
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(92,8.2),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:K.ctex(K.canvas(8,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'rgba(8,14,8,0)');r.addColorStop(1,'rgba(8,14,8,.5)');g.fillStyle=r;g.fillRect(0,0,w,h);}))}));sh.position.set(xm,4.65,zw+.03);scene.add(sh);TOD.mats.push({m:sh.material,k:'shade'});
    // after dark it is lit from lamps along its foot instead, fading into the night above
    {const m=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:K.ctex(K.canvas(8,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'rgba(5,7,10,1)');r.addColorStop(.45,'rgba(5,7,8,.86)');r.addColorStop(.8,'rgba(5,7,6,.35)');r.addColorStop(1,'rgba(5,7,6,0)');g.fillStyle=r;g.fillRect(0,0,w,h);}))}),q=new THREE.Mesh(sh.geometry,m);q.position.set(xm,4.65,zw+.04);scene.add(q);TOD.mats.push({m,k:'shade',night:true});}
    {const bt=new THREE.MeshBasicMaterial({color:new THREE.Color(0x5a5a58).convertSRGBToLinear()}),bl=new THREE.MeshBasicMaterial({color:new THREE.Color(0x4a4a48).convertSRGBToLinear()});[bt,bl].forEach(m=>TOD.mats.push({m,k:'out',dark:[.17,.14,.10]}));
    [g0+3.2,g1-3.2].forEach(x=>{box(2.6,.09,.5,bt,x,.45,zw+1.9);[-1,1].forEach(k=>box(.08,.42,.46,bl,x+k*1.15,.21,zw+1.9));});}
    {const x=(g0+g1)/2;const sp=new THREE.PointLight(0xeef5ea,.8,11,2);sp.position.set(x,2.6,zf(x)-.3);scene.add(sp);TOD.day.push({l:sp,k:'window'});}
    K._windows.push({f:{o:[0,0,zf(xm)+.2],u:[1,0,0],n:[0,0,1]},o:{at:xm,w:(g1-g0),y0:0,y1:4},c:null});}

  // ---------- light: the same recipe as the other rooms (soft fill, a low sun through the windows; the spots come from rooms.js) ----------
  {const l=new THREE.HemisphereLight(0xfffdf8,0xb9a48c,1.12);scene.add(l);TOD.day.push({l,k:'fill'});}
  const roof=new THREE.Mesh(new THREE.BoxGeometry(70,.2,34),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));roof.position.set(18,FT+2.2,6);roof.castShadow=true;scene.add(roof);
  // light stops: nothing shines in past the ends of the building
  [[L+.62,-3],[-.9,2]].forEach(([x],i)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(.3,12,i?20:26),roof.material);q.position.set(x,6,i?10:6.6);q.castShadow=true;scene.add(q);});
  if(cfg.sun!==false)TOD.day.push({k:'sun',l:K.sun(ctx,Object.assign({from:[34,17,-38],to:[19,0,0],intensity:.95,size:34,map:4096,radius:5,far:140,color:0xfdf3e4},cfg.sun||{}))});

  ['up','down'].forEach(k=>stairMeshes[k].forEach(q=>{q.userData.act=()=>takeStair(k);}));

  // ---------- hang ----------
  const one=id=>({cells:{[id]:S.cells[id]},hang:S.hang});
  const F=window.FLOORS,tag=k=>F.series[k].works.map(w=>Object.assign({s:k},w));
  const used={};
  // the next print of a series, in site order
  const kept={};Object.values(cfg.rooms).forEach(r=>(r.slots||[]).forEach(q=>{if(q[4]!=null)(kept[r.s]=kept[r.s]||[]).push(q[4]);}));
  const take=(k,n)=>{if(n!=null)return tag(k)[n];let i=used[k]||0;while((kept[k]||[]).includes(i))i++;used[k]=i+1;return tag(k)[i];};
  Object.entries(cfg.rooms).forEach(([id,r])=>{const c=S.cells[id];
    if(r.grid){const fw=(16+2*1.4+1.2)*IN,fh=(12+2*1.4+1.2)*IN,G=4*IN,cz=(c.z0+c.z1)/2,cy=1.6;
      F.series[r.s].grid.forEach((w,i)=>{const q=Math.floor(i/3),k=i%3;S.hang(id,'W',cz-(k-1)*(fw+G),cy+(1-q)*(fh+G),Object.assign({s:r.s},w,{size:{w:16,h:12,mat:1.4,mould:.6}}),{noHead:q>0});});return;}
    r.slots.forEach(([sd,at,y,L,n])=>{const w=take(r.s,n);if(w)S.hang(id,sd,at,y||1.62,w.size?(L&&!w.asIs?Object.assign({},w,{size:{w:L,h:L*w.size.h/w.size.w,mat:5,mould:1.25}}):w):sized(w,L||60),id==='H'?{noHead:true}:{});});});
  // the corridor: along the gallery wall and on the thin wall of the stairs
  (cfg.corridor||[]).forEach(([sd,x,k])=>{if(sd==='T'&&![upS,up&&dnS].some(q=>q&&x>q[0]+1&&x<q[1]-1))return;const w=take(k);if(!w)return;const z=sized(w,48);
    if(sd==='S')S.hang('CG','S',x,1.62,z);
    else ctx.addWork(Object.assign({title:z.t,file:z.f,meta:z.m,a:z.a,series:z.s,pos:V(x,1.62,WZ+wallT/2+.002),normal:V(0,0,1)},z.size));});
  let STM=null,stCell=null;Object.entries(cfg.rooms).forEach(([id,r])=>{const w=F.series[r.s].statement;if(w&&r.grid&&!STM){stCell=id;STM=wallText(ctx,S,id,'W',7.0,1.5,w,{w:1.5});
    // its own lamp in the evening, so the words stay easy to read
    const lm=new THREE.MeshBasicMaterial({color:0xffe2ba,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,map:new THREE.CanvasTexture(K.canvas(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,60,0,64,60,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.6,'rgba(255,255,255,.62)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);}))}),lp=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.3),lm);
    lp.position.set(S.cells[id].x0+.004,1.55,7.0);lp.rotation.y=Math.PI/2;lp.raycast=()=>{};lp.userData.tod=true;scene.add(lp);TOD.mats.push({m:lm,k:'words'});}});
  // the name of each room over its door, small black letters on the wall
  const sign=(txt,x,y,z,ry)=>{const c=K.canvas(1024,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#1b1a19';g.font='400 58px Jost,"Helvetica Neue",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2);});
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6*96/1024),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
    p.position.set(x,y,z);p.rotation.y=ry;p.renderOrder=1;scene.add(p);};
  const nm=id=>cfg.rooms[id]?F.series[cfg.rooms[id].s].title:'',Y0=3.42,e=.012;
  // where the stairs go, lettered on their walls at both ends
  const way=()=>{const z=WZ+wallT/2+.004;if(up)sign('Up to Level '+(lvl+1),up.foot+up.dir*.95,1.62,z,0);
    if(down&&up){const h=down.foot+down.dir*FLEN,w='Down to Level '+(lvl-1);sign(w,h-down.dir*.95,1.62,z,0);sign(down.dir>0?w+' →':'← '+w,down.foot+down.dir*.95,1.62,z,0);}};
  const signs=()=>{way();sign('Level '+lvl,.012,2.0,-1.9,Math.PI/2);const T=K.wallDepth||0;[['A',5.2],['C',16],['F',26.6],['G',37.1]].forEach(([id,x])=>sign(nm(id),x,Y0,-e,Math.PI));
    [['A','B',5.2],['C','D',16],['G','E',37.1]].forEach(([a,b,x])=>{if(nm(a)!==nm(b)||1){sign(nm(b),x,Y0,zA1-e,Math.PI);sign(nm(a),x,Y0,zB0+e,0);}});
    if(cfg.atrium){sign(nm('H'),7,Y0,zB1-e,Math.PI);sign(nm('B'),7,Y0,17.6+e,0);}
    [['B','D',14],['D','E',28.6]].forEach(([a,b,x])=>{sign(nm(b),x-e,Y0,13,-Math.PI/2);sign(nm(a),x+t+e,Y0,13,Math.PI/2);});};
  document.fonts&&document.fonts.load?document.fonts.load('400 58px Jost').then(signs,signs):signs();
  const bm=new THREE.MeshStandardMaterial({color:0xb0926c,roughness:.55});
  (cfg.benches||[]).forEach(([x,z,r,l])=>ctx.bench(x,z,r||0,bm,l||2.2));

  const areas=S.areas(.7);areas[0]={x0:.6,x1:L-.7,z0:WZ+.6,z1:-.7};
  // past the ends of the thin walls you can step up to the windows and the stairs
  {const solid=[upS,dnS].filter(Boolean).sort((p,q)=>p[0]-q[0]);let a=.6;solid.concat([[L-.1,L]]).forEach(([p,q])=>{if(p-.6>a)areas.push({x0:a,x1:p-.6,z0:-3.75,z1:-.7});a=q+.6;});
    if(up)areas.push(up.dir>0?{x0:up.foot-1.6,x1:up.foot-.15,z0:-4.4,z1:-3.3}:{x0:up.foot+.15,x1:up.foot+1.6,z0:-4.4,z1:-3.3});
    if(down){const h=down.foot+down.dir*FLEN;areas.push(down.dir>0?{x0:h+.15,x1:h+1.6,z0:-4.1,z1:-3.3}:{x0:h-1.6,x1:h-.15,z0:-4.1,z1:-3.3});}}
  // where you stand when you come into each room
  const STAND={A:[[9.3,1.6,7.4],[1.5,1.85,1.8]],B:[[12.6,1.6,10.2],[2,1.85,16.6]],C:[[19.9,1.6,7.4],[12,1.9,1.6]],D:[[27.4,1.6,10.4],[19.2,1.95,17]],E:[[30.2,1.6,10],[42,1.9,15.6]],F:[[30.6,1.6,1.8],[23.4,1.85,8.4]],H:[[12.6,1.6,19.2],[3,2.3,29]],G:[[40.9,1.6,7.4],[33.4,1.9,1.6]]};
  Object.entries(cfg.rooms).forEach(([id,r])=>{if(r.grid)STAND[id]=[[4.7,1.6,5.7],[0,1.72,4.35]];});
  const HALL=[[27.6,1.6,-1.5],[9,1.75,-2.5]];
  // where each stair starts on this floor, and where you come out of it
  const ZS=x=>(WZ+zf(x))/2-.02,at0=(f,k)=>f.foot+f.dir*k;
  const FOOT={up:up&&[[at0(up,-1.3),1.6,ZS(up.foot)],[at0(up,6),3.2,ZS(at0(up,6))]],down:down&&[[at0(down,FLEN+1.0),1.6,ZS(at0(down,FLEN))],[at0(down,FLEN-6),-1.4,ZS(at0(down,4))]]};
  const OUT={up:down&&[[at0(down,FLEN+1.1),1.6,-2.5],[at0(down,FLEN+1.1)+(down.dir>0?-1:1)*14,1.6,-1.9]],down:up&&[[at0(up,-1.4),1.6,-2.5],[at0(up,-1.4)-up.dir*14,1.6,-2.2]]};
  const q=new URLSearchParams(location.search),at=q.get('at'),from=cfg.start;
  const first=Object.keys(cfg.rooms).find(id=>cfg.rooms[id].s===from)||'A';
  const st=at==='up'&&OUT.up?OUT.up:at==='down'&&OUT.down?OUT.down:at==='hall'?HALL:STAND[cfg.rooms[at]?at:first];
  const inHall=['up','down','hall'].includes(at);

  // ---------- finding your way: the list of rooms, the stair, the name of the room you are in ----------
  let ui=null,here=null,going=false;
  const levels=Object.keys(F.levels).map(Number),lv=cfg.level;
  function leave(url,down){const v=document.querySelector('.rm-loading');v.querySelector('p').textContent=down?'Walking down':'Walking up';v.classList.remove('done');v.style.transition='opacity .45s';setTimeout(()=>{location.href=stay(url);},480);}
  const pageOf=(l)=>Object.values(F.levels[l].rooms)[0].s+'.html';
  function fade(fn){const v=document.querySelector('.rm-loading');v.style.transition='opacity .35s';v.querySelector('p').textContent='';v.classList.remove('done');setTimeout(()=>{fn();setTimeout(()=>v.classList.add('done'),120);},380);}
  // walk to the stair, climb it (or go down), and carry on into the next floor
  function takeStair(k){if(going||!FOOT[k])return;going=true;ui.hint.classList.add('gone');R.unfocus();const f=k==='up'?up:down,l=lv+(k==='up'?1:-1),url=pageOf(l)+'?at='+k,s0=FOOT[k];
    const calm=R.motion.off,p=R.info().pos,near=Math.hypot(p.x-s0[0][0],p.z-s0[0][2])<18;
    const y0=k==='up'?0:-RISE,mid=(NS/2)*RUN,pt=(q,y)=>V(at0(f,q),y0+y+1.6,ZS(at0(f,q)));
    const run=[pt(0,0),pt(mid,RISE/2),pt(mid+REST,RISE/2),pt(FLEN,RISE)];if(k==='down')run.reverse();
    const climb=()=>R.travel([V(...s0[0]),...run],calm?0:4.2,3.1,()=>leave(url,k==='down'));
    if(calm){leave(url,k==='down');return;}
    if(near)R.go(V(...s0[0]),V(...s0[1]),climb);else fade(()=>{R.jump(s0[0],s0[1]);setTimeout(climb,700);});}
  const V3=a=>V(...a);
  function visit(id){const s=id==='hall'?HALL:STAND[id];R.go(V3(s[0]),V3(s[1]));}
  // left and right on the caption follow the wall: to the neighbouring print, round the corner, and on around the room
  function neighbours(){const W=R.works,by={};W.forEach((w,i)=>{const x=w.center.x+w.normal.x*.5,z=w.center.z+w.normal.z*.5,c=cells.find(c=>x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1);if(!c)return;
      const n=w.normal,side=n.z>.5?0:n.x<-.5?1:n.z<-.5?2:3,p=w.center;(by[c.id]=by[c.id]||[]).push({i,side,row:-Math.round(p.y*5),along:[p.x,p.z,-p.x,-p.z][side]});});
    Object.values(by).forEach(l=>{l.sort((a,b)=>a.side-b.side||a.row-b.row||a.along-b.along);l.forEach((o,k)=>{const q=l[(k+1)%l.length],far=l.length<2||W[o.i].center.distanceTo(W[q.i].center)>14;W[o.i].right=far?-1:q.i;W[q.i].left=far?-1:o.i;});});}
  function ready(o){ui=o;neighbours();
    const css=document.createElement('style');css.textContent=`
.mu-dir{position:fixed;inset:0;display:grid;justify-items:end;align-items:start;background:rgba(20,17,14,.35);z-index:5}
.mu-sheet{box-sizing:border-box;width:min(680px,100%);max-height:100%;overflow:auto;background:rgba(29,26,23,.94);border-left:1px solid var(--line);border-bottom:1px solid var(--line);border-bottom-left-radius:14px;padding:calc(env(safe-area-inset-top,0px) + 18px) max(20px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 24px) 24px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.mu-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 14px}
.mu-head h2{margin:0;font-weight:400;font-size:19px;letter-spacing:.02em}
.mu-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 24px}
.mu-cols h3{margin:0 0 8px;padding:0 0 8px;border-bottom:1px solid var(--line);font-weight:500;font-size:12px;letter-spacing:.16em;text-transform:uppercase}
.mu-cols ul{list-style:none;margin:0;padding:0}
.mu-cols a{display:block;padding:7px 0;color:var(--ink);text-decoration:none;font-weight:300;font-size:15px;line-height:1.3}
.mu-cols a:hover{color:#fff;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.mu-cols a:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:4px}
.mu-cols a[aria-current]{color:var(--focus)}
.mu-stair{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;gap:8px;z-index:4;white-space:nowrap}
@media (max-width:640px){.mu-cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 18px}.mu-cols a{padding:9px 0}.mu-sheet{border-radius:0;border-left:0}}`;document.head.appendChild(css);
    const mk=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
    const dir=mk('div','mu-dir');dir.hidden=true;dir.setAttribute('role','dialog');dir.setAttribute('aria-label','Rooms in the museum');
    const cols=levels.map(l=>{const seen=new Set();const li=[`<li><a href="${stay(pageOf(l)+'?at=hall')}" data-l="${l}" data-r="hall">${l===3?'Corridor, living wall':'Corridor, city windows'}</a></li>`];
      Object.entries(F.levels[l].rooms).forEach(([id,r])=>{if(seen.has(r.s))return;seen.add(r.s);li.push(`<li><a href="${stay(r.s+'.html')}" data-l="${l}" data-r="${id}">${F.series[r.s].title}</a></li>`);});return `<section><h3>Level ${l}</h3><ul>${li.join('')}</ul></section>`;}).join('');
    dir.innerHTML=`<div class="mu-sheet"><div class="mu-head"><h2>Rooms</h2><button type="button">Close</button></div><div class="mu-cols">${cols}</div></div>`;o.root.appendChild(dir);
    const btn=mk('button',null,'Rooms');btn.type='button';btn.setAttribute('aria-expanded','false');
    const open=v=>{dir.hidden=!v;btn.setAttribute('aria-expanded',v);if(v){dir.querySelectorAll('a').forEach(a=>{const on=+a.dataset.l===lv&&(a.dataset.r===here||(cfg.rooms[here]&&cfg.rooms[a.dataset.r]&&cfg.rooms[here].s===cfg.rooms[a.dataset.r].s));on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');});dir.querySelector('button').focus();}else btn.focus();};
    btn.onclick=()=>open(true);dir.querySelector('button').onclick=()=>open(false);dir.addEventListener('click',ev=>{if(ev.target===dir)open(false);const a=ev.target.closest('a');if(a&&+a.dataset.l===lv&&!ev.metaKey&&!ev.ctrlKey){ev.preventDefault();open(false);visit(a.dataset.r);}});
    addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!dir.hidden)open(false);});
    const sm=mk('div','mu-stair');sm.hidden=true;o.root.appendChild(sm);ui.sm={};
    [['up','Up',1,'Up to level '],['down','Down',-1,'Down to level ']].forEach(([k,short,d,t])=>{if(!FOOT[k])return;const l=lv+d;
      const b=mk('button',null,t+l);b.type='button';b.hidden=true;b.onclick=()=>takeStair(k);sm.appendChild(b);ui.sm[k]=b;ui.box=sm;
      const c=mk('button',null,short);c.type='button';c.setAttribute('aria-label',t+l);c.onclick=()=>takeStair(k);(ui.nav=ui.nav||[]).push(c);});
    if(STM){const b=ui.st=mk('button',null,'Statement');b.type='button';b.hidden=true;b.onclick=()=>{R.go(V(2.6,1.6,7.0),V(0,1.5,7.0));STM.open();};o.views.appendChild(b);}
    o.views.appendChild(btn);(ui.nav||[]).forEach(b=>o.views.appendChild(b));
    if(R.motion.asksLess){const b=mk('button',null,''),t=()=>{b.textContent=R.motion.off?'Motion on':'Motion off';};b.type='button';t();b.onclick=()=>{R.motion.off=!R.motion.off;t();};o.views.appendChild(b);}}
  const h1=()=>document.querySelector('.rm-mark h1'),sub=()=>document.querySelector('.rm-mark p');
  let tk=0;
  function tick(dt,cam){tk+=dt;if(tk<.2&&here!==null)return;tk=0;const x=cam.position.x,z=cam.position.z;
    // standing by a stair, its floor is offered below
    if(ui&&ui.box){const f=R.info().focused>=0;let any=false;['up','down'].forEach(k=>{const b=ui.sm[k];if(!b)return;const q=FOOT[k][0];b.hidden=f||going||z>0||Math.hypot(x-q[0],z-q[2])>3;any=any||!b.hidden;});ui.box.hidden=!any;if(any)ui.hint.classList.add('gone');}
    let id='hall';if(z>.3)for(const k in cfg.rooms){const c=S.cells[k];if(x>c.x0-.3&&x<c.x1+.3&&z>c.z0-.3&&z<c.z1+.3){id=k;break;}}
    // prints that walls hide for certain are not drawn: this keeps the long corridor quick
    const back={B:5.2,D:16,E:37.1,H:5.2};(R.works||[]).forEach(w=>{if(!w.cell){const c=w.center;w.cell=c.z<.3?'hall':Object.keys(S.cells).find(k=>k!=='CG'&&c.x>S.cells[k].x0-.1&&c.x<S.cells[k].x1+.1&&c.z>S.cells[k].z0-.1&&c.z<S.cells[k].z1+.1)||'hall';}
      const k=w.cell;w.g.visible=k===id||(id==='hall'?!back[k]||Math.abs(x-back[k])<4:k!=='hall'&&(!!back[id]||!!back[k]));});
    if(id===here)return;here=id;const r=cfg.rooms[id];
    h1().textContent=r?F.series[r.s].title:'Level '+lv;sub().textContent=r?(F.series[r.s].sub||'Volodymyr Demkiv')+' · Level '+lv:'Volodymyr Demkiv';if(ui&&ui.st)ui.st.hidden=!(r&&r.s===cfg.rooms[stCell].s);
    // the address follows the room you are in, so a shared link opens there
    try{const u=r?r.s+'.html'+(Object.keys(cfg.rooms).find(k=>cfg.rooms[k].s===r.s)===id?'':'?at='+id):pageOf(lv)+'?at=hall';if(/^https?:/.test(location.protocol))history.replaceState(null,'',stay(u)+location.hash);}catch(e){}}
  return {areas,eye:1.6,envAt:V(16,1.6,-2),startSeries:inHall?null:from,start:{pos:V3(st[0]),look:V3(st[1])},views:[],ready,tick};
}
R.space=function(o){const L=window.FLOORS.levels[o.level],cfg=Object.assign({},L,{level:o.level,start:o.start});
  R.run({city:'sfmoma',title:o.title,subtitle:'Volodymyr Demkiv · Level '+o.level,meta:o.meta,back:'./',backLabel:'Entrance',lazy:true,stillShadows:true,shadows:true,far:400,logDepth:true,
    label:o.label||`A museum gallery showing ${o.title}`,bg:'#1d1c1b',exposure:.9,poolStrength:.22,frameStyle:'black',build:ctx=>floorplan(ctx,cfg)});if(R.scene)TOD.start(window.THREE,R.scene);R.time=TOD;};
R.sized=sized;
})();

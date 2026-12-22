/* Light: every floor is lit ahead of time. A path tracer (tools/bake.cpp) follows the daylight, the ceilings and each picture light as they
   bounce between walls, floor and ceiling, and writes pictures per floor: img/light/l<level>-y (how strong: red windows and sky, green ceilings, blue picture lights) and -w, -c, -p (their colours).
   Here those pictures are laid back over the building and mixed by the hour. No lamp is calculated while you walk, so it is quick to draw.
   LIGHT.lay() places every surface in the picture and must give the same answer in the browser and in the bake: run tools/bake.sh after any change
   to the building or the hang. */
(function(){
const K=window.KIT,R=window.ROOMS,L=window.LIGHT={},W=2048,RANGE=2.4;
const DEN={floor:20,wall:16,ceil:7,art:12};
L.RANGE=RANGE;
const isRecv=o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||m.transparent||m.isShaderMaterial||m.colorWrite===false||o.userData.out)return false;if(o.userData.art)return false;return m.isMeshStandardMaterial||!!o.userData.le||!!o.userData.recv;};
/* ---------- where every surface lies in the picture ---------- */
L.lay=function(THREE,scene){scene.updateMatrixWorld(true);
  const meshes=[];scene.traverse(o=>{if(isRecv(o))meshes.push(o);});
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),n=new THREE.Vector3(),e=new THREE.Vector3(),U=new THREE.Vector3(),V=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const charts=[],out=[];
  meshes.forEach((o,mi)=>{let g=o.geometry;const p=g.attributes.position,ix=g.index,nt=(ix?ix.count:p.count)/3,P=new Float32Array(nt*9),T=new Float32Array(nt*6);
    const M=o.matrixWorld;for(let i=0;i<nt*3;i++){A.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);P[i*3]=A.x;P[i*3+1]=A.y;P[i*3+2]=A.z;}
    const box=new THREE.Box3().setFromArray(P),size=box.getSize(new THREE.Vector3()),rec={o,P,T,nt,charts:[]};out.push(rec);
    if(o.isInstancedMesh||Math.max(size.x,size.y,size.z)<.34){ // small things take the light of the spot where they hang
      const c=box.getCenter(new THREE.Vector3());if(o.isInstancedMesh){const m4=new THREE.Matrix4();c.set(0,0,0);for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);c.add(A.setFromMatrixPosition(m4));}c.divideScalar(o.count);}
      const ch={probe:1,o:[c.x,c.y,c.z],n:[0,1,0],u:[1,0,0],v:[0,0,1],w:2,h:2,mi,r:size.length()/2+.01,tris:[]};charts.push(ch);rec.charts.push(ch);rec.probe=ch;return;}
    const ds=o.material.side===THREE.DoubleSide,map=new Map();
    for(let t=0;t<nt;t++){A.fromArray(P,t*9);B.fromArray(P,t*9+3);C.fromArray(P,t*9+6);n.subVectors(B,A).cross(e.subVectors(C,A));const l=n.length();if(l<1e-10){(rec.nil=rec.nil||[]).push(t);continue;}n.divideScalar(l);
      const k=Math.round(n.x*60)+','+Math.round(n.y*60)+','+Math.round(n.z*60)+','+Math.round(n.dot(A)*250);let c=map.get(k);
      if(!c){map.set(k,c={mi,tris:[],n:[n.x,n.y,n.z],ds:ds?1:0,o:[A.x,A.y,A.z]});if(Math.abs(n.y)>.7)U.set(1,0,0);else U.crossVectors(up,n).normalize();U.addScaledVector(n,-U.dot(n)).normalize();V.crossVectors(n,U);c.u=[U.x,U.y,U.z];c.v=[V.x,V.y,V.z];c.b=[1e9,1e9,-1e9,-1e9];}
      c.tris.push(t);[A,B,C].forEach(q=>{const x=(q.x-c.o[0])*c.u[0]+(q.y-c.o[1])*c.u[1]+(q.z-c.o[2])*c.u[2],y=(q.x-c.o[0])*c.v[0]+(q.y-c.o[1])*c.v[1]+(q.z-c.o[2])*c.v[2];c.b[0]=Math.min(c.b[0],x);c.b[1]=Math.min(c.b[1],y);c.b[2]=Math.max(c.b[2],x);c.b[3]=Math.max(c.b[3],y);});}
    const den=o.name==='floor'?DEN.floor:o.userData.le?DEN.ceil:DEN.wall;
    map.forEach(c=>{const w=c.b[2]-c.b[0],h=c.b[3]-c.b[1];c.w=Math.max(2,Math.ceil(w*den-.01)+1);c.h=Math.max(2,Math.ceil(h*den-.01)+1);charts.push(c);rec.charts.push(c);});});
  // the prints: one small sheet each, at the depth of the glass
  const arts=(R.works||[]).map((w,i)=>{const n=w.normal,u=new THREE.Vector3().crossVectors(up,n).normalize(),v=new THREE.Vector3().crossVectors(n,u),hw=w.FW/2,hh=w.FH/2,o=w.center.clone().addScaledVector(n,.045);
    const c={art:1,mi:-1-i,n:n.toArray(),u:u.toArray(),v:v.toArray(),o:o.toArray(),b:[-hw,-hh,hw,hh],w:Math.ceil(w.FW*DEN.art)+1,h:Math.ceil(w.FH*DEN.art)+1,tris:[],FW:w.FW,FH:w.FH};charts.push(c);return c;});
  // shelves, tallest first
  charts.forEach((c,i)=>c.i=i);const s=charts.slice().sort((a,b)=>b.h-a.h||b.w-a.w||a.i-b.i);let x=0,y=0,sh=0;
  s.forEach(c=>{if(x+c.w>W){x=0;y+=sh;sh=0;}c.x=x;c.y=y;x+=c.w;sh=Math.max(sh,c.h);});const H=Math.ceil((y+sh)/64)*64;
  const uvOf=(c,q,k)=>{if(c.probe){return [(c.x+1)/W,(c.y+1)/H];}const X=(q[k]-c.o[0])*c.u[0]+(q[k+1]-c.o[1])*c.u[1]+(q[k+2]-c.o[2])*c.u[2],Y=(q[k]-c.o[0])*c.v[0]+(q[k+1]-c.o[1])*c.v[1]+(q[k+2]-c.o[2])*c.v[2];
    return [(c.x+.5+(X-c.b[0])/Math.max(1e-6,c.b[2]-c.b[0])*(c.w-1))/W,(c.y+.5+(Y-c.b[1])/Math.max(1e-6,c.b[3]-c.b[1])*(c.h-1))/H];};
  out.forEach(r=>{if(r.probe){const q=uvOf(r.probe);for(let i=0;i<r.nt*3;i++){r.T[i*2]=q[0];r.T[i*2+1]=q[1];}return;}
    r.charts.forEach(c=>c.tris.forEach(t=>{for(let k=0;k<3;k++){const q=uvOf(c,r.P,t*9+k*3);r.T[t*6+k*2]=q[0];r.T[t*6+k*2+1]=q[1];}}));});
  let sum=charts.length*7+H;charts.forEach(c=>{sum=(sum*31+c.w*17+c.h)%1000003;});
  return {W,H,charts,recs:out,arts,key:sum};};
const layers={kW:{value:null},kC:{value:null},kP:{value:null},lW:{value:null},lC:{value:null},lP:{value:null},lY:{value:null},lM:{value:null}};L.u=layers;
const SHINE=['.046','.34'];
const refl={value:null},res={value:null},shine={value:1};
/* ---------- the one material: colour x light ---------- */
const HEAD='attribute vec2 lmuv;varying vec2 vLm;\n#include <common>',DECL='uniform sampler2D lW,lC,lP,lY;uniform vec3 kW,kC,kP;\n',MIX='vec3 y_=texture2D(lY,vLm).rgb;y_*=y_*y_;vec3 lgt=(texture2D(lW,vLm).rgb*kW*y_.r+texture2D(lC,vLm).rgb*kC*y_.g+texture2D(lP,vLm).rgb*kP*y_.b)',FH='varying vec2 vLm;\n#include <common>\nfloat hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
let pre=false; // true: the four light pictures are mixed into one beforehand, so a pixel looks up one and not four
function lit(THREE,src,o){o=o||{};const m=new THREE.MeshBasicMaterial({color:src.color?src.color.clone():0xffffff,map:src.map||null,vertexColors:!!o.vc,side:src.side});
  if(o.min){m.userData.min=o.min;}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,layers,{refl,res,shine});
    s.vertexShader=s.vertexShader.replace('#include <common>',HEAD+(o.floor?'\nvarying vec3 vWp;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvLm=lmuv;'+(o.floor?'vWp=(modelMatrix*vec4(position,1.)).xyz;':''));
    s.fragmentShader=s.fragmentShader.replace('#include <common>',(pre?'uniform sampler2D lM;\n':DECL)+FH+(o.floor?'varying vec3 vWp;uniform sampler2D refl;uniform vec2 res;uniform float shine;\n':''))
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(pre?'vec3 lgt=texture2D(lM,vLm).rgb':MIX)+'*'+RANGE.toFixed(2)+';'+(o.art?'lgt*='+(o.gain||1).toFixed(3)+'*pow(1.15/max(dot(lgt,vec3(.3,.6,.1)),.04),.42);':'')+'diffuseColor.rgb*=lgt;')
      .replace('#include <tonemapping_fragment>','#include <tonemapping_fragment>\n'+(o.floor?
        // a satin varnish: a soft, blurred image of the room, faint underfoot and clearer towards the far end
        // the picture is blurred beforehand and is not disturbed by the grain, so its edges stay still while you walk
        'if(shine>.0){vec3 vd=normalize(cameraPosition-vWp);float gz=1.-clamp(vd.y,0.,1.);float fr='+SHINE[0]+'+'+SHINE[1]+'*gz*gz*gz*gz*gz;vec2 su=gl_FragCoord.xy/res;su.y=1.-su.y;'+
        'vec3 rf=pow(texture2D(refl,su).rgb,vec3(2.2));gl_FragColor.rgb=gl_FragColor.rgb*(1.-fr*.6)+rf*fr*shine;}':''))
      .replace('#include <encodings_fragment>','#include <encodings_fragment>\ngl_FragColor.rgb+=(hs(gl_FragCoord.xy)-.5)/255.;');};
  m.customProgramCacheKey=()=>'lit'+(o.floor?'f':'')+(o.art?'a'+(o.gain||''):'')+(o.vc?'v':'');return m;}
/* ---------- lay the light over the building ---------- */
L.start=function(level){if(window.__dump)return;const THREE=window.THREE,scene=R.scene,rd=R.renderer;const lay=L.last=L.lay(THREE,scene);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);pre=rd.capabilities.isWebGL2&&!!(rd.extensions.get('EXT_color_buffer_float')||rd.extensions.get('EXT_color_buffer_half_float'))&&new URLSearchParams(location.search).get('mix')!=='0';
  // one flat pass over a whole picture: used to mix the light and to blur the reflection
  const fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsM=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),fsS=new THREE.Scene();fsM.frustumCulled=false;fsS.add(fsM);
  const flat=(fs,uniforms)=>new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vLm;void main(){vLm=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vLm;'+fs});
  const pass=(m,to)=>{fsM.material=m;rd.setRenderTarget(to);rd.render(fsS,fsC);rd.setRenderTarget(null);};
  layers.kW.value=V(1,1,1);layers.kC.value=V(1,1,1);layers.kP.value=V(1,1,1);
  const ver=(L.key||{})[level];if(ver&&ver[0]!==lay.key)console.warn('light: level '+level+' has changed, run tools/bake.sh ('+lay.key+')');
  const all=[],phone=Math.min(screen.width,screen.height)<600;let got=0,mixed=null,mixM=null;
  L.mix=()=>{if(!pre||got<4)return;if(!mixed){mixed=new THREE.WebGLRenderTarget(lay.W,lay.H,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});mixM=flat(DECL+'void main(){'+MIX+';gl_FragColor=vec4(lgt,1.);}',layers);}
    pass(mixM,mixed);layers.lM.value=mixed.texture;if(phone)all.forEach(t=>t.dispose());};
  [['y','lY'],['w','lW'],['c','lC'],['p','lP']].forEach(([s,k])=>{const t=new THREE.TextureLoader().load('img/light/l'+level+'-'+s+'.webp'+(ver?'?'+ver[1]:''),()=>{if(++got===4)L.mix();});if(s==='y')t.format=THREE.RGBFormat;all.push(t);t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.flipY=false;layers[k].value=t;});
  // one mesh per material and room side: a few draws in place of a thousand. The parts stay behind, unseen, so a tap still finds them.
  const unseen=new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}),groups=new Map(),mats=new Map();
  const matOf=(o,low)=>{const m=o.material,fl=o.name==='floor'||o.userData.thr,vc=m.vertexColors&&!!o.geometry.attributes.color,key=m.uuid+(low?'u':'')+(fl?'f':'')+(vc?'v':'');let q=mats.get(key);if(!q)mats.set(key,q=lit(THREE,m,{floor:fl,vc}));q.userData.fl=fl||low;if(m.userData.fixture)q.color.multiplyScalar(.22);return q;};
  lay.recs.forEach(r=>{const o=r.o;
    if(o.isInstancedMesh){const m=matOf(o),a=new Float32Array(o.geometry.attributes.position.count*2);for(let i=0;i<a.length;i+=2){a[i]=r.T[0];a[i+1]=r.T[1];}o.geometry.setAttribute('lmuv',new THREE.BufferAttribute(a,2));o.material=m;return;}
    // the sill plates of a doorway reach a little under each other, so no line of light shows between them
    if(o.userData.thr){const c=new THREE.Box3().setFromArray(r.P).getCenter(new THREE.Vector3());for(let i=0;i<r.P.length;i+=3){r.P[i]+=Math.sign(r.P[i]-c.x)*.012;r.P[i+2]+=Math.sign(r.P[i+2]-c.z)*.012;}}
    // what lies wholly under the floor is kept apart, so the reflection can leave it out
    let top=-1e9;for(let i=1;i<r.P.length;i+=3)top=Math.max(top,r.P[i]);
    const m=matOf(o,top<.02);let g=groups.get(m);if(!g)groups.set(m,g={P:[],T:[],U:[],C:m.vertexColors?[]:null});g.P.push(r.P);g.T.push(r.T);
    const G=o.geometry,ix=G.index,u=G.attributes.uv,c=G.attributes.color,n=r.nt*3,uu=new Float32Array(n*2),cc=g.C&&new Float32Array(n*3);
    for(let i=0;i<n;i++){const k=ix?ix.getX(i):i;if(u){uu[i*2]=u.getX(k);uu[i*2+1]=u.getY(k);}if(cc){cc[i*3]=c.getX(k);cc[i*3+1]=c.getY(k);cc[i*3+2]=c.getZ(k);}}
    g.U.push(uu);if(cc)g.C.push(cc);o.material=unseen;o.matrixAutoUpdate=false;if(!o.children.length){o.visible=false;o.userData.proxy=true;}});
  const cat=l=>{const a=new Float32Array(l.reduce((s,x)=>s+x.length,0));let k=0;l.forEach(x=>{a.set(x,k);k+=x.length;});return a;};
  const floors=[];groups.forEach((g,m)=>{const q=new THREE.BufferGeometry(),b=(k,l,s)=>q.setAttribute(k,new THREE.BufferAttribute(cat(l),s));b('position',g.P,3);b('lmuv',g.T,2);b('uv',g.U,2);if(g.C)b('color',g.C,3);
    const e=new THREE.Mesh(q,m);e.raycast=()=>{};e.frustumCulled=false;e.matrixAutoUpdate=false;scene.add(e);if(m.userData.fl)floors.push(e);});
  // the prints, mats and frames take the light that falls on them
  const artMats=new Map(),lm=(g,c,z)=>{const p=g.attributes.position,a=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){a[i*2]=(c.x+.5+(p.getX(i)/c.FW+.5)*(c.w-1))/lay.W;a[i*2+1]=(c.y+.5+((p.getY(i)+(z||0))/c.FH+.5)*(c.h-1))/lay.H;}g.setAttribute('lmuv',new THREE.BufferAttribute(a,2));};
  const share=g=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.index=g.index;return q;};
  R.works.forEach((w,i)=>{const c=lay.arts[i];w.g.traverse(o=>{if(!o.isMesh)return;o.matrixAutoUpdate=false;o.updateMatrix();if(o.material.transparent)return;const isImg=o===w.img,m0=o.material;
      if(isImg){o.userData.relight=()=>lm(o.geometry,c,o.position.y);o.material=lit(THREE,m0,{vc:!!m0.vertexColors,art:1,gain:.98});o.material.color.copy(m0.color);if(m0.map)o.material.map=m0.map;o.userData.relight();return;}
      let g=o.geometry=share(o.geometry);const mould=!m0.vertexColors&&g.attributes.normal;
      if(mould){const N=g.attributes.normal,a=new Float32Array(N.count*3);for(let k=0;k<N.count;k++){const y=N.getY(k),z=N.getZ(k),x=Math.abs(N.getX(k)),f=Math.max(.12,.92*z+.95*y+.42*x),s=.010*Math.max(0,z)+.045*Math.max(0,y)+.012*x;a[k*3]=a[k*3+1]=f+s/Math.max(.004,m0.color.g);a[k*3+2]=a[k*3];}g.setAttribute('color',new THREE.BufferAttribute(a,3));}
      lm(g,c);let m=artMats.get(m0);if(!m)artMats.set(m0,m=lit(THREE,m0,{vc:true,art:!mould}));o.material=m;});});
  // glass: almost nothing by day; after dark it gives back a little of the lit room
  const glass=[];scene.traverse(o=>{if(o.userData.glass){o.material=new THREE.MeshBasicMaterial({color:0xdfe6ea,transparent:true,opacity:.035,depthWrite:false});glass.push(o.material);}});L.glass=glass;
  {const l=[];scene.traverse(o=>{if(o.isLight)l.push(o);});l.forEach(o=>o.parent.remove(o));rd.shadowMap.enabled=false;}
  const v=document.createElement('div');v.setAttribute('aria-hidden','true');v.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse 90% 85% at 50% 48%,rgba(0,0,0,0) 60%,rgba(12,10,8,.20) 100%)';document.getElementById('stage').after(v);
  // ---------- the floor gives back the room ----------
  // drawn small with smooth edges, then blurred across and along; always the same way, so it never jumps
  const o_={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,stencilBuffer:false,encoding:THREE.sRGBEncoding},gl2=rd.capabilities.isWebGL2;
  const rt=new (gl2?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget)(256,128,o_),r1=new THREE.WebGLRenderTarget(256,128,Object.assign({},o_,{depthBuffer:false})),r2=r1.clone();refl.value=r2.texture;res.value=new THREE.Vector2(1,1);
  const bu={t:{value:null},d:{value:new THREE.Vector2()}},blur=flat('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vLm).rgb*.2;float s=.2;for(int i=1;i<=6;i++){float k=float(i)*.45,w=.2*exp(-.5*k*k);c+=w*(texture2D(t,vLm+d*k).rgb+texture2D(t,vLm-d*k).rgb);s+=2.*w;}gl_FragColor=vec4(c/s,1.);}',bu);
  // small things that a blurred floor would not show are left out of it
  R.camera.layers.enable(1);R.works.forEach(w=>w.g.traverse(o=>{if(o.isMesh&&o.material.transparent)o.layers.set(1);}));
  const mc=new THREE.PerspectiveCamera(),sz=new THREE.Vector2(),off=new URLSearchParams(location.search).get('shine')==='0';mc.rotation.order='YXZ';if(off)shine.value=0;
  R.before=function(cam){if(off)return;
    rd.getDrawingBufferSize(sz);res.value.copy(sz);const top=cam.rotation.x-cam.fov*Math.PI/360;if(cam.position.y<.25||top>0){shine.value=cam.position.y<.25?0:1;return;}shine.value=1;
    const h=Math.round(Math.min(640,Math.max(380,innerHeight*.7))),w=Math.round(h*sz.x/sz.y);if(rt.width!==w||rt.height!==h)[rt,r1,r2].forEach(t=>t.setSize(w,h));
    mc.position.set(cam.position.x,-cam.position.y,cam.position.z);mc.rotation.set(-cam.rotation.x,cam.rotation.y,0);mc.projectionMatrix.copy(cam.projectionMatrix);mc.updateMatrixWorld(true);
    floors.forEach(f=>f.visible=false);rd.setRenderTarget(rt);rd.clear();rd.render(scene,mc);rd.setRenderTarget(null);floors.forEach(f=>f.visible=true);
    bu.t.value=rt.texture;bu.d.value.set(.0045*h/w,0);pass(blur,r1);bu.t.value=r1.texture;bu.d.value.set(0,.0085);pass(blur,r2);};
  // average light on the prints, so the eye settles on them at every hour
  return lay;};
/* ---------- for the bake: the building as triangles ---------- */
L.dump=function(level){const THREE=window.THREE,scene=R.scene,lay=L.lay(THREE,scene);
  const avg=m=>{const c=m.color?[m.color.r,m.color.g,m.color.b]:[1,1,1];if(!m.map||!m.map.image)return c;const k=document.createElement('canvas');k.width=k.height=32;const g=k.getContext('2d');g.drawImage(m.map.image,0,0,32,32);const d=g.getImageData(0,0,32,32).data,s=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)s[j]+=Math.pow(d[i+j]/255,2.2);return c.map((v,j)=>v*s[j]/1024);};
  const T=[],C=[],mm=new Map(),alb=o=>{let a=mm.get(o.material);if(!a)mm.set(o.material,a=avg(o.material));return a;};
  const ci=new Map();lay.charts.forEach((c,i)=>{ci.set(c,i);const pr=c.probe,b=c.b||[0,0,0,0];const du=(b[2]-b[0])/(c.w-1),dv=(b[3]-b[1])/(c.h-1);
    const a=c.art?[.45,.45,.44]:[0,0,0];C.push(c.x,c.y,c.w,c.h,...[0,1,2].map(k=>c.o[k]+(pr?0:c.u[k]*b[0]+c.v[k]*b[1])),...c.u.map(v=>v*du),...c.v.map(v=>v*dv),...c.n,pr?1:c.art?2:0,c.ds?1:0,c.r||0);});
  // each triangle: 9 corners, 6 places in the picture, chart, colour 3, own light 3 (kind w=1, c=2), solid
  const add=(P,i,uv,j,ch,a,e,kind,solid)=>{for(let k=0;k<9;k++)T.push(P[i+k]);for(let k=0;k<6;k++)T.push(uv?uv[j+k]:0);T.push(ch,...a,...e,kind,solid);};
  lay.recs.forEach(r=>{const o=r.o,a=alb(o),le=o.userData.le,col=o.geometry.attributes.color,ix=o.geometry.index;const thin=o.userData.thin||!o.castShadow&&a[0]<.02&&!o.userData.benchPart;
    const per=(t,f)=>{let e=le?le.e:[0,0,0],al=a;if(le&&le.vc&&col){const s=[0,0,0];for(let k=0;k<3;k++){const q=ix?ix.getX(t*3+k):t*3+k;s[0]+=col.getX(q)/3;s[1]+=col.getY(q)/3;s[2]+=col.getZ(q)/3;}e=le.e.map((v,k)=>v*s[k]);}if(le&&le.a)al=le.a;f(al,e);};
    if(r.probe)return;r.charts.forEach(c=>c.tris.forEach(t=>per(t,(al,e)=>add(r.P,t*9,r.T,t*6,ci.get(c),al,e,le?(le.k==='w'?1:2)+(le.hide?3:0):0,thin?0:1))));});
  lay.arts.forEach(c=>{const b=c.b,q=(x,y)=>[0,1,2].map(k=>c.o[k]+c.u[k]*x+c.v[k]*y),uv=(x,y)=>[(c.x+.5+x*(c.w-1))/lay.W,(c.y+.5+y*(c.h-1))/lay.H];const p=[q(b[0],b[1]),q(b[2],b[1]),q(b[2],b[3]),q(b[0],b[3])],u=[uv(0,0),uv(1,0),uv(1,1),uv(0,1)];
    [[0,1,2],[0,2,3]].forEach(t=>add(t.flatMap(k=>p[k]),0,t.flatMap(k=>u[k]),0,ci.get(c),[.42,.42,.41],[0,0,0],0,1));});
  // what lies outside: the panes and the terrace, as sources of daylight
  scene.traverse(o=>{const pane=o.isMesh&&o.material&&o.material.isShaderMaterial;if(!pane&&!o.userData.out)return;if(o.material.transparent)return;const g=o.geometry,p=g.attributes.position,ix=g.index,n=(ix?ix.count:p.count)/3,q=new THREE.Vector3();
    for(let t=0;t<n;t++){const P=[];for(let k=0;k<3;k++){q.fromBufferAttribute(p,ix?ix.getX(t*3+k):t*3+k).applyMatrix4(o.matrixWorld);P.push(q.x,q.y,q.z);}add(P,0,null,0,-1,[0,0,0],pane?[1,1,1]:o.userData.out,pane?3:1,1);}});
  const heads=(R.heads||[]).flatMap(h=>[...h.p,...h.t,h.hw,h.hh,h.k]);
  return {eyes:(L.eyes||[]).flat(),W:lay.W,H:lay.H,key:lay.key,level,T,C,heads,gw:!!window.FLOORS.levels[level].glassWall,sun:(window.FLOORS.levels[level].sun||{}).intensity||.95};};
})();
window.LIGHT.key={"3":[625979,"0f6736"],"4":[92014,"b93565"],"7":[819930,"48f07e"],"2":[984551,"34456b"],"5":[608963,"3c2615"],"6":[456447,"0d1dce"]};

import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const {PI,cos,sin,pow,abs,max,min,sqrt}=Math, TAU=2*PI, vec=(...a)=>new T.Vector3(...a);
export const views={
 dining:{eye:[3.90,1.32,7.48],yaw:.939287,pitch:-.097,fov:56},
 master:{eye:[2.92,1.45,6.56],yaw:-.779074,pitch:-.158,fov:52},
 doorOut:{eye:[4.48,1.46,7.04],yaw:-1.61,pitch:-.245,fov:79},
 doorIn:{eye:[2.735,1.43,6.48],yaw:2.286,pitch:-.22,fov:80}
};
export const hinge=[3.265,0,7.466],swing=85*PI/180;
export const plan={
 master:[.24,3.29,3.28,7.66],dining:[3.52,5.21,6.66,7.66],
 passage:[3.28,6.735,3.52,7.467], bed:[.33,4.46,2.33,6.26],
 cabinet:[.24,7.06,2.34,7.66], top:[5.25,5.76,6.05,7.16]
};
// Shared coordinates in metres. x points right on the drawing, y up, z down on the drawing.
// This description constructs the two rooms from primitives, splines and parametric surfaces.
export function build(){
 let seed=496;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const objs=[],charts=[];
 let parent='home',matrix=new T.Matrix4();
 function local(x,y,z,rx,ry,rz,fn){
   const m=matrix;
   matrix=m.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));
   fn(); matrix=m;
 }
 function part(id,fun){const old=parent;parent=id;fun();parent=old}
 const coat=(rgb,tex='',type='matte',size=1)=>({rgb,tex,type,size});
 const wall=coat(0xf4ede1,'','plaster'), paint=coat(0xfff8ed), ivory=coat(0xf8efdf),recess=coat(0x59402b),
 bronze=coat(0x98703f,'','metal'),nickel=coat(0xb59d80,'','metal'), coal=coat(0x453728), coffee=coat(0x634331),
 oak=coat(0xdfb892,'grain','wood',1.18), dark=coat(0x875736,'grain','wood',.62),
 plaster=coat(0xe8d8c1,'','plaster'),white=coat(0xfffcf7), paper=coat(0xffefd7,'','plaster'),
 china=coat(0xffefd6,'','stone'),bisque=coat(0xd6b89b,'','stone'),sage=coat(0x8e9169),
 olive=coat(0x6a7445),ashes=coat(0x494731), led=coat(0xffebc8,'','led'),
 globe=coat(0xfff5e6,'','globe'),cloth=(rgb,tex='linen',size=.42)=>coat(rgb,tex,'cloth',size),
 flax=cloth(0xe2ccb4),canvas=cloth(0xf2e4d3),weave=cloth(0xcaac88),rust=cloth(0xcd9882),
 sheet=cloth(0xfff9ee,'cotton',.72),trim=cloth(0xc8af92),oat=cloth(0xe1ccad,'linen',.22);
 // Create one secondary UV chart per box face or other parametric patch.
 function mesh(geo,m,x,y,z,dims,turn=false){
   const g=geo.index?geo.toNonIndexed():geo;
   g.applyMatrix4(matrix.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)));
   const tex=g.getAttribute('uv'),uv=new T.BufferAttribute(new Float32Array(tex.count*2),2);
   g.setAttribute('uv1',uv);
   const o={g,m,parent}; objs.push(o);
   const stride=tex.count/dims.length;
   for(let j=0;j<dims.length;j++){
     const [w,h]=dims[j], base=j*stride;
     if(!['door','sky'].includes(parent)&&!['led','globe','shade','sheer'].includes(m.type)){
       charts.push({uv,base,stride,w,h});
     }
     for(let k=base;k<base+stride;k++){
       const u=tex.getX(k),v=tex.getY(k);
       uv.setXY(k,Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,v)));
       if(turn)tex.setXY(k,h*v/m.size,w*u/m.size);
       else tex.setXY(k,w*u/m.size,h*v/m.size);
     }
   }
   g.clearGroups();return g;
 }
 function box(x,y,z,w,h,d,m,r=0,turn=false){
   const g=r?new RoundedBoxGeometry(w,h,d,r>.019?4:2,r):new T.BoxGeometry(w,h,d);
   return mesh(g,m,x,y,z,[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]],turn)
 }
 function region(a,b,c,d,e,f,m,r,rot){return box((a+d)/2,(b+e)/2,(c+f)/2,d-a,e-b,f-c,m,r,rot)}
 function ball(x,y,z,a,b,c,m,n=20){const g=new T.SphereGeometry(1,n,Math.floor(n*.7)).scale(a,b,c);mesh(g,m,x,y,z,[[TAU*max(a,c),PI*b]])}
 function lathe(x,y,z,profile,m,n=40){
   let w=0,h=0;
   profile.forEach(([r,v],i)=>{w=max(w,r);if(i)h+=Math.hypot(r-profile[i-1][0],v-profile[i-1][1])});
   const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
   mesh(g,m,x,y,z,[[TAU*w,h]]);
 }
 function disk(x,y,z,r,h,m,n=28){lathe(x,y,z,[[0,0],[r,0],[r,h],[0,h]],m,n)}
 function rod(a,b,r,m,top=r,n=12){
   const A=vec(...a),B=vec(...b),D=B.clone().sub(A),length=D.length();
   if(!length)return;
   const g=new T.CylinderGeometry(top,r,length,n,1,false);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),D.normalize()));
   const mid=A.lerp(B,.5);
   const p=g.index?g.toNonIndexed():g;
   const n1=n*6,n2=n*3;
   // Pack both end caps above the side strip, avoiding overlapping UVs.
   const uv=p.attributes.uv;
   for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    uv.setXY(i,i<n1?u:u*.5+(i<n1+n2?0:.5),i<n1?v*.76:.8+v*.2)
   }
   mesh(p,m,mid.x,mid.y,mid.z,[[TAU*max(top,r),length*1.25]]);
 }
 function cord(points,r,m,steps=24,closed=false,n=7){
   let curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)),closed);
   mesh(new T.TubeGeometry(curve,steps,r,n,closed),m,0,0,0,[[curve.getLength(),TAU*r]]);
 }
 function surface(u,v,w,h,fn,m,rev=false){
   const pos=[],uv=[],idx=[];
   for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
     const s=i/u,t=j/v;
     pos.push(...fn(s,t));uv.push(s,t);
     if(i<u&&j<v){let a=j*(u+1)+i,b=a+1,c=a+u+1,d=c+1;idx.push(...(rev?[a,c,b,c,d,b]:[a,b,c,c,b,d]))}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(idx);g.computeVertexNormals();return mesh(g,m,0,0,0,[[w,h]]);
 }
 function roundedPath(w,h,r){
   const pts=[];
   for(let j=0;j<4;j++){
     const a=(j+.5)*PI/2,x=Math.sign(cos(a))*(w/2-r),y=Math.sign(sin(a))*(h/2-r);
     for(let k=0;k<=5;k++){const t=(j+k/5)*PI/2;pts.push([x+r*cos(t),y+r*sin(t)])}
   }return pts;
 }
 function piping(x,y,z,w,h,r,m=trim,t=.002){cord(roundedPath(w,h,r).map(([u,v])=>[x,y+v,z+u]),t,m,64,true)}
 function top(x,y,z,w,h,d,r,m){
   const pts=roundedPath(w,d,r);
   const g=new T.ExtrudeGeometry(new T.Shape(pts.map(([u,v])=>new T.Vector2(u,v))),{depth:h-.008,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:3});
   g.rotateX(-PI/2);g.center();
   const p=g.attributes.position,uv=g.attributes.uv;
   // Planar cap, two separate sides; the narrow rim gets its own strip.
   for(let i=0;i<p.count;i++){
     const a=p.getX(i)/w,b=p.getZ(i)/d,c=p.getY(i)/h;
     if(i<g.groups[0].count)uv.setXY(i,.5+b*.98,(.5+a*.98)*.44+(c>0?.56:0));
     else uv.setXY(i,.5+Math.atan2(a,b)/TAU,.5+c*.092);
   }
   mesh(g,m,x,y,z,[[d,2.2*w]]);
 }
 // Shell and mouldings. The short return outside the dining room suggests the entry hall.
 region(.24,-.09,3.29,3.28,0,7.66,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(3.52,-.09,4.91,6.66,0,7.66,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(3.28,-.07,6.675,3.52,0,7.525,oak);
 region(3.52,-.09,7.66,4.51,0,8.74,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(0,-.09,3.05,.24,2.70,7.90,wall);
 region(.24,-.09,7.66,3.52,2.70,7.90,wall);
 region(.24,-.09,3.05,.9,2.7,3.29,wall);region(2.40,-.09,3.05,3.52,2.7,3.29,wall);
 region(.9,-.09,3.05,2.4,.9,3.29,wall);region(.9,2.40,3.05,2.40,2.70,3.29,wall);
 region(3.28,-.09,3.29,3.52,2.7,6.675,wall);region(3.28,-.09,7.525,3.52,2.70,7.66,wall);
 region(3.28,2.1,6.675,3.52,2.70,7.525,wall);
 region(3.52,0,5.07,3.82,2.7,5.21,wall);region(3.82,2.1,5.07,4.66,2.70,5.21,wall);
 region(6.66,-.09,4.91,6.90,2.7,7.90,wall);region(4.51,-.09,7.66,6.66,2.70,7.9,wall);
 region(3.28,-.09,7.9,3.52,2.7,8.74,wall);region(4.51,-.09,7.90,4.63,2.7,8.74,wall);
 region(3.28,-.09,8.74,4.63,2.7,8.86,wall);
 part('roof',()=>{
   region(0,2.70,3.05,3.52,2.80,7.90,paint);
   region(3.52,2.70,4.91,6.90,2.80,7.9,paint);
   region(3.28,2.70,7.90,4.63,2.80,8.86,paint);
   for(const [x,z,X,Z] of [plan.master,plan.dining]){
    for(const [w,low,high] of [[.056,2.547,2.60],[.112,2.6,2.688]]){
     region(x,low,z,X,high,z+w,paint,.002);region(x,low,Z-w,X,high,Z,paint,.002);
     region(x,low,z+w,x+w,high,Z-w,paint,.002);region(X-w,low,z+w,X,high,Z-w,paint,.002);
    }
   }
 });
 for(const [x,z,X,Z] of [[.24,3.29,.253,7.06],[.253,3.29,3.268,3.303],[3.267,3.303,3.28,6.62],[3.52,5.21,3.533,6.62],[3.533,5.21,3.78,5.223],[4.51,7.646,6.65,7.66],[6.647,5.21,6.66,7.644],[2.34,7.644,3.28,7.66]])region(x,0,z,X,.085,Z,ivory,.002);
 // Master jamb, stop, threshold and inward-opening cream door, with lever and concealed roses.
 for(let z of [6.704,7.496]){
   box(3.40,1.044,z,.244,2.088,.058,ivory,.002);
   for(let x of [3.271,3.529])box(x,1.07,z+(z<7?-.022:.022),.02,2.14,.07,paint,.003);
 }
 for(let x of [3.271,3.529])box(x,2.103,7.10,.021,.074,.802,paint,.003);
 box(3.4,2.07,7.10,.244,.06,.74,ivory);
 for(let y of [.30,1.02,1.78]) disk(3.242,y,7.466,.011,.084,nickel);
 part('door',()=>{
   box(0,1.023,-.365,.041,2.026,.73,ivory,.0035);
   for(let s of [-1,1]){
    rod([s*.021,1,-.642],[s*.032,1,-.642],.028,nickel,.028,24);
    rod([s*.03,1,-.642],[s*.062,1,-.642],.011,nickel);
    box(s*.064,1,-.586,.019,.018,.134,nickel,.005);
    rod([s*.020, .925,-.642],[s*.027,.925,-.642],.017,nickel);
    box(s*.028,.925,-.642,.003,.016,.003,coal);
    for(const z of [-.668,-.062])box(s*.0208,1.022,z,.0018,1.91,.002,plaster);
   }
 });
 // This neighbouring leaf and the shoe cabinet are scenery at the boundary of the two-room study.
 box(4.24,1.048,5.132,.84,2.096,.066,ivory,.003);
 for(const x of [3.843,4.637])box(x,1.053,5.184,.055,2.106,.072,paint,.004);
 box(4.24,2.082,5.19,.83,.06,.056,paint,.002);
 rod([4.505,1,5.166],[4.505,1,5.189],.028,nickel,.028,24);
 rod([4.505,1,5.187],[4.505,1,5.235],.011,nickel);
 box(4.455,1,5.237,.134,.018,.019,nickel,.005);
 box(4.015,1.328,8.58,.986,2.654,.31,ivory);
 for(let x of [3.775,4.255]){
  box(x,.495,8.412,.476,.84,.023,ivory,.003);
  box(x,1.98,8.412,.476,1.07,.023,ivory,.003);
 }
 box(4.015,1.174,8.416,.969,.51,.022,oak,0,true);
 box(4.015,.918,8.39,.967,.02,.082,oak,.002);
 box(4.015,1.431,8.39,.967,.007,.014,led);

 // Hand-thrown pottery, linen-bound books, glazed tea cups, fruit and live branches.
 function vase(x,y,z,style=0){
   const forms=[
    [[0,0],[.039,0],[.053,.01],[.067,.04],[.071,.077],[.066,.104],[.054,.124],[.032,.142],[.026,.16],[.028,.18],[.025,.18],[.022,.16],[.022,.134],[0,.12]],
    [[0,0],[.053,0],[.064,.012],[.069,.048],[.063,.084],[.05,.11],[.031,.128],[.022,.15],[.018,.174],[.021,.206],[.032,.222],[.029,.224],[.017,.208],[.011,.18],[.013,.15],[0,.135]],
    [[.001,0],[.04,0],[.064,.009],[.069,.045],[.067,.102],[.05,.118],[.027,.125],[.03,.15],[.025,.15],[.023,.132],[0,.116]]
   ]; lathe(x,y,z,forms[style],style==2?bisque:china);
 }
 function cup(x,y,z,handle=false){
   lathe(x,y,z,[[0,0],[.027,0],[.032,.008],[.036,.035],[.039,.079],[.036,.079],[.034,.052],[.029,.008],[0,.008]],china,36);
   disk(x,y+.06,z,.034,.002,coffee);
   if(handle)cord([[x+.036,y+.063,z],[x+.06,y+.063,z],[x+.057,y+.032,z],[x+.032,y+.022,z]],.004,china);
 }
 function book(x,y,z,w,d,h,m,rot=0){
   local(x,y,z,0,rot,0,()=>{
    box(0,h/2,0,w-.004,h-.004,d-.006,paper);
    for(let b of [.0015,h-.0015]) box(0,b,0,w,.003,d,m,.0009);
    box(-w/2,h/2,0,.004,h,d,m,.001);
   });
 }
 function sprigs(x,y,z,size){
   const leaves=[olive,sage,ashes,coat(0x768041)];
   for(let j=0;j<6;j++){
     const phi=j*2.4, bx=(j==0?.34:.18+rand()*.16)*cos(phi),bz=(.2+rand()*.19)*sin(phi),by=.17+.19*rand();
     const at=t=>[x+size*bx*t*t,y+size*by*t,z+size*bz*t*(.6+.4*t)];
     cord([at(0),at(.34),at(.7),at(1)],.0018*size,coffee,10,false,5);
     for(let k=0;k<10;k++){
       const f=(k+3)/13,p=at(f),a=phi+(k%2?-1:1)*(.8+rand()*.8),s=size*(.038+rand()*.044);
       const delta=[cos(a)*s,(rand()-.28)*s,sin(a)*s];
       const to=p.map((v,i)=>v+delta[i]*.26);rod(p,to,.0009*size,ashes,.0006*size,5);
       const shape=rand()*.06;
       surface(4,6,s*.32,s,(u,t)=>{
        const w=s*(u-.5)*(.29+shape)*sin(t*PI);
        return [to[0]+delta[0]*t-w*sin(a),to[1]+delta[1]*t+.16*s*sin(t*PI)+abs(w)*.45+w*sin(phi*3),to[2]+delta[2]*t+w*cos(a)]
       },leaves[Math.floor(rand()*4)]);
     }
   }
 }
 function cushion(x,y,z,height,width,depth,m,angle,tilt=0){
   local(x,y,z,tilt,0,angle,()=>{
    const sp=(v,n)=>Math.sign(v)*pow(abs(v),n);
    function pillow(u,v){
     let a=(u-.5)*TAU,b=(v-.5)*PI;
     const X=sp(cos(a),.58)*sp(cos(b),.57),Y=sp(sin(b),.61),Z=sp(sin(a),.62)*sp(cos(b),.61);
     const crease=.9+.028*sin(Z*14+Y*3)+.06*sin(Z*25+Y*4)*Y**6+.07*sin(Y*23+Z*7)*Z**6;
     return [depth/2*X*crease,height/2*(Y-.079*Y**5*(1-Z*Z)**3)+.006*sin(Z*5),width/2*(Z-.063*Z**5*(1-Y*Y)**3)]
    }
    surface(76,38,2*(depth+width),1.3*height,pillow,m,true);
    let arr=[];for(let k=0;k<=35;k++)arr.push(pillow(.25,k/36));for(let k=36;k>0;k--)arr.push(pillow(.75,k/36));
    cord(arr,.0023,m,82,true,6);
   });
 }
 // Display partition, three bays with contrasting oak backs and recessed lights.
 region(4.66,.002,4.91,6.66,.085,5.155,recess);
 region(4.66,2.68,4.91,6.66,2.7,5.21,ivory);
 region(4.66,.08,4.91,6.66,.88,5.185,ivory);
 for(let i=0;i<6;i++)box(4.66+(i+.5)/3,.48,5.199,.329,.794,.022,paint,.002);
 for(const x of [4.67,5.32,5.99,6.65])box(x,1.79,5.06,.02,1.82,.30,paint,.0015);
 for(let j=0;j<3;j++){
   const y=.89+j*.6;
   for(let i=0;i<3;i++){
    const w=[.63,.65,.64][i],x=[4.995,5.655,6.32][i];
    box(x,y,5.06,w,.020,.30,paint,.0012);
    box(x,y+.30,4.926,w,.58,.032,((i===1&&j===0)||(i===0&&j===1))?oak:ivory,0,true);
    if(j<2){
     box(x,y+.586,5.151,w-.044,.008,.014,bronze,.001);
     box(x,y+.581,5.151,w-.05,.003,.011,led);
    }
   }
 }
 vase(4.967,1.501,5.07,1);vase(6.256,2.101,5.064,2);
 book(5.186,1.5,5.061,.207,.156,.031,coffee,.018);book(5.20,1.532,5.064,.187,.16,.023,bisque,-.05);
 book(5.493,2.10,5.037,.235,.167,.027,dark,.05);book(5.518,2.128,5.052,.237,.153,.021,plaster,-.03);
 book(6.274,.90,5.058,.238,.174,.033,sage);book(6.269,.935,5.063,.24,.184,.026,coffee,.087);
 lathe(6.26,.963,5.06,[[0,0],[.045,0],[.077,.032],[.089,.075],[.085,.075],[.072,.04],[.044,.007],[0,.007]],bisque);
 for(let i=0;i<3;i++)box(5.38+i*.035,.901+[.107,.085,.097][i],5.067,.031,[.214,.17,.194][i],.15,[plaster,ivory,bisque][i],.002);
 const ring=[];
 for(let j=0;j<40;j++)ring.push([5.63+.088*cos(TAU*j/40),1.607+.086*sin(TAU*j/40),5.066+sin(.4*j)*.006]);
 cord(ring,.024,plaster,52,true,16);
 lathe(5.753,.901,5.07,[[0,0],[.058,0],[.055,.015],[.042,.042],[.062,.131],[.072,.135],[.074,.152],[.064,.152],[.06,.111],[0,.10]],coat(0xaf6745,'','stone'));
 sprigs(5.753,1.019,5.07,.72);
 vase(3.857,.928,8.334,2);
 // Full box bench, stitched, padded seat and back.
 box(6.399,.041,6.46,.416,.082,2.146,recess);
 box(6.394,.231,6.46,.52,.30,2.198,ivory,.003);
 box(6.644,.619,6.46,.028,.56,2.194,ivory,.004);
 for(let z of [5.73,6.46,7.19]){
   box(6.121,.232,z,.024,.299,.726,paint,.002);
   box(6.372,.421,z,.515,.084,.729,canvas,.032);
   local(6.563,.672,z,0,0,-.065,()=>{
     box(.01,0,0,.125,.407,.722,canvas,.047);
     piping(-.047,0,0,.674,.365,.043,trim,.0024)
   });
   piping(6.115,.421,z,.69,.043,.018,trim,.0017);
 }
 cushion(6.414,.643,7.309,.39,.385,.205,weave,-.24,-.10);
 // Dining table with curved edge and oak grain across the long side.
 top(5.65,.722,6.46,.793,.036,1.392,.075,oak);
 for(const x of [5.343,5.957])for(const z of [5.85,7.07])box(x,.353,z,.058,.706,.058,ivory,.006);
 for(const x of [5.345,5.955])box(x,.668,6.46,.042,.076,1.185,ivory,.003);
 for(const z of [5.849,7.071])box(5.65,.668,z,.576,.076,.046,ivory,.003);
 for(const z of [6.138,6.806]){
   for(let a of [-1,1])for(let b of [-1,1]){
     rod([4.966+a*.238,.008,z+b*.196],[4.966+a*.159,.423,z+b*.15],.014,dark,.026,20);
   }
   box(4.966,.449,z,.48,.103,.465,canvas,.05);
   const chair=box(4.714,.652,z,.105,.401,.506,canvas,.048);
   const pos=chair.attributes.position,nrm=chair.attributes.normal;
   for(let j=0;j<pos.count;j++){
     let y=pos.getY(j)-.652, t=pos.getZ(j)-z;
     pos.setX(j,pos.getX(j)+1.44*t*t-.14*y);let n=vec(nrm.getX(j),nrm.getY(j),nrm.getZ(j));
     n.z-=2.88*t*n.x;n.y+=.14*n.x;n.normalize();nrm.setXYZ(j,n.x,n.y,n.z);
   }
   const seam=roundedPath(.469,.373,.04).map(([t,y])=>[4.668+1.44*t*t-y*.14,y+.652,z+t]);
   cord(seam,.0019,trim,64,true);
   box(5.483,.7415,z,.365,.003,.43,weave,.001);
   lathe(5.488,.744,z,[[0,0],[.074,0],[.126,.018],[.127,.023],[.069,.008],[0,.009]],china,48);
   for(let j=0;j<2;j++){
    surface(24,14,.168,.114,(u,v)=>[5.49+(u-.5)*.173+.008*sin(v*5),.777+.012*j+.008*sin(7*u+v*4)+.006*sin(16*v+u*2),z+(v-.5)*.119+.02*(u-.5)+.008*j],flax,true)
   }
   for(let sign of [-1,1]){
     const cz=z+sign*.163;
     box(5.443,.748,cz,.154,.006,.013,nickel,.002);
     if(sign==1)box(5.536,.749,cz,.08,.003,.02,nickel,.001);
     else{box(5.52,.749,cz,.026,.005,.027,nickel,.002);
       for(let k=0;k<4;k++)box(5.546,.75,cz+(k-1.5)*.0075,.042,.003,.003,nickel,.001);
     }
   }
   cup(5.889,.741,z-.045);
 }
 vase(5.614,.741,6.426);sprigs(5.614,.898,6.426,1.04);
 lathe(5.831,.741,6.544,[[0,0],[.059,0],[.119,.029],[.122,.04],[.117,.04],[.077,.015],[.051,.01],[0,.01]],china);
 for(let [x,z] of [[5.80,6.516],[5.87,6.539],[5.805,6.59]]){
    lathe(x,.753,z,[[0,0],[.019,.002],[.031,.011],[.035,.035],[.026,.062],[.02,.082],[.011,.088],[0,.086]],coat(0xe1b456,'','stone'),24);
    rod([x,.835,z],[x+.008,.855,z-.004],.002,coffee)
 }
 part('roof',()=>{
  disk(5.65,2.65,6.46,.057,.05,bronze);disk(5.65,2.264,6.46,.004,.406,coffee);
  lathe(5.65,1.981,6.46,[[.146,0],[.162,.004],[.188,.028],[.204,.069],[.209,.11],[.197,.171],[.166,.215],[.115,.249],[.058,.267],[0,.269]],globe,64);
  disk(5.65,1.989,6.46,.153,.008,led,56);
 });

 // Paired artwork. The arch relief casts its own shadow on the linen panel.
 function frame(x,y,z,w,h){
   box(x,y,z,.021,h,w,paper);
   for(let sign of [-1,1]){
    box(x,y,z+sign*(w/2+.009),.039,h+.036,.018,dark,.002);
    box(x,y+sign*(h/2+.009),z,.039,.018,w,dark,.002);
   }
 }
 frame(6.628,1.60,6.46,1.04,.62);
 surface(30,30,.206,.206,(u,v)=>{
   let a=2*u-1,b=2*v-1;
   return [6.614,1.692+.103*b*sqrt(1-a*a*.5),6.66+.103*a*sqrt(1-b*b*.5)]
 },coat(0xdc9867));
 surface(48,1,.936,.28,(u,v)=>[6.613,1.34+v*(.163+.11*sin(PI*u)),5.992+.936*u],sage);
 surface(48,1,.936,.18,(u,v)=>[6.61,1.34+v*(.19-.14*(.5-.5*cos(PI*u))),5.992+.936*u],paper);
 cord(Array.from({length:23},(_,i)=>[6.607,1.408+.162*sin(PI*i/22),6.096+.731*i/22]),.002,coal,46);
 frame(.276,1.57,5.36,1.12,.57);
 for(let j=0;j<5;j++){
   const r=.104+j*.021;
   const arc=[[.295,1.368,5.36-r],[.295,1.496,5.36-r]];
   for(let i=0;i<=22;i++)arc.push([.295,1.592+r*sin(PI*i/22),5.36-r*cos(PI*i/22)]);
   arc.push([.295,1.496,5.36+r],[.295,1.368,5.36+r]);
   cord(arc,.0098,plaster,54,false,12)
 }
 // Full-height 2100 x 600 wardrobe with recessed plinth and brushed-metal pulls.
 box(1.29,.04,7.39,2.053,.079,.486,recess);
 box(1.29,1.39,7.377,2.10,2.616,.566,ivory,.003);
 for(let j=0;j<4;j++)box(.5025+j*.525,1.391,7.076,.521,2.607,.032,paint,.003);
 for(let x of [.738,.787,1.787,1.837]){
   for(let y of [1.083,1.395])rod([x,y,7.031],[x,y,7.062],.0045,bronze);
   rod([x,1.061,7.031],[x,1.418,7.031],.0055,bronze)
 }
 // Bed and soft goods. Duvet and throw use distinct shaped surfaces around the edges of the mattress.
 box(1.30,.069,5.36,1.945,.135,1.716,dark,.021);
 box(1.31,.171,5.36,2.12,.193,1.88,flax,.061);
 box(.304,.576,5.36,.111,.894,1.896,flax,.048);piping(.357,.576,5.36,1.82,.85,.04,trim,.0038);
 box(1.33,.333,5.36,2,.206,1.8,sheet,.063);
 cushion(.513,.663,4.914,.563,.823,.268,sheet,.284,-.035);
 cushion(.526,.651,5.812,.54,.874,.261,sheet,.24,.042);
 cushion(.727,.681,4.983,.464,.484,.224,cloth(0xa5a88d),.36,.106);
 cushion(.737,.696,5.768,.474,.483,.222,rust,.287,-.12);
 function folds(x,z){
    return .011*sin(x*12+z*8+.8*sin(z*6))+.0037*sin(35*x-28*z+2*sin(z*6)+sin(x*9))+.002*cos(78*x+16*z+.7*cos(18*x))+.009*cos(17*z-7*x)+.0045*sin(32*x+18*z+2*cos(9*z))+.004*cos(43*z+8*x+sin(23*x))+.002*sin(52*x-24*z+3*cos(z*14));
 }
 function bedding(s,t,throwLayer=false){
   const u=(throwLayer?1.00+.444*s:1.846*s),v=(t-.5)*(throwLayer?2.55:2.64);
   const side=max(0,abs(v)-.861),foot=max(0,u-1.428),lip=max(0,1-s*8);
   const x=.853+min(u,1.428)+.149*(1-Math.exp(-foot*6.7))+.022*sin(v*5.7+1.1)*lip+.014*sin(v*25)*foot*3;
   const z=5.36+Math.sign(v)*(min(abs(v),.861)+.175*(1-Math.exp(-side*6.6)))+.032*side*sin(x*30);
   const r=Math.hypot(side,foot);
   const drop=r-.112*(1-Math.exp(-r/.112));
   const y=.552-drop+.037*Math.exp(-u*4.6)+.025*Math.exp(-(((u-.147)/.075)**2))+folds(u,v)+.017*sin(25*x-3*v)*side;
   if(throwLayer)return [x+.019*cos(v*5),y+.024+.011*sin(s*17+v*4)+.007*cos(s*7-5*v),z+Math.sign(v)*.027*min(1,side*9)];
   return [x,y,z];
 }
 surface(115,154,1.96,2.64,bedding,sheet,true);
 surface(8,154,.14,2.64,(s,t)=>{let [x,y,z]=bedding(0,t);return [x-sin(s*PI)*.032,y-.18*s,z]},sheet,true);
 surface(42,156,.48,2.55,(s,t)=>bedding(s,t,true),oat,true);
 for(const side of [0,1]){
   const pts=Array.from({length:101},(_,i)=>bedding(side,i/100,true));
   cord(pts,.011,oat,138,false,8);
   if(side===0) continue;
   for(let k=0;k<57;k++){
     const [x,y,z]=bedding(1,(k+.5)/57,true);
     const a=.035+.029*rand(),b=.023*rand()-.011;
     const h=.05+rand()*.036;
     for(let n=-1;n<2;n++) {
       const offset=n*.004;
       cord([[x,y,z+offset],[x+.012,y-.003,z+offset],[x+a*.54,y-.009,z+b+offset],
         [x+a*.81,y-.017,z+b+offset],[x+a+.004*rand(),y-h*.68,z+b+offset*1.3],[x+a+.009,y-h,z+b*1.7+offset*1.75]],.0036,oat,7,false,5);
     }
   }
 }
 box(2.69,.006,5.29,.918,.012,1.80,oat,.005);
 for(let x of [2.289,2.31,3.075,3.095])box(x,.0121,5.29,.006,.001,1.776,trim);
 top(.61,.461,3.98,.472,.028,.412,.036,oak);
 box(.60,.366,3.98,.428,.16,.387,ivory,.006);
 for(let y of [.327,.406])box(.818,y,3.98,.017,.074,.381,paint,.002);
 for(let x of [.44,.78])for(let z of [3.837,4.119])rod([x,.002,z],[x,.296,z],.009,bronze,.015);
 book(.655,.476,3.855,.211,.123,.034,plaster,.053);
 cup(.674,.51,3.834,true);
 lathe(.54,.476,4.041,[[0,0],[.082,0],[.082,.011],[.069,.023],[.014,.03],[.009,.035],[.009,.211],[.019,.222],[.017,.24],[0,.24]],bronze);
 surface(108,6,.7,.204,(u,v)=>{
   const radius=.144-.06*v+.005*cos(54*TAU*u);
   return [.54+radius*sin(u*TAU),.701+.208*v,4.041+radius*cos(u*TAU)]
 },coat(0xffecd1,'','shade'));
 for(const [y,r] of [[.701,.144],[.909,.085]])cord(Array.from({length:48},(_,i)=>[.54+r*sin(i*TAU/48),y,4.041+r*cos(i*TAU/48)]),.003,bronze,60,true);
 // Sash and voile. The view through the window is a procedural foliage background.
 for(let x of [.926,1.642,1.68,2.374])box(x,1.65,3.174,.052,1.50,.086,paint,.004);
 for(let y of [.923,2.372])box(1.65,y,3.175,1.495,.048,.087,paint,.003);
 box(1.65,.90,3.212,1.542,.032,.256,plaster,.003);
 box(1.66,1.59,3.224,.014,.119,.034,nickel,.005);
 part('sky',()=>box(1.65,1.65,3.018,1.97,1.87,.01,coat(0xffffff,'','sky')));
 box(1.65,2.613,3.412,2.024,.092,.186,paint,.003);
 function drape(start,end,z,sheer){
   const n=sheer?21:6,scale=sheer?.016:.047;
   const m=sheer?coat(0xfff8eb,'','sheer'):cloth(0xe3d2ba);
   const formula=(u,v)=>{
    const a=(u*n+.048*sin(5*v+9*u)+.058*cos(20*u+v*3))*TAU;
    const depth=scale*(sin(a)+.24*sin(2*a+.37)+.31*cos(a*.52+v));
    return [start+(end-start)*u+(.5-u)*.068*(1-v)**3+.005*sin(a+3*v),.014+2.57*v+.011*sin(a)*(1-v)**8,z+depth+.065*(1-v)**7+.012*sin(v*6+u*9)]
   };
   surface(n*15,48,(end-start)*1.48,2.58,formula,m);
   if(!sheer)for(let u of [.02,.98])cord(Array.from({length:18},(_,k)=>formula(u,k/17)),.003,m,24);
 }
 drape(.786,2.52,3.333,true);drape(.759,1.151,3.422,false);drape(2.162,2.562,3.422,false);
 // Deterministic atlas layout, sorted by height. One texel of edge inset plus dilation.
 const size=3072;
 let x=0,y=0,row=0,density=144;
 do{
   x=y=row=0; density-=4;
   for(const c of charts){c.wi=max(4,Math.ceil(c.w*density)+1);c.hi=max(4,Math.ceil(c.h*density)+1)}
   charts.sort((a,b)=>b.hi-a.hi);
   for(const c of charts){
     if(x+c.wi+4>size){x=0;y+=row;row=0}
     c.x=x+2;c.y=y+2;x+=c.wi+4;row=max(row,c.hi+4);
   }
 }while(y+row>size);
 for(const c of charts){
   for(let k=c.base;k<c.base+c.stride;k++){
     c.uv.setXY(k,(c.x+.5+c.uv.getX(k)*(c.wi-1))/size,(c.y+.5+c.uv.getY(k)*(c.hi-1))/size);
   }
 }
 return {objs,charts,size,density};
}

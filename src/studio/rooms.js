import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const {PI,cos,sin,pow,abs,max,min,sqrt}=Math, TAU=2*PI, vec=(...a)=>new T.Vector3(...a);

// Positions are in metres. X goes right and Z goes down the drawing.
export const hinge=[4.26,0,2.67],hinge2=[10.30,0,3.13],slide=[4.64,0,1.58];
export const layouts=[
 {bed:1.50,mid:2.090,locker:true,vanity:1.19,gaps:[.50,.80]},
 {bed:1.20,mid:2.040,locker:false,vanity:.80,gaps:[.60,1.00]}
];
export const boundaries=[
 [0,0,.24,2.98],[.24,0,2.24,.24],[3.64,0,4.50,.24],[5.15,0,5.96,.24],[7.76,0,13.98,.24],
 [.24,2.74,4.68,2.98],[4.44,2.98,4.68,3.01],[4.44,3.81,4.68,3.84],[4.44,3.84,13.98,4.08],
 [3.64,.24,3.74,1.74],[5.86,.24,5.96,1.74],[3.74,1.58,4.60,1.74],[5.30,1.58,5.86,1.74],
 [4.26,1.74,4.38,1.85],[4.26,2.67,4.38,2.74],[7.96,.24,8.2,.84],[7.96,3.24,8.2,3.84],
 [10.20,.24,10.30,2.36],[10.20,3.13,10.30,3.84],[12.5,.24,12.74,.84],[12.5,3.24,12.74,3.84]
];
export const apertures=[[2.24,3.64,.86,2.29],[4.50,5.15,1.44,2.22],[5.96,7.76,1.02,2.29]];
export function build(plan=0){
 const layout=layouts[plan];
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
 const steel=coat(0xbab7ad,'','metal'),graphite=coat(0x242526),jet=coat(0x151718,'','stone'),
  ceramic=coat(0xfffbf3,'','stone'), stone=coat(0xf6eee2,'','stone'), tile=coat(0xede0cd,'','tile'),
  woodtile=coat(0xead3b7,'grain','tileFloor',1.96),glass=coat(0xe9f1ee,'','glass'),
  bright=coat(0xffffff,'','sky'),leather=coat(0xa06440,'','stone');
 const flooring=coat(0xf8e2ce,'floor','wood',2.48);

 const baseTile=coat(0xece1d1,'','tileFloor');
 const joinery=coat(0xe6c6a1,'grain','wood',1.06);
 const accent=coat(0xb8835d);
 const schemes=[
 [],
 [[oak,0x986342],[joinery,0x8b573c],[flooring,0xc39876],[weave,0x8c925d],[sage,0x676e48],[wall,0xefe6d4],[paint,0xac7753],[ivory,0xa47656],[flax,0xa9643e],[canvas,0x9b9a65],[baseTile,0xd2b99e],[tile,0xd9c5a9],[nickel,0xc79348],[bronze,0xb88639],[accent,0xbc4b29],[trim,0x985336]],
 [[oak,0xc2b6a7],[joinery,0x7692a3],[paint,0x9cb2bf],[flooring,0xe7dcd1],[ivory,0x9bafbc],[wall,0xf1f3f2],[weave,0x618299],[sage,0x647991],[flax,0x8096a9],[canvas,0xcbd3da],[baseTile,0xd9dfe2],[tile,0xcddee5],[nickel,0xb3bfc6],[bronze,0x9baab3],[accent,0x326187],[dark,0x374e5b],[trim,0x657e93]]
 ];
 for(const [idx,scheme] of schemes.entries())for(const [m,rgb] of scheme){
   if(!m.palette)m.palette=[m.rgb,m.rgb,m.rgb];
   m.palette[idx]=rgb;
 }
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
     if(['home','roof'].includes(parent)&&!['led','globe','shade','sheer','glass','mirror'].includes(m.type)){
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
 function frame(x,y,z,w,h){
   box(x,y,z,.021,h,w,paper);
   for(let sign of [-1,1]){
    box(x,y,z+sign*(w/2+.009),.039,h+.036,.018,dark,.002);
    box(x,y+sign*(h/2+.009),z,.039,.018,w,dark,.002);
   }
 }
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
 function pull(x,y,z,length=.16,dir=1){
  for(const s of [-1,1])rod([x,y,z+s*length*.42],[x+dir*.028,y,z+s*length*.42],.0045,nickel);
  rod([x+dir*.028,y,z-length/2],[x+dir*.028,y,z+length/2],.0055,nickel)
 }
 function closet(x,z,length,n){
  box(x-.285,.04,z,.47,.08,length-.04,recess);
  box(x-.314,1.39,z,.568,2.614,length,ivory);
  for(let j=0;j<n;j++){
   const zz=z+length*((j+.5)/n-.5);
   box(x-.015,1.39,zz,.03,2.612,length/n-.004,paint,.0025);
   const k=zz+(j%2? -1:1)*(length/n/2-.042);
   for(const h of [1.1,1.352])rod([x,h,k],[x+.028,h,k],.0045,nickel);
   rod([x+.028,1.08,k],[x+.028,1.372,k],.005,nickel);
  }
 }
 function windowFrame(x,y,z,w,h,split=false){
  for(const s of [-1,1]){
   box(x+s*(w-.042)/2,y,z,.042,h,.075,paint,.002);
   box(x,y+s*(h-.042)/2,z,w-.082,.042,.075,paint,.002);
   box(x+s*(w-.098)/2,y,z,.006,h-.089,.054,coal);
  }
  if(split)box(x,y,z,.046,h-.084,.068,paint,.003);
  rod([x-.046,y-h/2+.03,z-.056],[x+.046,y-h/2+.03,z-.056],.007,nickel);
  box(x,y-h/2+.021,z-.041,.025,.018,.054,nickel,.002);
 }
 function faucet(x,y,z,scale=1){
   disk(x,y,z,.027,.012,steel);disk(x,y,z,.017,.096,steel);
   cord([[x,y+.091,z],[x,y+.222*scale,z],[x+.016,y+.269*scale,z],[x+.093*scale,y+.294*scale,z],[x+.169*scale,y+.255*scale,z],[x+.181*scale,y+.183*scale,z]],.011,steel,36,false,14);
   disk(x+.181*scale,y+.166*scale,z,.013,.028,steel);
   rod([x,y+.057,z],[x,y+.057,z+.044],.015,steel);
   rod([x,y+.057,z+.044],[x,y+.126,z+.044],.004,steel)
 }
 function basin(x,y,z,w,depth){
  const r=Math.min(.18,w*.358),d=r*.755;
  box(x-.03,y/2+.069,z,depth-.07,y-.178,w-.007,ivory,.012);
  for(const s of [-1,1]){
   box(x+depth*.5-.018,y/2+.066,z+s*w*.248,.028,y-.19,w*.489,paint,.003);
   ball(x+depth*.5+.006,y-.115,z+s*.045,.012,.014,.014,nickel,10)
  }
  box(x,y-.016,z,depth,.032,w,stone,.005);
  const line=[[0,.006],[.55,.008],[.72,.023],[.884,.052],[.946,.086],[.986,.087],[1,.081],[.833,.003]];
  for(let i=1;i<line.length;i++){
    surface(46,1,TAU*r,.05,(s,t)=>{
      const [l,h]=line[i-1],L=l+(line[i][0]-l)*t;
      return [x+.031+d*L*sin(s*TAU),y+h+(line[i][1]-h)*t,z+r*L*cos(s*TAU)]
    },ceramic,true)
  }
  disk(x+.031,y+.007,z,.018,.003,steel);
  faucet(x-depth/2+.067,y,z,.77)
 }
 // Shell, stepped hallway, 2.70 m height assumed.
 const H=2.7;
 for(const r of boundaries)region(r[0],0,r[1],r[2],H,r[3],wall);
 for(const [a,b,bot,top] of apertures){
   region(a,0,0,b,bot,.24,wall);region(a,top,0,b,H,.24,wall);
   box((a+b)/2,bot,.16,b-a,.025,.216,stone,.004);
   windowFrame((a+b)/2,(bot+top)/2,.137,b-a,top-bot,b-a>.8);
   part('sky',()=>box((a+b)/2,(bot+top)/2,.04,b-a,top-bot,.01,bright));
 }
 part('sky',()=>box(13.954,1.55,2.04,.02,1.8,3.60,bright));
 region(13.74,0,.24,13.98,.79,3.84,wall);region(13.74,2.34,.24,13.98,H,3.84,wall);
 local(13.83,0,2.04,0,-PI/2,0,()=>{for(let s of [-1,1])windowFrame(s*.9,1.565,0,1.80,1.55,true)});
 box(13.812,.79,2.04,.2,.03,3.60,stone,.005);
 region(.24,-.095,.24,3.64,0,2.74,flooring,0,true);
 region(3.64,-.095,.24,5.96,0,1.74,baseTile);region(3.64,-.095,1.74,4.32,0,2.74,flooring,0,true);
 region(4.32,-.095,1.74,4.68,0,2.74,baseTile);
 region(4.68,-.095,1.74,5.96,0,3.84,baseTile);
 region(5.96,-.095,.24,10.25,0,3.84,baseTile);
 region(10.25,-.095,.24,12.62,0,3.84,flooring,0,true);
 region(12.62,-.095,.24,13.74,0,3.84,baseTile);
 part('roof',()=>{
   region(.01,H,0,4.68,H+.07,2.98,paint);region(4.68,H,0,13.98,H+.07,4.08,white);
   for(let [x,z,r] of [[2.02,1.44,.214],[4.85,.89,.137],[5.2,2.5,.07],[6.96,1.12,.103],[7.83,2.8,.074],[9.54,2.8,.074],[11.44,1.8,.192],[13.2,2.28,.090]]){
     disk(x,2.638,z,r,.062,white);disk(x,2.631,z,r-.006,.011,globe);
   }
   for(const [x,z,w] of [[1.94,2.725,3.4],[1.94,.256,3.4],[9.2,.26,2.0],[11.4,.256,2.18]]){
    box(x,H-.044,z,w,.088,.029,white);box(x,H-.019,z,w,.037,.093,white);
   }
 });
 for(let [x,z,w] of [[1.94,2.731,3.4],[1.94,.248,3.4],[9.2,.25,2],[11.4,.25,2.18]])box(x,.042,z,w,.084,.017,ivory,.002);
 for(let [x,z,d] of [[3.63,.99,1.5],[10.19,1.3,2.11],[10.31,1.3,2.11],[12.49,.54,.6]])box(x,.045,z,.018,.09,d,ivory,.003);
 local(13.655,0,2.04,0,-PI/2,0,()=>{
   drape(-1.136,1.155,0,true);drape(-1.18,-.91,.079,false);drape(.91,1.17,.079,false)
 });
 drape(2.18,3.63,.294,true);drape(1.968,2.311,.36,false);drape(3.37,3.591,.358,false);
 // Hinged door panels in individual local coordinates. Across their depth are two lever handles.
 function jamb(pos,yaw,w,d,type){
   local(...pos,0,yaw,0,()=>{
     for(const dx of [0,w])box(dx,1.055,0,.036,2.11,d,ivory,.003);
     box(w/2,2.103,0,w+.04,.046,d,ivory,.003);
     box(w/2,2.4075,0,w,.585,d-.039,wall);
     for(const side of [-1,1]){
       for(const xx of [-.014,w+.014])box(xx,1.067,side*d/2,.059,2.135,.015,paint,.003);
       box(w/2,2.126,side*d/2,w-.025,.058,.015,paint,.003);
     }
   });
   part(type,()=>local(0,0,0,0,yaw,0,()=>{
      box(w/2,1.047,0,w-.031,2.056,.041,paint,.005);
      for(const s of [-1,1]){
        let x=w-.116;
        rod([x,1.006,s*.02],[x,1.006,s*.035],.032,nickel,.032,24);
        rod([x,1.006,s*.035],[x,1.006,s*.078],.01,bronze);
        rod([x+.014,1.006,s*.079],[x-.11,1.006,s*.079],.011,nickel,.009);
        box(.074,1.058,s*.021,.005,1.985,.003,bronze);
      }
   }));
 }
 jamb(hinge,PI/2,.82,.162,'door');jamb(hinge2,PI/2,.77,.14,'secondDoor');jamb(slide,0,.62,.20,'bathDoor');
 region(4.60,0,1.58,4.64,2.70,1.74,wall);region(5.26,0,1.58,5.30,2.70,1.74,wall);
 box(4.55,1.35,3.41,.212,2.70,.8,wall);
 box(4.67,1.056,3.41,.048,2.11,.774,oak,.004);
 for(let z of [3.029,3.795])box(4.694,1.061,z,.042,2.12,.052,dark);
 box(4.695,2.11,3.41,.042,.052,.817,dark);box(4.714,1,3.688,.048,.286,.048,graphite,.005);
 rod([4.749,1,3.691],[4.749,1,3.542],.013,steel);
 // Beds: both 2 m long, widths supplied by their plan.
 function art(x,y,z,w,h,sign){
  local(x,y,z,0,sign===1?0:PI,0,()=>{
    local(0,0,0,0,PI/2,0,()=>frame(0,0,0,w,h));
    ball(-w*.167,h*.136,.013,.125*w,.125*w,.002,accent,28);
    surface(42,1,w,h*.5,(s,t)=>[(s-.5)*w,h*(-.499+t*(.3+.11*sin(s*5.1))),.017],sage);
    surface(42,1,w,h*.3,(s,t)=>[(s-.5)*w,h*(-.498+t*(.18-.091*sin(s*7.1))),.021],oak);
  });
 }
 function bed(x,z,w,dir){
   local(x,0,z,0,-dir*PI/2,0,()=>{
    box(1.06,.132,0,2,.248,w,oak,.036);
    box(1.06,.352,0,2,.205,w,sheet,.048);
    box(.043,.585,0,.084,.91,w+.048,flax,.035);
    piping(.086,.585,0,w-.02,.843,.054);
    const ww=w/2-.074;
    for(let h of [-1,1])cushion(.26,.668,h*w*.245,.474,ww+.05,.254,sheet,.31,h*.05);
    cushion(.46,.61,-.015,.31,.423,.179,canvas,.347,-.128);
    function quilt(s,t,v=false){const [X,Y,Z]=bedding(s,t,v);return [X-.33,Y,(Z-5.36)*w/1.8]}
    surface(83,94,1.96,w+.58,quilt,sheet,true);
    surface(7,93,.14,w+.53,(s,t)=>{let [x,y,z]=quilt(0,t);return [x-.031*sin(PI*s),y-.184*s,z]},sheet,true);
    surface(41,94,.46,w+.56,(s,t)=>quilt(s,t,true),weave,true);
    for(let s of [0,1])cord(Array.from({length:71},(_,i)=>quilt(s,i/70,true)),.009,weave,76);
    for(let k=0;k<47;k++){
     const [x,y,z]=quilt(1,k/46,true);
     cord([[x,y,z],[x+.03,y-.009,z],[x+.045,y-.017,z],[x+.05,y-.08+rand()*.02,z+rand()*.015]],.0041,weave,8)
    }
   });
   art(x,1.626,z+dir*.024,.748,.53,dir);
 }
 function nightstand(x,z,w,on){
    box(x,.434,z,w,.194,.377,oak,.005);
    box(x,.434,z+(z>1?-.195:.195),w-.015,.17,.019,joinery,.004);
    if(on){disk(x,.529,z,.064,.022,bronze);disk(x,.55,z,.031,.147,bronze);
     lathe(x,.691,z,[[0,0],[.114,0],[.115,.025],[.107,.063],[.09,.085],[.06,.103],[0,.116]],globe)}
    else{book(x,.532,z,.18,.22,.026,sage,-.08);cup(x,.558,z,true)}
 }
 closet(.84,1.49,2.5,5);
 bed(layout.mid,2.74,layout.bed,-1);nightstand(layout.mid+layout.bed/2+.305,2.511,.45,true);
 if(plan===1)nightstand(1.14,2.511,.442,false);
 bed(11.57,.24,1.5,1);nightstand(10.57,.46,.39,true);
 function longCabinet(x,z,w,n,sign=-1){local(x,0,z,0,sign>0?-PI/2:PI/2,0,()=>closet(0,0,w,n))}
 longCabinet(10.95,3.24,1.30,3);longCabinet(13.24,.84,1,2,1);longCabinet(9.20,3.24,2,4);
 // Desk and balcony laundry.
 box(11.96,.75,3.54,.72,.042,.6,oak,.006);
 box(12.306,.36,3.54,.026,.746,.6,joinery,.003);
 book(12.17,.773,3.545,.18,.223,.019,sage,.22);book(12.17,.797,3.545,.18,.223,.027,ivory,.056);
 vase(11.73,.772,3.669,2);sprigs(11.73,.88,3.669,.69);
 box(11.953,.431,3.157,.417,.073,.396,canvas,.031);
 for(let s of [-1,1])for(let t of [-1,1])rod([11.95+s*.189,.014,3.15+t*.179],[11.95+s*.146,.418,3.15+t*.14],.014,oak,.018);
 for(let s of [-1,1])rod([11.95+s*.166,.44,2.99],[11.95+s*.174,.794,2.936],.016,oak);
 box(11.95,.782,2.94,.411,.124,.037,oak,.015);
 local(13.038,0,3.54,0,-PI/2,0,()=>local(-6.42,0,-.428,0,0,0,()=>{
 box(6.421,.44,.428,.585,.838,.594,paint,.023);
 box(6.12,.77,.428,.025,.12,.56,ceramic,.009);
 box(6.103,.773,.354,.012,.067,.175,jet,.004);
 for(let j=0;j<4;j++)box(6.096,.768,.31+j*.019,.002,.009,.009,led);
 rod([6.08,.769,.566],[6.115,.769,.566],.039,steel,.039,32);
 for(const [x,r,m] of [[6.103,.224,steel],[6.092,.206,graphite],[6.082,.179,coat(0x28383c,'','metal')],[6.076,.136,coat(0x243039,'','stone')]])rod([x,.398,.425],[x+.023,.398,.425],r,m,r,60);
 box(6.419,.88,.426,.600,.038,.600,stone,.005);
 for(let j=0;j<3;j++)box(6.292,.92+.047*j,.374,.26,.046,.328,j===1?weave:canvas,.019);
 vase(6.567,.9,.529,2);sprigs(6.567,1.014,.529,.74);
 }));
 box(13.538,.443,3.538,.394,.884,.592,paint,.012);
 box(13.536,.899,3.538,.394,.028,.592,stone,.005);
 box(13.54,1.998,3.67,.393,1.394,.33,ivory,.003);
 box(13.036,2.22,3.67,.596,.95,.33,paint,.003);
 // Front hall storage, bench niche and fridge.
 longCabinet(5.72,3.24,.4,1);
 box(6.52,.205,3.565,1.2,.392,.53,oak,.006);box(6.52,.438,3.565,1.18,.075,.52,flax,.028);
 for(let s of [-1,1])box(6.52+s*.299,.226,3.292,.592,.33,.024,paint,.003);
 box(6.52,1.135,3.807,1.2,1.33,.052,oak);
 for(let i=0;i<36;i++)box(5.937+i*.0333,1.124,3.767,.017,1.323,.029,joinery,.003);
 box(6.52,2.222,3.622,1.195,.939,.43,ivory);
 for(let s of [-1,1])box(6.52+.298*s,2.222,3.388,.593,.921,.027,paint,.003);
 box(6.52,1.745,3.449,1.176,.012,.011,led);
 for(let s of [-1,0,1])rod([6.52+s*.293,1.48,3.757],[6.52+s*.293,1.509,3.685],.01,bronze,.016);
 box(7.54,1.003,3.565,.814,1.972,.538,graphite,.012);
 for(let s of [-1,1])for(let [y,h] of [[.418,.75],[1.393,1.178]]){
   box(7.54+s*.204,y,3.269,.402,h,.06,steel,.012);box(7.54+s*.029,y,3.231,.014,h*.8,.015,graphite,.003)
 }
 box(7.54,2.352,3.544,.825,.68,.591,ivory,.006);
 // Kitchen. Setbacks place the hob edge at 6.56 and the opposite face at 7.60.
 box(6.958,.06,.538,1.94,.12,.51,recess);box(6.958,.399,.53,1.976,.58,.564,joinery,.007);
 for(let j=0;j<3;j++)box(6.796+j*.464,.48,.826,.458,.747,.024,joinery,.003);
 // Cutout in worktop and brushed sink.
 region(5.96,.849,.24,6.701,.888,.84,stone,.004);region(7.396,.849,.24,7.96,.888,.84,stone,.004);
 for(let [a,b] of [[.24,.361],[.741,.84]])region(6.701,.849,a,7.396,.888,b,stone,.003);
 region(6.7,.691,.359,7.397,.707,.741,steel);
 for(let x of [6.7,7.396])box(x,.791,.551,.011,.204,.39,steel,.005);
 for(let z of [.36,.74])box(7.048,.791,z,.706,.201,.012,steel,.005);
 disk(7.068,.704,.544,.043,.006,graphite);
 local(7.03,.89,.316,0,-PI/2,0,()=>faucet(0,0,0,1.13));
 region(5.96,.021,.84,6.53,.86,1.74,joinery,.012);
 for(let y of [.215,.466,.72]){box(6.544,y,1.293,.027,.245,.869,joinery,.004);pull(6.558,y+.064,1.293,.223)}
 box(6.26,.868,1.29,.6,.039,.90,stone,.006);
 box(6.264,.896,1.281,.475,.014,.746,jet,.006);
 for(let z of [1.11,1.454]){
    disk(6.244,.905,z,.128,.014,steel);disk(6.244,.917,z,.087,.014,graphite);
    for(let j=0;j<6;j++)local(6.244,.933,z,0,j*PI/3,0,()=>box(.101,0,0,.096,.029,.009,graphite,.003));
    disk(6.456,.902,z,.024,.036,steel);
 }
 lathe(6.243,.947,1.111,[[0,0],[.083,0],[.109,.014],[.109,.096],[.105,.1],[.1,.003],[0,.003]],china);
 disk(6.243,1.05,1.111,.112,.008,china);disk(6.243,1.058,1.111,.025,.028,oak);
 for(let t of [-1,1])box(6.243,1.008,1.111+t*.125,.078,.013,.047,ivory,.005);
 box(6.139,2.196,1.29,.354,.994,.903,ivory);
 for(let z of [1.064,1.516])box(6.329,2.196,z,.029,.991,.447,paint,.003);
 box(6.235,1.656,1.29,.548,.083,.865,steel,.008);
 box(6.474,1.607,1.29,.02,.013,.701,led);box(6.418,1.609,1.29,.063,.007,.578,coal);
 box(5.963,1.249,1.29,.006,.727,.902,tile);
 vase(6.567,.889,.423,1);sprigs(6.567,1.03,.423,.854);cup(7.509,.889,.494,true);
 if(layout.locker){
   local(7.6,0,1.14,0,PI,0,()=>closet(0,0,.60,1));
 }else{
   box(7.907,.436,1.14,.578,.853,.589,graphite,.009);
   box(7.608,.465,1.14,.025,.748,.585,steel,.009);
   box(7.592,.781,1.14,.01,.056,.552,graphite,.004);
   for(let k=0;k<5;k++)disk(7.583,.785,1.296-k*.042,.009,.005,led);
   pull(7.594,.699,1.14,.374,-1);box(7.90,.868,1.14,.6,.04,.601,stone,.004);
 }
 box(7.90,.43,1.74,.588,.858,.591,ivory,.005);box(7.90,.868,1.74,.6,.04,.6,stone,.005);
 for(let y of [.257,.650])box(7.599,y,1.74,.02,.387,.586,joinery,.003);
 lathe(7.89,.89,1.777,[[0,0],[.051,0],[.108,.035],[.12,.067],[.116,.067],[.058,.02],[0,.01]],china);
 for(let j=0;j<3;j++)ball(7.89+.051*sin(2.09*j),.967,1.777+.051*cos(2.09*j),.043,.039,.044,j===1?accent:bisque);
 // Table and four stools. The drawn table outline is 1 m by .60 m.
 top(8.70,.737,1.74,.998,.042,.598,.033,oak);
 for(let s of [-1,1])for(let t of [-1,1]){
   rod([8.7+s*.438,0,1.74+t*.237],[8.7+s*.427,.721,1.74+t*.224],.022,oak,.031);
   let cx=8.7+s*.214,cz=1.74+t*.403;
   disk(cx,.412,cz,.146,.035,oak);disk(cx,.444,cz,.141,.028,canvas);
   for(let k=0;k<4;k++){
     let p=k*PI/2+.796;
     rod([cx+.178*cos(p),.008,cz+.178*sin(p)],[cx+.105*cos(p),.422,cz+.105*sin(p)],.014,oak,.019);
   }
 }
 vase(8.385,.759,1.705);sprigs(8.385,.885,1.705,.959);book(8.91,.761,1.728,.197,.233,.021,sage,-.115);cup(8.91,.784,1.73,true);
 part('roof',()=>{
   disk(8.643,2.628,1.74,.084,.069,bronze);disk(8.643,1.781,1.74,.008,.856,bronze);
   disk(8.643,1.765,1.74,.032,.126,bronze);
   lathe(8.643,1.623,1.74,[[0,0],[.138,0],[.18,.023],[.193,.061],[.18,.112],[.14,.146],[.027,.164],[0,.164]],globe);
 });
 // Sofa, upholstery, art.
 box(9.184,.201,.618,1.789,.261,.737,flax,.047);
 box(9.184,.555,.329,1.781,.617,.158,flax,.053);
 for(let s of [-1,1]){
    box(9.184+s*.836,.39,.626,.127,.553,.716,flax,.043);
    box(9.184+s*.387,.38,.67,.77,.16,.648,flax,.052);
    local(9.184+s*.385,.686,.471,0,-PI/2,0,()=>cushion(0,0,0,.502,.794,.217,flax,.131,-.028*s));
 }
 local(9.698,.64,.659,0,-PI/2-.283,0,()=>cushion(0,0,0,.356,.429,.192,weave,.317,-.143));
 art(9.189,1.606,.267,.919,.619,1);
 // Sanitary fixtures with a short optional unit in configuration two.
 const strip=coat(0xe8d9c5,'','tile');strip.palette=[0xe8d9c5,0x828859,0x85a6b4];
 for(let [x,a] of [[3.746,strip],[5.855,tile]])box(x,1.35,.91,.01,2.698,1.34,a);
 box(4.119,1.35,.246,.758,2.698,.009,strip);
 box(4.825,.717,.246,.65,1.43,.009,tile);
 box(4.825,2.459,.246,.65,.478,.009,tile);
 box(5.506,1.35,.246,.707,2.698,.009,tile);
 const vz=1.58-layout.vanity/2;
 local(5.631,0,vz,0,PI,0,()=>basin(0,.81,0,layout.vanity,.442));
 if(plan){box(5.633,1.349,.582,.44,2.692,.388,oak,.005);box(5.407,1.347,.582,.019,2.685,.378,paint,.003)}
 box(5.837,1.528,vz,.029,.835,.657,bronze,.014);
 box(5.819,1.528,vz,.008,.807,.625,coat(0xb8c1c2,'','mirror'));
 for(let s of [-1,1])box(5.823,1.528+s*.419,vz,.019,.016,.624,led);
 disk(5.714,.812,vz+.265,.034,.134,ceramic);disk(5.714,.945,vz+.265,.015,.027,steel);
 local(1.894,0,-7.658,0,0,0,()=>{
 box(2.932,.485,8.015,.397,.47,.197,ceramic,.063);
 box(2.932,.724,8.015,.4,.035,.199,ceramic,.017);
 disk(2.93,.742,8.015,.026,.004,steel);
 box(2.93,.191,8.21,.267,.382,.454,ceramic,.096);
 local(2.93,.236,8.335,0,0,0,()=>{
   const g=new T.SphereGeometry(1,38,25).scale(.202,.132,.28);
   mesh(g,ceramic,0,.034,0,[[1.59,.43]]);
   for(const [y,h,m] of [[.164,.022,ivory],[.192,.026,ceramic]])top(0,y,0,.376,h,.505,.18,m);
 });
 });
 for(let y of [.024,2.053])box(4.5,y,.906,.025,.028,1.323,steel,.002);
 for(let s of [-1,1]){
  box(4.50+s*.007,1.041,.909+s*.311,.009,2.014,.677,glass);
  box(4.50+s*.007,1.041,.909+s*.648,.02,2.014,.017,steel);
 }
 rod([4.554,.908,1.012],[4.554,1.21,1.012],.011,nickel);
 for(let y of [.941,1.175])rod([4.507,y,1.012],[4.554,y,1.012],.008,nickel);
 local(1.752,0,-8.826,0,0,0,()=>{
 rod([2.047,.876,9.65],[2.047,1.938,9.65],.013,steel);
 cord([[2.047,1.931,9.65],[2.069,2.014,9.65],[2.281,2.016,9.65],[2.306,1.962,9.65]],.012,steel);
 disk(2.306,1.939,9.65,.109,.023,steel,48);
 for(let k=0;k<20;k++)disk(2.306+.086*sin(TAU*k/20),1.936,9.65+.086*cos(TAU*k/20),.003,.004,graphite,7);
 rod([2.057,.893,9.515],[2.057,.893,9.785],.031,steel,.031,24);
 rod([2.116,1.532,9.567],[2.137,1.525,9.567],.054,steel,.054,30);
 rod([2.11,1.49,9.566],[2.086,1.283,9.566],.013,steel);
 cord([[2.086,1.287,9.566],[2.114,.57,9.534],[2.131,.487,9.683],[2.092,.847,9.699]],.006,steel,48);
 });box(4.121,.003,.337,.578,.006,.027,steel);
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

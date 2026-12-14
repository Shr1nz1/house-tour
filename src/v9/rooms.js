import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const {PI,cos,sin,pow,abs,max,min,sqrt}=Math, TAU=2*PI, vec=(...a)=>new T.Vector3(...a);
export const views={
 dining:{eye:[3.756,1.345,7.482],yaw:.952,pitch:-.145,fov:66},
 master:{eye:[2.92,1.45,6.56],yaw:-.779074,pitch:-.158,fov:52},
 second:{eye:[4.38,1.44,2.10],yaw:2.13,pitch:-.217,fov:67},
 balcony:{eye:[4.371,1.32,1.182],yaw:1.186,pitch:-.213,fov:70},
 kitchen:{eye:[4.83,1.43,8.10],yaw:2.592,pitch:-.135,fov:74},
 entry:{eye:[3.816,1.42,7.995],yaw:2.75,pitch:-.156,fov:72},
 bath:{eye:[3.16,1.364,8.926],yaw:-1.428,pitch:-.251,fov:92}
};
// Optional reverse views reveal the other side of narrow rooms.
export const detail={
 second:{name:'看组合柜',eye:[5.212,1.449,2.862],yaw:-2.086,pitch:-.103,fov:82},
 balcony:{name:'看通顶柜',eye:[5.81,1.306,1.068],yaw:-1.283,pitch:-.076,fov:74},
 bath:{name:'看坐便区',eye:[2.657,1.348,9.123],yaw:.254,pitch:-.652,fov:82},
 kitchen:{name:'看水槽',eye:[5.539,1.443,8.763],yaw:3.037,pitch:-.397,fov:72},
 entry:{name:'看鞋柜',eye:[3.772,1.316,8.238],yaw:2.622,pitch:-.41,fov:72},
 dining:{name:'看展示柜',eye:[4.032,1.418,7.309],yaw:.54,pitch:-.074,fov:64},
 master:{name:'看衣柜',eye:[2.863,1.473,5.422],yaw:-2.48,pitch:-.099,fov:67}
};
export const hinge=[3.265,0,7.52],swing=85*PI/180;
export const hinge2=[3.89,0,5.12],slide=[3.563,0,8.91],travel=.81;
export const plan={
 second:[3.52,1.51,6.66,4.91],balcony:[3.40,.12,6.78,1.27],
 entry:[3.52,7.66,4.59,10.04],kitchen:[4.59,7.90,6.66,10.04],bath:[1.98,7.9,3.28,10.04],
 smallBed:[4.64,3.16,6.64,4.51],desk:[6.06,1.76,6.66,3.16],shelves:[3.52,3.51,3.82,5.11],
 shoe:[4.52,8.83,4.82,10.04],vanity:[1.98,8.30,2.43,9.20],
 bench:[5.875,5.46,6.66,7.66],laundry:[6.18,.12,6.78,1.27],balconyCabinet:[3.4,.27,4.0,1.27],
 partition:[4.66,4.91,6.66,5.21],shower:[1.98,9.30,3.28,10.04],
 openings:{master:[6.66,7.56],second:[3.85,4.62],bath:[8.56,9.26],entry:[3.55,4.46]},
 master:[.24,3.29,3.28,7.66],dining:[3.52,5.21,6.66,7.66],
 passage:[3.28,6.70,3.52,7.52], bed:[.33,4.425,2.33,6.225],
 cabinet:[.24,7.06,2.34,7.66], top:[4.874,5.934,5.674,7.334]
};
// Shared coordinates in metres. x points right on the drawing, y up, z down on the drawing.
// This description constructs the seven spaces from primitives, splines and parametric surfaces.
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
 // Shell and stepped mouldings.
 region(.24,-.09,3.29,3.28,0,7.66,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(3.52,-.09,4.91,6.66,0,7.66,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(3.28,-.07,6.66,3.52,0,7.56,oak);
 region(3.52,-.09,7.66,4.59,0,10.04,coat(0xf8e2ce,'floor','wood',2.48),0,true);
 region(0,-.09,3.05,.24,2.70,7.90,wall);
 region(.24,-.09,7.66,3.52,2.70,7.90,wall);
 region(.24,-.09,3.05,.9,2.7,3.29,wall);region(2.40,-.09,3.05,3.52,2.7,3.29,wall);
 region(.9,-.09,3.05,2.4,.9,3.29,wall);region(.9,2.40,3.05,2.40,2.70,3.29,wall);
 region(3.28,-.09,3.29,3.52,2.7,6.66,wall);region(3.28,-.09,7.56,3.52,2.70,7.66,wall);
 region(3.28,2.1,6.66,3.52,2.70,7.56,wall);
 region(3.52,0,5.11,3.85,2.7,5.21,wall);region(3.85,2.1,5.11,4.62,2.70,5.21,wall);
 region(4.62,0,5.11,4.66,2.70,5.21,wall);
 region(6.66,-.09,4.91,6.90,2.7,7.90,wall);region(4.52,-.09,7.66,6.66,2.70,7.9,wall);
 region(3.28,-.09,7.9,3.52,2.7,8.56,wall);
 region(3.28,2.1,8.56,3.52,2.7,9.26,wall);
 region(3.28,-.09,9.26,3.52,2.7,10.04,wall);
 part('roof',()=>{
   region(0,2.70,3.05,3.52,2.80,7.90,paint);
   region(3.52,2.70,4.91,6.90,2.80,7.9,paint);
   region(1.74,2.70,7.90,6.9,2.80,10.28,paint);
   region(3.28,2.70,0,6.90,2.80,3.05,paint);
   region(3.52,2.70,3.05,6.90,2.80,4.91,paint);
   for(const [x,z,X,Z] of [plan.master,plan.dining,plan.second]){
    for(const [w,low,high] of [[.056,2.547,2.60],[.112,2.6,2.688]]){
     region(x,low,z,X,high,z+w,paint,.002);region(x,low,Z-w,X,high,Z,paint,.002);
     region(x,low,z+w,x+w,high,Z-w,paint,.002);region(X-w,low,z+w,X,high,Z-w,paint,.002);
    }
   }
 });
 for(const [x,z,X,Z] of [[.24,3.29,.253,7.06],[.253,3.29,3.268,3.303],[3.267,3.303,3.28,6.62],[3.52,5.21,3.533,6.62],[3.533,5.21,3.78,5.223],[4.52,7.646,6.65,7.66],[6.647,5.21,6.66,7.644],[2.34,7.644,3.28,7.66]])region(x,0,z,X,.085,Z,ivory,.002);
 // Master jamb, stop, threshold and inward-opening cream door, with lever and concealed roses.
 for(let z of [6.68,7.54]){
   box(3.40,1.044,z,.244,2.088,.04,ivory,.002);
   for(let x of [3.271,3.529])box(x,1.07,z+(z<7?-.022:.022),.02,2.14,.07,paint,.003);
 }
 for(let x of [3.271,3.529])box(x,2.103,7.11,.021,.074,.859,paint,.003);
 box(3.4,2.07,7.11,.244,.06,.82,ivory);
 for(let y of [.30,1.02,1.78]) disk(3.242,y,7.52,.011,.084,nickel);
 part('door',()=>{
   box(0,1.023,-.409,.041,2.026,.818,ivory,.0035);
   for(let s of [-1,1]){
    rod([s*.021,1,-.73],[s*.032,1,-.73],.028,nickel,.028,24);
    rod([s*.03,1,-.73],[s*.062,1,-.73],.011,nickel);
    box(s*.064,1,-.674,.019,.018,.134,nickel,.005);
    rod([s*.020, .925,-.73],[s*.027,.925,-.73],.017,nickel);
    box(s*.028, .925,-.73,.003,.016,.003,coal);
    for(const z of [-.756,-.062])box(s*.0208,1.022,z,.0018,1.91,.002,plaster);
   }
 });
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

 // PDF p3. 2200 mm bench including the shelf behind the backrest.
 box(6.527,.477,6.56,.266,.954,2.2,ivory,.005);
 box(6.523,.968,6.56,.27,.028,2.197,oak,.004,true);
 local(-.246,0,.10,0,0,0,()=>{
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
 });
 // Table centre from the vector drawing, including two seats tucked under the short ends.
 for(const s of [-1,1]){
   local(5.274,0,6.634+s*.741,0,s*PI*.5,0,()=>{
    for(let i of [-1,1])for(let j of [-1,1])rod([i*.174,.006,j*.178],[i*.151,.413,j*.158],.014,dark,.021);
    box(.012,.436,0,.398,.086,.432,canvas,.035);
    box(-.181,.648,0,.065,.417,.432,canvas,.031);
    piping(-.214,.655,0,.398,.379,.039,trim,.002)
   });
 }
 local(-.376,0,.174,0,0,0,()=>{
 // Dining table with curved edge and oak grain across the long side.
 top(5.65,.722,6.46,.793,.036,1.392,.075,oak);
 for(const x of [5.343,5.957])for(const z of [5.85,7.07])box(x,.353,z,.058,.706,.058,ivory,.006);
 for(const x of [5.345,5.955])box(x,.668,6.46,.042,.076,1.185,ivory,.003);
 for(const z of [5.849,7.071])box(5.65,.668,z,.576,.076,.046,ivory,.003);
 for(const z of [6.17,6.75]){
   local(.177,0,0,0,0,0,()=>{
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
   });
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
 // Second bedside cabinet and flush media panel.
 box(.465,.221,6.582,.445,.442,.443,ivory,.007);
 box(.465,.454,6.582,.45,.024,.45,oak,.004);
 for(let h of [.142,.331])box(.693,h,6.582,.016,.184,.427,paint,.003);
 book(.483,.467,6.586,.231,.158,.026,sage);
 box(3.216,1.337,5.325,.094,.617,1.086,coat(0x373330),.013);
 box(3.166,1.337,5.325,.008,.59,1.065,coat(0x25272b,'','stone'),.003);
 local(0,0,-.035,0,0,0,()=>{
 // Bed and soft goods. Duvet and throw use distinct shaped surfaces around the edges of the mattress.
 box(1.30,.069,5.36,1.945,.135,1.716,dark,.021);
 box(1.31,.171,5.36,2.12,.193,1.88,flax,.061);
 box(.304,.576,5.36,.111,.894,1.896,flax,.048);piping(.357,.576,5.36,1.82,.85,.04,trim,.0038);
 box(1.33,.333,5.36,2,.206,1.8,sheet,.063);
 cushion(.513,.663,4.914,.563,.823,.268,sheet,.284,-.035);
 cushion(.526,.651,5.812,.54,.874,.261,sheet,.24,.042);
 cushion(.727,.681,4.983,.464,.484,.224,cloth(0xa5a88d),.36,.106);
 cushion(.737,.696,5.768,.474,.483,.222,rust,.287,-.12);
 });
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
 local(0,0,-.035,0,0,0,()=>{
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
 });
 box(2.69,.006,5.29,.918,.012,1.80,oat,.005);
 for(let x of [2.289,2.31,3.075,3.095])box(x,.0121,5.29,.006,.001,1.776,trim);
 local(-.12,0,.206,0,0,0,()=>{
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
 });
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
 // Second bedroom, north loggia, south hall and wet rooms.
 const steel=coat(0xbab7ad,'','metal'),graphite=coat(0x242526),jet=coat(0x151718,'','stone'),
  ceramic=coat(0xfffbf3,'','stone'), stone=coat(0xf6eee2,'','stone'), tile=coat(0xede0cd,'','tile'),
  woodtile=coat(0xead3b7,'grain','tileFloor',1.96),glass=coat(0xe9f1ee,'','glass'),
  bright=coat(0xffffff,'','sky'),leather=coat(0xa06440,'','stone');
 const flooring=coat(0xf8e2ce,'floor','wood',2.48);
 region(3.52,-.09,1.51,6.66,0,4.91,flooring,0,true);
 region(4.12,-.09,1.27,6.06,0,1.51,oak);
 region(3.28,0,1.27,4.12,2.7,1.51,wall);
 region(6.06,0,1.27,6.9,2.7,1.51,wall);
 region(4.12,2.44,1.27,6.06,2.7,1.51,paint);
 region(3.28,0,1.51,3.52,2.7,3.05,wall);region(6.66,0,1.51,6.9,2.7,4.91,wall);
 for(const x of [4.126,6.054])box(x,1.22,1.392,.026,2.44,.271,ivory,.003);
 for(const z of [1.309,1.35,1.45,1.492])box(5.09,.002,z,1.92,.004,.011,nickel);
 box(5.09,2.435,1.39,1.94,.027,.263,ivory,.003);
 box(5.66,1.35,4.906,2,2.70,.008,wall);
 region(4.66,0,4.884,6.65,.085,4.902,ivory,.002);
 region(6.645,0,1.515,6.66,.085,4.88,ivory,.002);
 for(const x of [3.87,4.60]){
   box(x,1.05,5.16,.04,2.1,.104,ivory,.003);
   for(const z of [5.101,5.219])box(x,1.07,z,.067,2.14,.02,paint,.003);
 }
 for(const z of [5.101,5.219])box(4.235,2.103,z,.69,.074,.02,paint,.003);
 box(4.235,2.07,5.16,.69,.06,.10,ivory);
 for(const y of [.29,.98,1.78])disk(3.89,y,5.094,.01,.08,nickel);
 part('secondDoor',()=>{
   box(.344,1.023,0,.688,2.026,.041,ivory,.003);
   for(const s of [-1,1]){
     rod([.604,1,s*.022],[.604,1,s*.032],.027,nickel);
     rod([.604,1,s*.032],[.604,1,s*.065],.011,nickel);
     box(.549,1,s*.065,.13,.016,.017,nickel,.005);
     rod([.604,.921,s*.020],[.604,.921,s*.027],.017,nickel);
     for(const x of [.064,.626])box(x,1,s*.0209,.002,1.91,.0016,plaster);
   }
 });
 for(const z of [8.57,9.25])box(3.401,1.05,z,.246,2.1,.020,paint,.002);
 box(3.40,2.085,8.91,.246,.03,.66,paint,.002);
 box(3.57,2.131,8.505,.103,.082,1.684,ivory,.006);
 box(3.559,2.089,8.505,.052,.012,1.65,steel);
 part('bathDoor',()=>{
   box(0,1.048,0,.041,2.078,.79,ivory,.004);
   for(const s of [-1,1]){
    box(s*.022,1.015,.316,.006,.186,.036,nickel,.002);
    box(s*.0255,1.015,.316,.002,.155,.022,coal);
    for(const z of [-.354,.354])box(s*.021,1.055,z,.002,1.99,.002,plaster);
   }
 });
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
 closet(4.12,2.51,2,4);
 box(3.644,.43,4.31,.248,.86,1.60,ivory);
 box(3.644,2.24,4.31,.248,.92,1.60,ivory);
 for(let j=0;j<4;j++)for(const [y,h] of [[.465,.778],[2.242,.91]])box(3.803,y,3.71+j*.40,.028,h,.395,paint,.002);
 box(3.54,1.32,4.31,.04,.93,1.59,oak);
 for(const z of [3.52,4.31,5.095])box(3.67,1.32,z,.30,.945,.019,ivory);
 for(const y of [.87,1.335,1.774])box(3.67,y,4.31,.30,.022,1.6,oak,.002);
 for(const z of [3.72,4.49])for(let j=0;j<4;j++){
   const h=.184+.047*rand();box(3.714,1.346+h/2,z+j*.043,.19,h,.039,[sage,plaster,bisque,dark][j],.002);
 }
 for(const y of [.881,.91])book(3.725,y,4.57,.165,.235,.029,y<.90?coffee:ivory);
 vase(3.71,.882,3.897,1);vase(3.71,1.348,4.788,2);
 // 2.00 × 1.35 m mattress, padded headboard, folded knitted runner.
 box(5.65,.122,3.835,1.991,.237,1.36,oak,.023);
 box(5.64,.333,3.835,2,.206,1.35,sheet,.054);
 box(6.612,.58,3.835,.094,.921,1.394,flax,.034);piping(6.562,.58,3.835,1.337,.854,.044);
 local(6.97,0,3.835,0,PI,0,()=>{
   for(const z of [-.326,.326])cushion(.557,.642,z,.526,.65,.228,sheet,.28,.038);
   cushion(.747,.666,.01,.385,.434,.17,cloth(0xa2a287),.27,-.12);
   function duvet(s,t,blanket){
     const [x,y,z]=bedding(s,t,blanket);
     return [x,y,(z-5.36)*.75];
   }
   surface(84,99,1.96,1.96,duvet,sheet,true);
   surface(7,98,.14,1.96,(s,t)=>{const [x,y,z]=duvet(0,t);return [x-.03*sin(PI*s),y-.18*s,z]},sheet,true);
   surface(41,104,.46,1.93,(s,t)=>duvet(s,t,true),weave,true);
   for(const s of [0,1])cord(Array.from({length:81},(_,i)=>duvet(s,i/80,true)),.01,weave,86);
   for(let k=0;k<59;k++){
     const [x,y,z]=duvet(1,k/58,true);
     cord([[x,y,z],[x+.037,y-.009,z],[x+.065,y-.021,z],[x+.07,y-.087+rand()*.02,z+rand()*.015]],.0046,weave,8);
   }
 });
 frame(6.629,1.602,3.835,.63,.48);
 for(let j=0;j<3;j++){
   const z=3.84+.095*(j-1);
   cord([[6.615,1.429,z],[6.615,1.593,z+.036],[6.615,1.724,z-.012]],.0015,coffee);
   for(let i=0;i<5;i++)ball(6.613,1.5+i*.048,z+.015+.028*(i%2?-1:1),.002,.017,.033,sage,9);
 }
 box(6.453,.193,4.702,.369,.384,.37,ivory,.006);
 box(6.453,.395,4.702,.389,.022,.386,oak,.003);
 vase(6.419,.406,4.687,2);
 // Bedside writing desk and stitched leather chair.
 box(6.36,.732,2.46,.6,.036,1.40,oak,.007,true);
 box(6.374,.364,1.981,.564,.696,.423,ivory,.003);
 box(6.36,.357,3.135,.58,.714,.028,paint,.002);
 for(const y of [.16,.38,.60]){box(6.079,y,1.98,.026,.216,.416,paint,.003);pull(6.064,y,1.98,.133,-1)}
 for(const x of [5.57,5.931])for(const z of [2.373,2.78])rod([x,.005,z],[x,.409,z+(z>2.5?-.034:.034)],.017,dark,.023);
 box(5.759,.438,2.575,.444,.099,.48,leather,.04);
 box(5.552,.663,2.575,.078,.44,.475,leather,.033);
 rod([5.541,.859,2.332],[5.541,.859,2.818],.048,leather,.048,30);
 for(let i=0;i<4;i++)box(5.512,.653,2.421+i*.101,.003,.314,.002,coffee);
 disk(6.459,.751,2.056,.073,.016,bronze);
 disk(6.459,.767,2.056,.007,.24,bronze);
 lathe(6.459,1.006,2.056,[[0,0],[.125,0],[.123,.04],[.108,.073],[.089,.101],[.052,.121],[0,.131]],globe);
 vase(6.487,.75,2.933,2);sprigs(6.487,.863,2.933,.72);
 for(let j=0;j<2;j++)book(6.477,.75+.027*j,2.652,.157,.221,.027,j?ivory:coffee,.09*j);
 cup(6.354,.751,2.301,true);
 book(6.219,.751,2.581,.177,.282,.012,ivory,.021);
 rod([6.146,.768,2.625],[6.265,.768,2.582],.004,bronze);

 // All three wet areas use a world-aligned .6 × 1.2 m grout grid in the shader.
 for(const [a,b,c,d] of [plan.bath,plan.balcony,plan.kitchen])region(a,-.083,b,c,0,d,woodtile,0,true);
 region(3.28,-.08,8.56,3.52,0,9.26,stone);
 region(1.74,0,7.9,1.98,2.7,10.28,tile);
 region(1.98,0,7.894,3.28,2.7,7.903,tile);
 region(4.59,0,7.895,6.66,2.70,7.902,tile);
 region(6.66,0,7.90,6.9,2.70,10.28,tile);
 region(3.28,0,10.04,3.55,2.70,10.28,wall);
 region(3.55,2.1,10.04,4.46,2.70,10.28,wall);
 region(4.46,0,10.04,4.59,2.7,10.28,wall);
 for(const [a,b] of [[7.90,8.56],[9.26,10.04]])region(3.2799,0,a,3.282,2.70,b,tile);
 region(3.2799,2.1,8.56,3.282,2.70,9.26,tile);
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
 function south(x,w,lo,hi,a,b){
   region(a,0,10.04,x-w/2,2.7,10.28,tile);
   region(x+w/2,0,10.04,b,2.70,10.28,tile);
   region(x-w/2,0,10.04,x+w/2,lo,10.28,tile);
   region(x-w/2,hi,10.04,x+w/2,2.70,10.28,tile);
   box(x,lo,10.144,w+.04,.032,.278,stone,.002);
   windowFrame(x,(lo+hi)*.5,10.166,w,hi-lo,x>4);
   part('sky',()=>box(x,(lo+hi)/2,10.292,w+.48,hi-lo+.57,.01,bright));
 }
 south(5.626,.8,1.05,2.20,4.59,6.66);south(2.58,.6,1.45,2.30,1.98,3.28);
 region(3.28,-.085,0,6.9,.85,.12,tile);region(3.28,2.40,0,6.9,2.7,.12,wall);
 for(const x of [3.34,6.84]){
   box(x,.424,.695,.12,.85,1.15,tile);
   box(x,2.55,.695,.12,.3,1.15,wall);
   local(x,1.625,.695,0,PI/2,0,()=>windowFrame(0,0,0,1.152,1.55));
   part('sky',()=>box(x+(x>5?.075:-.075),1.625,.695,.01,1.68,1.32,bright))
 }
 for(let j=0;j<3;j++)windowFrame(3.883+j*1.207,1.625,.064,1.208,1.55);
 box(5.09,.85,.081,3.395,.023,.162,stone,.003);
 part('sky',()=>box(5.09,1.625,-.008,3.63,1.56,.009,bright));
 part('roof',()=>{
   for(const [x,z,r] of [[5.13,.69,.146],[5.25,8.85,.163],[3.976,8.59,.069],[2.75,8.85,.109],[5.08,3.06,.19]]){
     disk(x,2.65,z,r,.05,ivory);disk(x,2.642,z,r-.01,.009,led,44)
   }
 });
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
 // Laundry. Recessed circular door, dial, folded towels, potted stems.
 closet(4,.77,1,2);
 local(.061,0,-.006,0,0,0,()=>{
 box(6.421,.44,.428,.585,.838,.594,paint,.023);
 box(6.12,.77,.428,.025,.12,.56,ceramic,.009);
 box(6.103,.773,.354,.012,.067,.175,jet,.004);
 for(let j=0;j<4;j++)box(6.096,.768,.31+j*.019,.002,.009,.009,led);
 rod([6.08,.769,.566],[6.115,.769,.566],.039,steel,.039,32);
 for(const [x,r,m] of [[6.103,.224,steel],[6.092,.206,graphite],[6.082,.179,coat(0x28383c,'','metal')],[6.076,.136,coat(0x243039,'','stone')]])rod([x,.398,.425],[x+.023,.398,.425],r,m,r,60);
 box(6.419,.88,.426,.600,.038,.600,stone,.005);
 for(let j=0;j<3;j++)box(6.292,.92+.047*j,.374,.26,.046,.328,j===1?weave:canvas,.019);
 vase(6.567,.9,.529,2);sprigs(6.567,1.014,.529,.74);
 });
 local(6.48,0,.995,0,PI,0,()=>basin(0,.832,0,.55,.60));
 // Shoe storage below the sightline, no wall between the front door and the kitchen.
 box(4.67,.035,9.435,.265,.07,1.18,recess);
 box(4.68,.533,9.435,.28,.926,1.21,ivory,.003);
 for(let j=0;j<4;j++)box(4.53,.534,8.98125+j*.3025,.02,.914,.2985,paint,.002);
 box(4.67,1.008,9.435,.30,.024,1.21,oak,.003,true);
 local(.105,0,0,0,0,0,()=>{
 vase(4.572,1.021,9.784,1);sprigs(4.572,1.183,9.784,.98);
 top(4.568,1.032,9.416,.152,.024,.233,.019,bisque);
 cord(Array.from({length:16},(_,k)=>[4.549+.021*sin(k*PI/8),1.047,9.432+.021*cos(k*PI/8)]),.0017,bronze,18,true);
 box(4.557,1.048,9.395,.014,.005,.044,bronze);
 });
 local(.030,0,0,0,0,0,()=>{
 const oakDoor=coat(0xbe8759,'grain','wood',1.35);
 box(3.975,.002,10.109,.91,.012,.141,dark);
 box(3.975,1.045,10.118,.89,2.09,.082,oakDoor,0,true);
 for(const x of [3.538,4.412])box(x,1.062,10.053,.072,2.124,.138,oakDoor,.003,true);
 box(3.975,2.071,10.047,.808,.087,.14,oakDoor,.002);
 for(const [y,h] of [[.399,.549],[.847,.218],[1.506,.875]]){
   for(const s of [-1,1]){
    box(3.975+s*.332,y,10.067,.022,h,.029,oakDoor,.005,true);
    box(3.975,y+s*h*.5,10.067,.686,.022,.029,oakDoor,.005)
   }
 }
 for(const [x,y,r] of [[4.27,.991,.03],[4.27,.91,.025],[3.975,1.56,.014]])rod([x,y,10.039],[x,y,10.079],r,bronze,r,24);
 rod([4.27,.991,10.039],[4.146,.991,10.039],.011,nickel);

 });
 // 200 mm corner returns on the furnished drawing.
 region(1.98,0,9.84,2.18,2.7,10.04,tile,.002);
 region(6.46,.87,9.84,6.66,2.7,10.04,tile,.002);
 // L kitchen. Stainless bowl cut-out, gas rings, brushed pulls and task lighting.
 box(6.37,.935,8.3,.564,1.83,.774,ivory,.025);
 for(const [y,h] of [[.304,.545],[1.23,1.275]]){
   box(6.069,y,8.305,.068,h,.793,ceramic,.021);
   cord([[6.034,y+.146,8.581],[5.996,y+.128,8.581],[5.996,y-.128,8.581],[6.034,y-.146,8.581]],.009,nickel,22);
 }
 for(const [x,z,w,h,l,b] of [[6.31,8.30,.80,.803,.593,1.895],[6.488,8.986,.56,.901,.326,1.45]]){
   box(x,b+h/2,z,l,h,w,ivory);
   for(let j of [-1,1]){
     box(x-l/2-.012,b+h/2,z+j*w/4,.027,h-.004,w/2-.004,paint,.003);
     pull(x-l/2-.026,b+.046,z+j*w/4,.125,-1)
   }
 }
 box(6.351,1.444,8.987,.02,.009,.519,led);
 region(6.083,.082,8.708,6.659,.84,10.04,graphite);
 region(4.82,.082,9.47,6.083,.698,10.04,graphite);
 region(6.14,0,8.72,6.66,.082,10.04,jet);region(4.85,0,9.51,6.14,.082,10.04,jet);
 region(6.056,.84,8.704,6.66,.87,10.04,stone,.003);
 for(const [x,z,X,Z] of [[4.82,9.44,5.1,10.04],[5.74,9.435,6.056,10.04],[5.10,9.435,5.74,9.54],[5.1,9.94,5.74,10.04]])region(x,.84,z,X,.87,Z,stone,.001);
 for(let i=0;i<3;i++){
   const a=8.831+.243*i;
   box(6.074,.457,a,.028,.75,.239,graphite,.003);
   pull(6.059,.777,a,.143,-1);
   const x=5.0265+i*.413;
   box(x,.457,9.454,.409,.75,.026,graphite,.003);
   local(x,.777,9.44,0,PI/2,0,()=>pull(0,0,0,.191));
 }
 box(5.42,.709,9.74,.644,.016,.408,steel,.003);
 for(const s of [-1,1]){
  box(5.42+.316*s,.793,9.74,.008,.162,.40,steel);
  box(5.42,.793,9.74+.196*s,.634,.162,.008,steel);
  box(5.42+.321*s,.872,9.74,.021,.006,.421,steel,.002);
  box(5.42,.872,9.74+.20*s,.641,.006,.021,steel,.002);
 }
 disk(5.445,.717,9.817,.039,.002,graphite);
 local(5.42,.871,9.989,0,PI/2,0,()=>faucet(0,0,0,1.08));
 box(6.352,.881,9.546,.507,.021,.55,jet,.008);
 for(const z of [9.416,9.674]){
  disk(6.376,.892,z,.093,.009,graphite,40);
  disk(6.376,.902,z,.059,.017,steel,36);disk(6.376,.919,z,.057,.004,jet,36);
  for(let k=0;k<4;k++)local(6.376,.914,z,0,k*PI/2,0,()=>box(.084,.008,0,.058,.032,.009,graphite,.002));
  disk(6.154,.893,z,.02,.023,graphite);box(6.154,.918,z,.012,.003,.002,paint);
  disk(6.207,1.444,z,.047,.01,led);
 }
 box(6.37,1.489,9.55,.575,.072,.566,steel,.006);
 box(6.484,1.624,9.55,.332,.21,.33,steel,.003);
 box(6.487,2.202,9.55,.306,.951,.31,steel,.002);
 for(let j=0;j<5;j++)rod([6.074,1.49,9.47+j*.033],[6.093,1.49,9.47+j*.033],.007,graphite);
 for(const z of [9.276,9.823])box(6.37,1.447,z,.544,.012,.01,steel);
 for(let i=0;i<3;i++)box(6.412+i*.032,1.443,9.553,.012,.013,.531,graphite);
 // Sloping stainless extractor canopy, from the filter rails to the flue.
 for(const sign of [-1,1]){
   surface(2,2,.56,.21,(u,v)=>[6.37+.114*v+(u-.5)*(.57-.238*v),1.52+.129*v,9.55+sign*(.282-.117*v)],steel,sign<0);
   surface(2,2,.56,.21,(u,v)=>[6.37+.114*v+sign*(.285-.119*v),1.52+.129*v,9.55+(u-.5)*(.564-.234*v)],steel,sign>0)
 }
 vase(5.327,1.067,10.095,2);sprigs(5.327,1.163,10.095,.49);
 local(5.96,1.033,9.975,-.091,-.13,0,()=>box(0,0,0,.233,.325,.019,oak,.009,true));
 lathe(6.156,.87,9.945,[[0,0],[.035,0],[.035,.16],[.012,.188],[.012,.251],[0,.251]],coat(0x955b18,'','stone'));
 disk(6.156,1.103,9.945,.016,.026,jet);
 for(let x of [4.984,5.096]){
  disk(x,.87,9.932,.046,.105,ceramic);disk(x,.976,9.932,.045,.013,oak);
 }
 surface(32,40,.19,.303,(u,v)=>[5.061+.157*u,.875-.306*max(0,v-.38)+.004*sin(u*16),9.536-.111*min(1,v/.38)+.005*cos(17*u)],flax);
 // Bathroom. Vanity and towel opposite the door. WC on the right and shower by the window.
 basin(2.205,.849,8.75,.90,.45);
 box(2.012,1.49,8.755,.031,.733,.852,nickel,.004);
 box(2.031,1.49,8.755,.005,.71,.832,coat(0xd4d7cf,'','mirror'));
 for(let s of [-1,1]){
   box(2.002,1.49+.367*s,8.755,.009,.006,.846,led);
   box(2.002,1.49,8.755+.431*s,.009,.709,.005,led);
 }
 pull(2.430,.755,8.977,.35);
 surface(42,41,.227,.276,(u,v)=>[2.470+.004*cos(31*u+2*v)+.007*sin(15*u),.757-v*.28+.004*sin(9*u)*v,8.865+u*.229],canvas);
 const amber=coat(0x733d15,'','stone');
 disk(2.085,.849,9.092,.038,.137,amber);disk(2.085,.986,9.092,.019,.031,graphite);
 box(2.085,1.018,9.106,.016,.009,.065,jet);
 disk(2.091,.85,8.42,.038,.094,ceramic);
 rod([2.091,.897,8.416],[2.112,1.029,8.391],.005,oak);
 box(2.932,.485,8.015,.397,.47,.197,ceramic,.063);
 box(2.932,.724,8.015,.4,.035,.199,ceramic,.017);
 disk(2.93,.742,8.015,.026,.004,steel);
 box(2.93,.191,8.21,.267,.382,.454,ceramic,.096);
 local(2.93,.236,8.335,0,0,0,()=>{
   const g=new T.SphereGeometry(1,38,25).scale(.202,.132,.28);
   mesh(g,ceramic,0,.034,0,[[1.59,.43]]);
   for(const [y,h,m] of [[.164,.022,ivory],[.192,.026,ceramic]])top(0,y,0,.376,h,.505,.18,m);
 });
 box(2.63,.014,9.325,1.296,.028,.050,steel,.003);
 box(2.63,2.093,9.325,1.296,.029,.050,steel,.002);
 for(const [x,z] of [[2.32,9.314],[2.94,9.336]]){
  box(x,1.06,z,.66,2.046,.009,glass);
  for(const s of [-1,1])box(x+s*.324,1.056,z,.012,2.055,.017,steel);
 }
 rod([2.653,.913,9.271],[2.653,1.238,9.271],.009,nickel);
 for(let y of [.947,1.20])rod([2.653,y,9.271],[2.653,y,9.314],.008,nickel);
 rod([2.047,.876,9.65],[2.047,1.938,9.65],.013,steel);
 cord([[2.047,1.931,9.65],[2.069,2.014,9.65],[2.281,2.016,9.65],[2.306,1.962,9.65]],.012,steel);
 disk(2.306,1.939,9.65,.109,.023,steel,48);
 for(let k=0;k<20;k++)disk(2.306+.086*sin(TAU*k/20),1.936,9.65+.086*cos(TAU*k/20),.003,.004,graphite,7);
 rod([2.057,.893,9.515],[2.057,.893,9.785],.031,steel,.031,24);
 rod([2.116,1.532,9.567],[2.137,1.525,9.567],.054,steel,.054,30);
 rod([2.11,1.49,9.566],[2.086,1.283,9.566],.013,steel);
 cord([[2.086,1.287,9.566],[2.114,.57,9.534],[2.131,.487,9.683],[2.092,.847,9.699]],.006,steel,48);
 box(2.63,.003,9.965,.698,.006,.029,steel);
 // Deterministic atlas layout, sorted by height. One texel of edge inset plus dilation.
 const size=3584;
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

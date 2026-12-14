import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hinge,hinge2,slide} from './rooms.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
// Packed scalar irradiances let the same 3D scene crossfade between the two lighting setups.
const vertexShader=`
attribute vec2 uv1;
attribute vec3 pigment,woodtone,seaglass;
uniform float look;
attribute float surface;
varying vec2 tile,lightUV;
varying vec3 world,N,base;
varying float style;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 world=p.xyz; N=mat3(modelMatrix)*normal; tile=uv; lightUV=uv1; base=look<.5?pigment:(look<1.5?woodtone:seaglass); style=surface;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragmentShader=`
uniform sampler2D field,paper,garden,blue;
uniform vec3 tint;
uniform float night,look;
varying vec2 tile,lightUV;
varying vec3 world,N,base;
varying float style;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
}
float sq(float x){return x*x;}
float lobe(vec3 n,vec3 view,vec3 dir,float p){return pow(max(dot(n,normalize(view+dir)),0.),p);}
void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 view=normalize(cameraPosition-world);
 int s=int(style+.5);
 vec3 lm=texture2D(field,lightUV).rgb;
 float ao=clamp(lm.r,0.,1.),day=4.*sq(lm.g),local=4.*sq(lm.b);
 vec3 tex=base;float alpha=1.;
 float grain=hash(gl_FragCoord.xy)-.5;
 #ifdef TEXTURE
   vec3 pix=texture2D(paper,tile).rgb;
   tex*=pow(pix*tint,vec3(2.05));
 #endif
 #ifdef DOOR
  ao=.9-.28*exp(-min(world.y,abs(world.y-2.1))*6.);
  day=.224;local=.136;
 #endif

 bool bath=world.x>3.7&&world.x<5.90&&world.z<1.708;
 bool bed=world.x<4.30, right=world.x>10.245;
 vec3 win=bath?vec3(4.825,1.83,.145):bed?vec3(2.94,1.575,.143):right?vec3(13.81,1.565,2.04):vec3(6.86,1.655,.147);
 vec3 lamp=bath?vec3(5.82,1.72,1.10):bed?vec3(3.101,.81,2.511):right?vec3(10.57,.81,.46):world.x<6.88?vec3(6.52,1.7,3.45):vec3(8.643,1.635,1.74);
 float fres=pow(1.-abs(dot(n,view)),3.);
 float soft=pow(ao,1.07)*.932+.068;
 vec3 hemi=mix(vec3(.83,.71,.585),vec3(1.14,1.11,1.062),n.y*.5+.5);
 vec3 ambient=soft*hemi*mix(vec3(.589,.547,.497),vec3(.166,.117,.099),night);
 vec3 beam=mix(mix(vec3(1.04,1.00,.935),vec3(1.23,.928,.613),smoothstep(.5,1.50,day)),vec3(.069,.142,.344),night);
 vec3 warm=mix(vec3(.510,.279,.118),vec3(1.56,.819,.347),night);
 vec3 skyVector=win-world;
 float glow=soft*max(0.,dot(n,normalize(skyVector)))*2.5/(.64+dot(skyVector,skyVector));
 float lightLevel=mix(day,.92*glow+.08*day,night);
 vec3 irradiance=ambient+beam*lightLevel*.81+warm*local;
 vec3 toward=normalize(skyVector);
 vec3 bulb=normalize(lamp-world);
 float rough=s==2?44.:s==3?65.:s==4?26.:18.;
 vec3 spec=beam*(.13+lightLevel)*lobe(n,view,toward,rough)+warm*(.12+local)*lobe(n,view,bulb,rough);
 float mult=s==2?.21:s==3?.52:s==4?.092:s==5?.014:.032;
 if(s==1)tex*=1.+.041*grain+.011*(noise(tile*74.)-.5);
 if(s==4)tex*=.982+.019*noise(tile*326.);
 if(s==5){
   vec2 f=tile*148.;vec2 fw=fwidth(f);
   float yarn=mix(sin(f.x*6.28)+sin(f.y*6.28),0.,smoothstep(.2,1.45,max(fw.x,fw.y)));
   tex*=1.+.036*yarn+.109*grain+.069*(noise(tile*110.)-.5);
 }
 vec3 color=tex*irradiance+mult*spec;
 if(s==5)color+=fres*.16*irradiance;
 else color+=.035*soft*fres*irradiance;
 if(s==3){
   vec3 r=reflect(-view,n);
   float stripe=smoothstep(.80,1.,cos(r.y*10.+r.x*7.));
   color=tex*(irradiance*.42+(.24+.74*stripe)*mix(1.,.54,night)) +spec*1.5+fres*.13;
 }
 if(s==6)color=vec3(4.2,2.05,.64);
 if(s==7)color=mix(vec3(1.09,.847,.682),vec3(.66,.43,.303),night)*(.8+.21*n.y)+vec3(1.8,1.2,.6)*pow(max(-n.y,0.),3.);
 if(s==8)color=vec3(2.18,1.33,.625)*(.91+.20*dot(n,view)+.22*sin(54.*atan(world.x-.42,world.z-4.247)));
 if(s==9){
   // Parallax comes from the ray direction and a small offset between windows.
   vec2 coord=vec2(atan(-view.x,view.z),-asin(clamp(view.y,-1.,1.)));
   if(right)coord.x=atan(-view.z,-view.x);
   vec2 uv=vec2(right?.57:bath?.33:.43,.476)+vec2(.201,.352)*coord;
   uv+=vec2((world.x-4.)*.013,world.y*.026);
   if(bath)uv+=vec2(grain,hash(gl_FragCoord.yx)-.5)*.069;
   float blur=bath?5.:1.45;
   vec3 daylight=texture2D(garden,uv,blur).rgb;
   vec3 dusk=texture2D(blue,uv,blur).rgb;
   vec3 sunlit=pow(daylight,vec3(2.03))*1.78+vec3(.106,.114,.105);
   vec3 evening=pow(dusk,vec3(2.04))*1.085+vec3(.006,.012,.022);
   color=mix(sunlit,evening,night);
   if(bath)color=mix(color,mix(vec3(1.3,1.28,1.18),vec3(.05,.135,.28),night),.54)+grain*.092;
 }
 if(s==10){
   float v= .54+.50*abs(n.z)+.049*grain;
   float lit=smoothstep(.68,1.31,world.y);
   color=mix(mix(vec3(.61,.452,.315),vec3(1.60,1.455,1.203),lit),mix(vec3(.195,.139,.12),vec3(.137,.245,.464),lit),night)*v*v;
   alpha=.55+.28*(1.-abs(dot(n,view)))+.048*grain;
 }
 if(s==11){
   vec3 r=reflect(-view,n);
   float streak=pow(max(0.,cos(r.x*6.+r.y*2.)),14.);
   alpha=.058+.13*streak+.44*fres;
   color=mix(vec3(.67,.739,.69),vec3(.283,.345,.364),night)+streak*.17;
 }
 if(s==12||s==13){
   vec2 cell;
   if(s==13)cell=(world.xz-(right?vec2(12.62,.24):bath?vec2(3.74,.24):vec2(4.68,.24)))/vec2(.6,1.2);
   else cell=vec2(abs(n.x)>.6?world.z-.106:world.x-.31,world.y)/vec2(1.2,.6);
   if(s==12&&look>.5&&world.x<4.505)cell=vec2(abs(n.x)>.6?world.z:world.x,world.y)/vec2(.079,.256);
   vec2 filterWidth=max(fwidth(cell),vec2(.0001));
   vec2 edge=1.-smoothstep(vec2(0.),filterWidth*.7+vec2(.0014,.0008),.5-abs(fract(cell)-.5));
   float grout=max(edge.x,edge.y);
   color=color*(.98+.042*hash(floor(cell))-.16*grout+.022*grain)+spec*.085;
 }
 // Gentle shoulder preserves the highlights of painted joinery and fabric.
 color=max(color,vec3(.001));
 vec3 shoulder=max(color-.69,0.);
 color=min(color,vec3(.69))+.31*shoulder/(shoulder+.31);
 color=pow(color,vec3(.454545));
 gl_FragColor=vec4(color+grain*.007,alpha);
}`;
const styles=['matte','plaster','stone','metal','wood','cloth','led','globe','shade','sky','sheer','glass','tile','tileFloor'];
export async function prepare(scene,model,plan,base='./tex/'){
 const look={value:0};
 const loader=new T.TextureLoader();
 const keys=['floor','grain','linen','cotton','all-light','garden','blue'];
 const textures=Object.fromEntries(await Promise.all(keys.map(async key=>{
   const t=await loader.loadAsync(base+(key==='all-light'?'light'+plan:key)+'.webp');
   if(key==='all-light'){t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter}
   else{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
   return [key,t]
 })));
 const groups=new Map(),night={value:0};
 const door=new T.Group(),secondDoor=new T.Group(),bathDoor=new T.Group(),roof=new T.Group(),home=new T.Group();
 door.position.set(...hinge);secondDoor.position.set(...hinge2);bathDoor.position.set(...slide);
 const doors={master:door,second:secondDoor,bath:bathDoor};
 scene.add(...Object.values(doors),roof,home);
 const matrix={home,door,secondDoor,bathDoor,sky:home,roof};
 const clear=m=>m.type==='sheer'||m.type==='glass';
 // Reflect only near the vanity. The other materials output display-referred colours.
 const mirror=new Reflector(new T.PlaneGeometry(.624,.806),{
  textureWidth:640,textureHeight:640,multisample:0,color:0xb4b8b5,clipBias:.002,
  shader:{...Reflector.ReflectorShader,fragmentShader:Reflector.ReflectorShader.fragmentShader.replace('#include <colorspace_fragment>','')}
 });
 mirror.position.set(5.81,1.528,plan?1.18:.985);mirror.rotation.y=-Math.PI*.5;
 home.add(mirror);
 const tint={floor:1.17,grain:1.08,linen:1.244,cotton:1.23};
 for(const {g,m,parent} of model.objs){
   if(m.type==='mirror'){g.dispose();continue}
   const key=parent+':'+m.tex+(clear(m)?m.type:'');
   if(!groups.has(key))groups.set(key,{parent,m,meshes:[]});
   const n=g.attributes.position.count;
   const names=['pigment','woodtone','seaglass'];
   for(let j=0;j<3;j++){
     const colors=new Float32Array(n*3),color=new T.Color(m.palette?.[j]??m.rgb);
     for(let i=0;i<n;i++)color.toArray(colors,i*3);
     g.setAttribute(names[j],new T.BufferAttribute(colors,3));
   }
   g.setAttribute('surface',new T.BufferAttribute(new Float32Array(n).fill(styles.indexOf(m.type)),1));
   groups.get(key).meshes.push(g)
 }
 for(const {parent,m,meshes} of groups.values()){
   const sheer=clear(m),defines={};
   if(m.tex)defines.TEXTURE=1;
   if(Object.values(doors).includes(matrix[parent]))defines.DOOR=1;
   const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:sheer,depthWrite:!sheer,vertexShader,fragmentShader,defines,
     uniforms:{look,garden:{value:textures.garden},blue:{value:textures.blue},field:{value:textures["all-light"]},paper:{value:textures[m.tex]||null},night,tint:{value:new T.Vector3().setScalar(tint[m.tex]||1)}}});
   mat.forceSinglePass=true;
   const mesh=new T.Mesh(mergeGeometries(meshes),mat);
   matrix[parent].add(mesh);
   for(const g of meshes)g.dispose()
 }
 model.objs.length=0;model.charts.length=0;
 function dispose(){
  for(const obj of [home,roof,...Object.values(doors)]){
    obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
    scene.remove(obj);
  }
  for(const t of Object.values(textures))t.dispose();
  mirror.getRenderTarget().dispose();
 }
 return {doors:{left:door,right:secondDoor,bath:bathDoor},roof,night,look,home,mirror,dispose};
}

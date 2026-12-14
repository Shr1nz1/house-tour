import * as T from 'three';
import { build,views,detail,swing,slide,travel } from './rooms.js';
import { prepare } from './light.js';
import { valid,roomAt,route,neighbors,idle,connect } from './path.js';
const $=s=>document.querySelector(s),clamp=T.MathUtils.clamp,pi=Math.PI;
const ease=x=>x*x*(3-2*x),rad=x=>x*pi/180;
const mix=(x,y,t)=>x+(y-x)*t,turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const vec=a=>new T.Vector3(...a),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
export async function init(onRoom,labels){
 const canvas=$('#view'),scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.025,48);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setClearColor(0xedeae2);
 const {doors,roof,night,home,mirror}=await prepare(scene,build());
 const ray=new T.Raycaster(),keys=new Set(),pad=[0,0];
 const open=$('#open'),pass=$('#pass'),portal=$('#portal'),bird=$('#bird');
 let active=false,room='dining',yaw=0,pitch=0,zoom=62,drag=null,busy=false,looking=false,over=false;
 let angle=0,tilt=1.12,radius=9,sky=0,stamp=0,play=0,last=0;
 const state=idle(),where=$('#where'),routes=$('#routes');
 let target='master',other=false;
 const alt=$('#otherView');
 const preset=()=>other?detail[room]:views[room];
 alt.onclick=()=>{
   if(!active||busy||over)return;
   clearInput();looking=false;other=!other;jump(preset());sync();draw()
 };
 const trip=()=>route(room,target);
 function placeDoors(){
   doors.master.rotation.y=state.master*swing;doors.second.rotation.y=state.second*swing;
   doors.bath.position.z=slide[2]-state.bath*travel;
   $('#mapDoor').setAttribute('transform','rotate('+(-85*state.master)+' 328 752)');
   $('#mapSecond').setAttribute('transform','rotate('+(-85*state.second)+' 389 512)');
   $('#mapBath').setAttribute('transform','translate(0 '+(-100*travel*state.bath)+')');
 }
 function sync(){
   const {gate}=trip(),ready=!gate||state[gate]===1;
   where.value=room;where.disabled=busy;
   alt.hidden=over;alt.disabled=busy;
   alt.setAttribute('aria-pressed',other);
   alt.querySelector('span').textContent=other?'回到原位':detail[room].name;
   routes.replaceChildren();
   for(const id of neighbors[room]){
     const b=document.createElement('button');
     b.textContent=labels[id];b.disabled=busy;b.setAttribute('aria-pressed',id===target);
     b.onclick=()=>{if(!busy){target=id;looking=false;sync();draw()}};
     routes.append(b)
   }
   routes.hidden=over||neighbors[room].length<=1;
   open.hidden=over||!gate;open.disabled=busy;pass.disabled=busy||!ready;bird.disabled=$('#reset').disabled=busy;
   if(gate)open.querySelector('span').textContent=(ready?'关闭':gate==='bath'?'推开':'打开')+labels[gate]+'门';
   open.setAttribute('aria-pressed',ready);
   placeDoors();
   document.querySelectorAll('[data-map]').forEach(el=>el.classList.toggle('here',el.dataset.map===room));
   $('#help').textContent=over?'拖动旋转 · 滚轮缩放':(busy?'正在移动…':looking&&ready?'点击门口的绿色箭头通行':matchMedia('(pointer:coarse)').matches?'拖动环视 · 左下角摇杆移动':'拖动环视 · 点击地面或用方向键移动');
   pass.querySelector('span').textContent=portal.querySelector('span').textContent=(['master','bath','balcony','kitchen'].includes(room)?'返回':'进入')+labels[target];
   portal.hidden=true;pass.hidden=over;$('#joy').hidden=over;$('#down').hidden=!over;$('.mapPane').hidden=over;
   bird.setAttribute('aria-pressed',over);$('#bird span').textContent=over?'室内':'俯视';
   roof.visible=!over;
 }
 function arrive(id,back=false){
   const prev=room;
   room=id;other=false;target=back&&neighbors[id].includes(prev)?prev:neighbors[id][0];
   looking=false;onRoom(id)
 }
 where.onchange=()=>{
   if(!active||busy)return;
   clearInput();arrive(where.value);reset();where.blur();
 };
 function resize(){
  if(!active)return;
  const {clientWidth:w,clientHeight:h}=canvas;if(!w||!h)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2.25,Math.sqrt(4.0e6/(w*h))));
  renderer.setSize(w,h,false);camera.aspect=w/h;draw()
 }
 function draw(){
   if(!active)return;
   const pos=camera.position;
   if(over){
    let r=radius*Math.max(1,.726/camera.aspect);
    pos.set(3.45+r*Math.cos(tilt)*Math.sin(angle),.3+r*Math.sin(tilt),5.65+r*Math.cos(tilt)*Math.cos(angle));
    camera.fov=39;camera.lookAt(3.45,.45,5.65);
   }else{
    camera.fov=clamp(zoom+Math.max(0,1.48-camera.aspect)*27,40,100);
    camera.rotation.set(pitch-(looking||busy?0:.06*clamp((1.1-camera.aspect)*2,0,1)),-yaw,0,'YXZ');
    $('#point').setAttribute('transform','translate('+pos.x*100+' '+pos.z*100+') rotate('+yaw*180/pi+')');
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   const hop=trip();
   if(hop.gate&&state[hop.gate]===1&&!over&&!busy){
     const p=vec(hop.at).project(camera);
     const h=canvas.clientHeight;
     const ok=Math.abs(p.x)<1-126/canvas.clientWidth&&p.z<1&&p.z>0&&p.y> -1+(h>500?313:223)/h&&p.y<1-124/h;
     portal.hidden=!ok;
     if(ok){portal.style.left=(p.x*.5+.5)*100+'%';portal.style.top=(.5-p.y*.5)*100+'%'}
   }else portal.hidden=true;
   mirror.visible=!over&&pos.z>7.36&&(pos.x<3.52||state.bath>.01);
   renderer.render(scene,camera)
 }
 function jump(v){camera.position.copy(vec(v.eye));yaw=v.yaw;pitch=v.pitch;zoom=v.fov}
 function reset(){
   if(busy)return;
   over=false;other=false;looking=false;jump(views[room]);sync();draw();
 }
 function orbit(){
   if(busy)return;
   if(over){reset();return}
   over=true;angle=.08;tilt=1.31;radius=18.95;sync();draw()
 }
 function changed(){
   const next=roomAt(camera.position.x,camera.position.z);
   if(room!==next){arrive(next,true);sync()}
 }
 async function animate(ms,callback,mark){
  if(!active||mark!==stamp)return;
  if(reduced){callback(1);draw();return}
  return new Promise(resolve=>{
    const start=performance.now();
    function frame(time){
      if(!active||mark!==stamp){resolve();return}
      let u=clamp((time-start)/ms,0,1);callback(ease(u));draw();
      if(u<1)requestAnimationFrame(frame);else resolve();
    }
    requestAnimationFrame(frame)
  })
 }
 function startTrip(){
   clearInput();busy=true;sync();return ++stamp;
 }
 function finish(mark){
   if(!active||mark!==stamp)return;
   busy=false;sync();draw()
 }
 function polyline(points){
   const curve=new T.CurvePath();
   for(let i=1;i<points.length;i++)curve.add(new T.LineCurve3(vec(points[i-1]),vec(points[i])));
   return curve;
 }
 async function focus(mark,hop){
   other=false;const to=hop.aim,sy=yaw,sp=pitch,sz=zoom;
   const list=connect(camera.position.toArray(),to.eye,state);
   if(!list){jump(views[room]);return false}
   const path=polyline(list),d=path.getLength();
   if(d>.01||Math.abs(to.yaw-yaw)>.01||Math.abs(pitch-to.pitch)>.01){
    await animate(Math.min(1350,560+d*242),t=>{
     if(d>.0001)camera.position.copy(path.getPoint(t));
     yaw=turn(sy,to.yaw,t);pitch=mix(sp,to.pitch,t);zoom=mix(sz,to.fov,t);
    },mark)
   }
   if(mark!==stamp)return false;
   jump(to);looking=true;return true;
 }
 async function toggle(){
   if(!active||busy||over)return;
   const hop=trip(),gate=hop.gate;if(!gate)return;
   const mark=startTrip(),a=state[gate],b=a===1?0:1;
   if(!await focus(mark,hop)){finish(mark);return}
   await animate(670,t=>{state[gate]=mix(a,b,t);placeDoors()},mark);
   if(mark===stamp)state[gate]=b;finish(mark)
 }
 async function cross(){
   if(!active||busy||over)return;
   const hop=trip(),{end,points,gate}=hop;
   if(gate&&state[gate]!==1)return;
   const mark=startTrip();
   if(!await focus(mark,hop)){finish(mark);return}
   const arrival=views[end],path=polyline(points.slice(0,-1));
   const sy=yaw,sp=pitch,sz=zoom,ey=turn(sy,arrival.yaw,.32);
   await animate(650+path.getLength()*305,t=>{
     camera.position.copy(path.getPoint(t));
     yaw=turn(sy,ey,ease(clamp((t-.53)/.47,0,1)));pitch=mix(sp,-.065,t);zoom=mix(sz,75,t);
   },mark);
   if(mark!==stamp)return;
   const begin=camera.position.clone();
   await animate(740,t=>{
     camera.position.lerpVectors(begin,vec(arrival.eye),t);yaw=turn(ey,arrival.yaw,t);
     pitch=mix(-.065,arrival.pitch,t);zoom=mix(75,arrival.fov,t);
   },mark);
   if(mark!==stamp)return;
   arrive(end,true);jump(arrival);finish(mark)
 }
 function go(dx,dz){
   const p=camera.position;
   if(valid(p.x+dx,p.z,state))p.x+=dx;
   if(valid(p.x,p.z+dz,state))p.z+=dz;
   changed()
 }
 function key(a,b){return Number(keys.has(a)||keys.has(b))}
 function step(time){
   play=0;const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;
   if(!active||busy||over)return;
   let x=key('d','arrowright')-key('a','arrowleft')+pad[0],z=key('w','arrowup')-key('s','arrowdown')-pad[1];
   if(!x&&!z)return;
   let length=Math.max(1,Math.hypot(x,z)),d=dt*1.35/length;
   go((Math.cos(yaw)*x+Math.sin(yaw)*z)*d,(Math.sin(yaw)*x-Math.cos(yaw)*z)*d);
   draw();play=requestAnimationFrame(step)
 }
 function kick(){if(!play){last=performance.now();play=requestAnimationFrame(step)}}
 function clearInput(){keys.clear();pad.fill(0);$('#joy i').style.transform='none';drag=null}
 window.addEventListener('blur',clearInput);
 document.addEventListener('keydown',e=>{
   if(!active||busy||over||e.altKey||e.metaKey||e.ctrlKey||e.target===where||$('#linkCard').open)return;
   let k=e.key.toLowerCase();if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;
   e.preventDefault();keys.add(k);kick()
 });
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 function joystick(e){
   if(busy||!active||over)return;
   const el=$('#joy');if(e.type==='pointerdown')el.setPointerCapture(e.pointerId);
   if(!el.hasPointerCapture(e.pointerId))return;
   const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(24,Math.hypot(x,y));
   pad[0]=x/d;pad[1]=y/d;$('#joy i').style.transform='translate('+pad[0]*21+'px,'+pad[1]*21+'px)';kick()
 }
 $('#joy').onpointerdown=$('#joy').onpointermove=joystick;
 $('#joy').onlostpointercapture=clearInput;
 canvas.onpointerdown=e=>{
   if(!active||busy||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,moved:false};
 };
 canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary||busy)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(x,y)<4)return;
   drag={x:e.clientX,y:e.clientY,moved:true};
   if(over){angle-=x*.006;tilt=clamp(tilt+y*.006,.33,1.555)}
   else{
    const r=rad(camera.fov)/canvas.clientHeight;
    yaw-=x*r;pitch=clamp(pitch+y*r,-1.37,1.34)
   }
   draw()
 };
 canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=async e=>{
   const d=drag;drag=null;if(!d||d.moved||busy||!e.isPrimary)return;
   const b=canvas.getBoundingClientRect();
   ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);
   const [hit]=ray.intersectObjects([...Object.values(doors),home],true);
   if(!hit)return;
   const gate=Object.keys(doors).find(id=>doors[id]===hit.object.parent);
   if(gate&&!over){
    const id=neighbors[room].find(id=>route(room,id).gate===gate);
    if(id){target=id;toggle()}
    return;
   }
   if(over||hit.point.y>.022)return;
   const p=camera.position.clone(),q=hit.point,destination=q.clone();destination.y=p.y;
   let end=p.clone();
   for(let i=1,n=Math.ceil(p.distanceTo(destination)*46);i<=n;i++){
     const v=p.clone().lerp(destination,i/n);
     if(!valid(v.x,v.z,state))break;
     end.copy(v)
   }
   const dist=end.distanceTo(p);
   if(dist>.08){
    const mark=startTrip();await animate(280+dist*300,t=>camera.position.lerpVectors(p,end,t),mark);
    if(mark===stamp){changed();finish(mark)}
   }
 };
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();if(busy)return;
  if(over)radius=clamp(radius*Math.exp(e.deltaY*.001),5.25,24);else zoom=clamp(zoom+e.deltaY*.025,40,85);draw()
 },{passive:false});
 open.onclick=toggle;pass.onclick=portal.onclick=cross;
 $('#reset').onclick=$('#down').onclick=reset;bird.onclick=orbit;
 window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);
 let lightId=0;
 return {
   show(r,dusk){
     active=true;sky=+dusk;night.value=sky;room=r;busy=false;stamp++;lightId++;
     for(const key of Object.keys(state))state[key]=Math.round(state[key]);
     target=neighbors[room][0];
     reset();resize()
   },
   pause(){active=false;clearInput();stamp++;lightId++},
   light(dusk){
     const id=++lightId,start=performance.now(),a=night.value;sky=+dusk;
     function frame(time){
       if(!active||id!==lightId)return;
       const t=reduced?1:clamp((time-start)/580,0,1);night.value=mix(a,sky,ease(t));draw();if(t<1)requestAnimationFrame(frame)
     }
     requestAnimationFrame(frame)
   }
 }
}

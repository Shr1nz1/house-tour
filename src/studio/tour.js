import * as T from 'three';
import {build} from './rooms.js';
import {prepare} from './light.js';

// Two inspection viewpoints for each room. [x, eye, z, target x, target height, target z, horizontal fov]
export const shots={
 social:[[8.11,1.36,3.163,8.09,1.20,.52,95],[7.12,1.45,2.86,9.12,1.08,1.04,83]],
 left:[[2.046,1.30,.444,2.11,1.17,2.52,96],[3.834,1.419,2.20,1.72,1.022,1.30,94]],
 right:[[10.504,1.344,2.984,11.83,1.054,1.233,89],[11.052,1.272,2.44,12.098,1.099,3.61,103]],
 bath:[[4.96,1.339,1.505,4.824,1.105,.398,114],[5.303,1.462,1.172,4.069,1.219,.759,94]],
 entry:[[6.96,1.271,1.104,6.58,1.17,3.42,93],[4.913,1.413,2.62,8.92,1.256,2.184,86]],
 laundry:[[13.058,1.271,1.143,13.206,1.124,3.758,71],[13.106,1.378,2.872,13.08,1.300,.81,77]],
 kitchen:[[7.046,1.416,2.521,6.955,1.143,.573,94],[6.972,1.329,1.201,8.08,1.07,1.568,105]]
};
export const access={
 left:{outside:'entry',sign:1,near:[5.398,1.368,2.324,4.26,1.157,2.25,84],inside:[3.202,1.398,2.234,4.28,1.184,2.25,84],port:[4.315,1.385,2.258]},
 bath:{outside:'entry',sign:1,near:[4.957,1.41,3.042,4.955,1.19,1.573,82],inside:[4.967,1.39,1.006,4.966,1.206,1.73,94],port:[4.961,1.37,1.632]},
 right:{outside:'social',sign:-1,near:[9.118,1.389,2.798,10.27,1.175,2.737,87],inside:[11.46,1.403,2.743,10.26,1.219,2.743,86],port:[10.239,1.39,2.741]}
};
const arc=a=>Math.atan2(Math.sin(a),Math.cos(a));
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
export function create(canvas,{notice,changed}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.021,70);
 scene.background=new T.Color(0xeeeae3);
 const ray=new T.Raycaster(),cursor=new T.Vector2();
 let yaw=0,pitch=0,fov=93,variant=0,room='social',layer,plan=-1,style=0,active=false,top=false,phase=false,wide=1,evening=false,focus=null,epoch=0;
 const opened={left:false,right:false,bath:false};
 const view={get room(){return room},get doors(){return opened},get variant(){return variant},get top(){return top},get evening(){return evening},get focus(){return focus},get busy(){return phase}};
 const pos=new T.Vector3();
 const up=new T.Vector3(6.98,.94,2.039);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(){
   if(!active||!layer||canvas.clientWidth<2)return;
   const aspect=camera.aspect;
   layer.roof.visible=!top;layer.mirror.visible=!top&&camera.position.x<6.33&&camera.position.x>3.94&&camera.position.z<2.34;
   if(top){
    camera.fov=39;
    const d=Math.max(3.86,7.63/aspect+.89)/Math.tan(camera.fov*Math.PI/360)*wide;
    if(d>60)camera.far=d+40;
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d).add(up);
    camera.lookAt(up);
   }else{
    camera.position.copy(pos);camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.fov=limit(Math.atan(Math.tan(fov*Math.PI/360)/aspect)*360/Math.PI,47,94);
   }
   camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 function fit(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(w<2||h<2)return;camera.aspect=w/h;renderer.setSize(w,h,false);draw();
 }
 const resize=new ResizeObserver(fit);resize.observe(canvas);
 function at(shot){
   const [x,y,z,a,b,c,F]=shot;
   pos.set(x,y,z);yaw=Math.atan2(x-a,z-c);pitch=Math.atan2(b-y,Math.hypot(x-a,z-c));fov=F;
 }
 function stop(){epoch++;phase=false;focus=null;top=false;}
 function jump(dest,v=0,overview=false){
   stop();room=dest;variant=v;top=overview;wide=1;
   if(top){yaw=.023;pitch=1.162}else at(shots[room][variant]);
   fit();changed(view);
 }
 function rot(id,val){if(layer)layer.doors[id].rotation.y=val*access[id].sign*Math.PI*.497}
 function animate(t,fn,id){
   if(reduce){fn(1);draw();return Promise.resolve()}
   return new Promise(resolve=>{
     const zero=performance.now();
     function frame(now){
       if(id!==epoch)return resolve();
       const f=limit((now-zero)/t,0,1);
       fn(f*f*(3-2*f));draw();
       if(f<1)requestAnimationFrame(frame);else resolve();
     }requestAnimationFrame(frame)
   })
 }
 async function door(id,action){
    if(phase||!layer||!access[id])return;
    const route=access[id],inside=room===id;
    if(!inside&&room!==route.outside)return;
    phase=true;const run=++epoch;
    focus=id;top=false;at(inside?route.inside:route.near);
    changed(view);draw();
    if(!opened[id]||action==='close'){
      const was=opened[id];
      await animate(645,f=>rot(id,was?1-f:f),run);if(run!==epoch)return;
      opened[id]=!was;phase=false;
      if(was&&inside){at(shots[room][0]);variant=0;draw()}
      changed(view);return;
    }
    const begin=pos.clone(),port=new T.Vector3(...route.port);
    const end=new T.Vector3(...(inside?route.near:route.inside).slice(0,3));
    const dest=inside?route.outside:id;
    if(dest==='bath')end.set(4.966,1.368,1.353);
    if(dest==='right')end.set(10.72,1.38,2.75);
    if(dest==='left')end.set(3.45,1.38,2.221);
    await animate(885,t=>{if(t<.55)pos.lerpVectors(begin,port,t/.55);else pos.lerpVectors(port,end,(t-.55)/.45)},run);
    if(epoch!==run)return;
    room=dest;phase=false;focus=null;variant=0;
    if(dest==='bath')at(shots.bath[0]);
    if(dest==='right')at(shots.right[0]);
    if(dest==='left'){at(shots.left[1]);variant=1}
    if(inside){variant=dest==='entry'?1:0;at(shots[dest][variant])}
    draw();changed(view,true);
 }
 function pick(e){
    const rect=canvas.getBoundingClientRect();
    cursor.set((e.clientX-rect.left)/rect.width*2-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(cursor,camera);
    if(top){
     const h=ray.intersectObjects(layer.home.children)[0];if(!h)return;
     let {x,z}=h.point;const r=x<3.68?'left':x<5.96&&z<1.72?'bath':x<5.96||x<7.98&&z>2.75?'entry':x<7.609?'kitchen':x<10.25?'social':x<12.643?'right':'laundry';
     jump(r);changed(view,true);return;
    }
    const hits=[];
    for(const [id,route] of Object.entries(access)){
      if(room!==id&&room!==route.outside)continue;
      const h=ray.intersectObjects(layer.doors[id].children)[0];
      if(h)hits.push([id,h.distance]);
      if(opened[id]){
        const [x,,z]=route.port,t=id==='bath'?'z':'x',u=t==='z'?'x':'z';
        const d=((t==='z'?z:x)-ray.ray.origin[t])/ray.ray.direction[t];
        if(d>0&&d<4){
          const p=ray.ray.at(d,new T.Vector3());
          if(Math.abs(p[u]-(u==='x'?x:z))<(id==='bath'?.31:.41)&&p.y>0&&p.y<2.11)hits.push([id,d])
        }
      }
    }
    if(hits.length){
      hits.sort((a,b)=>a[1]-b[1]);const front=ray.intersectObjects(layer.home.children)[0];
      if(!front||front.distance+.026>=hits[0][1])door(hits[0][0]);
    }
 }
 let pointer=null;
 canvas.addEventListener('pointerdown',e=>{
    if(phase||!active||!layer||pointer)return;
    canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId,moved:false}
 });
 canvas.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!pointer.moved&&Math.hypot(dx,dy)<4)return;
    pointer.moved=true;
    yaw=arc(pointer.yaw+dx*2.41/canvas.clientWidth);
    pitch=limit(pointer.pitch+dy*1.76/canvas.clientHeight,top?.56:-1.44,top?1.557:1.44);
    draw();
 });
 canvas.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;const click=!pointer.moved;pointer=null;if(click&&!phase)pick(e)});
 canvas.addEventListener('pointercancel',()=>pointer=null);
 function zoom(k){if(top)wide=limit(wide*k,.42,1.62);else fov=limit(fov*k,53,120);draw()}
 canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!document.body.classList.contains('immersive'))return;e.preventDefault();zoom(e.deltaY>0?1.08:.925)},{passive:false});
 canvas.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();
   if(e.key==='ArrowLeft')yaw+=.14;if(e.key==='ArrowRight')yaw-=.14;
   pitch=limit(pitch+(e.key==='ArrowUp'?.124:e.key==='ArrowDown'?-.124:0),top?.56:-1.444,top?1.557:1.444);draw();
 });
 function changeLook(v){style=v;if(layer)layer.look.value=v;draw()}
 let version=0;
 async function show(r,p,s,dark=false,aerial=false){
    const id=++version;active=true;style=s;evening=dark;
    if(p!==plan||!layer){
      stop();notice('正在装入房间与光影…');
      if(layer){layer.dispose();layer=null;plan=-1}
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      if(id!==version)return;
      const result=await prepare(scene,build(p),p);
      if(id!==version){result.dispose();return}
      layer=result;plan=p;
      for(let k of Object.keys(access))rot(k,opened[k]?1:0)
    }
    layer.night.value=evening?1:0;layer.look.value=style;notice('');jump(r,0,aerial)
 }
 return {view,show,hide(){active=false;version++;stop()},jump,zoom,door,fit,changeLook,
   reverse(){jump(room,top?0:1-variant)},overview(){jump(room,0,!top)},
   day(){evening=!evening;if(layer)layer.night.value=evening?1:0;draw();changed(view)}};
}

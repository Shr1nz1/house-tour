import {plan,views,swing,hinge,hinge2,slide,travel} from './rooms.js';
const bounds=(x,z,[a,b,c,d],r)=> x>=a+r&&x<=c-r&&z>=b+r&&z<=d-r;
const fixtures=[
 plan.bed,plan.cabinet,[.24,4.32,2.48,6.39],[.25,3.97,.74,4.39],[.24,6.35,.705,6.81],[3.16,4.78,3.28,5.87],
 [4.459,6.09,4.977,7.18],[5.05,5.676,5.50,6.12],[5.05,7.15,5.50,7.594],plan.top,plan.bench,
 [4.54,3.073,6.66,4.60],plan.desk,[5.48,2.30,6.07,2.85],plan.shelves,[3.52,1.51,4.12,3.51],
 plan.balconyCabinet,plan.laundry,[6.13,.12,6.18,.73],plan.shoe,[6.25,4.51,6.66,4.91],
 [6.015,7.90,6.66,10.04],[4.82,9.44,6.06,10.04],[1.98,9.26,3.28,10.04],
 [1.98,8.30,2.475,9.20],[2.71,7.9,3.14,8.6]
];
const rooms=['master','second','dining','balcony','kitchen','entry','bath'].map(k=>plan[k]);
const passages=[[3.52,7.39,4.52,8.16],[4.23,7.90,4.96,8.83],[4.12,1,6.06,1.86]];
export const roomAt=(x,z=6.81)=>x<3.4?(z<7.8?'master':'bath'):
 z<1.51?'balcony':z<5.14?'second':z<7.66?'dining':x<4.59?'entry':'kitchen';
export const idle=()=>({master:0,second:0,bath:0});
export function valid(x,z,doors){
 const r=.115;
 if(!rooms.some(box=>bounds(x,z,box,r))&&!passages.some(box=>bounds(x,z,box,r))&&
   !(doors.master===1&&bounds(x,z,[2.95,6.70,3.85,7.52],r))&&
   !(doors.second===1&&bounds(x,z,[3.89,4.59,4.58,5.50],r))&&
   !(doors.bath===1&&bounds(x,z,[3.01,8.58,3.93,9.24],r)))return false;
 if(fixtures.some(box=>bounds(x,z,box,-r)))return false;
 const leaf=(dx,dz,u,v,len)=>dx*u+dz*v>-.11&&dx*u+dz*v<len+.11&&Math.abs(dx*v-dz*u)<.145;
 const a=doors.master*swing,b=doors.second*swing;
 return !leaf(x-hinge[0],z-hinge[2],-Math.sin(a),-Math.cos(a),.818)&&
    !leaf(x-hinge2[0],z-hinge2[2],Math.cos(b),-Math.sin(b),.688)&&
    !(Math.abs(x-slide[0])<.139&&Math.abs(z-slide[2]+travel*doors.bath)<.51);
}
const pair=(a,b)=>[a,b].sort().join('/');
const link=(a,b,gate,at,points)=>({a,b,gate,at,points});
const edges=[
 link('dining','master','master',[3.4,1.12,7.1],[[4.249,7.093],[3.862,7.10],[3.4,7.10],[2.808,7.086],[2.743,6.80],[2.735,6.48]]),
 link('dining','second','second',[4.24,1.12,5.14],[[4.206,6.45],[4.24,5.43],[4.24,4.73],[4.278,4.025],[4.305,3.19],[4.38,2.67]]),
 link('dining','entry',null,[4.02,1.1,7.72],[[4.06,6.84],[4.018,7.66],[3.978,8.198]]),
 link('entry','kitchen',null,[4.59,1.1,8.39],[[3.872,8.432],[4.57,8.391],[5.208,8.39]]),
 link('entry','bath','bath',[3.42,1.14,8.91],[[4.334,8.74],[3.849,8.884],[3.341,8.905],[3.058,8.896],[2.699,8.88]]),
 link('second','balcony',null,[5.08,1.17,1.43],[[5.078,2.854],[5.079,1.96],[5.09,1.21],[5.095,.70]])
];
export const neighbors={dining:['master','second','entry'],second:['balcony','dining'],master:['dining'],balcony:['second'],entry:['kitchen','bath','dining'],kitchen:['entry'],bath:['entry']};
export function route(src,dst=neighbors[src][0]){
 const e=edges.find(e=>pair(e.a,e.b)===pair(src,dst));
 if(!e)throw Error('not adjacent');
 const points=e.points.map(([x,z])=>[x,1.42,z]);
 if(src===e.b)points.reverse();
 const [x,y,z]=points[0], [u,v,w]=e.at;
 const aim={eye:points[0],yaw:Math.atan2(u-x,z-w),pitch:-.171,fov:src==='bath'?92:78};
 return {end:dst,gate:e.gate,at:e.at,aim,points:[...points,views[dst].eye]};
}
// Connect arbitrary free-walk positions to a doorway without sliding across furniture.
export function connect(start,end,doors){
 const clear=(p,q)=>{
  const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/.028));
  for(let j=1;j<=n;j++)if(!valid(p[0]+(q[0]-p[0])*j/n,p[2]+(q[2]-p[2])*j/n,doors))return false;
  return true;
 };
 if(clear(start,end))return [start,end];
 const queue=[start],parents=[-1],step=.081,indices=new Set();
 for(let i=0;i<queue.length&&i<7600;i++){
  const a=queue[i];
  if(Math.hypot(a[0]-end[0],a[2]-end[2])<1.1&&clear(a,end)){
   const path=[end];let join=i;
   for(let j=i;j!==-1;j=parents[j]){
    if(!clear(queue[j],path[0]))path.unshift(queue[join]);
    join=j;
   }
   return [start,...path];
  }
  for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
   const p=[a[0]+dx*step,1.42,a[2]+dz*step];
   const key=Math.round(p[0]/step)*180+Math.round(p[2]/step);
   if(indices.has(key)||!valid(p[0],p[2],doors))continue;
   indices.add(key);queue.push(p);parents.push(i)
  }
 }
 return null;
}

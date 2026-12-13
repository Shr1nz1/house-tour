import {plan,views,swing,hinge} from './rooms.js';
const bounds=(x,z,[a,b,c,d],r)=> x>=a+r&&x<=c-r&&z>=b+r&&z<=d-r;
const fixtures=[plan.bed,plan.cabinet,[.24,4.32,2.48,6.39],[.35,3.76,.87,4.22],[4.65,5.89,5.21,7.08],plan.top,[6.1,5.36,6.66,7.56]];
export const roomAt=x=>x>3.40?'dining':'master';
export function valid(x,z,angle){
  const radius=.145;
  if(!bounds(x,z,plan.master,radius)&&!bounds(x,z,plan.dining,radius)&&!(angle>=swing-.001&&bounds(x,z,[2.95,6.734,3.85,7.466],radius)))return false;
  if(fixtures.some(box=>bounds(x,z,box,-radius)))return false;
  const dx=x-hinge[0],dz=z-hinge[2],u=-dx*Math.sin(angle)-dz*Math.cos(angle),v=dx*Math.cos(angle)-dz*Math.sin(angle);
  return !(u>-.13&&u<.88&&Math.abs(v)<.165);
}
export function route(src){
 const end=src==='dining'?'master':'dining';
 const p=[[4.48,1.46,7.04],[3.862,1.46,7.10],[3.4,1.46,7.10],[2.808,1.46,7.086],[2.743,1.44,6.80],[2.735,1.43,6.48]];
 if(src==='master')p.reverse();
 return {end,points:[...p,views[end].eye]};
}

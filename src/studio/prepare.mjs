import fs from 'node:fs';
import {build} from './rooms.js';
const {objs,size,density,charts}=build(Number(process.argv[3]||0));
const triangles=[];
const dst=process.argv[2];
const f=fs.openSync(dst,'w');
for(const {g,m,parent} of objs){
 if(!['home','roof'].includes(parent)||['shade','globe','sheer','led','glass','mirror'].includes(m.type))continue;
 const {position:p,normal:n,uv1:uv}=g.attributes;
 const data=new Float32Array(p.count*8);
 for(let i=0;i<p.count;i++){
    data.set([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),uv.getX(i)*size-.5,uv.getY(i)*size-.5],i*8);
 }
 if(data.some(x=>!Number.isFinite(x)))throw Error('nonfinite surface');
 fs.writeSync(f,data);
}
fs.closeSync(f);
console.log('atlas',size,'density',density,'surfaces',objs.length,'islands',charts.length,'triangles',fs.statSync(dst).size/96);

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build,plan,views,swing} from './rooms.js';
import {route,valid,roomAt} from './path.js';
import {CatmullRomCurve3,Vector3} from 'three';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5);
test('plan dimensions and opening swing',()=>{
 near(plan.bed[2]-plan.bed[0],2);near(plan.bed[3]-plan.bed[1],1.8);
 near(plan.cabinet[2]-plan.cabinet[0],2.1);near(plan.cabinet[3]-plan.cabinet[1],.60);
 near(plan.top[2]-plan.top[0],.8);near(plan.top[3]-plan.top[1],1.4);
 near(swing*180/Math.PI,85);
});
test('door locked throughout animation; prevents crossing walls and furniture',()=>{
 for(let i=0;i<100;i++)for(let z=5.21;z<=7.66;z+=.01)assert.equal(valid(3.4,z,swing*i/100),false);
 assert.equal(valid(3.4,7.1,swing),true);
 for(let [x,z] of [[3.4,6.45],[3.4,7.58],[1,5.83],[5.6,6.6],[4.93,6.1],[1.74,7.4],[6.5,6.2],[3.02,7.438]])assert.equal(valid(x,z,swing),false);
 for(const v of Object.values(views))for(const a of [0,swing])assert.equal(valid(v.eye[0],v.eye[2],a),true);
});
for(const room of ['dining','master'])test('clear camera route from '+room,()=>{
 const {end,points}=route(room);
 const path=new CatmullRomCurve3(points.slice(0,-1).map(p=>new Vector3(...p)));
 let count=0,last=room;
 for(let i=0;i<=500;i++){
  const {x,z}=path.getPointAt(i/500);
  assert.ok(valid(x,z,swing),'route obstructed at '+x+','+z);
  if(roomAt(x)!==last){last=roomAt(x);count++}
 }
 assert.equal(count,1);assert.equal(last,end);assert.deepEqual(points.at(-1),views[end].eye);
});
test('fresh geometry, valid UVs and full-size mattress',()=>{
 const {objs,charts,size,density}=build();
 const stats={size,density,charts:charts.length,objects:objs.length,triangles:0};
 let bed=false;
 for(const {g} of objs){
  const p=g.attributes.position;stats.triangles+=p.count/3;
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  if(g.attributes.uv1)assert.ok(g.attributes.uv1.array.every(x=>x>=0&&x<=1));
  g.computeBoundingBox();const b=g.boundingBox;
  if([b.min.x,b.min.z,b.max.x,b.max.z].every((x,i)=>Math.abs(x-plan.bed[i])<1e-5))bed=true
 }
 assert.ok(bed);console.log(stats);
});

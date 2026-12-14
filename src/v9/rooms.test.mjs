import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build,plan,views,detail,swing,travel} from './rooms.js';
import {route,valid,roomAt,idle,neighbors,connect} from './path.js';
import fs from 'node:fs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5);
test('plan dimensions and opening swing',()=>{
 near(plan.bed[2]-plan.bed[0],2);near(plan.bed[3]-plan.bed[1],1.8);
 near(plan.cabinet[2]-plan.cabinet[0],2.1);near(plan.cabinet[3]-plan.cabinet[1],.60);
 near(plan.top[2]-plan.top[0],.8);near(plan.top[3]-plan.top[1],1.4);
 near(swing*180/Math.PI,85);
});
test('additional furniture sizes and slider travel',()=>{
 const size=(p,x,z)=>{near(p[2]-p[0],x);near(p[3]-p[1],z)};
 size(plan.smallBed,2,1.35);size(plan.desk,.6,1.40);size(plan.shelves,.30,1.60);
 size(plan.shoe,.30,1.21);near(travel,.81);
 size(plan.master,3.04,4.37);size(plan.dining,3.14,2.45);size(plan.second,3.14,3.40);
 size(plan.kitchen,2.07,2.14);size(plan.bath,1.30,2.14);size(plan.balcony,3.38,1.15);
 size(plan.partition,2.0,.30);size(plan.vanity,.45,.90);size(plan.shower,1.30,.74);
 size(plan.balconyCabinet,.6,1);size(plan.laundry,.6,1.15);size(plan.bench,.785,2.2);
 near(plan.shoe[0]-plan.entry[0],1);near(plan.bath[2]-plan.vanity[2],.85);near(plan.partition[1]-plan.smallBed[3],.4);
 for(const [id,span] of Object.entries({master:.90,second:.77,bath:.70,entry:.91})){
  near(plan.openings[id][1]-plan.openings[id][0],span)
 }
});
test('all portals block motion until fully open, fixtures are solid',()=>{
 for(let i=0;i<100;i++){
   const d={master:i/100,second:i/100,bath:i/100};
   for(let z=5.21;z<=7.66;z+=.01)assert.equal(valid(3.4,z,d),false);
   for(const [x,z] of [[4.24,5.14],[3.40,8.84]])assert.equal(valid(x,z,d),false)
 }
 const open={master:1,second:1,bath:1};
 for(const [x,z] of [[3.4,7.1],[4.24,5.14],[3.4,8.84]])assert.equal(valid(x,z,open),true);
 for(const [x,z] of [[3.4,6.45],[3.4,7.58],[1,5.83],[5.6,6.6],[4.93,6.1],[1.74,7.4],[6.5,6.2],[3.02,7.482],[5.4,3.7],[3.72,2.3],[6.4,2.1],[4.61,9.55],[2.93,8.15],[2.24,8.79],[3.89,4.87],[6.32,.7],[5.8,9.62]])assert.equal(valid(x,z,open),false,x+','+z);
});
function sample(list,d,check=()=>{}){
 for(let i=1;i<list.length;i++)for(let j=0;j<=144;j++){
  const a=list[i-1],b=list[i],t=j/144;
  const x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;
  assert.ok(valid(x,z,d),'obstruction at '+x+','+z);check(x,z)
 }
}
for(const [from,adjacent] of Object.entries(neighbors)){
 for(const to of adjacent)test(from+' to '+to+' from both views with all door combinations',()=>{
   assert.ok(neighbors[to].includes(from));
   const hop=route(from,to);
   assert.equal(hop.end,to);assert.deepEqual(hop.points.at(-1),views[to].eye);
   for(let flags=0;flags<8;flags++){
    const d=idle();Object.keys(d).forEach((id,k)=>d[id]=(flags>>k)&1);
    for(const v of [views[from],detail[from]]){
     const list=connect(v.eye,hop.aim.eye,d);assert.ok(list);sample(list,d);
     assert.equal(roomAt(v.eye[0],v.eye[2]),from)
    }
    if(hop.gate)d[hop.gate]=1;
    const sequence=[from];
    sample(hop.points,d,(x,z)=>{const here=roomAt(x,z);if(sequence.at(-1)!==here)sequence.push(here)});
    assert.deepEqual(sequence,[from,to]);
   }
 })
}
test('seven gallery pairs with original downloads and reference views',()=>{
 for(const id of Object.keys(neighbors)){
   const base=new URL('../../v9/images/',import.meta.url);
   for(const t of ['','-dusk'])for(const ext of ['webp','png']){
     const img=fs.readFileSync(new URL(id+t+'.'+ext,base));assert.ok(img.length>70000);
     if(ext==='png'){assert.equal(img.readUInt32BE(16),1536);assert.equal(img.readUInt32BE(20),1024)}
   }
   const ref=['master','dining','kitchen'].includes(id)?'../../assets/'+(id==='dining'?'after':id)+'-v8.webp':id+'-v8.jpg';
   assert.ok(fs.existsSync(new URL(ref,base)))
 }
});
test('fresh geometry, valid UVs and full-size mattress',()=>{
 const {objs,charts,size,density}=build();
 const stats={size,density,charts:charts.length,objects:objs.length,triangles:0};
 let bed=false,second=false;
 for(const {g} of objs){
  const p=g.attributes.position;stats.triangles+=p.count/3;
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  if(g.attributes.uv1)assert.ok(g.attributes.uv1.array.every(x=>x>=0&&x<=1));
  g.computeBoundingBox();const b=g.boundingBox;
  if([b.min.x,b.min.z,b.max.x,b.max.z].every((x,i)=>Math.abs(x-plan.bed[i])<1e-5))bed=true;
  if([b.min.x,b.min.z,b.max.x,b.max.z].every((x,i)=>Math.abs(x-plan.smallBed[i])<1e-5))second=true
 }
 assert.ok(bed&&second);console.log(stats);
});

test('measured geometry matches the drawing after layout corrections',()=>{
 const {objs}=build();
 const boxes=objs.filter(o=>o.parent==='home').map(({g})=>{
    g.computeBoundingBox();const {min,max}=g.boundingBox;
    return [min.x,min.z,max.x,max.z,min.y,max.y].map(n=>Math.round(n*1000))
 });
 const want=(box)=>assert.ok(boxes.some(b=>box.every((t,i)=>Math.abs(t-b[i])<=1)),box.join(' '));
 want([4520,8830,4820,10040,996,1020]);
 want([1980,8300,2430,9200,817,849]);
 want([4874,5934,5674,7334,704,740]);
 want([3280,3290,3520,6660]);want([3280,7560,3520,7660]);
 want([3280,7900,3520,8560]);want([3280,9260,3520,10040]);
 want([3520,5110,3850,5210]);want([4620,5110,4660,5210]);
 want([6060,1760,6660,3160]);want([3400,120,6780,1270]);
 const shell=boxes.filter(b=>b[4]<=0||b[5]>=2600);
 assert.equal(Math.min(...shell.map(b=>b[0])),0);
 assert.equal(Math.max(...shell.map(b=>b[2])),6900);
 assert.equal(Math.min(...shell.map(b=>b[1])),0);
 assert.equal(Math.max(...shell.map(b=>b[3])),10280)
});

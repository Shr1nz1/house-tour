import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build,layouts,boundaries,apertures} from './rooms.js';
import {access,shots} from './tour.js';
const site=new URL('../../studio/',import.meta.url);
test('No public document or absolute private source path',()=>{
 for(const p of fs.readdirSync(site,{recursive:true})){
   assert.doesNotMatch(p,/\.pdf|\.png|\.DS_Store|\.blend/i);
   if(/\.(?:css|js|html)$/.test(p))assert.doesNotMatch(fs.readFileSync(new URL(p,site),'utf8'),/\/Users\/|xwechat|file:\/\/\/|127\.0\.0\.1/);
 }
});
test('27 unique web images & 8 textures',()=>{
 const files=[];
 for(const s of 'ABC')for(const r of ['social','social2','entry','left','left2','right','bath','bath2','laundry'])files.push('img/'+s+'-'+r+'.webp');
 for(const t of ['floor','grain','cotton','linen','blue','garden','light0','light1'])files.push('tex/'+t+'.webp');
 const unique=new Set();
 for(const path of files){
  const f=fs.readFileSync(new URL(path,site));
  assert.equal(f.toString('ascii',8,12),'WEBP');assert.ok(f.length>15000);
  unique.add(f.subarray(28,205).toString('hex'));
 }
 assert.equal(unique.size,35);
});
test('wall bounds, widths, viewpoints and doors',()=>{
 assert.equal(Math.max(...boundaries.map(w=>w[2])),13.98);
 assert.equal(Math.max(...boundaries.map(w=>w[3])),4.08);
 assert.equal(apertures.length,3);
 for(const plan of layouts){
   assert.ok(Math.abs(plan.mid-plan.bed/2-.84-plan.gaps[0])<1e-5);
   assert.ok(Math.abs(3.64-plan.mid-plan.bed/2-plan.gaps[1])<1e-5);
 }
 for(const shot of [...Object.values(shots).flat(),...Object.values(access).flatMap(d=>[d.near,d.inside,d.port])]){
   let [x,y,z]=shot;
   assert.ok(y>1&&y<1.65);
   for(let [x1,z1,x2,z2] of boundaries)assert.ok(!(x>x1&&x<x2&&z>z1&&z<z2));
 }
});
for(let p=0;p<2;p++)test('baked atlas and all three palettes, plan '+(p+1),()=>{
 const {objs,charts,size}=build(p);let n=0;let rooms=new Set();
 for(const {g,parent,m} of objs){
   rooms.add(parent);
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   if(m.palette)assert.equal(m.palette.length,3);
   if(['home','roof'].includes(parent)&&!['shade','globe','sheer','led','glass','mirror'].includes(m.type))n+=g.attributes.position.count/3;
 }
 assert.equal(n,[300192,304260][p]);
 for(const k of ['home','door','secondDoor','bathDoor','roof','sky'])assert.ok(rooms.has(k));
 for(const c of charts)assert.ok(c.y+c.hi<size&&c.x+c.wi<size);
});

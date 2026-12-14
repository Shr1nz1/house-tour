'use strict';
const el=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const asset=p=>p;
const baseURL='https://shr1nz1.github.io/house-tour/studio/';
const styles=[
 {name:'奶油原木',sub:'白橡木 · 亚麻 · 暖白',colors:['#f4eadb','#d4b08a','#bdac94'],idea:'浅木和暖白把狭长的房间连起来。喜欢柔和、明亮的日常氛围，可以先看这套。',care:'柜门先和地板一起看样，避免暖光下整屋偏黄。'},
 {name:'胡桃中古',sub:'胡桃木 · 焦糖 · 橄榄绿',colors:['#75452d','#b56939','#858457'],idea:'用胡桃木、焦糖皮革和橄榄绿拉开深浅。复古吊灯和铜色小五金是视觉重点。',care:'中段窗光有限，深柜旁建议保留浅色墙面和操作灯。'},
 {name:'雾蓝现代',sub:'雾蓝 · 珍珠灰 · 银色',colors:['#7794a6','#ccd4d9','#d4c4aa'],idea:'雾蓝柜门与白墙相接，浅木和银色五金让细节更轻。适合偏爱清爽颜色的人。',care:'先对照白天和夜间的门板色样，注意蓝灰色冷暖变化。'}
];
const rooms={
 social:['客餐厨','餐桌与中岛相接，1.8 米双人沙发在桌后。厨房和用餐区共用一扇窗的自然光。',['高柜让常用干货集中在手边，也挡住了一部分侧向视线。','台面上方更通透。洗碗机按图放在中岛旁，正面朝厨房过道，效果图仅示意。']],
 entry:['入户','沿入户一侧把储物、换鞋和冰箱排在一起。在图示的 1.2 米柜段里设置坐凳和挂钩。','两版共用。先核对冰箱门、抽屉拉出后和进门路线的关系。'],
 left:['左卧','床头靠实墙，另一侧对窗。衣柜深 600 毫米，沿左端墙面布置。',['1.5 米床留一只床头柜。靠衣柜一侧图上留 500 毫米，留意柜门打开时的空间。','1.2 米床配两只床头柜。留给衣柜一侧 600 毫米，靠房门一侧 1,000 毫米。']],
 right:['右卧','1.5 米床靠近阳台，床左侧图上留 520 毫米。书桌靠窗，和床尾衣柜连成一排。','两版共用。注意移开书椅后通向阳台的走道和衣柜开门空间。'],
 bath:['卫生间','从门口看，左手是淋浴，坐便器在窗下，右手是台盆。淋浴区图示宽 760 毫米。',['右侧连续台面便于摆放洗漱用品。重点复核门扇向内打开时的距离。','台盆段缩到约 800 毫米，窗边的余位暂按封闭窄柜展示。']],
 laundry:['阳台','阳台净深约 1 米，洗衣区一端放洗衣机与窄柜，另一端做整排储物。','两版共用。先复核洗衣机后方管线、机门和窗帘的位置。'],
 kitchen:['厨房','灶台在左，水槽在窗下。两侧柜体之间的通道图示为 1,040 毫米。',['高柜面向灶台。开门和拿取大件时，留意身后的操作台。','洗碗机面向灶台。若机门打开占用 600 毫米，通道约余 440 毫米。']]
};
const roomList=Object.keys(rooms).slice(0,6),letters='ABC',words=['布置一','布置二'];
const key=(s,p)=>letters[s]+(p+1),decode=k=>[letters.indexOf(k[0]),+k[1]-1];
const shared=r=>['entry','right','laundry'].includes(r);
const photoRoom=r=>r==='kitchen'?'social':r;
const imagePath=(r,s,p)=>asset('img/'+letters[s]+'-'+photoRoom(r)+(!shared(r)&&p?'2':'')+'.webp');
const valid=k=>/^[ABC][12]$/.test(k);
const cleanRoom=r=>Object.hasOwn(rooms,r)?r:'social';
const query=new URLSearchParams(location.search);
let [s,p]=decode(valid(query.get('v'))?query.get('v'):'A1');
let mode=['compare','walk'].includes(query.get('mode'))?query.get('mode'):'photos';
let r=cleanRoom(query.get('room')),other=valid(query.get('with'))?query.get('with'):key((s+1)%3,p);
let dark=query.get('night')==='1',aerial=query.get('top')==='1',split=Number(query.get('split')??50);
if(!Number.isInteger(split)||split<0||split>100)split=50;
let engine,loading3d,request=0,expanded=false,toastTimer,renderCount=0;
function setPressed(node,active){node.setAttribute('aria-pressed',String(active))}
function notice(message){el('message').hidden=!message;el('message').textContent=message}
function toast(message){el('toast').textContent=message;el('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').hidden=true,2600)}
function url(k=key(s,p),room=r,state=true){
 const u=new URL(baseURL);u.searchParams.set('v',k);u.searchParams.set('room',room);
 if(state&&mode!=='photos')u.searchParams.set('mode',mode);
 if(state&&mode==='compare'){u.searchParams.set('with',other);u.searchParams.set('split',split)}
 if(state&&mode==='walk'){if(dark)u.searchParams.set('night','1');if(aerial)u.searchParams.set('top','1')}
 return u.href;
}
function sync(){if(location.protocol!=='file:'){const u=new URL(url());history.replaceState(null,'',location.pathname+u.search)}}
function swatch(st){return '<span class="swatch">'+st.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>'}
el('looks').innerHTML=styles.map((look,i)=>'<button data-look="'+i+'">'+swatch(look)+'<div><b>'+look.name+'</b><small>'+look.sub+'</small></div></button>').join('');
function swatchTitle(k){const [s,p]=decode(k);return styles[s].name+' · '+words[p]}
function ensurePair(){
 let [b,q]=decode(other);
 if(shared(r))q=p;
 if(s===b&&p===q)b=(s+1)%3;
 other=key(b,q);
}
function compareFields(){
 const opts=styles.flatMap((st,i)=>(shared(r)?[p]:[0,1]).map(n=>key(i,n)));
 for(let [id,cur] of [['aSelect',key(s,p)],['bSelect',other]]){
  el(id).innerHTML=opts.map(k=>'<option value="'+k+'">'+swatchTitle(k)+'</option>').join('');
  el(id).value=cur;
 }
}
function setSplit(v){
 split=Number(v);el('wipe').value=v;el('imageFrame').style.setProperty('--cut',v+'%');
}
el('wipe').oninput=e=>{setSplit(e.target.value);sync()};
function loadPhoto(node,src,text){
 node.alt=text;
 if(node.getAttribute('src')===src&&node.naturalWidth)return Promise.resolve();
 return new Promise((resolve,reject)=>{
   node.onload=resolve;node.onerror=reject;node.src=src;
 });
}
async function showImages(){
 const id=++renderCount,cmp=mode==='compare',main=imagePath(r,s,p),alt=imagePath(r,...decode(other));
 const first=swatchTitle(key(s,p)),second=swatchTitle(other),space=rooms[r][0];
 el('save').href=main;el('save').download=first+'-'+space+'.webp';
 el('over').hidden=el('split').hidden=el('rcaption').hidden=!cmp;
 el('rcaption').textContent=second;el('lcaption').textContent=first;
 el('prev').hidden=el('next').hidden=cmp;
 if(cmp){compareFields();setSplit(split)}
 notice('正在载入高清图…');
 try{
  await Promise.all([loadPhoto(el('under'),cmp?alt:main,(cmp?second:first)+' · '+space),cmp?loadPhoto(el('over'),main,first+' · '+space):Promise.resolve()]);
  if(id===renderCount&&mode!=='walk')notice('');
 }catch{if(id===renderCount&&mode!=='walk')notice('图片载入失败，请检查网络并重新打开。')}
}
function navUpdate(){
 const list=mode==='walk'?roomList.concat('kitchen'):roomList;
 if(el('rooms').children.length!==list.length)el('rooms').innerHTML=list.map(id=>'<button data-room="'+id+'">'+(id==='social'&&mode==='walk'?'客餐厅':rooms[id][0])+'</button>').join('');
 all('#rooms [data-room]').forEach(b=>setPressed(b,b.dataset.room===r&&!aerial));
 all('[data-plan]').forEach(b=>setPressed(b,+b.dataset.plan===p));
 all('[data-look]').forEach(b=>setPressed(b,+b.dataset.look===s));
 all('[data-mode]').forEach(b=>setPressed(b,b.dataset.mode===mode));
}
function caption(){
 const same=shared(r)?' · 两版共用':'';
 el('caption').textContent=mode==='walk'?(aerial?'点房间进入 · 拖动旋转 · ＋ － 缩放':'拖动环视 · 点门打开，再点门洞进入'):(mode==='compare'?'左右拖动比较 · AI 效果示意':'AI 效果示意 · '+rooms[r][0]+same);
 const title=aerial?'全屋俯视':rooms[r][0];
 el('title').textContent=(mode==='compare'?'左图 · ':'')+title+' / '+styles[s].name;
 const text=rooms[r][2];
 el('brief').textContent=aerial?'按图纸的长条形外廓、墙体和家具位置搭建。点平面内的房间可以进入，拖动画面可以转向。':rooms[r][1];
 el('detail').textContent=aerial?'层高暂按 2.70 米。两版主要区别在左卧、岛台和台盆区。':Array.isArray(text)?text[p]:text;
 el('primary').textContent=mode==='photos'?'滑动比较风格':'返回效果图';
 el('secondary').textContent=mode==='walk'?'切换布置 ↔':'3D 看房 ↗';
 el('layoutTitle').textContent=words[p]+(p?' · 1.2 米床与洗碗机':' · 1.5 米床与高柜');
}
function triptych(){
 el('triptych').innerHTML=styles.map((look,i)=>'<article><button data-style-pick="'+i+'"><img loading="lazy" width="1536" height="1024" alt="'+look.name+'的'+rooms[photoRoom(r)][0]+'" src="'+imagePath(r,i,p)+'"><h3>'+look.name+' ↗'+swatch(look)+'</h3></button><p>'+look.idea+'</p><p>'+look.care+'</p></article>').join('');
}
function refresh(){navUpdate();caption();drawMap();triptych();sync();fullTools()}
function paths(v,crossed=false){
 if(mode!=='walk')return;
 if(crossed)r=v.room;
 aerial=v.top;dark=v.evening;el('day').textContent=dark?'看白天':'看夜景';el('above').textContent=aerial?'回到室内':'全屋俯视';
 el('reverse').hidden=aerial;el('reverse').textContent=v.variant?'原机位':'换机位';
 const walkTo={entry:['social','kitchen'],kitchen:['entry','social'],social:['kitchen','entry'],right:['laundry'],laundry:['right']};
 const exits={entry:['left','bath'],social:['right'],right:['right'],left:['left'],bath:['bath']};
 const buttons=[];
 if(!aerial){
  for(const id of exits[r]||[]){
    let label=rooms[id][0],out=id===r;
    const dest=id==='right'?'客餐厅':'入户';
    buttons.push('<button class="door" data-door="'+id+'">'+(v.doors[id]?(out?'回'+dest:'进入'+label)+' →':out?'打开房门':'开'+label+'门')+'</button>');
    if(v.doors[id]&&(v.focus===id||out))buttons.push('<button data-close="'+id+'">'+(id==='bath'&&out?'关门看淋浴':'关门')+'</button>');
  }
  for(let id of walkTo[r]||[])buttons.push('<button data-room="'+id+'">去'+(id==='social'?'客餐厅':rooms[id][0])+'</button>')
 }
 el('paths').innerHTML=buttons.join('');
 if(v.busy)all('#paths button').forEach(b=>b.disabled=true);
 refresh();
}
async function render(reason=''){
 const id=++request;
 if(mode!=='walk'){r=photoRoom(r);aerial=false}
 ensurePair();
 document.body.dataset.mode=mode;
 el('virtual').hidden=mode!=='walk';el('photos').hidden=mode==='walk';
 el('save').hidden=mode!=='photos';el('compareBar').hidden=mode!=='compare';refresh();
 if(mode!=='walk'){engine?.hide();showImages();return}
 if(engine&&reason==='look'&&el('message').hidden){engine.changeLook(s);return}
 el('paths').innerHTML='';notice('正在打开 3D 看房…');
 try{
   if(!engine){
    loading3d??=import('./tour.js');
    const lib=await loading3d;
    if(id!==request)return;
    engine=lib.create(el('scene'),{notice,changed:paths});
   }
   await engine.show(r,p,s,dark,aerial);
 }catch(error){console.error(error);if(id===request)notice('当前浏览器未能打开 3D，请用系统浏览器重试，或切回效果图。')}
}
function goRoom(id){r=id;aerial=false;render()}
function switchMode(to){mode=to;aerial=false;render()}
function setLayout(n){
 const [b,q]=decode(other);if(b!==s&&q===p)other=key(b,n);p=n;render();
}
function switchStyle(n){
 const old=key(s,p);
 if(mode==='compare'&&key(n,p)===other)other=old;
 s=n;render('look')
}
function fullTools(){
 el('fullTools').hidden=!expanded;
 if(!expanded)return;
 el('fullTools').innerHTML=styles.map((item,i)=>'<button data-look="'+i+'" aria-pressed="'+(i===s)+'">'+item.name+'</button>').join('')+'<button data-plan="'+(1-p)+'">'+words[p]+' ⇄</button>';
}
function expand(){
 expanded=!expanded;document.body.classList.toggle('immersive',expanded);
 el('expand').textContent=expanded?'收起 ×':'放大 ↗';fullTools();
 requestAnimationFrame(()=>engine?.fit());
}
function up(){el('review').scrollIntoView({behavior:'instant',block:'start'})}
document.addEventListener('click',e=>{
 const control=e.target.closest('button,[data-room]');if(!control)return;
 const d=control.dataset;
 if(d.mode)switchMode(d.mode);
 if(d.room){
   if(d.room==='kitchen'&&control.closest('#map'))mode='walk';
   goRoom(d.room);if(control.closest('#map'))up()
 }
 if(d.look!=null)switchStyle(+d.look);
 if(d.plan!=null){setLayout(+d.plan);if(control.closest('#plan'))toast(words[p]+' 已同步到看图区')}
 if(d.pair){
    r=d.pair;mode='compare';p=0;other=key(s,1);setSplit(50);render();up()
 }
 if(d.stylePick!=null){s=+d.stylePick;mode='photos';render();up()}
 if(d.door)engine?.door(d.door);
 if(d.close)engine?.door(d.close,'close');
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&expanded)expand();
 if(e.target.closest('dialog,textarea,input,select,button,canvas'))return;
 if(mode==='photos'&&e.key==='ArrowRight')shift(1);
 if(mode==='photos'&&e.key==='ArrowLeft')shift(-1);
 if(e.key==='Enter'&&e.target.closest('#map [data-room]')){goRoom(e.target.dataset.room);up()}
});
function shift(n){goRoom(roomList[(roomList.indexOf(r)+roomList.length+n)%roomList.length])}
el('prev').onclick=()=>shift(-1);el('next').onclick=()=>shift(1);el('expand').onclick=expand;
el('primary').onclick=()=>switchMode(mode==='photos'?'compare':'photos');
el('secondary').onclick=()=>mode==='walk'?setLayout(1-p):switchMode('walk');
el('openTop').onclick=()=>{mode='walk';aerial=true;render();up()};
el('above').onclick=()=>engine?.overview();el('day').onclick=()=>engine?.day();el('reverse').onclick=()=>engine?.reverse();
el('closer').onclick=()=>engine?.zoom(.875);el('farther').onclick=()=>engine?.zoom(1.143);
el('aSelect').onchange=e=>{const prev=key(s,p);[s,p]=decode(e.target.value);if(e.target.value===other)other=prev;render()};
el('bSelect').onchange=e=>{if(e.target.value===key(s,p))[s,p]=decode(other);other=e.target.value;render()};
el('swap').onclick=()=>{const prev=key(s,p);[s,p]=decode(other);other=prev;setSplit(100-split);render()};
let touch;
el('photos').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
el('photos').addEventListener('touchend',e=>{
 if(mode!=='photos'||!touch)return;
 const t=e.changedTouches[0],dx=t.clientX-touch.clientX,dy=t.clientY-touch.clientY;
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)shift(dx>0?-1:1);touch=null;
},{passive:true});

// A clean vector plan with no original title block or identifying information.
function drawMap(){
 const a=styles[s].colors,ink='#4e554d',line='#928d80',paper='#fffdf6';
 const rect=(x,z,w,d,c=paper,rad=3,stroke=line)=>'<rect x="'+x+'" y="'+z+'" width="'+w+'" height="'+d+'" fill="'+c+'" rx="'+rad+'" stroke="'+stroke+'" stroke-width="1.4"/>';
 const label=(x,z,v,col=ink,sz=16)=>'<text x="'+x+'" y="'+z+'" font-size="'+sz+'" fill="'+col+'" text-anchor="middle">'+v+'</text>';
 const path=(d,c=ink,w=1.65)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
 const circle=(x,z,r,fill=paper)=>'<circle cx="'+x+'" cy="'+z+'" r="'+r+'" stroke="'+line+'" stroke-width="1.5" fill="'+fill+'"/>';
 let g='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-45 -86 1510 552" role="group" aria-label="'+words[p]+' · 选择房间">';
 g+=path('M0 -17v-36M1398 -17v-36M0 -37H650M750 -37H1398M1412 0h29M1412 408h29M1427 0V165M1427 233v175',line);
 g+=label(699,-29,'13 980',ink,22)+'<g transform="translate(1433 204) rotate(90)">'+label(0,0,'4 080',ink,20)+'</g>';
 g+='<path d="M0 0H1398V408H444V298H0Z" fill="#fffdf8"/>';
 const wall=[[0,0,24,298],[24,0,200,24],[364,0,86,24],[515,0,81,24],[776,0,622,24],[24,274,444,24],[444,298,24,3],[444,381,24,3],[444,384,954,24],[364,24,10,150],[586,24,10,150],[374,158,86,16],[530,158,56,16],[426,174,12,11],[426,267,12,7],[796,24,24,60],[796,324,24,60],[1020,24,10,212],[1020,313,10,71],[1250,24,24,60],[1250,324,24,60]];
 for(const b of wall)g+=rect(...b,ink,0,ink);
 g+=path('M224 4h140M224 12h140M224 20h140M450 4h65M450 12h65M450 20h65M596 4h180M596 12h180M596 20h180M1375 24v360M1386 24v360M1397 24v360','#92afba',3);
 g+=path('M426 185A82 82 0 0 0 344 267H426M1030 236A77 77 0 0 1 1107 313H1030M464 158V96A62 62 0 0 1 526 158M444 381A79 79 0 0 1 365 302H444',line);
 g+=label(318,355,'入户 →',ink,22);
 for(const [x,z,w,h] of [[24,24,60,250],[820,324,200,60],[1030,324,130,60],[1274,24,100,60],[552,324,40,60],[592,324,120,60],[712,324,84,60],[1160,324,72,60],[1274,324,100,60]]){
    g+=rect(x,z,w,h,a[1]);if(w>h)g+=path('M'+(x+w/2)+' '+z+'v'+h,line)
 }
 g+=label(650,360,'换鞋凳',s===1?'white':ink,16)+label(754,360,'冰箱',s===1?'white':ink,16)+circle(1304,354,23)+rect(1176,293,42,42);
 for(const [x,z,w,k] of [[p?144:134,74,p?120:150,1],[1082,24,150,0]]){
   g+=rect(x,z,w,200,'#e7dfd2',7)+rect(x+3,z+(k?6:56),w-6,139,paper,6);
   for(let i of [0,1])g+=rect(x+5+i*w/2,z+(k?158:6),w*.5-10,35,'#f8f5ed',6);
   g+=label(x+w/2,z+(k?94:141),w===120?'1 200':'1 500',ink,19);
 }
 g+=rect(p?266:294,224,49,49,a[2])+rect(1038,29,40,40,a[2]);
 if(p)g+=rect(89,224,49,49,a[2]);
 g+=rect(374,24,76,134,'#e5edee')+circle(399,48,9)+rect(468,25,37,62,paper,15)+rect(541,p?78:39,45,p?80:119,a[1])+rect(546,97,35,46,paper,6);
 if(p)g+=rect(541,39,45,39,a[2]);
 g+=rect(596,24,200,60,a[1])+rect(596,84,60,90,a[1])+rect(667,32,75,44)+circle(625,106,13)+circle(625,146,13);
 g+=rect(760,84,60,60,p?'#e8e4dc':'#786856')+rect(760,144,60,60,a[1])+rect(820,144,100,60,'#e9d7ba');
 g+=label(790,118,p?'洗碗机':'高柜',p?ink:'white',15)+label(707,124,'1 040',ink,17);
 g+=rect(829,26,180,74,a[2],8)+path('M919 26V100M829 40h180',line);
 for(let x of [850,896])for(let z of [133,214])g+=circle(x,z,15);
 for(let [id,x,z,w] of [['left',204,115,109],['bath',483,124,107],['entry',542,251,100],['kitchen',690,188,100],['social',932,260,117],['right',1155,111,109],['laundry',1315,196,92]]){
  let active=r===id&&!aerial;
  g+='<g role="button" data-room="'+id+'" tabindex="0" aria-label="查看'+rooms[id][0]+'">'+rect(x-w/2,z-22,w,44,active?'#9b5c31':'#34433a',22,'none')+label(x,z+7,id==='social'?'客餐厅':rooms[id][0],'#fff',21)+'</g>';
 }
 el('map').innerHTML=g+'</svg>';
}
const storageKey='studio.review.v1';
let drafts={},favorite='',remember=true,noteKey;
try{let state=JSON.parse(localStorage.getItem(storageKey)||'{}');drafts=state.drafts||{};favorite=valid(state.favorite)?state.favorite:''}catch{remember=false}
function keep(){
 try{localStorage.setItem(storageKey,JSON.stringify({drafts,favorite}))}catch{remember=false}
 if(!remember)el('privacy').textContent='浏览器未能保留草稿。关闭页面前请先复制，再粘贴给对方。';
}
const noteItems=()=>Object.entries(drafts).filter(([k,v])=>valid(k.slice(0,2))&&Object.hasOwn(rooms,k.slice(2))&&typeof v==='string'&&v.trim());
function refreshNotes(){
 const list=noteItems();
 el('star').textContent=favorite===noteKey.slice(0,2)?'★ 已设首选':'☆ 设为首选';
 el('count').textContent='共 '+list.length+' 条意见';el('recap').replaceChildren();
 if(favorite){
    const h=document.createElement('p');h.textContent='我的首选　'+swatchTitle(favorite);el('recap').append(h)
 }
 for(const [k,v] of list){
   const b=document.createElement('button');b.textContent=swatchTitle(k.slice(0,2))+' · '+rooms[k.slice(2)][0]+'　'+v.slice(0,38);
   b.onclick=()=>setNote(k);el('recap').append(b);
 }
}
function setNote(k){
 noteKey=k;el('noteName').textContent=swatchTitle(k.slice(0,2))+' · '+rooms[k.slice(2)][0];el('note').value=drafts[k]||'';
 refreshNotes();keep();
}
function openNote(){
 setNote(key(s,p)+r);el('notes').showModal();
}
el('note').oninput=()=>{if(el('note').value.trim())drafts[noteKey]=el('note').value;else delete drafts[noteKey];keep();refreshNotes()};
el('star').onclick=()=>{const k=noteKey.slice(0,2);favorite=favorite===k?'':k;keep();refreshNotes()};
el('feedback').onclick=el('note2').onclick=openNote;
async function copyText(text,ok){
 try{
  await navigator.clipboard.writeText(text);
  if(el('notes').open)el('notes').close();
  toast(ok);
 }catch{
   el('fallbackText').value=text;el('fallback').showModal();el('fallbackText').select()
 }
}
el('copyNotes').onclick=()=>{
 const list=noteItems();
 const rows=['两居室方案意见'];
 if(favorite)rows.push('首选 '+swatchTitle(favorite)+'\n'+url(favorite,'social',false));
 for(let [k,v] of list){
   const a=k.slice(0,2),b=k.slice(2);
   rows.push(swatchTitle(a)+' · '+rooms[b][0]+'\n'+v.trim()+'\n'+url(a,b,false))
 }
 if(!list.length&&!favorite)rows.push(el('noteName').textContent+'\n'+url());
 copyText(rows.join('\n\n'),'已复制，可以粘贴给对方')
};
el('copy').onclick=()=>copyText(url(),'已复制当前视图的公网链接');
render();

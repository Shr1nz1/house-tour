const icons={
 plus:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M6.5 10.5h8m-4-4v8',
 minus:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M6.5 10.5h8',
 image:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1.3 1.3 0 1 0 .1 0',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 out:'M6 18 18 6M6 6h12v12',share:'M12 16V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
 moon:'M20.9 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
 compare:'M12 2v20M9 5H3v14h6m6-14h6v14h-6',
 expand:'M4 10V4h6M20 10V4h-6M4 14v6h6m10-6v6h-6',
 close:'M5 5l14 14M19 5 5 19',save:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
 arrows:'M9 7l-5 5 5 5m6-10 5 5-5 5',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
 arrow:'M4 12h16m-6-6 6 6-6 6',plan:'M3 3h10v5h8v13H3zM13 8v7m0 4v2M3 14h6',
 reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',door:'M3 21h18M5 21V3h14v18M5 3l10 3v15m-3-8h.5',
 move:'M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3'
};
const $=sel=>document.querySelector(sel),all=sel=>[...document.querySelectorAll(sel)];
const icon=(el,id)=>{el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.73" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'};
all('[data-i]').forEach(el=>icon(el,el.dataset.i));
const query=new URLSearchParams(location.search);
const labels={"dining":"餐厅","master":"主卧","second":"次卧","balcony":"阳台","entry":"玄关","kitchen":"厨房","bath":"卫生间"};
const captions={
 "dining": "1.4 米橡木餐桌靠墙一侧配箱体储物卡座。展示柜把用餐区和次卧隔开。",
 "master": "1.8 米双人床配软包床头，衣柜靠门布置，窗边留出走道。",
 "second": "1.35 米床旁是 1.4 米长的书桌。转过身，床对面是衣柜和 30 厘米深的组合柜。",
 "balcony": "从次卧看向阳台，左边是通顶储物柜，右边并排放洗衣机和洗手盆。",
 "entry": "靠厨房放 30 厘米深的矮鞋柜，柜面到对墙按图留 1 米。推拉门会占去一小部分通行宽度。",
 "kitchen": "奶白吊柜搭配哑光黑地柜，浅色台面沿两面墙转角布置，水槽靠窗。",
 "bath": "沿墙推开门，正对台盆柜，右手边是坐便器，左侧靠窗布置玻璃淋浴房。"
};
const ids=Object.keys(labels);
let room=ids.includes(query.get('room'))?query.get('room'):'dining',night=query.get('time')==='night',mode=false,comparison=query.get('compare')==='1';
const toggleRoom=(n=1)=>ids[(ids.indexOf(room)+n+ids.length)%ids.length];
const asset=p=>p;
let walkthrough,initPromise,delay,counter=0;
const photo=$('#photo'),slider=$('#slider');
function url(){
 const u=new URL(location.href);u.search='';u.hash='';
 if(mode)u.searchParams.set('walk',1);
 if(room!=='dining')u.searchParams.set('room',room);
 if(night)u.searchParams.set('time','night');
 if(!mode&&comparison)u.searchParams.set('compare',1);
 return u.href;
}
function sync(){if(location.protocol!=='file:')history.replaceState(null,'',url())}
function notice(msg){
 const el=$('#status');el.hidden=false;el.textContent=msg;
 clearTimeout(delay);delay=setTimeout(()=>el.hidden=true,2400);
}
function updateSlide(){photo.style.setProperty('--at',slider.value+'%')}
slider.oninput=updateSlide;
function render(){
 const name=labels[room],time=night?'暮色':'晨光',path='images/'+room+(night?'-dusk':'');
 document.title=name+' · '+(mode?'3D 漫游':time)+' | 家的样子';
 $('#seq').textContent=String(ids.indexOf(room)+1).padStart(2,'0');$('#name').textContent=name;
 $('#caption').textContent=captions[room];
 const src=asset(path+'.webp'),before=asset(['dining','master','kitchen'].includes(room)?'../assets/'+(room==='dining'?'after':room)+'-v8.webp':'images/'+room+'-v8.jpg');
  let ticket=++counter;
 const show=async()=>{
  const a=$('#now'),b=$('#prev');
  $('#busy').innerText='正在载入';$('#save').hidden=true;
  const timer=setTimeout(()=>{if(ticket===counter)$('#busy').hidden=false},250);
  try{
   await Promise.all([src,...(comparison?[before]:[])].map(async p=>{const tmp=new Image();tmp.src=p;await tmp.decode()}));
   if(ticket!==counter)return;
   a.src=src;a.alt=name+time+'效果图';
   $('#busy').hidden=true;
   if(comparison){b.src=before;b.alt=name+' V8 效果图'}
   $('#split').hidden=!comparison;
   $('#newTag').textContent='V9 '+time;
   $('#save').hidden=false;$('#save').href=asset(path+'.png');$('#save').download=name+'-'+time+'.png';
  }catch{if(ticket===counter){$('#busy').hidden=false;$('#busy').innerText='图片暂未载入，点此重试';$('#busy').onclick=render}}
  finally{clearTimeout(timer)}
 };
 if(!mode)show();
 all('[data-room]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.room===room);if(!mode)b.querySelector('img').src=asset('images/'+b.dataset.room+(night?'-dusk':'')+'.webp')});
 all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===(night?'night':'day')));
 $('#compare').setAttribute('aria-pressed',comparison);
 icon($('#lighting i'),night?'sun':'moon');$('#lighting span').textContent=night?'切换晨光':'切换暮色';
 sync()
}
function select(next){setZoom(1);room=next;render()}
all('[data-room]').forEach(b=>b.onclick=()=>select(b.dataset.room));
all('[data-time]').forEach(b=>b.onclick=()=>{night=b.dataset.time==='night';render()});
all('.edge').forEach(b=>b.onclick=()=>select(toggleRoom(b.classList.contains("left")?-1:1)));
$('#compare').onclick=()=>{comparison=!comparison;slider.value=50;updateSlide();render()};
let scale=1,tx=0,ty=0,pan=null;
function setZoom(next,x=0,y=0){
  scale=next;
  const {clientWidth:w,clientHeight:h}=photo, bound=(v,r)=>Math.min(r,Math.max(-r,v));
  tx=bound(x,w*.5*(scale-1));ty=bound(y,h*.5*(scale-1));
  $('#now').style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';
  photo.classList.toggle('zoomed',scale>1);
  $('#zoom').title=scale===1?'查看局部细节':'显示全图';
  $('#zoom').setAttribute('aria-label',$('#zoom').title);
  icon($('#zoom i'),scale===1?'plus':'minus')
}
$('#zoom').onclick=()=>setZoom(scale===1?2.35:1);
photo.addEventListener('pointerdown',e=>{
 if(scale===1||e.target.closest('a,button'))return;
 pan=[e.clientX-tx,e.clientY-ty];photo.setPointerCapture(e.pointerId)
});
photo.addEventListener('pointermove',e=>{if(pan)setZoom(scale,e.clientX-pan[0],e.clientY-pan[1])});
photo.addEventListener('lostpointercapture',()=>pan=null);
window.addEventListener('resize',()=>{if(scale>1)setZoom(1)});
function large(value){
 setZoom(1);$('#zoom').hidden=!value||comparison;
 document.body.classList.toggle('full',value);icon($('#expand i'),value?'close':'expand');
 $('#expand').title=value?'退出放大':'放大效果图';$('#expand').setAttribute('aria-label',$('#expand').title);
 $('#controls').inert=value;$('#head').inert=value;
}
$('#expand').onclick=()=>large(!document.body.classList.contains('full'));
let start;
photo.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
photo.addEventListener('touchend',e=>{
 if(scale>1||comparison||!start||e.target.closest('button,a')||e.touches.length)return;
 let x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;
 if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*2)select(toggleRoom(x<0?1:-1));start=null;
},{passive:true});
document.addEventListener('keydown',e=>{
 if(mode||$('#linkCard').open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape')large(false);
 if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target!==slider){e.preventDefault();select(toggleRoom(e.key==="ArrowLeft"?-1:1))}
});
$('#share').onclick=async()=>{
 const link=url();
 try{
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:document.title,url:link});return}
  await navigator.clipboard.writeText(link);notice('已复制分享链接');
 }catch(e){if(e.name!=='AbortError'){const d=$('#linkCard');d.querySelector('input').value=link;d.showModal();d.querySelector('input').select()}}
};
async function switchMode(next){
 mode=next;$('#walk').hidden=!mode;$('#album').hidden=mode;$('#galleryBtn').setAttribute('aria-pressed',!mode);
 $('#sceneBtn').setAttribute('aria-pressed',mode);
 render();window.scrollTo(0,0);
 if(!mode){walkthrough?.pause();return}
 $('#loading').hidden=false;$('#back').hidden=true;$('#loading .spinner').hidden=false;$('#loadMsg').textContent='正在布置房间…';
 try{
   if(!initPromise)initPromise=import('./tour.js?v=98').then(m=>m.init(nextRoom=>{room=nextRoom;render()},labels));
   walkthrough=await initPromise;
   if(mode){walkthrough.show(room,night);$('#loading').hidden=true}
 }catch(e){
   initPromise=null;console.error(e);$('#loading .spinner').hidden=true;
   $('#loadMsg').textContent='三维画面未载入，请检查网络或使用支持 WebGL 2 的浏览器。';
   $('#back').hidden=false;
 }
}
$('#lighting').onclick=()=>{night=!night;walkthrough?.light(night);render()};
$('#galleryBtn').onclick=$('#back').onclick=()=>switchMode(false);
$('#sceneBtn').onclick=$('#enter').onclick=()=>{if(!mode)switchMode(true)};
switchMode(query.get('walk')==='1');

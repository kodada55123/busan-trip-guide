import { days } from './trip-data.js';

const areas = ['海雲台','東釜山・海雲台','甘川・影島・松島','伊甸園山谷','海雲台'];
const points = [
 [[20,38],[54,64],[83,35]],
 [[82,23],[63,33],[44,24],[22,39],[19,68],[42,76],[66,62],[86,75]],
 [[19,27],[22,67],[48,58],[65,38],[84,23],[84,73]],
 [[48,45]],
 [[18,51],[51,32],[81,62]]
];
const routes = [[[0,1,2]],[[0,1,2,3,4,5,6,7]],[[0,2,3,4,5],[1,2]],[[0]],[[0,1,2]]];
const labels = [
 ['傳統市場','海水浴場','海雲台'],
 ['龍宮寺','滑車','樂天世界','豬肉湯飯','海月','尾浦','青沙浦','夜景'],
 ['甘川','影島','雲橋','松島纜車','西面','汗蒸幕'],
 ['滑雪場'],
 ['伴手禮','Olive Young','烤肉']
];
const essential = [[0],[5,6],[3],[0],[0]];
const get = id => document.getElementById(id);
function dayFromHash(){
 return /^#day[1-5]$/.test(location.hash) ? Number(location.hash.at(-1))-1 : 0;
}
let day = dayFromHash();
let selected = essential[day][0];
let filter = 'all';
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem('busan-saved') || '[]')); } catch {}
const key = (d,i) => d+'-'+i;
const showing = i => filter==='all' || (filter==='key' && essential[day].includes(i))
 || (filter==='a' && i!==1) || (filter==='b' && i!==0);

function mapLink(place,name){
 if(!place) return '';
 const url = place.startsWith('https:') ? place : 'https://map.naver.com/p/search/'+encodeURIComponent(place);
 return '<a href="'+url+'" target="_blank" rel="noopener" aria-label="'+name+'的地圖">開啟地圖</a>';
}
function stopCard(d,i,inSaved=false){
 const [time,name,note,place] = days[d][3][i];
 const favorite = saved.has(key(d,i));
 const action = inSaved ? 'jump' : 'select';
 const stamp = (inSaved ? '第 '+(d+1)+' 天　' : '')+time;
 return `<article class="stop" data-row="${i}"><div><button class="open-stop" data-${action}="${i}" data-date="${d}" type="button"><span class="stamp">${stamp}</span>${name}</button><p>${note}</p>${inSaved ? mapLink(place,name) : ''}</div><button class="star" data-save="${key(d,i)}" aria-label="收藏 ${name}" aria-pressed="${favorite}">${favorite?'★':'☆'}</button></article>`;
}
function drawRoute(){
 const canvas = get('lines');
 const {clientWidth:w,clientHeight:h} = canvas;
 const scale = Math.min(devicePixelRatio,2);
 if(!w || !h) return;
 canvas.width=w*scale;
 canvas.height=h*scale;
 const ctx = canvas.getContext('2d');
 ctx.scale(scale,scale);
 ctx.strokeStyle='#303653';
 for(let x=20;x<w;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
 for(let y=20;y<h;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
 ctx.lineWidth=2.5;
 ctx.setLineDash([5,6]);
 routes[day].forEach((route,i)=>{
  const visible=route.filter(showing);
  if(visible.length<2) return;
  ctx.strokeStyle=i?'#e4baff':'#a9ebff';
  ctx.beginPath();
  visible.forEach((stop,j)=>{
   const [x,y]=points[day][stop];
   if(j===0)ctx.moveTo(x*w/100,y*h/100);
   else ctx.lineTo(x*w/100,y*h/100);
  });
  ctx.stroke();
 });
}
get('days').innerHTML = days.map(([weekday],i)=>`<a href="#day${i+1}" class="day"><strong>${i+1}</strong><span>第 ${i+1} 天</span></a>`).join('');
function select(i){
 selected=i;
 get('pins').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.select)===i));
 get('list').querySelectorAll('.stop').forEach(el=>el.classList.toggle('active',Number(el.dataset.row)===i));
 const [time,name,note,place]=days[day][3][i];
 get('focus').innerHTML=`<span class="stamp">${time}</span><h3>${name}</h3><p>${note}</p>${mapLink(place,name)}`;
}
function render(){
 const [weekday,title,summary,stops]=days[day];
 Array.from(get('days').children).forEach((el,i)=>{
  if(i===day)el.setAttribute('aria-current','date');
  else el.removeAttribute('aria-current');
 });
 get('area').textContent=areas[day];
 get('title').textContent=title;
 get('summary').textContent=summary;
 const options=[['all','全行程'],['key','重點景點']];
 if(day===2) options.push(['a','A 甘川'],['b','B 影島']);
 get('filters').innerHTML=options.map(([id,label])=>`<button type="button" data-filter="${id}" aria-pressed="${id===filter}">${label}</button>`).join('');
 get('list').innerHTML=stops.map((_,i)=>showing(i)?stopCard(day,i):'').join('');
 get('pins').innerHTML=points[day].map(([x,y],i)=>showing(i)?`<button type="button" class="pin" data-select="${i}" aria-label="${stops[i][1]}" style="left:${x}%;top:${y}%">${i+1}<span class="pin-label" aria-hidden="true">${labels[day][i]}</span></button>`:'').join('');
 select(selected);
 drawRoute();
}
function renderSaved(){
 get('count').textContent=saved.size;
 get('saved-list').innerHTML=[...saved].sort().map(id=>{
  const [d,i]=id.split('-').map(Number);
  return days[d]?.[3][i] ? stopCard(d,i,true) : '';
 }).join('') || '<p>在行程裡點 ☆，就能把景點留在這裡。</p>';
}
function showView(view){
 const isTrip=view==='trip';
 get('days').hidden=!isTrip;
 get('trip').hidden=!isTrip;
 get('saved').hidden=isTrip;
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 if(isTrip)drawRoute();
 else renderSaved();
}
let hideNotice;
function announce(message){
 clearTimeout(hideNotice);
 get('notice').hidden=false;
 get('notice').textContent=message;
 hideNotice=setTimeout(()=>{get('notice').hidden=true;},2500);
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('button');
 if(!b)return;
 const {view,select:stop,filter:kind,save,jump,date:dateIndex}=b.dataset;
 if(view)showView(view);
 if(stop!==undefined)select(Number(stop));
 if(kind){
  filter=kind;
  if(!showing(selected)) selected=days[day][3].findIndex((_,i)=>showing(i));
  render();
  get('filters').querySelector('[data-filter="'+kind+'"]').focus();
 }
 if(save){
  if(saved.has(save))saved.delete(save);
  else saved.add(save);
  try{localStorage.setItem('busan-saved',JSON.stringify([...saved]));}
  catch{announce('瀏覽器未開放儲存，收藏只會留在本頁。');}
  renderSaved();
  const star=get('list').querySelector('[data-save="'+save+'"]');
  if(star){star.setAttribute('aria-pressed',saved.has(save));star.textContent=saved.has(save)?'★':'☆';}
 }
 if(jump!==undefined){
  day=Number(dateIndex);
  selected=Number(jump);
  filter='all';
  history.pushState(null,'','#day'+(day+1));
  showView('trip');
  render();
  get('focus').scrollIntoView({block:'nearest'});
 }

});
window.addEventListener('hashchange',()=>{
 day=dayFromHash();
 filter='all';
 selected=essential[day][0];
 showView('trip');
 render();
});
new ResizeObserver(drawRoute).observe(get('diagram'));
render();
renderSaved();

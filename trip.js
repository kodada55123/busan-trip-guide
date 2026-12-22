import { food, nightlife } from './recommendations.js?v=4';
import { days } from './trip-data.js?v=2';

const areas = ['海雲台','東釜山・海雲台','甘川・影島・松島','伊甸園山谷','海雲台'];
const routes = [
 [[0,1,2]],
 [[0,1,2,4,5,6,7,8,9],[1,3,4]],
 [[0,1,2,5,6,7,8],[3,4,5]],
 [[0,1,2,3]],
 [[0,1,2,3,4]]
];
const requiredStops = new Set(['1-6','3-0','3-1']);
const essential = [[0],[6,7],[5,6],[0,1],[4]];
const passes = {purple:'紫色 A',blue:'藍色 B'};
function coordinates(count,i){
 const columns = Math.ceil(count/2);
 const row = Math.floor(i/columns);
 const col = row===0 ? i : 2*columns-1-i;
 return [columns===1 ? 50 : 12+76*col/(columns-1), row===0 ? 30 : 69];
}
const get = id => document.getElementById(id);
function dayFromHash(){
 return /^#day[1-5]$/.test(location.hash) ? Number(location.hash.at(-1))-1 : 0;
}
let day = dayFromHash();
let selected = essential[day][0];
let filter = 'all';
const storageKey = 'busan-saved-v2';
const oldStops = [[1,null,null],[0,1,2,4,5,6,7,8],[2,3,5,6,7,8],[1],[1,2,3]];
let saved = new Set();
try {
 const current = localStorage.getItem(storageKey);
 if(current) saved = new Set(JSON.parse(current));
 else {
  const old = JSON.parse(localStorage.getItem('busan-saved') || '[]');
  for(const id of old){
   const [d,i] = id.split('-').map(Number);
   const mapped = oldStops[d]?.[i];
   if(Number.isInteger(mapped)) saved.add(d+'-'+mapped);
  }
  localStorage.setItem(storageKey,JSON.stringify([...saved]));
 }
} catch {}
const key = (d,i) => d+'-'+i;
const showing = i => filter==='all' || (filter==='key' && essential[day].includes(i))
 || (filter==='a' && ![3,4].includes(i)) || (filter==='b' && i>=3);

function mapLink(place,name){
 if(!place) return '';
 const url = place.startsWith('https:') ? place : 'https://map.naver.com/p/search/'+encodeURIComponent(place);
 return '<a href="'+url+'" target="_blank" rel="noopener" aria-label="'+name+'的 NAVER 地圖">NAVER 地圖</a>';
}
function stopCard(d,i,inSaved=false){
 const [time,name,note,place,pass] = days[d][3][i];
 const favorite = saved.has(key(d,i));
 const action = inSaved ? 'jump' : 'select';
 const badge = pass ? '<span class="pass '+pass+'">PASS '+passes[pass]+'</span>' : '';
 const stamp = (inSaved ? '第 '+(d+1)+' 天　' : '')+time;
 return `<article class="stop" data-row="${i}"><div><button class="open-stop" data-${action}="${i}" data-date="${d}" type="button"><span class="stamp">${stamp}</span>${name}</button>${badge}${note ? '<p>'+note+'</p>' : ''}<div class="stop-links">${mapLink(place,name) || '<span>地點待確認</span>'}</div></div><button class="star" data-save="${key(d,i)}" aria-label="收藏 ${name}" aria-pressed="${favorite}">${favorite?'★':'☆'}</button></article>`;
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
   const [x,y]=coordinates(days[day][3].length,stop);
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
 const [time,name,note,place,pass]=days[day][3][i];
 const badge = pass ? '<span class="pass '+pass+'">PASS '+passes[pass]+'</span>' : '';
 get('focus').innerHTML=`<span class="stamp">${time}</span><h3>${name}</h3>${badge}${note ? '<p>'+note+'</p>' : ''}${mapLink(place,name) || '<p>地點待確認</p>'}`;
}
function recommendationCard([area,name,note,place,source,sourceName]){
 return `<article class="recommendation"><span class="stamp">${area}</span><h3>${name}</h3><p>${note}</p><div class="recommendation-links">${mapLink(place,name)}<a href="${source}" target="_blank" rel="noopener">${sourceName}</a></div></article>`;
}
get('nightlife-list').innerHTML=nightlife.map(recommendationCard).join('');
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
 get('food-list').innerHTML=food[day].map(recommendationCard).join('');
 get('nightlife').hidden=day!==4;
 get('pins').innerHTML=stops.map(([,name,,,pass,label],i)=>{
  if(!showing(i))return '';
  const [x,y]=coordinates(stops.length,i);
  const required = requiredStops.has(key(day,i));
  return `<button type="button" class="pin ${pass||''} ${required?'required-pin':''}" data-select="${i}" aria-label="${name}${required?'，必到':''}" style="left:${x}%;top:${y}%">${i+1}${required?'<span class="pin-required-label" aria-hidden="true">必到</span>':''}<span class="pin-label" aria-hidden="true">${label}</span></button>`;
 }).join('');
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
  try{localStorage.setItem(storageKey,JSON.stringify([...saved]));}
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

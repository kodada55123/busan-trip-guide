import { createTripMap } from './trip-map.js?v=7';
import { food, nightlife } from './recommendations.js?v=7';
import { days } from './trip-data.js?v=7';

const areas = ['海雲台','東釜山・海雲台','影島・松島・廣安里','伊甸園山谷・南浦洞','海雲台'];
const requiredStops = new Set(['1-6','3-0','3-1']);
const essential = [[0],[6,7],[3,4,5],[0,1],[5]];
const passes = {purple:'紫色 A',blue:'藍色 B'};
const get = id => document.getElementById(id);
function dayFromHash(){
 return /^#day[1-5]$/.test(location.hash) ? Number(location.hash.at(-1))-1 : 0;
}
let day = dayFromHash();
let selected = essential[day][0];
let filter = 'all';
const storageKey = 'busan-saved-v3';
const oldStops = [[1,null,null],[0,1,2,4,5,6,7,8],[2,3,5,6,7,8],[1],[1,2,3]];
const previousStops = [[0,1,3],[0,1,2,3,4,5,6,7,8,9],[null,null,null,3,0,5,4,null,8],[0,1,null,3],[1,2,3,4,5]];
let saved = new Set();
try {
 const current = localStorage.getItem(storageKey);
 if(current) saved = new Set(JSON.parse(current));
 else {
  const previous = localStorage.getItem('busan-saved-v2');
  const old = JSON.parse(previous ?? localStorage.getItem('busan-saved') ?? '[]');
  for(const id of old){
   const [d,i] = id.split('-').map(Number);
   const previousIndex = previous ? i : oldStops[d]?.[i];
   const mapped = previousStops[d]?.[previousIndex];
   if(Number.isInteger(mapped)) saved.add(d+'-'+mapped);
  }
  localStorage.setItem(storageKey,JSON.stringify([...saved]));
 }
} catch {}
const key = (d,i) => d+'-'+i;
const showing = i => filter==='all' || (filter==='key' && essential[day].includes(i));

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
get('days').innerHTML = days.map(([weekday],i)=>`<a href="#day${i+1}" class="day"><strong>${i+1}</strong><span>第 ${i+1} 天</span></a>`).join('');
const tripMap = createTripMap(get('trip-map'),get('reset-map'),select);
function select(i,pan=true){
 selected=i;
 tripMap.select(i,pan);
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
 get('filters').innerHTML=options.map(([id,label])=>`<button type="button" data-filter="${id}" aria-pressed="${id===filter}">${label}</button>`).join('');
 get('list').innerHTML=stops.map((_,i)=>showing(i)?stopCard(day,i):'').join('');
 get('food-list').innerHTML=food[day].map(recommendationCard).join('');
 get('nightlife').hidden=day!==4;
 tripMap.render(day,stops,showing,i=>requiredStops.has(key(day,i)));
 select(selected,false);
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
 if(isTrip)tripMap.resize();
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
render();
renderSaved();

// Sightseeing coordinates are rounded. An area label identifies an approximate point.
const airport = [35.1735,128.9473,'金海機場一帶'];
const locations = [
 [airport,[35.16156,129.16243],[35.1399,129.0603,'凡一洞一帶']],
 [[35.18833,129.22333],[35.19413,129.2190],[35.19639,129.215],[35.19233,129.2128],
  [35.1800,129.2008,'松亭一帶'],[35.15525,129.18097],[35.15821,129.17285],
  [35.16129,129.19137],[35.15962,129.17065],[35.16865,129.1296,'Centum City 一帶']],
 [[35.09745,129.0106,'甘川文化村一帶'],[35.0973,129.01035,'甘川文化村一帶'],
  [35.09629,129.0088],[35.08653,129.07591],[35.078,129.045],[35.061897,129.022214],
  [35.07633,129.02354],[35.153,129.05962],[35.1585,129.17527,'迎月路一帶']],
 [[35.16375,129.15875],[35.4240,128.9849],null,[35.0989,129.02906]],
 [null,null,null,null,airport]
];
const routes = [
 [[0,1,2]],
 [[0,1,2,4,5,6,7,8,9],[1,3,4]],
 [[0,1,2,5,6,7,8],[3,4,5]],
 [[0,1,3]],
 [[4]]
];
const cityCenter = [35.165,129.07];
const haeundae = [35.1629,129.1638];

export function createTripMap(container,reset,onSelect){
 const L = window.L;
 if(!L){
  container.textContent='地圖暫時無法載入，請使用各站的 NAVER 地圖。';
  reset.disabled=true;
  return {render(){},select(){},resize(){}};
 }
 const map = L.map(container,{scrollWheelZoom:false,maxZoom:19}).setView(cityCenter,11);
 map.attributionControl.setPrefix(false);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 貢獻者'
 }).addTo(map);
 L.control.scale({imperial:false}).addTo(map);
 const layer = L.layerGroup().addTo(map);
 const pins = new Map();
 let bounds = L.latLngBounds([]);
 let lastSelected;
 function fit(){
  map.invalidateSize({pan:false});
  if(bounds.isValid())map.fitBounds(bounds,{padding:[32,32],maxZoom:15,animate:false});
 }
 reset.addEventListener('click',fit);
 new ResizeObserver(()=>{if(container.clientWidth)map.invalidateSize({pan:false});}).observe(container);
 function line(points,index){
  if(points.length<2)return;
  const color=index ? '#763f9b' : '#164b9d';
  L.polyline(points,{color:'#fff',weight:7,opacity:.86,interactive:false}).addTo(layer);
  L.polyline(points,{color,weight:4,dashArray:index?'6 8':null,interactive:false}).addTo(layer);
 }
 return {
  render(day,stops,showing,required){
   layer.clearLayers();
   pins.clear();
   lastSelected=undefined;
   bounds=L.latLngBounds([]);
   const points=locations[day];
   routes[day].forEach((route,i)=>{
    const visible=route.filter(j=>showing(j)&&points[j]).map(j=>points[j].slice(0,2));
    line(visible,i);
   });
   if(day===4 && showing(4)){
    line([haeundae,airport.slice(0,2)],1);
    L.circleMarker(haeundae,{radius:6,color:'#194481',fillColor:'#fff',fillOpacity:1})
     .bindTooltip('海雲台活動區（概略）',{permanent:true,direction:'top'}).addTo(layer);
    bounds.extend(haeundae);
   }
   stops.forEach(([,name,,,pass],i)=>{
    if(!showing(i)||!points[i])return;
    const [lat,lon,area]=points[i];
    const mandatory=required(i);
    const label=name+(mandatory?'，必到':'')+(area?'（'+area+'）':'');
    const icon=L.divIcon({
     className:'map-pin '+(pass||'')+(mandatory?' required':''),
     html:'<span class="map-pin-core">'+(i+1)+'</span>'+(mandatory?'<span class="map-pin-required">必到</span>':''),
     iconSize:[34,34],iconAnchor:[17,17]
    });
    const pin=L.marker([lat,lon],{icon,title:label,alt:label,zIndexOffset:mandatory?100:0});
    pin.bindTooltip(label,{direction:'top',offset:[0,-18]});
    pin.on('click',()=>onSelect(i,false)).addTo(layer);
    pin.getElement().setAttribute('aria-label',label);
    pins.set(i,pin);
    bounds.extend([lat,lon]);
   });
   fit();
  },
  select(i,pan){
   if(lastSelected)lastSelected.getElement()?.setAttribute('aria-pressed','false');
   const pin=pins.get(i);
   lastSelected=pin;
   if(!pin)return;
   pin.getElement()?.setAttribute('aria-pressed','true');
   if(pan){
    map.setView(pin.getLatLng(),Math.max(map.getZoom(),14),{animate:false});
    pin.openTooltip();
   }
  },
  resize(){
   map.invalidateSize({pan:false});
  }
 };
}

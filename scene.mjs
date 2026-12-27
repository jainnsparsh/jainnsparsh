export async function forecast() {
  const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=28.61&longitude=77.21&current=temperature_2m,weather_code', {signal:AbortSignal.timeout(8000)});
  if (!res.ok) throw Error('Forecast unavailable');
  const {current:{temperature_2m:temp, weather_code:code}} = await res.json();
  if (!Number.isFinite(temp) || !Number.isInteger(code)) throw Error('Invalid forecast');
  const kind = code>=95 ? 'Storm' : (code>=71 && code<=77 || code===85 || code===86) ? 'Snow' :
    code>=61 ? 'Rain' : code>=51 ? 'Drizzle' : code>=45 ? 'Fog' : code>=2 ? 'Cloudy' : 'Clear';
  return {temp:Math.round(temp),kind};
}

export function render(template, now, weather, preview) {
const date = new Date(now.getTime()+19800000).toISOString().slice(5,10);
const month = Number(date.slice(0,2));
const season = preview || (date==='01-01'||date==='12-31' ? 'New Year' :
  month===12||month<3 ? 'Winter' : month<=4 ? 'Spring' : month<=6 ? 'Summer' :
  month<=9 ? 'Monsoon' : 'Autumn');
const hour = Number(new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23'
}).format(now));
const scene = hour < 6 || hour >= 20 ? 'night' : hour < 10 ? 'dawn' : hour < 17 ? 'day' : 'sunset';
let svg = template;
const themes = {
  dawn: ['362963 7057a9 eb8bb6 ffac94 ffdb97 fffcc1','fffdbb ffe4a2 ffaba4 ff87bf 915a92','a875ba ffdcb3 d796c9','-4 6'],
  day: ['173e89 2977c5 48c5e2 8fe5ff b4f6ec fff3cb','fffdd2 ffe6ac 91effa 54c7ff 64d5ff','a2e3fb fffff0 71bfeb','-8 -44'],
  night: ['080b28 121643 222365 433580 694495 aa5f99','75b4fc 4a65d0 30388d 273071 151942','26225e 6666ac 3b3687','-4 -30']
};
if (scene !== 'sunset') {
  const [sky, light, clouds, shift] = themes[scene];
  function gradient(id, palette) {
    const colors = palette.split(' ');
    svg = svg.replace(new RegExp('id="' + id + '"[^\\n]+'), line =>
      line.replace(/#[a-f0-9]{6}/g, () => '#' + colors.shift()));
  }
  gradient('dusk', sky);
  gradient('sunlight', light);
  gradient('sun', scene === 'night' ? 'f6fff9 cce7ff 99c8fc' : 'ffffec fffac2 ffdb90');
  const [base, rim, shade] = clouds.split(' ');
  svg = svg.replace(/<!-- A bank[\s\S]*?url\(#twilight\)/, block => block
    .replace(/#(724089|af5290|72408b|bf568e|e86682)/g, '#' + base)
    .replace(/#(ad518f|fb7c84|b25191|ef6a86)/g, '#' + shade)
    .replace(/#(ff938a|ff9d8b|ffa48c|ffad86|fd8a95|ffb288|ffdf8d|ffcd8c)/g, '#' + rim)
    .replace(/<path fill="#ff9671".*\/>/, '')
    .replace(/<path fill="url\(#sun\)".*\/>/, sun =>
      '<g transform="translate(' + shift + ')">' + sun + (scene === 'night'
        ? '<path fill="#99b8e8" d="M306 73h6v5h-6zM312 80h4v4h-4zM301 88h5v4h-5zM328 96h7v6h-7zM333 90h4v4h-4z"/>'
        : '') + '</g>'));
  if (scene !== 'night') {
    svg = svg.replace(/<!-- Stars[\s\S]*?<!-- The skyline/,
      '<path fill="#312a54" d="M271 46h3v2h3v-2h4v1h-3v2h-5v-2h-2zM282 39h3v2h2v-2h3v1h-2v2h-4v-2h-2zM294 45h3v2h2v-2h3v1h-2v2h-4v-2h-2z"/>\n<!-- The skyline');
  }
  svg = svg.replace('at sunset', 'at ' + (scene === 'day' ? 'midday' : scene));
}
if (!svg.includes('id="name"') || svg.includes('undefined')) throw Error('Invalid banner');
const kind = weather?.kind;
const rain = ['Drizzle','Rain','Storm'].includes(kind);
const fog = kind==='Fog';
const muted = rain || fog || kind==='Cloudy' || kind==='Snow';
const shapes = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let sky = muted ? `<rect width="480" height="142" fill="#354262" opacity="${fog?.54:.32}"/>
  <path fill="#8692b4" opacity=".65" d="M260 25h18v-4h12v-4h15v3h10v5h12v3h-67zM390 15h31v-4h14V7h11v6h12v5h-68z"/>` : '';
if (fog) sky+=shapes(6,i=>`<rect y="${75+i*9}" width="480" height="7" fill="#c9deef" opacity=".14"/>`);
if (rain || kind==='Snow') sky+=shapes(kind==='Drizzle'?70:155,i=>
  `<path class="drop" style="animation-delay:-${i%27/20}s" fill="#d1faff" opacity=".52" d="M${i*137%480} ${i*71%149-25}${kind==='Snow'?'h2v2h-2z':'h1l-1 5h-1z'}"/>`);
if(kind==='Storm') sky+='<path fill="#fff3c8" d="M323 20l-19 23h9l-10 21 25-27h-10z"/>';
const colors = {Winter:['9aefff','c6abff','fff4bb'], Autumn:['ff902c','ffcf66','ff5062'],
  Spring:['ffb7db','fff2ef','fb7eaf'], Summer:['fff073','ffb854','fffbe0'],
  Monsoon:['43dac1','99eaf4','80bf68'],'New Year':['f88dce','8bffce','ffda61']}[season];
if(season==='Winter'||season==='Autumn'||season==='New Year'){
  sky+='<path d="M0 2Q60 29 120 2Q180 29 240 2Q300 29 360 2Q420 29 480 2" fill="none" stroke="#15132b"/>';
  sky+=shapes(40,i=>{
    const x=i*12+6, t=x%120/120;
    return `<g class="twinkle" style="animation-delay:-${i%5}s" fill="#${colors[i%3]}" transform="translate(${x} ${Math.round(2+54*t*(1-t))})"><path d="M0 0v3" stroke="#15132b"/><rect x="-3" y="2" width="7" height="7" opacity=".17"/><path d="M-1 3h3v4h-3zM0 7h1v1H0z"/></g>`;
  });
} else {
  sky+=shapes(29,i=>`<path class="petal" style="animation-delay:-${i%7}s" fill="#${colors[i%3]}" d="M${i*157%480} ${i*53%130}h3v2h-2v1h-1z"/>`);
}
if(season==='New Year') sky+=shapes(3,i=>`<g transform="translate(${80+i*110} 30)" class="twinkle" stroke="#${colors[i]}"><path d="M0 -14v8M0 6v8M-14 0h8M6 0h8M-10 -10l6 6M4 4l6 6M-10 10l6 -6M4 -4l6 -6"/></g>`);
svg=svg.replace('<!-- Signal mast',sky+'<!-- Signal mast').replace('</style>',`
@media(prefers-reduced-motion:no-preference){
 .drop{animation:falling 1.4s linear infinite}
 .petal{animation:drift 7s ease-in-out infinite}
}
@keyframes falling{to{transform:translate(-6px,26px)}}
@keyframes drift{50%{transform:translate(14px,18px);opacity:.35}}
</style>`);
return {svg,scene,season};
}

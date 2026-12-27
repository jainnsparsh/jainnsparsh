// Run with Node 22 and an authenticated GitHub CLI. No third-party widgets.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const query = `query {
  search(query:"author:jainnsparsh is:pr is:merged is:public", type:ISSUE) { issueCount }
  user(login:"jainnsparsh") {
    repositories(first:100, privacy:PUBLIC, ownerAffiliations:OWNER, isFork:false) {
      totalCount
      nodes { stargazerCount languages(first:100, orderBy:{field:SIZE,direction:DESC}) {
        edges { size node { name } }
      } }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;
const response = JSON.parse(process.argv[2] ? readFileSync(process.argv[2], 'utf8') :
  execFileSync('gh', ['api', 'graphql', '-f', 'query=' + query], { encoding: 'utf8' }));
const { weeks, totalContributions } = response.data.user.contributionsCollection.contributionCalendar;
const days = weeks.flatMap(w => w.contributionDays);
const colors = { NONE:'#29274f', FIRST_QUARTILE:'#7864ba', SECOND_QUARTILE:'#bb80d1',
  THIRD_QUARTILE:'#ff907d', FOURTH_QUARTILE:'#ffdc94' };
let active = 0, run = 0, streak = 0, sum = 0;
for (const [i, day] of days.entries()) {
  const n = day.contributionCount;
  if (!Number.isSafeInteger(n) || n < 0 || !Object.hasOwn(colors, day.contributionLevel) ||
      Date.parse(day.date) !== Date.parse(days[0].date) + i * 86400000) throw Error('Invalid day');
  sum += n;
  if (n) active++;
  run = n ? run + 1 : 0;
  streak = Math.max(streak, run);
}
if (response.errors || days.length < 365 || weeks.length > 54 || sum !== totalContributions)
  throw Error('Incomplete calendar');

// Five-column pixel lettering stays crisp without external fonts.
const font = {
  A:'0e11111f111111', B:'1e11111e11111e', C:'0f10101010100f', D:'1e11111111111e',
  E:'1f10101e10101f', F:'1f10101e101010', G:'0f10101311110f', H:'1111111f111111',
  I:'0e04040404040e', J:'0702020212120c', K:'11121418141211', L:'1010101010101f',
  M:'111b1515111111', N:'11191515131111', O:'0e11111111110e', P:'1e11111e101010',
  R:'1e11111e141211', S:'0f10100e01011e', T:'1f040404040404', U:'1111111111110e',
  V:'11111111110a04', Y:'11110a04040404', 0:'0e11131519110e', 1:'040c040404040e',
  2:'0e11010204081f', 3:'1e01010e01011e', 4:'02060a121f0202', 5:'1f10101e01011e',
  6:'0e10101e11110e', 7:'1f010204080808', 8:'0e11110e11110e', 9:'0e11110f01010e'
};
function label(text, cx, y, scale, color) {
  let path = '';
  [...text].forEach((ch, i) => {
    if (ch === ' ') return;
    font[ch].match(/../g).forEach((row, j) => {
      for (let k = 0; k < 5; k++) if (parseInt(row,16) & (16 >> k))
        path += `M${6*i+k} ${j}h1v1h-1Z`;
    });
  });
  return `<path fill="${color}" transform="translate(${cx-(text.length*6-1)*scale/2} ${y}) scale(${scale})" d="${path}"/>`;
}
const period = days[0].date + ' to ' + days.at(-1).date;
const summary = `${sum} contributions, ${active} active days, longest streak of ${streak} days. ${period}.`;
const mint = '#84f9d5', peach = '#ffab88', cream = '#fff1cf';
const stats = [[sum,'CONTRIBUTIONS',mint],[active,'ACTIVE DAYS','#c7acff'],[streak,'LONGEST STREAK',peach]];
const numbers = stats.map(([n, name, color], i) => {
  const x = 86 + i * 154;
  return label(String(n),x+1,33,3,'#603a70') + label(String(n),x,31,3,color) +
    label(name,x,59,1.23,cream);
}).join('\n');

// Walk each row in alternating directions. The grid and snake share one clock.
const cols = weeks.length, left = (480-cols*8)/2;
const count = cols * 7, loop = count + 32;
const frames = [], cells = [];
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < cols; col++) {
    const x = left + col*8, y = 79 + row*8;
    const day = weeks[col].contributionDays.find(d => new Date(d.date).getUTCDay() === row);
    const step = row*cols + (row%2 ? cols-1-col : col);
    frames[step] = `${(100*step/loop).toFixed(3)}%{transform:translate(${x}px,${y}px)}`;
    if (!day) continue;
    cells.push(`<rect x="${x}" y="${y}" width="6" height="6" fill="${colors[day.contributionLevel]}"/>`);
    if (day.contributionCount) cells.push(`<rect class="bite" style="animation-delay:${(step*.06).toFixed(2)}s" x="${x}" y="${y}" width="6" height="6" fill="#29274f"/>`);
  }
}
const segments = ['#318083','#3fb59c','#50ccad','#64deba','#78f4d0',mint,cream].map((color,i) =>
  `<g class="snake" style="animation-delay:${((6-i)*.06).toFixed(2)}s"><rect width="7" height="7" fill="${color}"/>${i===6?'<path fill="#17152e" d="M1 2h2v3H1zM5 2h1v3H5z"/>':''}</g>`).join('\n');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 158" width="1440" height="474" role="img" aria-labelledby="title desc">
<title id="title">GitHub activity</title><desc id="desc">${summary}</desc>
<defs><linearGradient id="night" x2="0" y2="1"><stop stop-color="#222046"/><stop offset="1" stop-color="#101229"/></linearGradient></defs>
<style>
.snake,.bite{opacity:0}
@media (prefers-reduced-motion:no-preference){
 .snake{animation:travel ${loop*.06}s steps(1) infinite,appear ${loop*.06}s linear infinite}
 .bite{animation:eat ${loop*.06}s linear infinite}
}
@keyframes travel{${frames.join('\n')}}
@keyframes appear{0%,94%,100%{opacity:0}1%,91%{opacity:1}}
@keyframes eat{0%,8%{opacity:1}12%,100%{opacity:0}}
</style>
<path fill="url(#night)" stroke="#70609c" stroke-width="2" d="M6 1H474V3H477V6H479V152H477V155H474V157H6V155H3V152H1V6H3V3H6Z"/>
<path fill="#655780" d="M20 17h129v1H20zM331 17h129v1H331zM163 32h1v32h-1zM316 32h1v32h-1z"/>
<path fill="${peach}" d="M159 13h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>
<path fill="${mint}" d="M319 13h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>
${label('GITHUB ACTIVITY',240,12,1.48,cream)}
${numbers}
<g shape-rendering="crispEdges">
${cells.join('\n')}
${segments}
</g>
${label('LAST YEAR',65,142,1.1,'#bcb3eb')}
${label('LESS',345,142,1,'#bcb3eb')}
${Object.values(colors).map((c,i)=>`<rect x="${366+i*10}" y="142" width="7" height="7" fill="${c}"/>`).join('')}
${label('MORE',435,142,1,'#bcb3eb')}
</svg>\n`;
writeFileSync('assets/activity.svg', svg);
console.log(summary);

// Public original repositories only. Language weights use code bytes reported by GitHub.
const repos = response.data.user.repositories;
const merged = response.data.search.issueCount;
const stars = repos.nodes.reduce((n,r) => n + r.stargazerCount, 0);
if (repos.totalCount !== repos.nodes.length || !Number.isInteger(merged)) throw Error('Incomplete analytics');
const languages = new Map();
for (const repo of repos.nodes) for (const {size,node} of repo.languages.edges)
  languages.set(node.name, (languages.get(node.name) ?? 0) + size);
const total = [...languages.values()].reduce((a,b) => a+b,0);
const top = [...languages].sort((a,b) => b[1]-a[1]).slice(0,3);
const metrics = [[repos.totalCount,'PUBLIC REPOS'],[merged,'MERGED PRS'],[stars,'STARS']];
const palette = [mint, '#c7acff', peach];
const description = metrics.map(([n,k]) => n+' '+k).join(', ') + '. Top languages by bytes: ' +
  top.map(([k,n]) => k+' '+(100*n/total).toFixed(1)+'%').join(', ');
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const panel = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 124" width="1440" height="372" role="img">
<title>Developer analytics</title><desc>${escape(description)}</desc>
<style>
@media (prefers-reduced-motion:no-preference){
 .meter{animation:fill 8s steps(20) infinite;transform-box:fill-box;transform-origin:left}
 .spark{animation:pulse 2s ease-in-out infinite}
}
@keyframes fill{0%{transform:scaleX(.08)}18%,100%{transform:scaleX(1)}}
@keyframes pulse{50%{opacity:.3}}
</style>
<path fill="#161635" stroke="#625785" stroke-width="2" d="M6 1H474V4H479V120H474V123H6V120H1V4H6Z"/>
<path fill="#574779" d="M19 16h127v1H19zM334 16h127v1H334zM163 32h1v77h-1zM316 32h1v77h-1z"/>
<path class="spark" fill="#ffc585" d="M154 12h2v3h3v2h-3v3h-2v-3h-3v-2h3zM324 12h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>
${label('DEVELOPER STATS',240,11,1.45,cream)}
${metrics.map(([n,k],i) => {
  const x=86+154*i, color=palette[i];
  const [lang,bytes]=top[i] ?? ['',0];
  const share=bytes ? bytes/total : 0;
  return label(String(n),x+1,32,3,'#653c77') + label(String(n),x,30,3,color) +
    label(k,x,58,1.26,cream) + (!lang ? '' : `
<text x="${x}" y="89" fill="${color}" font-family="monospace" font-weight="bold" font-size="11" text-anchor="middle">${escape(lang)} ${(100*share).toFixed(1)}%</text>
<rect x="${x-60}" y="98" width="120" height="8" fill="#37325d"/>
<rect class="meter" x="${x-60}" y="98" width="${(120*share).toFixed(2)}" height="8" fill="${color}"/>`);
}).join('\n')}
</svg>\n`;
writeFileSync('assets/analytics.svg',panel);
console.log(description);

import {label} from './pixel.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {render, forecast} from '../scene.mjs';

const now = new Date(process.argv[2] ?? Date.now());
const weather = process.argv[2] ? null : await forecast().catch(err => console.warn(err.message));
const {svg,scene,season} = render(readFileSync('assets/room.svg','utf8'),now,weather);
writeFileSync('assets/banner.svg',svg);
console.log(scene,season,weather);
const greeting = {dawn:'GOOD MORNING',day:'HELLO',sunset:'GOOD EVENING',night:'HELLO NIGHT OWL'}[scene];
const accent = {dawn:'#ffd091',day:'#84f9d5',sunset:'#ffa688',night:'#c7acff'}[scene];
writeFileSync('assets/player.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 61" width="1360" height="244">
<title>${greeting} from Delhi · Sparsh Jain</title>
<path fill="#161631" stroke="#68588e" d="M4 1H336V4H339V57H336V60H4V57H1V4H4Z"/>
<path fill="${accent}" d="M7 7h46v47H7zM60 10h2v41h-2zM319 8h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>
<g transform="translate(8 8) scale(2)" shape-rendering="crispEdges">
<path fill="#34355b" d="M0 0h22v22H0z"/>
<path fill="#544c80" d="M0 17L17 0h5v5L5 22H0z"/>
<path fill="#101126" d="M2 23v-3h3v-2h3v-3H5V7H4V4h2V2h4V1h5v1h3v2h1v9h-2v3h-3v2h3v1h2v1h2v3z"/>
<path fill="#65405a" d="M6 5V4h2V3h5v1h-3v1z"/>
<path fill="#de845e" d="M9 15h5v4H9zM5 10h13v3H5z"/>
<path fill="#ffbf89" d="M7 8h3V7h3V6h2v1h2v7h-2v1H9v-1H7z"/>
<path fill="#24172d" d="M6 9h12v1H6zM7 10h5v3H7zM13 10h5v3h-5zM10 15h5v1h-5z"/>
<path fill="#9df9ec" d="M8 10h2v1H8zM14 10h2v1h-2zM7 18h2v1h5v-1h2v2H7z"/>
</g>
${label(greeting,131,9,1.24,accent)}
${label('PLAYER 01',265,10,1.1,'#c4bce9')}
${label('SPARSH JAIN',130,23,1.86,'#fff1cf')}
<text x="202" y="35" fill="${accent}" font-family="monospace" font-size="11">CS undergrad</text>
<text x="70" y="52" fill="#e6e2ff" font-family="monospace" font-size="10.6">Building AI search and Android tools</text>
</svg>\n`);

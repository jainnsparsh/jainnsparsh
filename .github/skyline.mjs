import { readFileSync, writeFileSync } from 'node:fs';

const now = new Date(process.argv[2] ?? Date.now());
const hour = Number(new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23'
}).format(now));
const scene = hour < 6 || hour >= 20 ? 'night' : hour < 10 ? 'dawn' : hour < 17 ? 'day' : 'sunset';
let svg = readFileSync('.github/skyline.svg', 'utf8');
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
writeFileSync('assets/banner.svg', svg);
console.log(scene);

import {readFileSync, writeFileSync} from 'node:fs';
import {render, forecast} from '../scene.mjs';

const now = new Date(process.argv[2] ?? Date.now());
const weather = process.argv[2] ? null : await forecast().catch(err => console.warn(err.message));
const {svg,scene,season} = render(readFileSync('assets/room.svg','utf8'),now,weather);
writeFileSync('assets/banner.svg',svg);
console.log(scene,season,weather);

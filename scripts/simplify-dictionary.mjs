import fs from 'node:fs';
import * as OpenCC from 'opencc-js';
const convert=OpenCC.Converter({from:'t',to:'cn'});
const d=JSON.parse(fs.readFileSync('public/data/dictionary.raw.json','utf8'));
for(const e of d.entries) for(const s of e.senses){s.zh=convert(s.zh);}
fs.writeFileSync('public/data/dictionary.json',JSON.stringify(d));
fs.unlinkSync('public/data/dictionary.raw.json');
console.log('Dictionary bytes:',fs.statSync('public/data/dictionary.json').size);

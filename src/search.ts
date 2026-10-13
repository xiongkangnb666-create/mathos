import type {Entry,SearchResult} from './types';
const priority=['consequence','consistent','considerable','consider','concept','concern','contribute','contrast','conduct','confirm','consume','contemporary','significant','signal','signature','signify','affect','influence','impact','remarkable','notable'];
const rank=new Map(priority.map((w,i)=>[w,i]));
const irregular:Record<string,string>={went:'go',gone:'go',was:'be',were:'be',been:'be',am:'be',is:'be',are:'be',did:'do',done:'do',had:'have',has:'have',made:'make',took:'take',taken:'take',bought:'buy',brought:'bring',thought:'think',saw:'see',seen:'see',children:'child',men:'man',women:'woman',better:'good',best:'good',worse:'bad',worst:'bad',ran:'run',running:'run',studies:'study'};
export function normalizeQuery(q:string){return q.normalize('NFKC').trim().toLowerCase().replace(/[\u200b-\u200f\ufeff]/g,'').slice(0,80)}
export function variants(q:string){const out=new Set<string>();if(irregular[q])out.add(irregular[q]);
 if(q.endsWith('ies'))out.add(q.slice(0,-3)+'y');
 if(q.endsWith('ied'))out.add(q.slice(0,-3)+'y');
 for(const suffix of ['s','es','ed','ing','er','est'])if(q.endsWith(suffix)&&q.length>suffix.length+2){const b=q.slice(0,-suffix.length);out.add(b);if(['ed','ing','er','est'].includes(suffix)){out.add(b+'e');if(b.at(-1)===b.at(-2))out.add(b.slice(0,-1));}}
 return [...out];}
export function editDistance(a:string,b:string,max=2){if(Math.abs(a.length-b.length)>max)return max+1;
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){let min=i;const next=[i];for(let j=1;j<=b.length;j++){next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));min=Math.min(min,next[j]);}if(min>max)return max+1;prev=next;}return prev[b.length];}
export class SearchIndex {
 readonly entries:Entry[];private exact=new Map<string,Entry>();private han=new Map<string,number[]>();
 constructor(entries:Entry[]){this.entries=[...entries].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);this.entries.forEach((e,i)=>{this.exact.set(e.id,e);const chars=new Set(e.senses.flatMap(s=>[...s.zh]));for(const c of chars){const a=this.han.get(c);if(a)a.push(i);else this.han.set(c,[i]);}});}
 private lower(q:string){let l=0,r=this.entries.length;while(l<r){const m=(l+r)>>1;if(this.entries[m].id<q)l=m+1;else r=m;}return l;}
 query(raw:string,limit=35):SearchResult[]{const q=normalizeQuery(raw);if(!q)return [];
 if(/[\u3400-\u9fff]/.test(q)){const zh=q.length>1?q.replace(/的$/,''):q;const chars=[...new Set(zh)];const lists=chars.map(c=>this.han.get(c)||[]).sort((a,b)=>a.length-b.length);const ids=lists[0]||[];
 const found=ids.map(i=>this.entries[i]).flatMap(e=>{const senses=e.senses.filter(s=>s.zh.includes(zh));return senses.length?[{...e,match:'meaning' as const,matchedSenses:senses}]:[]});
 return found.sort((a,b)=>{const score=(e:SearchResult)=>(e.matchedSenses?.some(s=>s.zh===zh)?0:100)+(rank.get(e.id)??50)+e.word.length/100;return score(a)-score(b);}).slice(0,limit);}
 const out:SearchResult[]=[];const seen=new Set<string>();const add=(e:Entry|undefined,match:SearchResult['match'])=>{if(e&&!seen.has(e.id)){out.push({...e,match});seen.add(e.id);}};
 add(this.exact.get(q),'exact');for(const v of variants(q))add(this.exact.get(v),'form');
 const prefix:Entry[]=[];for(let i=this.lower(q);i<this.entries.length&&this.entries[i].id.startsWith(q);i++)prefix.push(this.entries[i]);
 prefix.sort((a,b)=>(rank.get(a.id)??100)-(rank.get(b.id)??100)||a.word.length-b.word.length||a.id.localeCompare(b.id));for(const e of prefix.slice(0,limit))add(e,'prefix');
 if(out.length===0&&q.length>=3&&/^[a-z-]+$/.test(q)){const max=q.length>=6?2:1;const fuzzy=this.entries.flatMap(e=>{if(e.id.includes(' ')||Math.abs(e.id.length-q.length)>max)return [];const dist=editDistance(q,e.id,max);return dist<=max?[{e,dist}]:[];});fuzzy.sort((a,b)=>a.dist-b.dist||(rank.get(a.e.id)??100)-(rank.get(b.e.id)??100)||a.e.word.length-b.e.word.length);for(const f of fuzzy.slice(0,limit))add(f.e,'fuzzy');}
 return out.slice(0,limit);
 }
}

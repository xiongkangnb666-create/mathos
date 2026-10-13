import {readFileSync} from 'node:fs';
import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {SearchIndex} from '../src/search';
import {LexiDatabase,addWord,removeWords} from '../src/db';
import type {Dictionary} from '../src/types';
const dictionary=JSON.parse(readFileSync('public/data/dictionary.json','utf8')) as Dictionary;
const index=new SearchIndex(dictionary.entries);
let db:LexiDatabase;
beforeEach(()=>{db=new LexiDatabase('test-'+crypto.randomUUID())});
afterEach(async()=>{await db.delete()});
describe('真实词典双向检索',()=>{
 it('con 优先给出真实学习词',()=>{expect(index.query('con').filter(x=>x.match==='prefix').slice(0,3).map(x=>x.word)).toEqual(['consequence','consistent','considerable'])});
 it('sign 给出 significant / signal / signature',()=>{expect(index.query('sign').filter(x=>x.match==='prefix').slice(0,3).map(x=>x.word)).toEqual(['significant','signal','signature'])});
 it('中文 显著的 返回 significant 与 remarkable，保留限定语境',()=>{const r=index.query('显著的');expect(r.map(x=>x.word)).toEqual(expect.arrayContaining(['significant','remarkable']));expect(r.find(x=>x.word==='significant')!.matchedSenses!.some(s=>s.en==='statistically significant')).toBe(true)});
 it('影响反向查询 affect/influence/impact',()=>expect(index.query('影响').map(x=>x.word)).toEqual(expect.arrayContaining(['affect','influence','impact'])));
 it('精确匹配忽略大小写；词形还原',()=>{expect(index.query('CONSEQUENCE')[0].word).toBe('consequence');expect(index.query('consequences').some(x=>x.word==='consequence'&&x.match==='form')).toBe(true)});
});
describe('一键记录与持久化',()=>{
 it('并发重复收录仍只有一条',async()=>{const e=index.query('consequence')[0];const r=await Promise.all(Array.from({length:12},()=>addWord(e,db)));expect(r.filter(Boolean)).toHaveLength(1);expect(await db.words.count()).toBe(1);const saved=(await db.words.get(e.id))!;expect(saved.mastery).toBe('new');expect(saved.addedAt).toBeGreaterThan(0)});
 it('连续收录100词并重新打开数据库',async()=>{const entries=dictionary.entries.slice(0,100);for(const e of entries)expect(await addWord(e,db)).toBe(true);const name=db.name;db.close();db=new LexiDatabase(name);expect(await db.words.count()).toBe(100);expect((await db.words.get(entries[99].id))!.senses).toEqual(entries[99].senses)});
 it('撤销清除词条',async()=>{const e=index.query('signal')[0];await addWord(e,db);await removeWords([e.id],db);expect(await db.words.count()).toBe(0)});
});
describe('拼写及查询性能',()=>{
 it('漏字拼写能返回真实 consequence',()=>expect(index.query('consquence').some(x=>x.word==='consequence'&&x.match==='fuzzy')).toBe(true));
 it('100次中英文混合索引检索',()=>{const timings:number[]=[];const queries=['con','sign','影响','显著的','consequences','consquence','study','重要'];for(let i=0;i<100;i++){const t=performance.now();index.query(queries[i%queries.length]);timings.push(performance.now()-t)}timings.sort((a,b)=>a-b);console.log(`本地索引检索 p50=${timings[50].toFixed(2)}ms p95=${timings[95].toFixed(2)}ms`);expect(timings[95]).toBeLessThan(300)});
});

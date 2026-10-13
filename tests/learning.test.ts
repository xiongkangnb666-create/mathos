import {beforeEach,afterEach,describe,it,expect} from 'vitest';
import Dexie from 'dexie';
import {LexiDatabase,addWord,emptySchedule} from '../src/db';
import {nextSchedule,recordReview,DAY} from '../src/review';
import {exportBackup,parseBackup,importBackup,exportCsv} from '../src/backup';
import type {Entry} from '../src/types';
const e:Entry={id:'test',word:'test',phonetics:['/tɛst/'],senses:[{zh:'测验',pos:'n',source:'cedict'}]};let db:LexiDatabase;
beforeEach(()=>{db=new LexiDatabase('learning-'+crypto.randomUUID())});afterEach(async()=>{await db.delete()});
describe('SM-2 评分与日期',()=>{
 it('成功回忆间隔为1天、6天、按旧难度系数递增',()=>{const at=1700000000000;const first=nextSchedule(emptySchedule(at),'good',at);expect(first.dueAt).toBe(at+DAY);const second=nextSchedule(first,'good',at+DAY);expect(second.interval).toBe(6);const third=nextSchedule(second,'good',at+7*DAY);expect(third.interval).toBe(15)});
 it('忘记后10分钟重试，重置重复数并记录遗忘',()=>{const at=1700000000000;const next=nextSchedule({...emptySchedule(at),interval:15,repetitions:3},'again',at);expect(next.dueAt).toBe(at+600000);expect(next.repetitions).toBe(0);expect(next.lapses).toBe(1)});
 it('困难降低难度系数，轻松增加；下限1.3',()=>{const s=emptySchedule();expect(nextSchedule(s,'hard',0).ease).toBeLessThan(s.ease);expect(nextSchedule(s,'easy',0).ease).toBeGreaterThan(s.ease);expect(nextSchedule({...s,ease:1.3},'again',0).ease).toBe(1.3)});
 it('双击评分只写一次，保存复习日志，收录不代表掌握',async()=>{await addWord(e,db);const now=Date.now()+1;const r=await Promise.allSettled([recordReview(e.id,'good',now,db),recordReview(e.id,'good',now,db)]);expect(r.filter(x=>x.status==='fulfilled')).toHaveLength(1);expect(await db.logs.count()).toBe(1);const w=(await db.words.get(e.id))!;expect(w.schedule.dueAt).toBe(now+DAY);expect(w.mastery).toBe('learning')});
});
describe('备份合并与完整性',()=>{
 it('导出→恢复保留完整词条、备注、掌握度、复习记录及日期',async()=>{await addWord(e,db);await db.words.update(e.id,{note:'第一行\n"记忆",公式=1',customMeaning:'自定义测试释义',mastery:'familiar'});await recordReview(e.id,'easy',Date.now()+1,db);const original=await db.words.toArray();const logs=await db.logs.toArray();const text=await exportBackup(db);const backup=await parseBackup(text);await db.words.clear();await db.logs.clear();const r=await importBackup(backup,db);expect(r.added).toBe(1);expect(await db.words.toArray()).toEqual(original);expect(await db.logs.toArray()).toEqual(logs);await importBackup(backup,db);expect(await db.words.count()).toBe(1);expect(await db.logs.count()).toBe(1)});
 it('重复恢复保留较新本地笔记，早期添加时间合并',async()=>{await addWord(e,db);const backup=await parseBackup(await exportBackup(db));const current=(await db.words.get(e.id))!;await db.words.update(e.id,{note:'较新笔记',updatedAt:current.updatedAt+1000});await importBackup(backup,db);expect((await db.words.get(e.id))!.note).toBe('较新笔记')});
 it('拒绝损坏校验、不支持版本和非法日期，原数据库不变',async()=>{await addWord(e,db);const b=JSON.parse(await exportBackup(db));b.words[0].note='被修改';await expect(parseBackup(JSON.stringify(b))).rejects.toThrow('校验失败');b.version=999;await expect(parseBackup(JSON.stringify(b))).rejects.toThrow('版本');b.version=1;delete b.checksum;b.words[0].schedule.dueAt=-1;await expect(parseBackup(JSON.stringify(b))).rejects.toThrow('数值');expect(await db.words.count()).toBe(1)});
 it('CSV保留中文、换行与引号，并中和公式注入',async()=>{await addWord(e,db);await db.words.update(e.id,{note:'=HYPERLINK("test")\n第二行'});const csv=await exportCsv(db);expect(csv.startsWith('\ufeff')).toBe(true);expect(csv).toContain('测验');expect(csv).toContain('"\'=HYPERLINK(""test"")\n第二行"')});
});
describe('数据库迁移',()=>{
 it('v1→v3保留个人记录并补齐调度和备注',async()=>{const name='migration-'+crypto.randomUUID();const old=new Dexie(name);old.version(1).stores({words:'&id,addedAt,mastery'});await old.table('words').put({...e,addedAt:1700000000000,mastery:'new'});old.close();const modern=new LexiDatabase(name);try{const word=(await modern.words.get('test'))!;expect(word.note).toBe('');expect(word.updatedAt).toBe(1700000000000);expect(word.schedule).toEqual(emptySchedule(1700000000000));expect(await modern.logs.count()).toBe(0)}finally{await modern.delete()}});
});

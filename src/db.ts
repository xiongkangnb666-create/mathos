import Dexie,{type Table} from 'dexie';
import type {Entry,SavedWord,ReviewLog,Mastery} from './types';
export const emptySchedule=(now=Date.now())=>({dueAt:now,interval:0,ease:2.5,repetitions:0,lapses:0});
export class LexiDatabase extends Dexie {
 words!:Table<SavedWord,string>;logs!:Table<ReviewLog,string>;
 constructor(name='lexiflow'){super(name);this.version(1).stores({words:'&id,addedAt,mastery'});
 this.version(2).stores({words:'&id,addedAt,mastery,schedule.dueAt',logs:'&id,wordId,at'}).upgrade(async tx=>{await tx.table('words').toCollection().modify(w=>{w.schedule??=emptySchedule(w.addedAt);w.note??='';w.customMeaning??='';w.updatedAt??=w.addedAt;});});
 this.version(3).stores({words:'&id,addedAt,mastery,schedule.dueAt',logs:'&id,wordId,at'}).upgrade(async tx=>{await tx.table('words').toCollection().modify(w=>{w.mastery??='new';w.phonetics??=[];w.schedule={...emptySchedule(w.addedAt),...w.schedule};});});
 }
}
export const db=new LexiDatabase();
export async function addWord(entry:Entry,database=db){return database.transaction('rw',database.words,async()=>{if(await database.words.get(entry.id))return false;const now=Date.now();await database.words.add({id:entry.id,word:entry.word,phonetics:entry.phonetics,senses:entry.senses,addedAt:now,updatedAt:now,mastery:'new',note:'',customMeaning:'',schedule:emptySchedule(now)});return true;});}
export async function removeWords(ids:string[],database=db){await database.transaction('rw',database.words,database.logs,async()=>{await database.words.bulkDelete(ids);await database.logs.where('wordId').anyOf(ids).delete();});}
export async function setMastery(ids:string[],mastery:Mastery,database=db){await database.transaction('rw',database.words,()=>database.words.where('id').anyOf(ids).modify({mastery,updatedAt:Date.now()}));}
export function dayStart(at=Date.now()){const d=new Date(at);d.setHours(0,0,0,0);return d.getTime();}

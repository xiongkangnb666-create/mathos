import type {Rating,Schedule,SavedWord} from './types';
import {db,type LexiDatabase} from './db';
export const DAY=86400000;
// SM-2 quality grades 0 / 3 / 4 / 5. A forgotten item retries in 10 minutes.
// Successful intervals are 1 day, 6 days, then previous interval × previous ease.
export function nextSchedule(previous:Schedule,rating:Rating,now:number):Schedule {
 const q={again:0,hard:3,good:4,easy:5}[rating];
 const ease=Math.max(1.3,Math.min(3.5,previous.ease+0.1-(5-q)*(0.08+(5-q)*0.02)));
 if(rating==='again')return {...previous,ease,repetitions:0,interval:0,lapses:previous.lapses+1,lastReviewAt:now,dueAt:now+10*60000};
 const interval=previous.repetitions===0?1:previous.repetitions===1?6:Math.max(1,Math.round(previous.interval*previous.ease));
 return {...previous,ease,repetitions:previous.repetitions+1,interval,lastReviewAt:now,dueAt:now+interval*DAY};
}
export function reviewMastery(word:SavedWord,rating:Rating,next:Schedule):SavedWord['mastery']{if(rating==='again')return 'new';if(rating==='hard')return 'learning';if(word.mastery==='mastered')return 'mastered';return next.repetitions>=3?'familiar':'learning';}
export async function recordReview(wordId:string,rating:Rating,now=Date.now(),database:LexiDatabase=db){return database.transaction('rw',database.words,database.logs,async()=>{const word=await database.words.get(wordId);if(!word)throw new Error('词条已删除');if(word.schedule.dueAt>now)throw new Error('该词条已完成本轮复习');const next=nextSchedule(word.schedule,rating,now);await database.words.update(wordId,{schedule:next,mastery:reviewMastery(word,rating,next),updatedAt:now});await database.logs.add({id:crypto.randomUUID(),wordId,word:word.word,at:now,rating,previousDueAt:word.schedule.dueAt,nextDueAt:next.dueAt});return next;});}

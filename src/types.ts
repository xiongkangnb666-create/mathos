export type Mastery = 'new'|'learning'|'familiar'|'mastered';
export type Rating = 'again'|'hard'|'good'|'easy';
export interface Sense {zh:string;pos:string;source:'freedict'|'cedict'|'wiktionary';en?:string}
export interface Entry {id:string;word:string;phonetics:string[];senses:Sense[];partOfSpeech?:string[]}
export interface SearchResult extends Entry {match:'exact'|'prefix'|'form'|'fuzzy'|'meaning';matchedSenses?:Sense[]}
export interface Schedule {dueAt:number;interval:number;ease:number;repetitions:number;lapses:number;lastReviewAt?:number}
export interface SavedWord extends Entry {addedAt:number;updatedAt:number;mastery:Mastery;note:string;customMeaning:string;schedule:Schedule}
export interface ReviewLog {id:string;wordId:string;word:string;at:number;rating:Rating;previousDueAt:number;nextDueAt:number}
export interface Dictionary {meta:{count:number;version:string};entries:Entry[]}
export const masteryLabels:Record<Mastery,string>={new:'陌生',learning:'模糊',familiar:'熟悉',mastered:'已掌握'};
export const sourceLabels={freedict:'FreeDict / WikDict',cedict:'CC-CEDICT',wiktionary:'Wiktionary'};
export function displayMeaning(s:Sense){return s.en==='statistically significant'?`${s.zh}（统计学）`:s.zh}
export function coreMeaning(e:Entry){return [...new Set(e.senses.map(displayMeaning))].slice(0,4).join('；')}

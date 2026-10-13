import {useEffect,useState} from 'react';
import {Brain,CheckCircle2,ChevronRight,Eye,RefreshCw} from 'lucide-react';
import {coreMeaning,type SavedWord,type ReviewLog,type Rating} from './types';
import {dayStart} from './db';
import {nextSchedule,recordReview} from './review';
export default function ReviewPanel({words,logs,onError,onHome}:{words:SavedWord[];logs:ReviewLog[];onError:(s:string)=>void;onHome:()=>void}){
 const [now,setNow]=useState(Date.now()),[revealed,setRevealed]=useState(false),[busy,setBusy]=useState(false),[lastNext,setLastNext]=useState<number|null>(null);
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(id)},[]);
 const due=words.filter(w=>w.schedule.dueAt<=now).sort((a,b)=>a.schedule.dueAt-b.schedule.dueAt);const current=due[0];const todayLogs=logs.filter(l=>l.at>=dayStart());
 useEffect(()=>setRevealed(false),[current?.id]);
 async function rate(rating:Rating){if(!current||busy)return;setBusy(true);try{const next=await recordReview(current.id,rating);setLastNext(next.dueAt);setRevealed(false);setNow(Date.now());}catch(e){onError(e instanceof Error?e.message:'复习记录保存失败');}finally{setBusy(false)}}
 const intervalLabel=(r:Rating)=>{if(!current)return '';const next=nextSchedule(current.schedule,r,now);return r==='again'?'10 分钟':`${next.interval} 天`;};
 const nextDue=words.length?Math.min(...words.map(w=>w.schedule.dueAt)):undefined;
 return <section className="page review-page"><p className="eyebrow">RECALL. REPEAT. REMEMBER.</p><h1>给记忆一点时间。</h1><p className="subtitle">先尝试回忆，再查看答案。诚实评价每一次回忆。</p><div className="review-overview"><div><strong>{due.length}</strong><span>现在到期</span></div><div><strong>{new Set(todayLogs.map(l=>l.wordId)).size}</strong><span>今日已复习词汇</span></div><div><strong>{todayLogs.length}</strong><span>今日复习次数</span></div></div>
 {current?<><div className="flashcard" key={current.id}><div className="flashcard-top"><span><Brain size={15}/>主动回忆</span><span>还有 {due.length} 个到期词</span></div><h2>{current.word}</h2><p className="phonetic">{current.phonetics[0]||''}</p>{revealed?<div className="recall-answer" data-testid="recall-answer"><p>{current.customMeaning||coreMeaning(current)}</p>{current.note&&<small>{current.note}</small>}<span className="answer-label">想起来了吗？</span></div>:<><p className="recall-hint">它的中文意思是什么？</p><button className="primary-button" onClick={()=>setRevealed(true)}><Eye size={18}/>显示答案</button></>}</div>{revealed&&<div className="ratings">{([{id:'again',label:'忘记'},{id:'hard',label:'困难'},{id:'good',label:'正确'},{id:'easy',label:'轻松'}] as const).map(r=><button key={r.id} className={r.id} onClick={()=>void rate(r.id)} disabled={busy}><strong>{r.label}</strong><span>{intervalLabel(r.id)}后</span></button>)}</div>}</>:<div className="review-finished"><CheckCircle2 size={43}/><h2>{words.length?'这一轮，完成了。':'从你的第一个词开始。'}</h2><p>{nextDue?`下次到期：${new Date(nextDue).toLocaleString('zh-CN')}`:'收录后的单词会立即进入首次复习。'}</p><button className="secondary-button" onClick={onHome}>{words.length?'再记几个新词':'去首页录词'}<ChevronRight size={17}/></button></div>}
 {lastNext&&<p className="next-review-note" role="status"><RefreshCw size={14}/>已保存评价 · 下次复习 {new Date(lastNext).toLocaleString('zh-CN')}</p>}
 <div className="algorithm-note"><strong>基于 SM-2 的间隔安排</strong><p>忘记：10 分钟后重试；成功回忆：第 1 次约 1 天，第 2 次约 6 天，此后按间隔与难度系数延长。困难 / 正确 / 轻松分别改变难度系数。这是采用四档评分的 SM-2 实现，未使用 FSRS。</p><p>评分会调整陌生、模糊和熟悉状态；“已掌握”由你在词库中确认。到期数量包含当前应复习的全部词条。</p></div></section>
}

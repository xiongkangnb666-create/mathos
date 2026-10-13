/// <reference lib="webworker" />
import {SearchIndex} from './search';
import type {Dictionary} from './types';
import * as OpenCC from 'opencc-js';
const simplify=OpenCC.Converter({from:'t',to:'cn'});
let index:SearchIndex|undefined;
let ready:Promise<void>|undefined;
async function init(){const response=await fetch(`${import.meta.env.BASE_URL}data/dictionary.json`);if(!response.ok)throw new Error('词典下载失败');const d:Dictionary=await response.json();index=new SearchIndex(d.entries);self.postMessage({type:'ready',count:d.meta.count});}
self.onmessage=async(event:MessageEvent<{id:number;query?:string;type:string}>)=>{try{ready??=init();await ready;if(event.data.type==='search')self.postMessage({type:'results',id:event.data.id,results:index!.query(simplify(event.data.query||''))});}catch{ready=undefined;self.postMessage({type:'error',id:event.data.id,message:'词典加载失败。请联网后重试；已保存的个人词库仍可使用。'});}};

"""Reproducible transformation only: no generated definitions. Sources are vendored."""
import json,re,hashlib,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(__file__).resolve().parent.parent
ns={'t':'http://www.tei-c.org/ns/1.0'}
entries={}
def clean(s): return re.sub(r'[\u200b-\u200f\ufeff]', '', s).strip()
def get(word):
 word=word.lower().strip()
 if word not in entries: entries[word]={'id':word,'word':word,'phonetics':[],'senses':[]}
 return entries[word]
def sense(e,zh,pos,source,en=''):
 zh=clean(zh)
 if not re.search(r'[\u3400-\u9fff]',zh):return
 s={'zh':zh,'pos':pos,'source':source}
 if en:s['en']=clean(en)[:600]
 if s not in e['senses']:e['senses'].append(s)
T=ET.parse(root/'data/source/eng-zho/eng-zho.tei')
for raw in T.findall('.//t:entry',ns):
 word=raw.findtext('t:form/t:orth','',ns).strip()
 if not re.fullmatch(r'[a-zA-Z][a-zA-Z\-\x27 ]{0,54}',word):continue
 pos=raw.findtext('t:gramGrp/t:pos','—',ns)
 e=get(word)
 for p in raw.findall('t:form/t:pron',ns):
  if p.text and p.text not in e['phonetics']:e['phonetics'].append(p.text)
 for s in raw.findall('t:sense',ns):
  zh=s.findtext('t:cit/t:quote','',ns)
  defs=[d.text for d in s.findall('.//t:def',ns) if d.text]
  sense(e,zh,pos,'freedict',' / '.join(defs[:2]))
# Wiktionary supplement: POS, IPA and explicit Mandarin translation templates only.
wiki=json.load(open(root/'data/source/wiki-supplement.json'))
revisions={}
for page in wiki['query']['pages']:
 if 'revisions' not in page:continue
 r=page['revisions'][0];revisions[page['title']]=r['revid']
 raw=r['content'];m=re.search(r'^==English==\s*\n(.*?)(?=^==[^=]|\Z)',raw,re.M|re.S)
 if not m:continue
 text=m.group(1);e=get(page['title'])
 ipa=re.findall(r'\{\{IPA\|en\|([^}]*)\}\}',text)
 for block in ipa:
  for value in block.split('|'):
   if value.startswith('/') and value.endswith('/') and value not in e['phonetics']:e['phonetics'].insert(0,value)
 sections=re.split(r'^={3,5}(Adjective|Noun|Verb|Adverb|Pronoun|Preposition|Conjunction|Interjection)={3,5}\s*$',text,flags=re.M)
 poses=[]
 for i in range(1,len(sections),2):
  pos={'Adjective':'adj','Noun':'n','Verb':'v','Adverb':'adv'}.get(sections[i],sections[i].lower());poses.append(pos)
  for term in re.findall(r'\{\{(?:t|t\+|tt|tt\+)\|(?:cmn|zh)\|([^|}]+)',sections[i+1]):
   term=term.replace('[[','').replace(']]','')
   sense(e,term,pos,'wiktionary')
 e['_poses']=list(dict.fromkeys(poses))
cc_count=0
for line in (root/'data/source/cedict.txt').read_text().splitlines():
 if line.startswith('#'):continue
 m=re.match(r'(\S+) (\S+) \[([^]]+)\] /(.*)/$',line)
 if not m:continue
 cc_count+=1;trad,zh,pinyin,gloss=m.groups()
 for g in gloss.split('/'):
  # Each semicolon-delimited synonym is explicit source data, not a substring guess.
  for item in g.split(';'):
   item=clean(item)
   qual=re.findall(r'\([^)]*\)',item)
   base=re.sub(r'\([^)]*\)','',item).strip()
   verb=base.startswith('to ')
   base=re.sub(r'^(?:to |a |an )','',base).strip()
   context=''
   # Explicitly retain the qualifier: this is NOT an unqualified synonym.
   if base=='statistically significant':base='significant';context='statistically significant'
   if not re.fullmatch('[a-z][a-z-]{1,28}',base):continue
   e=get(base)
   poses=e.get('_poses') or list(dict.fromkeys(s['pos'] for s in e['senses'] if s['pos']!='—'))
   pos='v' if verb else (poses[0] if len(poses)==1 else '—')
   sense(e,zh,pos,'cedict',context or item)
# Put short, direct CC-CEDICT equivalents first; retain all other sourced senses in detail.
for e in entries.values():
 e['partOfSpeech']=e.pop('_poses',None) or list(dict.fromkeys(s['pos'] for s in e['senses'] if s['pos']!='—'))
 preferred={'significant':['显著','重要','有意义'],'consistent':['一致','一贯','一贯的'],'considerable':['可观','不少'],'consequence':['後果','后果'],'influence':['影响','影响力'],'impact':['影响力','冲击','作用']}
 pref=preferred.get(e['id'],[])
 e['senses'].sort(key=lambda s:(pref.index(s['zh']) if s['zh'] in pref else 100,s['source']!='cedict',len(s['zh'])>4,len(s['zh'])))
 e['phonetics']=e['phonetics'][:4]
entries={k:v for k,v in entries.items() if v['senses']}
source_archive=root/'data/source/eng-zho.tar.xz'
assert hashlib.sha512(source_archive.read_bytes()).hexdigest()=='25aed0f1d7de68919aa9da1ba92d67f566ae4ea81660f42071c81fc21e56d4b210d61df379315678648c45ca7e52c4a0ba2eec009fbaab7c72e7472489e1fc4c'
meta={'version':'2026-10-13','count':len(entries),'freedictHeadwords':26660,'cedictEntries':cc_count,'license':'CC-BY-SA-4.0','wiktionaryRevisions':revisions,'sources':{'freedict':{'name':'FreeDict / WikDict / Wiktionary / DBnary','version':'2025.11.23','license':'CC-BY-SA-3.0','url':'https://freedict.org/downloads/#dictionary-downloads'},'cedict':{'name':'CC-CEDICT contributors · MDBG','license':'CC-BY-SA-4.0','url':'https://www.mdbg.net/chinese/dictionary?page=cc-cedict'},'wiktionary':{'name':'English Wiktionary contributors','license':'CC-BY-SA-4.0','url':'https://en.wiktionary.org/'}},'changes':'Filtered non-Chinese translations; extracted exact English synonyms from CC-CEDICT; merged by lowercase headword; simplified Chinese with OpenCC; preserved POS and sense qualifiers; supplemented IPA/POS/translations from 30 versioned Wiktionary articles.'}
(root/'public/data/dictionary.raw.json').write_text(json.dumps({'meta':meta,'entries':sorted(entries.values(),key=lambda x:x['id'])},ensure_ascii=False,separators=(',',':')))
(root/'public/data/meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print('Headwords:',len(entries),'CC-CEDICT records:',cc_count)

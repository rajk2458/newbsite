window.__cvOk=1;
const $=(s,e=document)=>e.querySelector(s),h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),lt=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>lt(new Date()),addDays=(s,n)=>{const d=new Date(s+'T00:00');d.setDate(d.getDate()+n);return lt(d)};
(()=>{let t;try{t=localStorage.getItem('cv-theme')}catch{}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')})();
const setTheme=t=>{if(t=='toggle')t=document.documentElement.dataset.theme=='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('cv-theme',t)}catch{}};
let idb,db,view='dash',sel='',q={};
let cvUser=null,cvSyncTimer=null,cvSyncBusy=false,cvSyncAgain=false,cvCloudReady=false;
const cvClient=()=>window.supabaseClient;
const cvUserKey=()=>cvUser?.id||'guest';

const open=()=>new Promise((r,j)=>{const w=setTimeout(()=>j(new Error('IndexedDB timed out')),4000);const o=indexedDB.open('codevault-'+cvUserKey(),1);o.onupgradeneeded=()=>o.result.createObjectStore('d');o.onsuccess=()=>{clearTimeout(w);r(o.result)};o.onerror=()=>{clearTimeout(w);j(o.error)};o.onblocked=()=>{clearTimeout(w);j(new Error('IndexedDB blocked'))}});
const tx=(m,f)=>new Promise((r,j)=>{const t=idb.transaction('d',m),q=f(t.objectStore('d'));t.oncomplete=()=>r(q&&q.result);t.onerror=()=>j(t.error)});
const get=k=>tx('readonly',s=>s.get(k)),put=(k,v)=>tx('readwrite',s=>s.put(v,k)),del=k=>tx('readwrite',s=>s.delete(k));
const save=()=>{
 if(!idb){try{localStorage.setItem('cv-fallback-'+cvUserKey(),JSON.stringify(db))}catch{toast('Storage unavailable: changes will be lost on reload')}}
 else{try{put('db',db).catch(()=>toast('Could not save locally'))}catch{toast('Could not save locally')}}
 if(cvCloudReady)queueCloudSave();
};
function queueCloudSave(){
 clearTimeout(cvSyncTimer);
 cvSyncTimer=setTimeout(syncCloud,1200);
}
async function syncCloud(){
 if(!cvCloudReady||!cvUser||!cvClient())return;
 if(cvSyncBusy){cvSyncAgain=true;return}
 cvSyncBusy=true;
 try{
  const payload={user_id:cvUser.id,data:db,updated_at:new Date().toISOString()};
  const {error}=await cvClient().from('user_vaults').upsert(payload,{onConflict:'user_id'});
  if(error)throw error;
  setSyncStatus('Cloud synced');
 }catch(e){console.error('CodeVault cloud sync:',e);setSyncStatus('Sync failed — your changes are saved on this device');}
 finally{cvSyncBusy=false;if(cvSyncAgain){cvSyncAgain=false;queueCloudSave()}}
}
function setSyncStatus(msg){
 const el=document.getElementById('cv-sync-status');
 if(el)el.textContent=msg;
}
const U={};async function url(id){if(!U[id]){let b;try{b=await get('b:'+id)}catch{}U[id]=b?URL.createObjectURL(b):''}return U[id]}
const hyd=()=>document.querySelectorAll('img[data-b]:not([src])').forEach(async i=>{const u=await url(i.dataset.b);if(u)i.src=u});
const toast=m=>{document.querySelector('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2400)};
const L=['C','C++','Python','Java','JavaScript','TypeScript','SQL','Other'],ST=['Not started','Learning','Learned'];
const E={
code:{n:'Code Library',s:'snippet',i:'‹›',flt:['lang'],f:[['title','Title','text'],['lang','Language','select',L],['topic','Topic','topic'],['sub','Subtopic','text'],['tags','Tags (comma separated)','tags'],['desc','Description','area'],['code','Code','code'],['fav','Favourite','bool']]},
note:{n:'Notes & Topics',s:'note',i:'✎',rev:1,flt:['status'],f:[['title','Title','text'],['topic','Topic','topic'],['status','Revision status','select',ST],['tags','Tags','tags'],['body','Notes','area'],['expl','Important explanations','area'],['mist','Common mistakes','area'],['take','Key takeaways','area'],['cmt','Personal comments','area'],['lang','Code language','select',L],['code','Code example','code'],['shots','Screenshots / images','imgs'],['fav','Favourite','bool']]},
shot:{n:'Screenshot Vault',s:'screenshot',i:'▣',req:'img',flt:['folder'],f:[['title','Title','text'],['img','Image','img'],['folder','Folder / category','text'],['topic','Topic','topic'],['tags','Tags','tags'],['desc','Description','area']]},
task:{n:'Tasks & Planner',s:'task',i:'☑',def:()=>({prio:'Medium',due:today()}),f:[['title','Task','text'],['kind','Type','select',['Daily task','Weekly goal','Study target','Coding practice']],['prio','Priority','select',['Medium','High','Low']],['due','Due date','date'],['done','Completed','bool']]},
card:{n:'Flashcards',s:'flashcard',i:'↻',rev:1,flt:['status'],f:[['front','Question / front','text'],['back','Answer / back','area'],['topic','Topic','topic'],['status','Status','select',ST]]},
problem:{n:'Problem Tracker',s:'problem',i:'⚑',def:()=>({date:today()}),flt:['platform','diff','solved'],f:[['title','Problem name','text'],['link','Problem link','url'],['platform','Platform','select',['Codeforces','CodeChef','LeetCode','Other']],['diff','Difficulty','select',['Easy','Medium','Hard']],['topic','Topic','text'],['date','Date solved','date'],['solved','Solved','bool'],['lang','Language','select',L],['code','Solution code','code'],['expl','Personal explanation','area'],['mist','Mistakes made','area']]},
project:{n:'Projects',s:'project',i:'❖',flt:['status'],f:[['title','Title','text'],['status','Status','select',['Idea','In progress','Completed','On hold']],['desc','Description','area'],['stack','Tech stack','tags'],['github','GitHub link','url'],['demo','Live demo link','url'],['milestones','Milestones (one per line)','area'],['notes','Development notes','area'],['img','Images','imgs']]},
mistake:{n:'My Coding Mistakes',s:'mistake',i:'⚠',f:[['title','Title','text'],['topic','Related topic','topic'],['lang','Language','select',L],['wrong','Incorrect code','code'],['fixed','Corrected code','code'],['expl','Error explanation','area'],['why','Why I made it','area'],['avoid','How to avoid it next time','area']]}};
const NAV=[['dash','Dashboard','◧'],...['note','code','shot','task','card','problem','project'].map(k=>[k,E[k].n,E[k].i]),['video','Video Vault','▷'],['chat','AI Companion','✦'],['mem','Memory','◉'],['plat','Coding Profiles','🏆'],['search','Global Search','⌕'],['set','Settings','⚙']];
E.mem={n:'Memory',s:'memory',i:'◉',flt:['cat'],f:[['text','Memory','area'],['cat','Category','select',['Personal','Knowledge','Conversation','Learning progress']],['tags','Tags','tags'],['src','Source conversation','text'],['when','Date','date']]};delete E.mistake;const tt=(k,x)=>x[E[k].f[0][0]]||'Untitled',P=t=>{const p=t.parent&&db.topic.find(x=>x.id==t.parent);return p?P(p)+' › '+t.name:t.name},paths=()=>db.topic.map(P).sort(),inT=x=>!sel||x.topic==sel||(x.topic||'').startsWith(sel+' › ');
const Q=k=>q[k]||(q[k]={o:'new'}),txt=x=>Object.values(x).flat().join(' ').toLowerCase();
const commit=()=>{const t=today();if(!db.days.includes(t))db.days.push(t);save();render()};
function streak(){const s=new Set(db.days);let d=today(),n=0;if(!s.has(d))d=addDays(d,-1);while(s.has(d)){n++;d=addDays(d,-1)}return n}
const KW='int|char|float|double|long|short|unsigned|signed|void|struct|union|enum|typedef|const|static|if|else|for|while|do|switch|case|break|continue|return|sizeof|class|public|private|protected|new|delete|template|typename|namespace|using|include|define|def|import|from|as|in|not|and|or|is|None|True|False|self|lambda|print|let|var|function|async|await|try|catch|except|finally|throw|this|null|true|false|bool|string|vector|map|set|auto|nullptr|extends|implements|interface|final|String|SELECT|FROM|WHERE';
const mk=c=>new RegExp(c+String.raw`|(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(^[ \t]*#[ \t]*\w+)|\b(${KW})\b|\b(\d+\.?\d*)\b`,'gm'),RC=mk(String.raw`(\/\/.*)`),RP=mk(String.raw`(#.*)`);
function hl(s,l){const re=l=='Python'?RP:RC;re.lastIndex=0;let o='',i=0,m;while(m=re.exec(s||'')){if(!m[0]){re.lastIndex++;continue}o+=h(s.slice(i,m.index));const c=m[1]!=null||m[2]!=null?'c':m[3]!=null?'s':m[4]!=null?'p':m[5]!=null?'k':'n';o+=`<span class="t${c}">${h(m[0])}</span>`;i=re.lastIndex}return o+h((s||'').slice(i))}
function copy(t){(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>toast('Copied'),fb);function fb(){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy');toast('Copied')}catch{toast('Copy failed')}a.remove()}}
function modal(c){closeM();const d=document.createElement('div');d.className='ov';d.innerHTML=`<div class="md">${c}</div>`;d.onclick=e=>{if(e.target==d)closeM()};document.body.append(d);hyd();return d.firstChild}
const closeM=()=>document.querySelector('.ov')?.remove();
const ask=(msg,fn,l='Delete')=>{const m=modal(`<h3>Are you sure?</h3><p>${h(msg)}</p><div class="ft"><button class="b g" data-a="cl">Cancel</button><button class="b r" id="ok">${l}</button></div>`);$('#ok',m).onclick=()=>{closeM();fn()}};
function formM(k,it,pre){const e=E[k],v=it||{...(e.def?e.def():{}),...pre};
 const fs=e.f.map(([f,l,t,o])=>{const x=v[f]??'';let c;
  if(t=='area')c=`<textarea data-f="${f}" rows="4">${h(x)}</textarea>`;
  else if(t=='code')c=`<div class="ed"><textarea data-f="${f}" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off">${h(x)}</textarea><pre></pre></div>`;
  else if(t=='select'||t=='topic')c=`<select data-f="${f}">${(t=='topic'?['',...paths()]:o).map(p=>`<option ${p==x?'selected':''}>${h(p)}</option>`).join('')}</select>`;
  else if(t=='bool')c=`<input type="checkbox" data-f="${f}" ${x?'checked':''}>`;
  else if(t=='tags')c=`<input data-f="${f}" value="${h([].concat(x).join(', '))}">`;
  else if(t=='img'||t=='imgs')c=`<div class="th">${[].concat(x||[]).map(b=>`<label class="ti"><img data-b="${b}"><input type="checkbox" data-rm="${b}"> remove</label>`).join('')}</div><input type="file" data-f="${f}" accept="image/*" ${t=='imgs'?'multiple':''}>`;
  else c=`<input data-f="${f}" type="${t}" value="${h(x)}">`;
  return `<label class="fl"><span>${l}</span>${c}</label>`}).join('');
 const m=modal(`<h3 style="margin-bottom:14px">${it?'Edit':'New'} ${e.s}</h3>${fs}<div class="ft"><button class="b g" data-a="cl">Cancel</button><button class="b" id="sv">Save</button></div>`);
 const lg=()=>$('[data-f=lang]',m)?.value||'C';
 m.querySelectorAll('.ed').forEach(d=>{const ta=$('textarea',d),pr=$('pre',d),fn=()=>{pr.innerHTML=hl(ta.value,lg());pr.classList.toggle('on',!!ta.value.trim())};fn();ta.oninput=fn;ta.onkeydown=ev=>{if(ev.key=='Tab'){ev.preventDefault();document.execCommand('insertText',false,'  ')}};$('[data-f=lang]',m)?.addEventListener('change',fn)});
 $('#sv',m).onclick=async function(){
  if(![...m.querySelectorAll('[data-f]')].some(el=>el.type=='checkbox'||el.tagName=='SELECT'?0:el.type=='file'?el.files.length:el.value.trim()))return toast('Add something before saving');
  if(e.req){const el=$(`[data-f=${e.req}]`,m);if(!([].concat(it?.[e.req]||[]).filter(b=>!$(`[data-rm="${b}"]:checked`,m)).length+el.files.length))return toast('Please choose an image')}
  this.disabled=true;const o=it?{...it}:{id:uid(),at:Date.now()};
  try{for(const[f,l,t]of e.f){const el=$(`[data-f=${f}]`,m);
   if(t=='bool')o[f]=el.checked;else if(t=='tags')o[f]=el.value.split(',').map(s=>s.trim()).filter(Boolean);
   else if(t=='img'||t=='imgs'){const rm=[...m.querySelectorAll('[data-rm]:checked')].map(x=>x.dataset.rm);let keep=(o[f]||[]).filter(b=>!rm.includes(b));const fl=[...el.files].slice(0,t=='img'?1:20);if(t=='img'&&fl.length){rm.push(...keep);keep=[]}
    const ids=[];for(const fi of fl){const b=uid();await put('b:'+b,fi);ids.push(b)}rm.forEach(b=>del('b:'+b));o[f]=[...keep,...ids]}
   else o[f]=t=='code'?el.value:el.value.trim()}
  }catch{this.disabled=false;return toast('Could not store the image')}
  if(e.rev&&!it){o.stage=0;o.due=addDays(today(),1)}if(k=='task')o.doneAt=o.done?(it?.doneAt||today()):null;
  it?db[k][db[k].indexOf(it)]=o:db[k].push(o);closeM();toast('Saved');commit()}}
function topicM(){const m=modal(`<h3 style="margin-bottom:14px">New topic</h3><label class="fl"><span>Name</span><input id="tn"></label><label class="fl"><span>Inside</span><select id="tp"><option value="">(top level subject)</option>${db.topic.map(t=>`<option value="${t.id}">${h(P(t))}</option>`).join('')}</select></label><div class="ft"><button class="b g" data-a="cl">Cancel</button><button class="b" id="ts">Create</button></div>`);
 $('#ts',m).onclick=()=>{const n=$('#tn',m).value.trim();if(!n)return toast('Enter a name');db.topic.push({id:uid(),name:n,parent:$('#tp',m).value});closeM();commit()}}
function card(k,x){const e=E[k];let hd='',ch='',bd='',im='';const sf=u=>/^https?:/i.test(u)?u:'#';
 for(const[f,l,t]of e.f){const v=x[f];if(v==null||v===''||v===false||(Array.isArray(v)&&!v.length))continue;
  if(f==e.f[0][0])hd=`<h3>${h(v)}</h3>`;else if(f=='fav')continue;
  else if(t=='bool')ch+=`<span class="ch">✓ ${l}</span>`;else if(t=='select'||t=='topic'||t=='text')ch+=`<span class="ch">${h(v)}</span>`;else if(t=='date')ch+=`<span class="ch">📅 ${v}</span>`;
  else if(t=='tags')ch+=v.map(g=>`<span class="ch tg">#${h(g)}</span>`).join('');else if(t=='url')ch+=`<a class="ch" href="${h(sf(v))}" target="_blank" rel="noopener">${h(l)} ↗</a>`;
  else if(t=='area')bd+=`<div class="ar" data-a="ex"><b>${l}</b><p>${h(v)}</p></div>`;
  else if(t=='code')bd+=`<div class="cb"><div class="cbh"><span>${l}${x.lang?' · '+h(x.lang):''}</span><button class="ib" data-a="copy" data-k="${k}" data-id="${x.id}" data-f="${f}">Copy</button></div><pre>${hl(v,x.lang)}</pre></div>`;
  else if(t=='img'||t=='imgs')im+=v.map(b=>`<img class="im" data-b="${b}" data-a="img">`).join('')}
 const a=`data-k="${k}" data-id="${x.id}"`;
 return `<div class="c">${im}<div style="display:flex;justify-content:space-between;gap:6px">${hd||'<h3 class="mu">Untitled</h3>'}<span style="white-space:nowrap">${e.f.some(f=>f[0]=='fav')?`<button class="ib" data-a="fav" ${a} style="color:${x.fav?'#e0a800':''}">${x.fav?'★':'☆'}</button>`:''}<button class="ib" data-a="edit" ${a}>✎</button><button class="ib" data-a="del" ${a}>🗑</button></span></div><div>${ch}</div>${bd}${e.rev?`<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="mu">Next revision: ${x.due}</span><button class="b g sm" data-a="rev" ${a}>✓ Mark revised</button></div>`:''}</div>`}
function items(k){const s=Q(k),e=E[k];let a=db[k].filter(x=>(!s.s||txt(x).includes(s.s.toLowerCase()))&&e.flt.every(f=>{if(!s[f])return 1;const t=e.f.find(z=>z[0]==f)[2];return t=='bool'?(x[f]?'Yes':'No')==s[f]:x[f]==s[f]})&&(k!='note'||view!='note'||inT(x)));
 return s.o=='old'?a.sort((x,y)=>x.at-y.at):a.sort((x,y)=>s.o=='fav'?(!!y.fav-!!x.fav)||y.at-x.at:y.at-x.at)}
function cardsHTML(k){if(k=='task')return taskLists();const a=items(k);return a.length?a.map(x=>card(k,x)).join(''):`<div class="emp">${db[k].length?'No matches. Try different filters.':`Nothing here yet.<br><br><button class="b" data-a="add" data-k="${k}">+ Add ${E[k].s}</button>`}</div>`}
const fillLst=()=>{const l=$('#lst');if(l){l.innerHTML=cardsHTML(l.dataset.k);hyd()}};
function listV(k,extra=''){const e=E[k],s=Q(k);
 const fl=e.flt.map(f=>{const d=e.f.find(z=>z[0]==f),o=d[2]=='select'?d[3]:d[2]=='bool'?['Yes','No']:[...new Set(db[k].map(x=>x[f]).filter(Boolean))];return `<select data-q="${k}:${f}"><option value="">${d[1]}: all</option>${o.map(p=>`<option ${s[f]==p?'selected':''}>${h(p)}</option>`).join('')}</select>`}).join('');
 return `<div class="hd"><h1>${e.n}</h1><button class="b" data-a="add" data-k="${k}">+ Add ${e.s}</button></div><div class="ctl"><input placeholder="Search ${e.n.toLowerCase()}…" value="${h(s.s||'')}" data-q="${k}:s">${fl}<select data-q="${k}:o">${[['new','Newest'],['old','Oldest'],['fav','Favourites first']].map(([v,l])=>`<option value="${v}" ${s.o==v?'selected':''}>${l}</option>`).join('')}</select></div><div id="lst" class="grid" data-k="${k}"></div>${extra}`}
function noteV(){const ps=paths(),tp=ps.map(p=>{const d=p.split(' › ').length-1;return `<div class="tr ${p==sel?'on':''}" style="padding-left:${8+d*14}px" data-a="sel" data-v="${h(p)}"><span>${h(p.split(' › ').pop())}</span><button class="ib" data-a="deltopic" data-v="${h(p)}">×</button></div>`}).join('');
 const sec=(k,t)=>{const a=db[k].filter(inT);return a.length?`<h2>${t} in “${h(sel.split(' › ').pop())}”</h2><div class="grid">${a.map(x=>card(k,x)).join('')}</div>`:''};
 return `<div class="split"><div class="c" style="align-self:start"><div class="hd" style="margin-bottom:8px"><h3>Topics</h3><button class="b sm" data-a="topic">+ Topic</button></div><div class="tr ${sel?'':'on'}" data-a="sel" data-v=""><span>All notes</span></div>${tp||`<p class="mu">No topics yet. Create subjects, topics and subtopics, or start from a ready structure.</p><button class="b g sm" data-a="starter">Add starter structure</button>`}</div><div style="min-width:0">${listV('note',sel?sec('code','Code')+sec('shot','Screenshots'):'')}</div></div>`}
function dueItems(){return['note','card'].flatMap(k=>db[k].filter(x=>x.due).map(x=>[k,x])).sort((a,b)=>a[1].due>b[1].due?1:-1)}
const rw=(k,x,s)=>`<div class="row" data-a="edit" data-k="${k}" data-id="${x.id}"><b>${h(tt(k,x))}</b><span class="mu">${h(s||'')}</span></div>`;
function dashV(){const p=db.profile,t=today(),pend=db.task.filter(x=>!x.done),du=dueItems(),rec=k=>[...db[k]].sort((a,b)=>b.at-a.at).slice(0,5).map(x=>rw(k,x,x.topic||x.lang)).join('')||'<p class="mu">Nothing yet.</p>';
 const S=[['Code snippets',db.code.length,'code'],['Notes',db.note.length,'note'],['Screenshots',db.shot.length,'shot'],['Projects',db.project.length,'project'],['Completed tasks',db.task.length-pend.length,'task'],['Pending tasks',pend.length,'task'],['Learning streak',streak()+' 🔥']];
 const td=pend.filter(x=>x.due&&x.due<=t||x.kind=='Daily task'&&!x.due);
 return `<div class="hero" style="position:relative"><div style="position:absolute;right:18px;top:18px">${avatar(64)}</div><div class="mu">Welcome back</div><h1>Hi ${h(p.name)} 👋</h1><div style="margin-top:8px"><span class="ch">🎓 ${h(p.college)}</span><span class="ch">📘 ${h(p.prog)}</span></div><p class="mu" style="margin:10px 0 14px">Everything you save lives here, searchable and ready for revision.</p><div style="display:flex;gap:8px;flex-wrap:wrap">${[['code','Add Code'],['note','Create Note'],['shot','Upload Screenshot'],['task','Add Task'],['project','Create Project']].map(([k,l])=>`<button class="b" data-a="add" data-k="${k}">+ ${l}</button>`).join('')}</div></div>
 <div class="stats">${S.map(([l,v,a])=>a?`<a class="c st" href="#${a}"><small>${l}</small><b>${v}</b></a>`:`<div class="c st"><small>${l}</small><b>${v}</b></div>`).join('')}</div>
 <div class="two"><div><h2>Today's tasks</h2><div class="c">${td.map(x=>`<div class="row"><input type="checkbox" data-a="tog" data-k="task" data-id="${x.id}"><span class="g1" style="margin-left:8px" data-a="edit" data-k="task" data-id="${x.id}">${h(x.title)}</span><span class="ch p${x.prio}">${x.prio}</span></div>`).join('')||'<p class="mu">No tasks due today.</p>'}</div>
 <h2>Upcoming revision</h2><div class="c">${du.slice(0,6).map(([k,x])=>rw(k,x,(x.due<=t?'Due now':x.due))).join('')||'<p class="mu">Notes and flashcards you create are scheduled automatically.</p>'}</div></div>
 <div><h2>Recently added notes</h2><div class="c">${rec('note')}</div><h2>Recently saved code</h2><div class="c">${rec('code')}</div></div></div>`}
function taskLists(){const s=Q('task'),t=today(),R={High:0,Medium:1,Low:2},a=db.task.filter(x=>(!s.kind||x.kind==s.kind)&&(!s.s||x.title.toLowerCase().includes(s.s.toLowerCase()))).sort((x,y)=>(x.due||'9').localeCompare(y.due||'9')||R[x.prio]-R[y.prio]);
 const a_=`data-k="task" data-id=`,row=x=>`<div class="row tk ${x.done?'dn':''}" style="cursor:default"><input type="checkbox" ${x.done?'checked':''} data-a="tog" ${a_}"${x.id}"><div class="g1" style="margin-left:8px"><b>${h(x.title)}</b><div><span class="ch p${x.prio}">${x.prio}</span><span class="ch">${h(x.kind)}</span>${x.due?`<span class="ch ${!x.done&&x.due<t?'od':''}">📅 ${x.due}</span>`:''}</div></div><button class="ib" data-a="edit" ${a_}"${x.id}">✎</button><button class="ib" data-a="del" ${a_}"${x.id}">🗑</button></div>`;
 const pe=a.filter(x=>!x.done),dn=a.filter(x=>x.done);
 return `<div class="two" style="grid-column:1/-1"><div><h2>Pending (${pe.length})</h2><div class="c">${pe.map(row).join('')||'<p class="mu">All clear.</p>'}</div></div><div><h2>Completed (${dn.length})</h2><div class="c">${dn.map(row).join('')||'<p class="mu">Nothing completed yet.</p>'}</div></div></div>`}
function taskV(){const t=today(),mon=addDays(t,-((new Date().getDay()+6)%7)),s=Q('task');
 const wk=[...Array(7)].map((_,i)=>{const d=addDays(mon,i);return `<div class="wd ${d==t?'now':''}"><small>${new Date(d+'T00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric'})}</small>${db.task.filter(x=>x.due==d).map(x=>`<div class="wt ${x.done?'dn':''}" data-a="edit" data-k="task" data-id="${x.id}">${h(x.title)}</div>`).join('')}</div>`}).join('');
 return `<div class="hd"><h1>Tasks & Planner</h1><button class="b" data-a="add" data-k="task">+ Add task</button></div><div class="wk">${wk}</div><div class="ctl"><input placeholder="Search tasks…" value="${h(s.s||'')}" data-q="task:s"><select data-q="task:kind"><option value="">All types</option>${E.task.f[1][3].map(p=>`<option ${s.kind==p?'selected':''}>${p}</option>`).join('')}</select></div><div id="lst" data-k="task"></div>`}
function revV(){const t=today(),d=dueItems(),due=d.filter(([k,x])=>x.due<=t),up=d.filter(([k,x])=>x.due>t).slice(0,6);
 const r=([k,x])=>`<div class="row" style="cursor:default"><div class="g1"><span class="ch">${k=='note'?'Note':'Card'}</span><b>${h(tt(k,x))}</b> <span class="mu">${h(x.topic||'')}</span>${k=='card'?`<details><summary class="mu" style="cursor:pointer">Show answer</summary><div style="white-space:pre-wrap">${h(x.back)}</div></details>`:''}</div><span class="mu">${x.due<=t?'Due':x.due}</span>${x.due<=t?`<button class="b sm" data-a="rev" data-k="${k}" data-id="${x.id}">✓ Revised</button>`:''}<button class="ib" data-a="edit" data-k="${k}" data-id="${x.id}">✎</button></div>`;
 return `<div class="hd"><h1>Revision Centre</h1><span style="display:flex;gap:8px"><button class="b g" data-a="add" data-k="note">+ Difficult concept</button><button class="b" data-a="add" data-k="card">+ Flashcard</button></span></div><p class="mu">Spaced repetition: 1 → 3 → 7 → 15 → 30 days. Each “Revised” moves the item to the next interval.</p><h2>Due for revision (${due.length})</h2><div class="c">${due.map(r).join('')||'<p class="mu">Nothing due. 🎉</p>'}</div><h2>Coming up</h2><div class="c">${up.map(r).join('')||'<p class="mu">No upcoming revisions.</p>'}</div><h2>All flashcards</h2>`+listV('card').replace(/<div class="hd">.*?<\/div>(?=<div class="ctl">)/,'')}
const srHTML=()=>{const s=Q('g'),w=(s.s||'').toLowerCase();if(!w)return '<div class="emp">Type to search code, notes, topics, screenshots, projects, problems and mistakes.</div>';
 const r=[];for(const k in E){if(s.t&&s.t!=k||k=='task'&&0)continue;db[k].filter(x=>txt(x).includes(w)).forEach(x=>r.push(`<div class="row c" data-a="edit" data-k="${k}" data-id="${x.id}"><span><span class="ch">${E[k].s}</span><b>${h(tt(k,x))}</b></span><span class="mu">${h([x.topic,x.lang,[].concat(x.tags||[]).join(' ')].filter(Boolean).join(' · '))}</span></div>`))}
 if(!s.t)paths().filter(p=>p.toLowerCase().includes(w)).forEach(p=>r.push(`<div class="row c" data-a="sel" data-v="${h(p)}"><span><span class="ch">topic</span><b>${h(p)}</b></span><span class="mu">Open topic</span></div>`));
 return r.length?`<p class="mu">${r.length} result(s)</p><div style="display:grid;gap:8px">${r.join('')}</div>`:'<div class="emp">No results.</div>'};
const srchV=()=>{const s=Q('g');return `<div class="hd"><h1>Global Search</h1></div><div class="ctl"><input autofocus placeholder="Search everything…" value="${h(s.s||'')}" data-q="g:s"><select data-q="g:t"><option value="">All types</option>${Object.keys(E).map(k=>`<option value="${k}" ${s.t==k?'selected':''}>${E[k].n}</option>`).join('')}</select></div><div id="sr">${srHTML()}</div>`};
const setV=()=>{const p=db.profile,th=document.documentElement.dataset.theme;return `<div class="hd"><h1>Settings</h1></div><div class="two"><div class="c"><h3>Profile</h3><br><div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">${avatar(72)}<div><label class="b g sm" style="display:inline-block;cursor:pointer">Upload photo<input id="pp" type="file" accept="image/*" hidden></label> ${p.photo?'<button class="b g sm" data-a="rmph">Remove</button>':''}</div></div>${[['name','Name'],['college','College'],['prog','Program']].map(([k,l])=>`<label class="fl"><span>${l}</span><input id="p_${k}" value="${h(p[k])}"></label>`).join('')}<button class="b" data-a="pf">Save profile</button><h3 style="margin-top:22px">Theme</h3><br><button class="b ${th=='light'?'':'g'}" data-a="theme" data-v="light">☀ Light</button> <button class="b ${th=='dark'?'':'g'}" data-a="theme" data-v="dark">☾ Dark</button><p class="mu">Your theme choice is remembered on this device.</p></div>
 <div class="c"><h3>Data & backup</h3><p class="mu">Your text and app data sync to your signed-in account in Supabase. Image files are currently stored on this device and do not sync yet. Export copies your text data as JSON (images are not included).</p><textarea id="ex" rows="5" readonly>${h(JSON.stringify(db))}</textarea><div class="ft" style="justify-content:flex-start"><button class="b g" data-a="exp">Copy export</button></div><label class="fl"><span>Restore from exported JSON</span><textarea id="im" rows="3"></textarea></label><button class="b g" data-a="imp">Import (replaces data)</button><h3 style="margin-top:22px">Danger zone</h3><br><button class="b r" data-a="wipe">Erase all data</button></div></div>`};
function progHTML(){const t=today(),D=[...Array(14)].map((_,i)=>{const d=addDays(t,i-13);return{d,t:db.task.filter(x=>x.doneAt==d).length,c:db.code.filter(x=>lt(new Date(x.at))==d).length,p:db.problem.filter(x=>x.solved&&x.date==d).length}}),td=D[13],s=k=>D.reduce((a,x)=>a+x[k],0);
 const ch=(l,k,col)=>{const mx=Math.max(1,...D.map(x=>x[k]));return `<div class="c" style="padding:10px;min-width:0"><div class="mu" style="font-size:11px">${l}</div><b style="font-size:20px">${td[k]}</b><span class="mu" style="font-size:10px"> today</span><div style="display:flex;align-items:flex-end;gap:2px;height:56px;margin-top:6px">${D.map(x=>`<div style="flex:1;height:${x[k]?Math.max(x[k]/mx*100,12):5}%;background:${x[k]?col:'var(--bd)'};border-radius:2px" title="${x.d}: ${x[k]}"></div>`).join('')}</div><div class="mu" style="font-size:10px;margin-top:4px">${s(k)} in 14 days</div></div>`};
 return `<p class="mu" style="margin:0 0 8px">${td.c?`✅ You wrote ${td.c} code snippet${td.c>1?'s':''} today.`:'No code written today yet.'}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px">${ch('Tasks done','t','var(--ac)')}${ch('Code written','c','#2f9e6f')}${ch('Problems solved','p','#d98a00')}</div>`}
function progOld(){const t=today(),D=[...Array(14)].map((_,i)=>{const d=addDays(t,i-13);return{d,t:db.task.filter(x=>x.doneAt==d).length,c:db.code.filter(x=>lt(new Date(x.at))==d).length,p:db.problem.filter(x=>x.solved&&x.date==d).length}}),mx=Math.max(1,...D.map(x=>x.t+x.c+x.p)),td=D[13],f=(n,c)=>n?`<div style="height:${n/mx*100}px;background:${c}"></div>`:'';
 return `<div class="c" style="margin-bottom:16px"><div class="hd" style="margin-bottom:6px"><h3>Daily progress</h3><span class="mu">Last 14 days</span></div><p>${td.c?`✅ You wrote ${td.c} code snippet${td.c>1?'s':''} today.`:'No code written today yet.'} ${td.t} task${td.t==1?'':'s'} completed and ${td.p} problem${td.p==1?'':'s'} solved today.</p><div style="display:flex;align-items:flex-end;gap:6px;height:120px">${D.map(x=>`<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:1px;min-width:0" title="${x.d}: ${x.t} tasks, ${x.c} code, ${x.p} problems">${f(x.p,'#d98a00')}${f(x.c,'#2f9e6f')}${f(x.t,'var(--ac)')}<small class="mu" style="text-align:center;font-size:10px">${x.d.slice(8)}</small></div>`).join('')}</div><div class="mu" style="margin-top:6px"><span style="color:var(--ac)">■</span> Tasks completed &nbsp;<span style="color:#2f9e6f">■</span> Code written &nbsp;<span style="color:#d98a00">■</span> Problems solved</div></div>`}
function platV(){const PL=[['codechef','CodeChef','https://www.codechef.com','https://www.codechef.com/users/'],['codeforces','Codeforces','https://codeforces.com','https://codeforces.com/profile/']];
 return `<div class="hd"><h1>Coding Profiles</h1></div><p class="mu">Your competitive programming accounts. Enter how many problems you have solved on each platform.</p><div class="grid">${PL.map(([k,n,u,pu])=>{const s=db.plat[k]||{},lg=db.problem.filter(x=>x.platform==n&&x.solved).length;return `<div class="c"><h3>${n}</h3><p><a class="ch" href="${u}" target="_blank" rel="noopener">Open ${n} ↗</a>${s.user?`<a class="ch" href="${pu+encodeURIComponent(s.user)}" target="_blank" rel="noopener">My profile ↗</a>`:''}</p><div style="font-size:30px;font-weight:700">${s.solved??'?'}</div><div class="mu">problems solved on ${n} · ${lg} logged in Problem Tracker</div><br><label class="fl"><span>How many problems have you solved on ${n}?</span><input id="ps_${k}" type="number" min="0" value="${s.solved??''}"></label><label class="fl"><span>${n} username (optional)</span><input id="pu_${k}" value="${h(s.user||'')}"></label><button class="b" data-a="psave" data-v="${k}">Save</button></div>`}).join('')}</div>`}
const avatar=s=>{const p=db.profile;return p.photo?`<img class="av" style="width:${s}px;height:${s}px;object-fit:cover" data-b="${p.photo}">`:`<div class="av" style="width:${s}px;height:${s}px;font-size:${s/2}px">${h((p.name||'R')[0])}</div>`};
let cur='',busy=0,sent=[];let dic,dicTried,vs='idle',mode='voice',muted=0,heard='';const t0=Date.now();
const CATS={personal:'Personal',knowledge:'Knowledge',conversation:'Conversation',progress:'Learning progress'},STOP=new Set('the a an is are was to of and or in on for with it this that how what why can you me my i do does be as at by from about'.split(' '));
const TONES={'Happy and excited':'upbeat, enthusiastic, celebrates progress','Curious':'explores ideas and asks one thoughtful question','Thoughtful':'measured, weighs trade-offs','Supportive':'patient, reassuring, breaks problems into small steps','Encouraging':'motivating, points to progress and the next small win','Serious':'focused and concise, no jokes','Strict mentor':'demanding but fair, direct about gaps, gives firm next steps','Calm and professional':'clear, neutral, efficient'};
const vec=s=>{const m={};(String(s).toLowerCase().match(/[a-z0-9+#]{2,}/g)||[]).forEach(w=>{if(!STOP.has(w))m[w]=(m[w]||0)+1});return m};
const sim=(a,b)=>{let d=0,x=0,y=0;for(const k in a){x+=a[k]*a[k];if(b[k])d+=a[k]*b[k]}for(const k in b)y+=b[k]*b[k];return d/Math.sqrt(x*y||1)};
function tone(m){if(db.persona&&db.persona!='auto')return db.persona;const s=m.toLowerCase();return /error|bug|stuck|not working|fail|confus|frustrat|can'?t/.test(s)?'Supportive':/tired|give up|giving up|too hard|bad at/.test(s)?'Encouraging':/exam|deadline|viva|tomorrow/.test(s)?'Serious':/lazy|procrastinat|discipline/.test(s)?'Strict mentor':/finally|solved|completed|passed|got it/.test(s)?'Happy and excited':/why|what if|idea|explore/.test(s)?'Curious':/optimi|complexity|design|best practice|review/.test(s)?'Thoughtful':'Calm and professional'}
function prof(){const lc={};db.code.forEach(x=>lc[x.lang]=(lc[x.lang]||0)+1);const nt=s=>db.note.filter(x=>x.status==s).map(x=>x.title||x.topic).filter(Boolean).slice(0,8).join(', ')||'none';return `snippets by language ${JSON.stringify(lc)}; topics learned: ${nt('Learned')}; currently learning: ${nt('Learning')}; not started: ${nt('Not started')}; problems solved: ${db.problem.filter(x=>x.solved).length}; projects: ${db.project.map(x=>x.title+' ('+x.status+')').slice(0,5).join(', ')||'none'}`}
function buildCtx(c,m){const q=vec(m),now=Date.now(),rec=/earlier|before|last time|previous|we discussed|remember|yesterday/i.test(m),pg=/progress|weak|struggl|revise|plan/i.test(m),
 rk=(a,f,n,th,b=()=>0)=>(db.aware===false?[]:a).map(x=>{const r=sim(q,vec(f(x)));return{x,r,s:r?r*.8+Math.exp(-(now-(x.at||0))/2592e6)*.2+b(x):0}}).filter(o=>o.r>th).sort((a,b)=>b.s-a.s).slice(0,n).map(o=>o.x),
 mem=rk(db.mem,x=>x.text+' '+(x.tags||[]).join(' '),6,.08,x=>rec&&x.cat=='Conversation'||pg&&x.cat=='Learning progress'?.15:0),
 past=db.chat.filter(k=>k.id!=c.id).flatMap(k=>k.msgs.map(g=>({k,g,at:g.at,t:g.t}))),pm=rk(past,x=>x.t,3,.15),
 code=rk(db.code,x=>`${x.title} ${x.topic} ${(x.tags||[]).join(' ')} ${x.desc} ${x.code}`,2,.12),nts=rk(db.note,x=>`${x.title} ${x.topic} ${x.body} ${x.take}`,2,.12),tn=tone(m);
 const recent=c.msgs.slice(c.si||0,-1).slice(-8).map(g=>`${g.r=='u'?'Student':'Companion'}: ${g.t.slice(0,800)}`).join('\n');
 const prompt=`You are CodeVault Companion, a personal coding mentor for ${db.profile.name}, a college student at ${db.profile.college}. Keep one consistent personality: warm, expressive wording, but you are an AI and never claim human feelings or experiences. Current tone: ${tn} (${TONES[tn]}). Vary your phrasing naturally and avoid stock openers.\nRules: use the memories and saved material below only when relevant and mention them naturally. If asked about something that is not listed below, say you have no record of it. Never invent past chats, memories or progress. Explain concepts using what the student already knows and where they struggle. Be focused; put code in fenced blocks.\nSTUDENT PROFILE: ${db.aware===false?'not shared':prof()}MEMORIES:\n${mem.map(x=>`- [${x.cat}, ${x.when}] ${x.text}`).join('\n')||'none'}PAST CHAT EXCERPTS:\n${pm.map(o=>`- (${new Date(o.g.at).toLocaleDateString()}, chat "${o.k.title}") ${o.g.t.slice(0,300)}`).join('\n')||'none'}SAVED CODE AND NOTES:\n${[...code.map(x=>`- code "${x.title}" (${x.lang}):\n${(x.code||'').slice(0,500)}`),...nts.map(x=>`- note "${x.title}" [${x.status}]: ${(x.body||x.take||'').slice(0,300)}`)].join('\n')||'none'}SUMMARY OF EARLIER PART OF THIS CHAT: ${c.sum||'none'}RECENT MESSAGES:\n${recent||'none'}Student: ${m}Companion:`;
 return{prompt,tn,mem,ids:mem.map(x=>x.id)}}
async function send(txt){if(busy)return;const m=(typeof txt=='string'?txt:($('#ci')?.value||'')).trim();if(!m)return toast('Type a message first');if(m.length>2000)return toast('Message too long (max 2000 characters)');const n=Date.now();sent=sent.filter(x=>n-x<6e4);if(sent.length>=15)return toast('Slow down: max 15 messages per minute');sent.push(n);
 let c=db.chat.find(x=>x.id==cur);if(!c){c={id:uid(),title:m.slice(0,40),at:n,msgs:[],si:0,sum:''};db.chat.push(c);cur=c.id}
 c.msgs.push({r:'u',t:m,at:n});c.at=n;busy=1;save();render();let out=null,ctx;
 try{const sm=await claude.use('sample');if(!sm)throw{code:'unavailable'};ctx=buildCtx(c,m);out=(await sm(ctx.prompt,{cache:false,onText:({text})=>{const l=$('#live');if(l)l.textContent=text}})).text}
 catch(e){toast(e.code=='rate_limited'?'The AI is busy. Try again shortly.':e.code=='not_granted'||e.code=='unavailable'?'AI permission is needed to use the companion.':'The AI could not answer. Please try again.')}
 if(out)c.msgs.push({r:'a',t:out,at:Date.now(),tone:ctx.tn,mem:ctx.ids});busy=0;save();render();if(out&&mode=='voice')speak(out);if(out){if(db.aware!==false)await learn(c,m,out,ctx);await compact(c)}}
async function learn(c,m,a,ctx){try{const sm=await claude.use('sample');const r=await sm.json(`You maintain a student's long-term memory. Return JSON {"ops":[{"op":"add"|"update","id":"existing id when updating","cat":"personal|knowledge|conversation|progress","text":"compact memory under 200 chars"}]}. Only keep durable facts the STUDENT stated or clearly showed (goals, languages being learned, struggles, completed topics, unfinished projects, preferences) or a one-line summary of a substantial programming explanation. Ignore small talk. Never invent. If a fact changes or contradicts an existing memory, use update with its id. Max 3 ops; {"ops":[]} if nothing matters.\nExisting related memories:\n${ctx.mem.map(x=>`[${x.id}] (${x.cat}) ${x.text}`).join('\n')||'none'}Student: ${m}Assistant: ${a.slice(0,1500)}`,{cache:false});apply(r?.ops||[],c)}catch{}}
function apply(ops,c){let n=0;if(!Array.isArray(ops))return;for(const o of ops.slice(0,3)){const cat=CATS[o?.cat],t=String(o?.text||'').trim().slice(0,300);if(!cat||t.length<8)continue;let ex=o.op=='update'?db.mem.find(x=>x.id==o.id):null;if(!ex){const v=vec(t);ex=db.mem.find(x=>sim(vec(x.text),v)>.8)}
 if(ex){if(ex.text==t)continue;Object.assign(ex,{text:t,cat,at:Date.now(),when:today(),src:c.title})}else db.mem.push({id:uid(),text:t,cat,tags:[],src:c.title,when:today(),at:Date.now()});n++}
 if(n){save();toast('Memory updated');if(view=='mem')render()}}
async function compact(c){const n=c.msgs.length;if(n-(c.si||0)<=16)return;const old=c.msgs.slice(c.si||0,n-8).map(g=>`${g.r=='u'?'Student':'Companion'}: ${g.t.slice(0,600)}`).join('\n');try{const sm=await claude.use('sample');c.sum=(await sm(`Update this running summary of a coding-mentoring chat in under 150 words. Keep facts, decisions, code topics and open questions.\nPrevious summary: ${c.sum||'none'}New messages:\n${old}`,{cache:false})).text;c.si=n-8;save()}catch{}}
const fmt=t=>t.split('```').map((p,i)=>{if(i%2){const l=(p.match(/^(\w*)\n/)||[])[1];return `<div class="cb"><pre>${hl(p.replace(/^\w*\n/,''),/^py/i.test(l||'')?'Python':'C')}</pre></div>`}return `<span style="white-space:pre-wrap">${h(p)}</span>`}).join('');
const chatList=()=>{const s=(Q('c').s||'').toLowerCase();return [...db.chat].sort((a,b)=>b.at-a.at).filter(x=>!s||txt(x).includes(s)).map(x=>`<div class="tr ${x.id==cur?'on':''}" data-a="openchat" data-id="${x.id}"><span>${h(x.title)}<br><small class="mu">${new Date(x.at).toLocaleDateString()}</small></span><button class="ib" data-a="delchat" data-id="${x.id}">×</button></div>`).join('')||'<p class="mu">No conversations yet.</p>'};
const STX={idle:'Tap to listen',listening:'Listening… tap to send',thinking:'Thinking…',speaking:'Speaking… tap to interrupt'},stv=()=>busy?'thinking':vs,TK=[...Array(60)].map((_,i)=>`<line x1="100" y1="3" x2="100" y2="${i%5?8:13}" transform="rotate(${i*6} 100 100)"/>`).join('');
const paint=()=>{const o=$('#orb');if(o)o.dataset.s=stv();const s=$('#vst');if(s)s.textContent=STX[stv()]};
function speak(t){if(muted||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/```[\s\S]*?```/g,' code block. ').replace(/[*#`_>]/g,''));u.onstart=()=>{vs='speaking';paint()};u.onend=u.onerror=()=>{vs='idle';paint()};speechSynthesis.speak(u)}
setInterval(()=>{const e=$('#tm');if(e){const s=Math.floor((Date.now()-t0)/1000);e.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}},1000);
function chatV(){const c=db.chat.find(x=>x.id==cur),aw=db.aware!==false,st=stv(),chs=[...db.chat].sort((a,b)=>b.at-a.at),ls=c?c.msgs.filter(g=>g.r=='a').slice(-1)[0]:0;
 if(!dicTried){dicTried=1;claude.use('dictation').then(x=>{dic=x;if(!x)return;x.onFinal?.(({text})=>{heard+=' '+text});x.onState?.(({state})=>{if(state=='listening')vs='listening';else if(vs=='listening'){vs='idle';const t=heard.trim();heard='';if(t)send(t)}paint()})}).catch(()=>{})}
 const bub=g=>`<div class="bb ${g.r=='u'?'u':''}">${fmt(g.t)}${g.tone?`<div style="margin-top:6px;font-size:11px;opacity:.6">tone: ${g.tone}${g.mem?.length?` · used ${g.mem.length} memor${g.mem.length>1?'ies':'y'}`:''}</div>`:''}</div>`;
 const body=mode=='voice'?`<div class="orbw"><div><div class="orb" id="orb" data-a="orb" data-s="${st}"><svg viewBox="0 0 200 200">${TK}</svg><i></i></div><div class="vn">VAULT</div><div class="vs" id="vst">${STX[st]}</div></div></div>${ls?`<div class="cm" style="max-height:130px">${bub(ls)}</div>`:''}`:`<div class="cm" id="ms">${(c?c.msgs.map(bub).join(''):'')||'<p style="color:#8fb3b0">Ask about a concept, your saved code, or what you studied before.</p>'}${busy?'<div class="bb" style="opacity:.7"><span id="live">Thinking…</span></div>':''}</div><div class="ctl" style="margin:0"><textarea id="ci" rows="2" maxlength="2000" placeholder="Message your mentor…" ${busy?'disabled':''}></textarea><button class="b" data-a="send" ${busy?'disabled':''}>Send</button></div>`;
 return `<div class="vc"><div class="row2"><div><b style="letter-spacing:.2em"><span style="color:#22d3ee">●</span> AI MENTOR</b><div style="color:#8fb3b0">${db.persona=='auto'?'Auto tone':h(db.persona)}</div></div><span id="tm" style="color:#8fb3b0;letter-spacing:.1em">00:00</span></div><div class="row2"><label class="pill">💬<select data-q="chatsel:v"><option value="">+ New chat</option>${chs.map(x=>`<option value="${x.id}" ${x.id==cur?'selected':''}>${h(x.title)}</option>`).join('')}</select></label><span class="pill">👁 Awareness <button class="sw ${aw?'on':''}" data-a="aware" aria-label="Memory awareness"></button></span></div><div class="seg"><button class="${mode=='voice'?'on':''}" data-a="mode" data-v="voice">Voice</button><button class="${mode=='chat'?'on':''}" data-a="mode" data-v="chat">Chat</button></div>${body}<div class="ctr">${[['mute',muted?'🔇':'🔈','Mute',''],['hist','🕘','History',''],['gomem','🧠','Memory',''],['tone','🎭','Tone',''],['end','✕','End','end']].map(([a,i,l,k])=>`<button class="cb2 ${k}" data-a="${a}"><span>${i}</span>${l}</button>`).join('')}</div></div>`}
function chatOld(){const c=db.chat.find(x=>x.id==cur),ms=(c?c.msgs:[]).map(g=>`<div style="display:flex;justify-content:${g.r=='u'?'flex-end':'flex-start'};margin:8px 0"><div class="c" style="max-width:90%;${g.r=='u'?'background:var(--ac);color:#fff;border:0':''}">${fmt(g.t)}${g.tone?`<div class="mu" style="margin-top:6px;font-size:11px">tone: ${g.tone}${g.mem?.length?` · used ${g.mem.length} memor${g.mem.length>1?'ies':'y'}`:''}</div>`:''}</div></div>`).join('')+(busy?'<div class="c mu" style="display:inline-block"><span id="live">Thinking…</span></div>':'');
 return `<div class="hd"><h1>AI Companion</h1><span style="display:flex;gap:8px"><select data-q="persona:v" title="Personality">${['auto',...Object.keys(TONES)].map(p=>`<option value="${p}" ${db.persona==p?'selected':''}>${p=='auto'?'Auto (match my mood)':p}</option>`).join('')}</select><button class="b g" data-a="clrchat">Clear chats</button></span></div><div class="split"><div class="c" style="align-self:start"><button class="b" style="width:100%" data-a="newchat">+ New chat</button><div class="ctl" style="margin:8px 0"><input placeholder="Search chats…" data-q="c:s" value="${h(Q('c').s||'')}"></div><div id="cl">${chatList()}</div></div><div style="min-width:0"><div class="c" id="ms" style="min-height:260px;max-height:58vh;overflow:auto">${ms||'<p class="mu">Ask about a concept, your saved code, or what you studied before. I only use what is actually saved in your vault and memories.</p>'}</div><div class="ctl" style="margin-top:10px"><textarea id="ci" rows="2" maxlength="2000" placeholder="Message your coding mentor…" ${busy?'disabled':''}></textarea><button class="b" data-a="send" ${busy?'disabled':''}>Send</button></div></div></div>`}
const memV=()=>`<p class="mu">${db.mem.length} memories. The companion saves only durable facts. Edit or delete anything here; deleted memories are never used again.</p>`+listV('mem')+'<br><button class="b g" data-a="clrmem">Clear all memories</button> <button class="b g" data-a="clrchat">Clear all chats</button>';
function openFS(b){closeM();const o=document.createElement('div');o.className='fs';o.innerHTML=`<div class="fb"><button class="b g" data-a="fsz">⛶ Full screen</button><button class="b" data-a="fsx">✕ Close</button></div><div class="fw"><img data-b="${b}"></div>`;document.body.append(o);hyd();$('img',o).onclick=function(){this.classList.toggle('z')}}
document.addEventListener('change',async e=>{const t=e.target;if(t.id!='pp'||!t.files[0])return;const f=t.files[0];if(!f.type.startsWith('image/'))return toast('Please choose an image');try{const id=uid();await put('b:'+id,f);if(db.profile.photo)del('b:'+db.profile.photo);db.profile.photo=id;toast('Photo updated');commit()}catch{toast('Could not save the photo')}});
/* ================= Video Vault: personal video bookmarks =================
   Stored ONLY in this browser's localStorage under its own key.
   It is independent of `db`, IndexedDB and Supabase, so nothing existing is touched. */
const VV_KEY='cv-video-vault-v1',
VV_CATS=['C','C++','DSA','AI/ML','Web Development','Projects','Competitive Programming','Motivation','Other'],
VV_ST=['To Watch','Watched'],
VV_HUE={'C':212,'C++':262,'DSA':160,'AI/ML':320,'Web Development':28,'Projects':190,'Competitive Programming':350,'Motivation':45,'Other':230};
let vvData=null,vvFresh='';
const vvq={s:'',cat:'',st:'',o:'new'};

/* Normalise one saved entry; returns null for anything unusable. */
function vvClean(x){
 if(!x||typeof x!=='object')return null;
 const title=String(x.title??'').trim().slice(0,160),url=String(x.url??'').trim().slice(0,2000);
 if(!title&&!url)return null;
 const tags=(Array.isArray(x.tags)?x.tags:[]).map(g=>String(g).trim().replace(/^#+/,'').slice(0,30)).filter(Boolean).slice(0,12),at=Number(x.at);
 return{id:String(x.id||uid()),title:title||url,url,desc:String(x.desc??'').trim().slice(0,2000),cat:VV_CATS.includes(x.cat)?x.cat:'Other',tags,status:x.status==='Watched'?'Watched':'To Watch',at:Number.isFinite(at)&&at>0?at:Date.now()}}

/* Load from localStorage safely. Invalid JSON is backed up (never silently destroyed) and ignored. */
function vvLoad(force){
 if(vvData&&!force)return vvData;
 let raw=null,ok=true;
 try{raw=localStorage.getItem(VV_KEY)}catch{ok=false}
 if(!ok&&vvData)return vvData;
 let a=[];
 if(raw){try{const p=JSON.parse(raw);if(!Array.isArray(p))throw 0;a=p.map(vvClean).filter(Boolean)}catch{try{if(!localStorage.getItem(VV_KEY+'-corrupt'))localStorage.setItem(VV_KEY+'-corrupt',raw)}catch{}a=[]}}
 const seen=new Set();a=a.filter(x=>!seen.has(x.id)&&seen.add(x.id));
 return vvData=a}
function vvSave(){try{localStorage.setItem(VV_KEY,JSON.stringify(vvData));return true}catch{toast('Could not save: browser storage is full or blocked');return false}}

/* URL helpers: only http(s) links are ever opened. */
function vvUrl(u){u=String(u||'').trim();if(!u)return'';if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;try{const x=new URL(u);return/^https?:$/.test(x.protocol)&&x.hostname.includes('.')?x.href:''}catch{return''}}
function vvHost(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}}
function vvYt(u){try{const x=new URL(u),H=x.hostname.replace(/^www\.|^m\./,'');let id='';
 if(H==='youtu.be')id=x.pathname.slice(1).split('/')[0];
 else if(H==='youtube.com'||H==='music.youtube.com'){if(x.pathname==='/watch')id=x.searchParams.get('v')||'';else{const m=x.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/);id=m?m[1]:''}}
 return/^[\w-]{11}$/.test(id)?id:''}catch{return''}}

/* Search (title, description/purpose, tags) + category + status filters + sorting. */
function vvFiltered(){
 const s=vvq.s.trim().toLowerCase().replace(/^#/,'');
 const a=vvLoad().filter(x=>(!vvq.cat||x.cat===vvq.cat)&&(!vvq.st||x.status===vvq.st)&&(!s||[x.title,x.desc,x.tags.join(' ')].join(' ').toLowerCase().includes(s)));
 return a.sort(vvq.o==='old'?(x,y)=>x.at-y.at:vvq.o==='az'?(x,y)=>x.title.localeCompare(y.title):(x,y)=>y.at-x.at)}

const vvStatsHTML=()=>{const a=vvLoad(),w=a.filter(x=>x.status==='Watched').length;return[['Videos saved',a.length],['To watch',a.length-w],['Watched',w]].map(([l,v])=>`<div class="c st"><small>${l}</small><b>${v}</b></div>`).join('')};
const vvSegHTML=()=>[['','All'],['To Watch','To Watch'],['Watched','Watched']].map(([v,l])=>`<button class="${vvq.st===v?'on':''}" data-vv="st" data-v="${h(v)}">${l}</button>`).join('');
const vvChipsHTML=()=>{const a=vvLoad();return[['','All',a.length],...VV_CATS.map(c=>[c,c,a.filter(x=>x.cat===c).length])].map(([v,l,n])=>`<button class="vv-chip ${vvq.cat===v?'on':''}" data-vv="cat" data-v="${h(v)}">${h(l)} <i>${n}</i></button>`).join('')};

function vvCard(x,i){
 const hue=VV_HUE[x.cat]??230,w=x.status==='Watched',link=vvUrl(x.url),yt=vvYt(link),host=vvHost(link),a=`data-vid="${h(x.id)}"`,
 when=new Date(x.at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
 return `<article class="vv-card ${w?'is-w':''} ${x.id===vvFresh?'vv-fresh':''}" style="--vh:${hue};--vh2:${(hue+40)%360};--i:${Math.min(i,12)}">
<div class="vv-th">${yt?`<img class="vv-img" src="https://i.ytimg.com/vi/${yt}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<span class="vv-sh"></span><span class="vv-play"></span><span class="vv-cat">${h(x.cat)}</span><span class="vv-badge ${w?'w':''}">${w?'✓ Watched':'To Watch'}</span>${host?`<span class="vv-host">${h(host)}</span>`:''}</div>
<div class="vv-bd"><div><h3>${h(x.title)}</h3><div class="mu" style="margin-top:2px">Saved ${h(when)}</div></div>${x.desc?`<div class="vv-why" data-vv="exp" title="Click to expand"><b>Why I saved it</b><p>${h(x.desc)}</p></div>`:''}${x.tags.length?`<div class="vv-tags">${x.tags.map(g=>`<span class="ch tg">#${h(g)}</span>`).join('')}</div>`:''}</div>
<div class="vv-ft">${link?`<a class="vv-watch" href="${h(link)}" target="_blank" rel="noopener noreferrer">▶ Watch Video</a>`:`<span class="vv-watch off">No valid link saved</span>`}
<div class="vv-rowb"><button class="vv-tg ${w?'on':''}" role="switch" aria-checked="${w}" data-vv="toggle" ${a} title="Mark as ${w?'To Watch':'Watched'}"><span class="k"></span>${w?'Watched':'To Watch'}</button><span class="vv-acts"><button class="ib" data-vv="edit" ${a}>✎ Edit</button><button class="ib vv-del" data-vv="del" ${a}>🗑 Delete</button></span></div></div></article>`}

function vvListHTML(){
 const all=vvLoad(),a=vvFiltered();
 if(!all.length)return `<div class="vv-empty"><div class="ic"></div><h2>Your Video Vault is empty</h2><p>Save the tutorials, lectures and talks you don't want to lose, and write down why each one matters to you.</p><button class="b vv-new" data-vv="new"><span>＋</span> Save your first video</button></div>`;
 if(!a.length)return `<div class="vv-empty"><div class="ic s">⌕</div><h2>No videos match</h2><p>Try a different search or clear the filters.</p><button class="b g" data-vv="reset">Clear filters</button></div>`;
 const out=a.map(vvCard).join('');vvFresh='';return out}

/* Refresh only the dynamic parts, so the search box keeps focus while typing. */
function vvRefresh(){
 const l=$('#vv-list');if(!l)return;
 l.classList.remove('vv-anim');l.innerHTML=vvListHTML();
 const s=$('#vv-stats'),g=$('#vv-seg'),c=$('#vv-chips'),x=$('.vv-x');
 if(s)s.innerHTML=vvStatsHTML();if(g)g.innerHTML=vvSegHTML();if(c)c.innerHTML=vvChipsHTML();if(x)x.hidden=!vvq.s}

function videoV(){
 vvLoad(true);
 return `<div class="hero vv-hero"><div><div class="mu">Personal video bookmark library</div><h1>Video Vault</h1><p>Save the videos worth learning from, with a note on why you saved each one.</p></div><button class="b vv-new" data-vv="new"><span>＋</span> Save New Video</button></div>
<div class="stats vv-stats" id="vv-stats">${vvStatsHTML()}</div>
<div class="vv-ctl"><div class="vv-search"><span>⌕</span><input id="vv-q" data-vq="s" aria-label="Search videos" placeholder="Search by title, purpose or tags…" value="${h(vvq.s)}" autocomplete="off"><button class="ib vv-x" data-vv="clearq" aria-label="Clear search" ${vvq.s?'':'hidden'}>✕</button></div><div class="vv-seg" id="vv-seg">${vvSegHTML()}</div><select data-vq="o" aria-label="Sort videos">${[['new','Recently added'],['old','Oldest first'],['az','Title A–Z']].map(([v,l])=>`<option value="${v}" ${vvq.o===v?'selected':''}>${l}</option>`).join('')}</select></div>
<div class="vv-chips" id="vv-chips">${vvChipsHTML()}</div>
<div class="vv-grid vv-anim" id="vv-list">${vvListHTML()}</div>`}

/* Add / edit form */
function vvForm(it){
 const v=it||{title:'',url:'',desc:'',cat:'DSA',tags:[],status:'To Watch'};
 const m=modal(`<h3 style="margin-bottom:4px">${it?'Edit video':'Save New Video'}</h3><p style="margin:0 0 14px">Keep a link together with why it matters to you.</p>
<label class="fl"><span>Video Title *</span><input id="vv-t" maxlength="160" placeholder="e.g. Pointers in C, full explanation" value="${h(v.title)}"></label>
<label class="fl"><span>Video URL *</span><input id="vv-u" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://www.youtube.com/watch?v=…" value="${h(v.url)}"></label>
<label class="fl"><span>Description / Purpose</span><textarea id="vv-d" rows="4" maxlength="2000" placeholder="Why did you save this video, and what do you want to learn from it?">${h(v.desc)}</textarea></label>
<div class="vv-fr"><label class="fl"><span>Category</span><select id="vv-c">${VV_CATS.map(c=>`<option ${c===v.cat?'selected':''}>${h(c)}</option>`).join('')}</select></label><label class="fl"><span>Status</span><select id="vv-s">${VV_ST.map(s=>`<option ${s===v.status?'selected':''}>${s}</option>`).join('')}</select></label></div>
<label class="fl"><span>Tags (optional, comma separated)</span><input id="vv-g" placeholder="pointers, memory, interview" value="${h(v.tags.join(', '))}"></label>
<div class="vv-err" id="vv-err" role="alert"></div>
<div class="ft"><button class="b g" data-a="cl">Cancel</button><button class="b" id="vv-sv">${it?'Save changes':'Save video'}</button></div>`);
 const err=t=>{$('#vv-err',m).textContent=t};
 const go=()=>{
  const title=$('#vv-t',m).value.trim(),url=vvUrl($('#vv-u',m).value);
  if(!title){err('Please enter a video title.');$('#vv-t',m).focus();return}
  if(!url){err('Please enter a valid video link, for example https://www.youtube.com/watch?v=…');$('#vv-u',m).focus();return}
  const tags=[...new Set($('#vv-g',m).value.split(',').map(s=>s.trim().replace(/^#+/,'').slice(0,30)).filter(Boolean))].slice(0,12);
  const f={title,url,desc:$('#vv-d',m).value.trim(),cat:VV_CATS.includes($('#vv-c',m).value)?$('#vv-c',m).value:'Other',status:$('#vv-s',m).value==='Watched'?'Watched':'To Watch',tags};
  vvLoad();
  if(it){const cur=vvData.find(y=>y.id===it.id);if(cur)Object.assign(cur,f);else vvData.unshift({...it,...f})}
  else{const n={id:uid(),at:Date.now(),...f};vvData.unshift(n);vvFresh=n.id;vvq.s='';vvq.cat='';vvq.st='';const q=$('#vv-q');if(q)q.value=''}
  const ok=vvSave();closeM();if(ok)toast(it?'Video updated':'Video saved');vvRefresh()};
 $('#vv-sv',m).onclick=go;
 m.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();go()}});
 setTimeout(()=>{try{$('#vv-t',m).focus()}catch{}},30)}

document.addEventListener('click',ev=>{
 const t=ev.target.closest('[data-vv]');if(!t)return;
 const d=t.dataset,a=d.vv,id=d.vid,it=id?vvLoad().find(x=>x.id===id):null;
 if(a==='new')vvForm(null);
 else if(a==='edit'&&it)vvForm(it);
 else if(a==='del'&&it)ask(`Delete “${it.title}”? This can't be undone.`,()=>{vvData=vvLoad().filter(x=>x.id!==id);vvSave();toast('Video deleted');vvRefresh()});
 else if(a==='toggle'&&it){it.status=it.status==='Watched'?'To Watch':'Watched';vvSave();toast(it.status==='Watched'?'Marked as watched':'Moved back to To Watch');vvRefresh()}
 else if(a==='exp')t.classList.toggle('open');
 else if(a==='cat'){vvq.cat=d.v||'';vvRefresh()}
 else if(a==='st'){vvq.st=d.v||'';vvRefresh()}
 else if(a==='clearq'){vvq.s='';const q=$('#vv-q');if(q){q.value='';q.focus()}vvRefresh()}
 else if(a==='reset'){vvq.s='';vvq.cat='';vvq.st='';const q=$('#vv-q');if(q)q.value='';vvRefresh()}});
document.addEventListener('input',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.vq;if(!k)return;vvq[k]=t.value;vvRefresh()});
/* If a YouTube thumbnail cannot load (offline, removed video), fall back to the gradient. */
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.classList.contains('vv-img'))t.remove()},true);

function render(){if(!db)return;const p=db.profile;$('#me').innerHTML=`${avatar(34)}<div><b>${h(p.name)}</b><div class="mu">${h(p.college)} · ${h(p.prog)}</div></div>`;const m=$('#mn');m.innerHTML=({note:noteV,task:taskV,card:revV,search:srchV,set:setV,plat:platV,chat:chatV,mem:memV,video:videoV}[view]||(E[view]?()=>(view=='problem'?progHTML():'')+listV(view):dashV))();document.querySelectorAll('.nv').forEach(a=>a.classList.toggle('on',a.dataset.v==view));$('#sb').classList.remove('open');fillLst();hyd();if(view=='chat'){const o=$('#ms');if(o)o.scrollTop=o.scrollHeight}}
const DEF=()=>({...Object.fromEntries(Object.keys(E).map(k=>[k,[]])),topic:[],plat:{},chat:[],persona:'auto',profile:{name:'Raj',college:'IIT Jammu',prog:'BSPA'},days:[]});
const ST0={'C Language':['Pointers','Structures','Functions','Recursion','Dynamic Memory Allocation'],'C++':['Functions','Arrays','Strings','STL'],DSA:['Sorting','Searching','Linked Lists','Trees','Graphs']};
document.addEventListener('click',async ev=>{const t=ev.target.closest('[data-a]');if(!t)return;const d=t.dataset,a=d.a,k=d.k,it=k&&d.id?db[k].find(x=>x.id==d.id):null;
 if(a=='add')formM(k,null,view=='note'&&sel&&k!='task'?{topic:sel}:null);else if(a=='edit'&&it)formM(k,it);
 else if(a=='del'&&it)ask(`Delete “${tt(k,it)}”? This can't be undone.`,()=>{[].concat(it.img||[],it.shots||[]).forEach(b=>del('b:'+b));db[k]=db[k].filter(x=>x!=it);commit()});
 else if(a=='fav'){it.fav=!it.fav;commit()}else if(a=='tog'){it.done=!it.done;it.doneAt=it.done?today():null;commit()}
 else if(a=='rev'){const I=[1,3,7,15,30],s=Math.min(it.stage||0,4);it.due=addDays(today(),I[s]);it.stage=Math.min(s+1,4);toast(`Revised. Next review in ${I[s]} day(s)`);commit()}
 else if(a=='copy')copy(it[d.f]);else if(a=='img')openFS(d.b);else if(a=='fsx'){document.querySelector('.fs')?.remove();if(document.fullscreenElement)document.exitFullscreen?.()}else if(a=='fsz'){const f=document.querySelector('.fs');if(document.fullscreenElement)document.exitFullscreen();else f.requestFullscreen?.().catch(()=>toast('Fullscreen is not supported here'))}else if(a=='rmph'){del('b:'+db.profile.photo);delete db.profile.photo;commit()}
 else if(a=='cl')closeM();else if(a=='ex')t.classList.toggle('open');
 else if(a=='sel'){sel=d.v||'';view=='note'?render():location.hash='note'}else if(a=='topic')topicM();
 else if(a=='deltopic'){ev.stopPropagation();const tp=d.v;ask(`Delete topic “${tp}” and its sub-topics? Notes and code keep their text but lose the link.`,()=>{db.topic=db.topic.filter(x=>{const p=P(x);return!(p==tp||p.startsWith(tp+' › '))});if(sel==tp||sel.startsWith(tp+' › '))sel='';commit()})}
 else if(a=='starter'){const mkT=(n,p)=>{const x={id:uid(),name:n,parent:p};db.topic.push(x);return x.id},r=mkT('Programming','');for(const[c,ss]of Object.entries(ST0)){const ci=mkT(c,r);ss.forEach(s=>mkT(s,ci))}commit()}
 else if(a=='theme'){setTheme(d.v);view=='set'?render():0}else if(a=='nav')$('#sb').classList.toggle('open');
 else if(a=='signout'){if(!confirm('Sign out of CodeVault? Make sure your latest changes have synced.'))return;await syncCloud();await cvClient().auth.signOut();location.reload()}
 else if(a=='pf'){['name','college','prog'].forEach(f=>db.profile[f]=$('#p_'+f).value.trim()||db.profile[f]);toast('Profile saved');commit()}
 else if(a=='newchat'){closeM();cur='';render()}else if(a=='openchat'){closeM();cur=d.id;render()}else if(a=='mode'){mode=d.v;render()}else if(a=='aware'){db.aware=db.aware===false;save();render()}else if(a=='mute'){muted=!muted;if(muted)speechSynthesis.cancel();render()}else if(a=='gomem')location.hash='mem';else if(a=='end'){speechSynthesis.cancel();try{dic?.stop()}catch{}vs='idle';location.hash='dash'}else if(a=='setp'){db.persona=d.v;save();closeM();render()}
 else if(a=='tone')modal('<h3 style="margin-bottom:10px">Personality</h3>'+['auto',...Object.keys(TONES)].map(p=>`<div class="row" data-a="setp" data-v="${p}"><b>${db.persona==p?'✓ ':''}${p=='auto'?'Auto (match my mood)':p}</b><span class="mu">${p=='auto'?'':TONES[p]}</span></div>`).join('')+'<div class="ft"><button class="b g" data-a="cl">Close</button></div>');
 else if(a=='hist')modal(`<h3 style="margin-bottom:10px">Conversations</h3><div class="ctl"><input placeholder="Search chats…" data-q="c:s" value="${h(Q('c').s||'')}"></div><div id="cl" style="max-height:50vh;overflow:auto">${chatList()}</div><div class="ft"><button class="b g" data-a="newchat">+ New chat</button><button class="b g" data-a="clrchat">Clear all</button><button class="b g" data-a="cl">Close</button></div>`);
 else if(a=='orb'){if(busy)return;if(speechSynthesis.speaking){speechSynthesis.cancel();vs='idle';paint();return}if(!dic)return toast('Voice input is not available in this browser. Switch to Chat to type.');if(vs=='listening')dic.stop();else{heard='';dic.start().catch(e=>{vs='idle';paint();toast(e?.code=='not_granted'?'Microphone permission was declined':'Could not start voice input')})}}else if(a=='send')send();else if(a=='delchat')ask('Delete this conversation?',()=>{db.chat=db.chat.filter(x=>x.id!=d.id);if(cur==d.id)cur='';commit()});else if(a=='clrchat')ask('Delete ALL conversations? Memories are kept.',()=>{db.chat=[];cur='';commit()},'Delete all');else if(a=='clrmem')ask('Delete ALL memories? This cannot be undone.',()=>{db.mem=[];commit()},'Delete all');else if(a=='psave'){const n=parseInt($('#ps_'+d.v).value);db.plat[d.v]={solved:isNaN(n)||n<0?undefined:n,user:$('#pu_'+d.v).value.trim().replace(/[^\w.\-]/g,'')};toast('Saved');commit()}else if(a=='exp')copy($('#ex').value);
 else if(a=='imp'){let o;try{o=JSON.parse($('#im').value);if(!o||typeof o!='object'||Array.isArray(o))throw 0}catch{return toast('That is not valid exported JSON')}ask('Replace all current data with the imported data?',()=>{db={...DEF(),...o};commit()},'Replace')}
 else if(a=='wipe')ask('Erase ALL notes, code, images and tasks from this browser?',async()=>{try{await tx('readwrite',s=>s.clear())}catch{}db=DEF();sel='';commit()},'Erase everything')});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset.q)return;const[k,f]=t.dataset.q.split(':');if(k=='persona'){db.persona=t.value;save();return}if(k=='chatsel'){cur=t.value;render();return}Q(k)[f]=t.value;if(k=='c'){$('#cl').innerHTML=chatList();return}if(k=='g'){$('#sr').innerHTML=srHTML()}else fillLst()});
addEventListener('hashchange',()=>{view=location.hash.slice(1)||'dash';render()});
addEventListener('keydown',e=>{if(e.key=='Escape'){closeM();document.querySelector('.fs')?.remove()}});
async function startApp(){let bad;try{idb=await open();db=await Promise.race([get('db'),new Promise((_,j)=>setTimeout(()=>j(new Error('read timed out')),4000))])}catch(e){bad=1;idb=null;try{db=JSON.parse(localStorage.getItem('cv-fallback-'+cvUserKey())||'null')}catch{db=null}}
 // If this is the first account on this browser, preserve the old pre-login vault.
 if(!db&&!localStorage.getItem('cv-legacy-vault-migrated')){
  try{
   const legacy=await new Promise(resolve=>{
    const req=indexedDB.open('codevault',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('d');
    req.onsuccess=()=>{const old=req.result;if(!old.objectStoreNames.contains('d')){resolve(null);old.close();return}
     const tx=old.transaction('d','readonly'),getReq=tx.objectStore('d').get('db');
     getReq.onsuccess=()=>{resolve(getReq.result||null);old.close()};
     getReq.onerror=()=>{resolve(null);old.close()};
    };
    req.onerror=()=>resolve(null);
   });
   if(legacy)db=legacy;
  }catch{}
 }
 // The authenticated account's cloud row is authoritative when it exists.
 try{
  const {data,error}=await cvClient().from('user_vaults').select('data').eq('user_id',cvUser.id).maybeSingle();
  if(error)throw error;
  if(data?.data&&typeof data.data==='object')db=data.data;
  else{
   const initial={...DEF(),...(db||{})};
   const {error:upErr}=await cvClient().from('user_vaults').upsert({user_id:cvUser.id,data:initial,updated_at:new Date().toISOString()},{onConflict:'user_id'});
   if(upErr)throw upErr;
   db=initial;
   try{localStorage.setItem('cv-legacy-vault-migrated','1')}catch{}
  }
  cvCloudReady=true;
 }catch(e){console.error('Cloud load failed:',e);toast('Cloud unavailable. Local data is still available on this device.');}
 db={...DEF(),...(db||{})};
 const SEED={'C':['Basics & Syntax','Data Types & Operators','Control Flow','Loops','Functions','Arrays','Strings','Pointers','Structures & Unions','Recursion','Dynamic Memory Allocation','File Handling','Preprocessor & Macros'],'C++':['Basics & I/O','Functions','Arrays','Strings','Pointers & References','Classes & Objects','Inheritance','Polymorphism','Templates','STL','File Handling','Exception Handling'],'Python':['Basics','Data Types','Lists, Tuples, Dicts & Sets','Functions','OOP','File Handling','Modules & Libraries','NumPy & Pandas','Exception Handling'],'Java':['Basics','OOP','Strings','Collections','Exception Handling','Multithreading','File I/O'],'JavaScript':['Basics','Functions','Arrays & Objects','DOM','Async & Promises','ES6+ Features'],'DSA':['Complexity Analysis','Arrays','Strings','Sorting','Searching','Linked Lists','Stacks','Queues','Recursion & Backtracking','Trees','Heaps','Graphs','Hashing','Dynamic Programming','Greedy'],'Mathematics':['Discrete Mathematics','Linear Algebra','Probability & Statistics','Calculus','Number Theory'],'Computer Science':['Operating Systems','DBMS','Computer Networks','Computer Architecture']};
 if(!db.seeded){let c=0;const mkT=(n,p)=>{const x={id:uid()+(c++),name:n,parent:p};db.topic.push(x);return x.id};for(const[s,ss]of Object.entries(SEED)){const have=db.topic.find(t=>!t.parent&&t.name==s),id=have?have.id:mkT(s,'');ss.forEach(n=>{if(!db.topic.some(t=>t.parent==id&&t.name==n))mkT(n,id)})}db.seeded=1;save()}
 view='dash';try{history.replaceState(null,'',location.pathname+location.search)}catch{}const p=db.profile;
 $('#app').innerHTML=`<aside class="side" id="sb"><div class="brand"><i>◆</i> CodeVault</div>${NAV.map(([v,l,i])=>`<a class="nv" data-v="${v}" href="#${v}"><span>${i}</span>${l}</a>`).join('')}<a class="nv" href="#" data-a="theme" data-v="toggle" onclick="return false"><span>◐</span>Toggle theme</a><div class="me" id="me"></div></aside><div class="top"><button class="ib" data-a="nav" style="font-size:20px">☰</button>◆ CodeVault <span id="cv-sync-status" class="mu" style="margin-left:auto;font-size:11px">Cloud connected</span><button class="b g sm" data-a="signout">Sign out</button></div><main id="mn"></main>`;
 render();setSyncStatus(cvCloudReady?'Cloud connected':'Local only — cloud connection needs attention');if(bad)toast('Full browser storage is unavailable here: text data is kept, images are not');
 if(cvCloudReady)queueCloudSave();
}

/* ================= Auth screens: Log in / Create account ================= */
const CVA_DORA=`<svg viewBox="0 0 120 128" xmlns="http://www.w3.org/2000/svg" width="100%" role="img" aria-label="Doraemon">
<defs><clipPath id="cva-mouth"><path d="M38 64Q60 94 82 64Z"/></clipPath></defs>
<g stroke="#1d2433" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="60" cy="110" rx="28" ry="16" fill="#0a9be4" stroke-width="2"/>
<ellipse cx="60" cy="112" rx="17" ry="11" fill="#fff" stroke="none"/>
<path d="M48 108Q60 124 72 108Z" fill="#fff" stroke-width="1.8"/>
<circle cx="31" cy="106" r="7" fill="#fff" stroke-width="1.8"/>
<circle cx="89" cy="106" r="7" fill="#fff" stroke-width="1.8"/>
<circle cx="60" cy="50" r="40" fill="#0a9be4" stroke-width="2.2"/>
<ellipse cx="60" cy="60" rx="31" ry="28" fill="#fff" stroke-width="1.8"/>
<ellipse cx="50" cy="34" rx="9.5" ry="11.5" fill="#fff" stroke-width="1.8"/>
<ellipse cx="70" cy="34" rx="9.5" ry="11.5" fill="#fff" stroke-width="1.8"/>
<circle cx="54" cy="37" r="3.2" fill="#1d2433" stroke="none"/>
<circle cx="66" cy="37" r="3.2" fill="#1d2433" stroke="none"/>
<circle cx="55" cy="36" r="1" fill="#fff" stroke="none"/>
<circle cx="67" cy="36" r="1" fill="#fff" stroke="none"/>
<circle cx="60" cy="47" r="5.6" fill="#e8392f" stroke-width="1.6"/>
<circle cx="58.4" cy="45.4" r="1.6" fill="#fff" stroke="none"/>
<path d="M60 52.6V66" stroke-width="1.8" fill="none"/>
<path d="M38 64Q60 94 82 64Z" fill="#c62828" stroke-width="1.8"/>
<ellipse cx="60" cy="79" rx="10" ry="6" fill="#ff8a8a" stroke="none" clip-path="url(#cva-mouth)"/>
<path d="M32 54L14 49M31 61L12 61M32 68L15 73M88 54L106 49M89 61L108 61M88 68L105 73" stroke-width="1.7" fill="none"/>
<rect x="29" y="86" width="62" height="8" rx="4" fill="#e8392f" stroke-width="1.8"/>
<circle cx="60" cy="100" r="7" fill="#ffd23f" stroke-width="1.8"/>
<path d="M53.6 98.6H66.4" stroke-width="1.4" fill="none"/>
<circle cx="60" cy="103" r="1.4" fill="#1d2433" stroke="none"/>
</g></svg>`;

function cvAuthStyles(){
 if(document.getElementById('cva-style'))return;
 const s=document.createElement('style');s.id='cva-style';
 s.textContent=`
.cva{--a1:#4f8cff;--a2:#7c5cff;--bg1:#0b1626;--bg2:#1a2750;--card:rgba(255,255,255,.07);--bd:rgba(255,255,255,.15);--tx:#f2f6ff;--mu:#a3b3d0;--in:rgba(255,255,255,.07);--inb:rgba(255,255,255,.2);--err:#ff9a9a;--errbg:rgba(255,99,99,.13);--ok:#7ee2a8;--okbg:rgba(60,200,120,.14);--info:#ffd27a;--infobg:rgba(255,190,70,.13);
 min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px 16px;box-sizing:border-box;color:var(--tx);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;position:relative;
 background:radial-gradient(700px 420px at 12% 0%,rgba(124,92,255,.35),transparent 65%),radial-gradient(600px 400px at 100% 100%,rgba(79,140,255,.3),transparent 65%),linear-gradient(160deg,var(--bg1),var(--bg2))}
[data-theme=light] .cva{--bg1:#eaf3ff;--bg2:#f3ebff;--card:rgba(255,255,255,.88);--bd:rgba(30,60,120,.14);--tx:#14213d;--mu:#5a6a88;--in:#fff;--inb:#c5d2e8;--err:#b42318;--errbg:#fdecea;--ok:#0f7a43;--okbg:#e6f7ee;--info:#8a5a00;--infobg:#fff4de;
 background:radial-gradient(700px 420px at 12% 0%,rgba(124,92,255,.22),transparent 65%),radial-gradient(600px 400px at 100% 100%,rgba(79,140,255,.22),transparent 65%),linear-gradient(160deg,var(--bg1),var(--bg2))}
.cva *{box-sizing:border-box}
.cva-card{position:relative;width:min(420px,100%);margin-top:46px;padding:54px 28px 24px;border-radius:26px;background:var(--card);border:1px solid var(--bd);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 26px 60px rgba(0,0,0,.28)}
.cva-dora{position:absolute;top:-48px;left:50%;width:84px;transform:translateX(-50%);animation:cvaFloat 3.4s ease-in-out infinite;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25));pointer-events:none}
@keyframes cvaFloat{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-5px)}}
@media (prefers-reduced-motion:reduce){.cva-dora{animation:none}}
.cva-t{margin:0;text-align:center;font-size:26px;font-weight:800;letter-spacing:.2px}
.cva-t b{background:linear-gradient(135deg,var(--a1),var(--a2));-webkit-background-clip:text;background-clip:text;color:transparent}
.cva-s{margin:6px 0 20px;text-align:center;color:var(--mu);font-size:14.5px;line-height:1.45}
.cva-msg{margin-bottom:14px;padding:10px 12px;border-radius:10px;font-size:13.5px;line-height:1.4}
.cva-msg:empty{display:none}
.cva-msg.err{background:var(--errbg);color:var(--err)}
.cva-msg.ok{background:var(--okbg);color:var(--ok)}
.cva-msg.info{background:var(--infobg);color:var(--info)}
.cva-f{display:block;margin-bottom:14px}
.cva-f>span{display:block;margin-bottom:6px;font-size:13px;font-weight:600;color:var(--mu)}
.cva-in{width:100%;padding:13px 14px;border-radius:12px;border:1.5px solid var(--inb);background:var(--in);color:var(--tx);font-size:15px;font-family:inherit;outline:none;transition:border-color .15s,box-shadow .15s}
.cva-in::placeholder{color:var(--mu);opacity:.7}
.cva-in:focus{border-color:var(--a1);box-shadow:0 0 0 4px rgba(79,140,255,.22)}
.cva-pw{position:relative}
.cva-pw .cva-in{padding-right:66px}
.cva-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:6px 8px;border:0;background:none;color:var(--a1);font-size:12.5px;font-weight:700;cursor:pointer;border-radius:8px}
.cva-eye:hover{background:rgba(79,140,255,.12)}
.cva-btn{display:block;width:100%;margin-top:8px;padding:14px 16px;border:0;border-radius:13px;background:linear-gradient(135deg,var(--a1),var(--a2));color:#fff;font-size:16px;font-weight:800;font-family:inherit;letter-spacing:.2px;cursor:pointer;box-shadow:0 10px 24px rgba(79,140,255,.42);transition:transform .12s,box-shadow .12s,opacity .12s}
.cva-btn:hover{transform:translateY(-1px);box-shadow:0 14px 28px rgba(79,140,255,.5)}
.cva-btn:active{transform:translateY(1px)}
.cva-btn:disabled{opacity:.6;cursor:wait;transform:none}
.cva-btn:focus-visible,.cva-link:focus-visible,.cva-eye:focus-visible{outline:3px solid rgba(79,140,255,.55);outline-offset:2px}
.cva-sw{margin:18px 0 0;text-align:center;font-size:14px;color:var(--mu)}
.cva-link{padding:0 2px;border:0;background:none;color:var(--a1);font:inherit;font-weight:800;text-decoration:underline;cursor:pointer}
.cva-note{margin:14px 0 0;text-align:center;font-size:12px;color:var(--mu);opacity:.85}
.cva-big{font-size:46px;text-align:center;margin:0 0 4px}
`;
 document.head.append(s);
}

function showAuth(message='',mode='login',opts={}){
 cvAuthStyles();
 const root=document.getElementById('app'),su=mode==='signup',sent=mode==='sent';
 const eye='<button class="cva-eye" type="button" aria-label="Show or hide password">Show</button>';
 const body=sent
  ?`<div class="cva-big">📬</div>
    <h1 class="cva-t">Check your email</h1>
    <p class="cva-s">We sent a confirmation link to <b>${h(opts.email||'your email')}</b>.<br>Click it, then come back and log in.</p>
    <button class="cva-btn" id="cva-back" type="button">Back to log in</button>`
  :`<h1 class="cva-t"><b>◆</b> CodeVault</h1>
    <p class="cva-s">${su?'Create your account and start building your coding vault.':'Welcome back! Log in to open your coding vault.'}</p>
    <div id="cv-auth-message" class="cva-msg" role="status" aria-live="polite"></div>
    <form id="cv-auth-form" novalidate>
     ${su?`<label class="cva-f"><span>Your name</span><input class="cva-in" id="cv-name" type="text" autocomplete="name" placeholder="e.g. Raj Kumar" maxlength="60"></label>`:''}
     <label class="cva-f"><span>Email</span><input class="cva-in" id="cv-email" type="email" autocomplete="email" placeholder="you@example.com"></label>
     <label class="cva-f"><span>Password</span><div class="cva-pw"><input class="cva-in" id="cv-password" type="password" autocomplete="${su?'new-password':'current-password'}" placeholder="At least 6 characters">${eye}</div></label>
     ${su?`<label class="cva-f"><span>Confirm password</span><div class="cva-pw"><input class="cva-in" id="cv-password2" type="password" autocomplete="new-password" placeholder="Type the password again">${eye}</div></label>`:''}
     <button class="cva-btn" id="cv-submit" type="submit">${su?'Create account':'Log in'}</button>
    </form>
    <p class="cva-sw">${su?'Already have an account?':'New to CodeVault?'} <button class="cva-link" id="cva-switch" type="button">${su?'Log in':'Create an account'}</button></p>
    <p class="cva-note">Each account has its own private vault.</p>`;
 root.innerHTML=`<div class="cva"><section class="cva-card"><div class="cva-dora" aria-hidden="true">${CVA_DORA}</div>${body}</section></div>`;

 if(sent){document.getElementById('cva-back').onclick=()=>showAuth('','login');return}

 const form=document.getElementById('cv-auth-form'),msg=document.getElementById('cv-auth-message');
 const say=(t,k='err')=>{msg.className='cva-msg '+k;msg.textContent=t};
 if(message)say(message,opts.kind||'err');
 const val=id=>(document.getElementById(id)?.value||'');
 const nice=e=>{const m=String(e?.message||'');
  if(/invalid login credentials/i.test(m))return 'Incorrect email or password. Please try again.';
  if(/email not confirmed/i.test(m))return 'Please confirm your email first (check your inbox), then log in.';
  if(/already registered|already been registered/i.test(m))return 'This email is already registered. Please log in instead.';
  if(/rate limit|too many/i.test(m))return 'Too many attempts. Please wait a minute and try again.';
  return m||'Something went wrong. Please try again.'};

 root.querySelectorAll('.cva-eye').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'Hide':'Show'});
 document.getElementById('cva-switch').onclick=()=>showAuth('',su?'login':'signup');

 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const name=val('cv-name').trim(),mail=val('cv-email').trim(),pw=val('cv-password');
  if(su&&name.length<2)return say('Please enter your name.');
  if(!/^\S+@\S+\.\S+$/.test(mail))return say('Please enter a valid email address.');
  if(pw.length<6)return say('Password must be at least 6 characters.');
  if(su&&pw!==val('cv-password2'))return say('The two passwords do not match.');
  const btn=document.getElementById('cv-submit'),label=btn.textContent;
  btn.disabled=true;btn.textContent='Please wait…';say('');
  try{
   const c=cvClient();if(!c)throw new Error('Supabase client is not initialized. Check supabase-config.js.');
   const result=su
    ?await c.auth.signUp({email:mail,password:pw,options:{data:{full_name:name}}})
    :await c.auth.signInWithPassword({email:mail,password:pw});
   if(result.error)throw result.error;
   if(su&&result.data.user&&Array.isArray(result.data.user.identities)&&!result.data.user.identities.length)
    throw new Error('This email is already registered. Please log in instead.');
   if(su&&!result.data.session){showAuth('','sent',{email:mail});return}
   cvUser=result.data.user;cvCloudReady=false;await startApp();
  }catch(err){say(nice(err));btn.disabled=false;btn.textContent=label}
 });
}
async function bootCodeVault(){
 const c=cvClient();
 if(!c){showAuth('Supabase client is missing. Check the Supabase CDN and configuration scripts.');return}
 try{
  const {data,error}=await c.auth.getSession();if(error)throw error;
  if(!data.session){showAuth();return}
  cvUser=data.session.user;
  await startApp();
 }catch(e){showAuth(e?.message||'Could not check your sign-in session.')}
}
bootCodeVault();

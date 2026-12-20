let db,files=[],project=null,selected='Page',mode='Agent',pending=null,before=false,reference=null,shelf='Templates',listing=false,analyzing=false,draft='',format='Website',plain=false,busy=false,toastTimer,rerun=0;
const root=$('#root'),modal=$('#modal'),current=()=>project.steps[project.at].page;
const localStorageSafe=k=>{try{return localStorage.getItem(k)}catch{return null}};
const opts=(values,value)=>values.map(v=>`<option ${value===v?'selected':''}>${esc(v)}</option>`).join('');
function say(s){let t=$('#toast');clearTimeout(toastTimer);t.textContent=s;t.classList.add('show');toastTimer=setTimeout(()=>t.classList.remove('show'),3300)}
function openModal(title,html){modal.innerHTML=`<div class="between"><h2>${esc(title)}</h2>${ib('x','close','Close')}</div>${html}`;if(!modal.open)modal.showModal()}
function initDB(){
 return new Promise(resolve=>{
  let r,done=()=>{workspaceReady=true;resolve()};
  try{r=indexedDB.open('forma-studio-v1',2)}catch{done();return}
  r.onupgradeneeded=()=>{let d=r.result;if(!d.objectStoreNames.contains('projects'))d.createObjectStore('projects',{keyPath:'id'});if(!d.objectStoreNames.contains('studio'))d.createObjectStore('studio')};
  r.onblocked=()=>say('Close other Forma tabs to finish opening your saved designs.');
  r.onerror=done;
  r.onsuccess=()=>{
    db=r.result;db.onversionchange=()=>db.close();let tx=db.transaction(['projects','studio']);
    let q=tx.objectStore('projects').getAll(),s=tx.objectStore('studio').get('myStyle');
    tx.oncomplete=()=>{files=q.result.sort((a,b)=>b.time-a.time);for(let f of files)for(let step of f.steps)step.page=expandPage(step.page);if(!sheet.lines.length&&!book.length)setStyleData(s.result);done()};tx.onabort=done;
  }
 })
}
function save(){
 const p=project;p.time=Date.now();files=[p,...files.filter(f=>f.id!==p.id)];
 if(!db){say('Session only. Export your work before closing.');return}
 try{let t=db.transaction('projects','readwrite');t.objectStore('projects').put(p);t.onabort=()=>say('Storage full. Export to keep this design.')}catch{say('Could not save here. Export to keep this design.')}
}
function attachment(r){return r?`<div class="row attachment"><img src="${r.src}" alt="Reference"><button data-do="refInfo">${r.useStyle?"Style selected":"View style"}</button>${ib('x','clearRef','Remove reference')}</div>`:''}
function home(){
 project=null;pending=null;selected='Page';mode='Agent';before=plain=busy=false;rerun++;
 studioHome()
}
function renderShelf(){
 let samples=shelf==='Templates',items=samples?templates.slice(0,3):files.map(f=>({...f.steps[f.at].page,name:f.name}));
 $('#shelf').innerHTML=`<div class="between"><div class="tabs"><button class="${samples?'on':''}" data-do="templates">Templates</button>${files.length||!samples?`<button class="${samples?'':'on'}" data-do="recent">Recent</button>`:''}</div>
 <div class="row switch">${ib('grid','grid','Grid view',!listing)}${ib('list','list','List view',listing)}</div></div>
 <div class="grid ${listing?'list':''}">${items.map((p,i)=>`<article class="sample"><button data-do="${samples?'start':'open'}:${i}" class="tile" aria-label="Open ${esc(p.name)}"><span class="thumb">${draw(p,{crop:true})}</span>
 <span class="caption"><b>${esc(p.name)}</b><small>${samples?['Architecture portfolio','Product landing page','Fashion editorial'][i]:p.format+' · '+new Date(files[i].time).toLocaleDateString()}</small></span></button>
 ${samples?'':`<div class="more">${ib('more','options:'+i,'Project options')}</div>`}</article>`).join('')||`<div class="empty stack">Your designs will appear here.<div><button class="btn" data-do="templates">Browse templates</button></div></div>`}</div>`
}
function start(p,q='',r=null){
 p=expandPage(p);project={id:uid(),style:mixStyle(),name:p.name||p.brand,steps:[{page:p,label:'Original design'}],at:0,reference:r,brief:q,locked:[]};reference=null;draft='';format='Website';selected='Page';mode='Agent';pending=null;plain=before=false;save();editor();window.scrollTo(0,0)
}
async function create(){
 if(busy)return;let q=$('#brief').value.trim();
 if(!q&&!reference&&!sheet.lines.length&&!book.length){$('#brief').focus();$('#brief').placeholder='Try “A minimal portfolio for an architect”';return}
 busy=true;let run=++rerun,btn=$('[data-do="create"]');btn.textContent='Designing…';btn.disabled=true;
 rememberInk();const style=mixStyle();
 let p=expandPage(makeDesign(q||'A design portfolio',format,reference));
 if(style)p=useProfile(p,q,style);
 let response;
 try {response=await infer(q,p,'Page',[],{},true)}
 catch(error){if(run===rerun){busy=false;btn.disabled=false;btn.innerHTML=icon('spark')+'Create';say(error.message)}return}
 if(run!==rerun)return;busy=false;
 p={...p,...validPatch(response,p)};
 if(reference?.useStyle&&!cloud.enabled){
 let bg=reference.palette[0],fg=contrast(bg);
 if(!q)Object.assign(p,{brand:'Forma',title:'A new perspective',showTitle:true,showButton:true,cta:'Explore',size:100,showText:false});
 Object.assign(p,{asset:reference.src,layout:p.format==='Mobile'?'Stack':'Split',bg,color:fg,ink:fg,sub:fg,hue:reference.palette[2]||fg,shade:0,gray:0})
 }
 p.name=p.brand||p.title;start(p,q,reference);
}
function merged(){return pending?{...current(),...Object.fromEntries(Object.entries(pending.patch).filter(([k])=>!pending.off.has(k)))}:current()}
function commit(patch,label){
 let change=validPatch(patch,current(),project.locked);if(!Object.keys(change).length){say('No new changes to apply.');return}
 let page={...current(),...change};project.steps=project.steps.slice(0,project.at+1);project.steps.push({page,label:label.slice(0,88)});if(project.steps.length>40)project.steps.shift();
 project.at=project.steps.length-1;pending=null;before=false;save();editor();say('Changes applied')
}
function preview(raw,label){
 const patch=validPatch(raw,current(),project.locked);
 if(!Object.keys(patch).length){
  say(Object.keys(raw).some(k=>project.locked.includes(specs[k]?.[0]))?'That layer is locked. Unlock it to edit.':Object.keys(raw).length?'Already set. Try another adjustment.':'Try “larger headline” or choose Adjust to edit directly.');
  return
 }
 pending={patch,label,off:new Set()};before=false;plain=false;editor()
}
function editor(){
 busy=false;rerun++;
 let p=current(),review=!!pending;
 root.innerHTML=`<div class="work"><header class="between top"><div class="row">${brand(false)}<span class="vr"></span>
 <button data-do="rename" class="projectTitle" title="Rename design">${esc(project.name)}</button>
 <button class="muted discrete" data-do="rename" aria-label="Rename">${icon('pen',15)}</button>${cloudBadge()}</div>
 <div class="right">${ib('undo','undo','Undo',false,!project.at||review)}${ib('redo','redo','Redo',false,project.at>=project.steps.length-1||review)}
 ${ib('history','history','Version history',mode==='History'&&!review,review)}<span class="vr"></span>
 ${ib('code','code','Edit design JSON',false,review)}${ib('eye','plain','Toggle clean preview',plain)}<button class="primary" data-do="export">Export</button></div></header>
 <div class="workspace"><section class="board">
 <div class="between"><label class="row fmt">${icon(merged().format,17)}<select id="canvasFormat" aria-label="Canvas format" ${review||project.locked.includes('Page')?'disabled':''}>${opts(formats,merged().format)}</select></label>
 ${review?`<div class="row switch"><button data-do="before" class="${before?'active':''}">Before</button><button data-do="after" class="${before?'':'active'}">After</button></div>`:
 `<div class="pair"><button class="btn sketchopen" data-do="sketchMark">${icon('pen',16)}Sketch icon</button><button class="iconbtn" title="Sketch artwork" aria-label="Sketch artwork" data-do="sketchArt">${icon('brush')}</button></div>`}</div>
 <div class="artboard" id="canvas"></div>
 <div class="row layerBar">${layers.map(l=>`<button data-do="select:${l}" class="${selected===l?'active':''}" ${review?'disabled':''}>${project.locked.includes(l)?icon('lock',14):''}${l}</button>`).join('')}</div>
 </section><aside class="inspector"></aside></div></div>`;
 canvas();panel()
}
function canvas(){let p=before?current():merged();$('#canvas').innerHTML=draw(p,{select:!pending&&!plain,layer:selected==='Page'?null:selected,locked:project.locked})}
function display(v,key){if(specs[key]?.[2]==='ink')return v?.length?v.length+' strokes':'None';if(key==='asset')return typeof v==='number'?['Sculpture','Architecture','Headphones','Portrait','Silk'][v]:'Your image';if(typeof v==='boolean')return v?'Visible':'Hidden';return String(v)}
function field(key,v,review=false){
 const [,label,t]=specs[key],attrs=`data-prop="${key}" aria-label="${label}"`;
 if(t==='url')return `<input type="url" class="field" ${attrs} placeholder="https://" maxlength="1500" value="${esc(v)}">`;
 if(t==='ink')return v.length?'<div class="inkpreview">'+thumbInk(v,lilac)+'</div>':'<small>No drawing</small>';
 if(t==='bool')return `<select class="field" ${attrs}>${opts(['Visible','Hidden'],v?'Visible':'Hidden')}</select>`;
 if(t==='color')return `<label class="row field"><input type="color" ${attrs} value="${v}"><span>${v.toUpperCase()}</span></label>`;
 if(t==='asset')return `<select class="field" ${attrs}>${[0,1,2,3,4,...(project.reference?['ref']:[])].map(i=>`<option value="${i}" ${(typeof v==='string'?i==='ref':i===v)?'selected':''}>${i==='ref'?'Your image':display(i,key)}</option>`).join('')}</select>`;
 if(t==='text')return `<input type="text" class="field" ${attrs} maxlength="${key==='title'?72:key==='body'?165:35}" value="${esc(v)}">`;
 if(typeof t[0]==='string')return `<select class="field" ${attrs}>${opts(t,v)}</select>`;
 return `<div class="row"><input ${attrs} type="range" min="${t[0]}" max="${t[1]}" step="${key==='weight'?100:1}" value="${v}" class="full"><output>${v}</output></div>`;
}
function fieldValue(e){
 let k=e.dataset.prop,t=specs[k][2],v=e.value;
 if(t==='asset')return v==='ref'?project.reference.src:+v;
 if(t==='bool')return v==='Visible';
 if(typeof t[0]==='number')return +v;
 return v.trim()
}
function lockBanner(){
 const locked=project.locked.includes(selected);
 return `<div class="between"><h2>${selected}</h2><button class="${locked?'pill':'chip'}" data-do="lock">${icon(locked?'lock':'unlock',15)}${locked?'Locked':'Lock'}</button></div>`
}
function panel(){
 const a=$('.inspector'),p=current(),locked=project.locked.includes(selected),ref=project.reference;
 if(pending){
 a.innerHTML=`<section class="section"><div class="between"><h2>Review changes</h2>${ib('x','discard','Discard preview')}</div>
 <p class="note">${esc(pending.label)}</p>
 <div class="stack">${Object.entries(pending.patch).map(([key,v])=>`<div class="planitem ${pending.off.has(key)?'off':''}"><label class="row"><input type="checkbox" data-accept="${key}" ${pending.off.has(key)?'':'checked'}><b>${specs[key][1]}</b></label>
 <small>Was ${esc(display(p[key],key))}</small>${field(key,v,true)}</div>`).join('')}</div>
 <div class="row"><button class="btn" data-do="discard">Discard</button><button class="primary full" data-do="apply" id="apply">${icon('check',17)} Apply selected</button></div></section>`;updateReview();return
 }
 if(mode==='History'){
 a.innerHTML=`<section class="section"><div class="between"><h2>Version history</h2>${ib('x','mode:Agent','Close history')}</div>
 ${project.steps.map((d,i)=>`<div class="planitem"><div class="between"><b>Version ${i+1}</b>${project.at===i?'<small>Current</small>':`<button class="chip" data-do="restore:${i}">Compare</button>`}</div>
 <span class="note">${esc(d.label)}</span><span class="thumb">${draw(d.page,{crop:true})}</span></div>`).reverse().join('')}</section>`;return
 }
 let suggestions={Icon:['Make the icon bolder','Enlarge the icon','Make the icon lavender'],Nav:['Simplify navigation','Show links','Hide navigation'],Drawing:['Enlarge the drawing','Move the drawing left','Hide drawing'],
  Page:[p.align==='Center'?'Align left':'Center the headline',p.layout==='Split'?'Use a full-bleed layout':'Use a split layout',p.showText?'Simplify the design':'Use a serif font'],
  Title:[p.size>160?'Shrink the headline':'Make the headline larger',p.font==='Serif'?'Use a sans font':'Use a serif font',p.weight>=700?'Use a thin font':'Make the title bolder'],
  Text:['Hide the description','Change the text to lavender','Show the description'],
  Button:['Make the button larger','Use a lavender button','Give the button square corners'],
  Brand:['Make the logo white','Hide the brand name','Show the brand name'],
  Image:[p.shade>50?'Brighten the image':'Darken the image','Make the image black and white',p.zoom>115?'Zoom the image to 100%':'Zoom the image to 125%']
 }[selected];
 a.innerHTML=`<div class="section"><div class="segment">${['Agent','Adjust','Style'].map(m=>`<button class="${mode===m?'on':''}" data-do="mode:${m}">${icon(m==='Agent'?'spark':m==='Style'?'paint':'sliders',15)}${m}</button>`).join('')}</div>
 ${mode!=='Style'?lockBanner()+markTools(locked):''}
 ${mode==='Agent'?`<div class="composer mini"><textarea id="ask" aria-label="Revision request" maxlength="1000" placeholder="${locked?'This layer is locked':'What should change?'}" ${locked?'disabled':''}></textarea>
 <div class="between">${ib('plus','attach','Add a reference image')}<button class="primary" data-do="ask" ${locked?'disabled':''}>${icon('spark',16)}Preview</button></div></div>
 ${project.locked.length?`<div class="row small">${icon('lock',15)}${project.locked.join(', ')}</div>`:''}
 ${!locked?`<div class="stack">${suggestions.map((s,i)=>`<button class="suggest" data-do="suggest">${icon(['type','split','spark'][i],16)}${s}</button>`).join('')}</div>`:''}
 <button class="quiet" data-do="help">${icon('help',16)}How Forma works</button>`:
 mode==='Adjust'?locked?`<p class="note">Unlock this layer to edit it.</p>`:`<div class="stack">${adjustFields(p)}</div>${selected==='Image'?`<button class="btn" data-do="attach">${icon('image')} Add image</button>`:''}
 <button class="primary" data-do="manual">Review changes</button>`:
 `${project.demoInk?demoStylePanel():''}<button data-do="collection" class="btn">${icon('layers',16)}Personal style${book.length?' · '+book.length:''}</button>${book.length?`${colorRow(mixStyle())}<p class="note">${mixStyle().style}</p><button class="primary" data-do="profileOn">Preview personal style</button>`:''}<h2>Reference style</h2>${ref?styleInfo(ref):''}<button class="btn" data-do="attach">${icon('plus',18)}${ref?'Replace image':'Add reference'}</button>${ref?`<button class="primary" data-do="useStyle">Preview palette</button><button class="btn" data-do="useImage">Use as artwork</button><button class="quiet" data-do="copyStyle">${icon('copy',16)}Copy style prompt</button>`:''}`}</div>`
}
function stylePrompt(r){return (r.prompt||'').replace('[format]',(project?current().format:format).toLowerCase())}
function styleInfo(r){return `<img src="${r.src}" class="ref" alt="Your reference"><h3>${esc(r.name)}</h3><div class="swatches">${r.palette.map(c=>`<button aria-label="Copy ${c}" title="${c}" data-do="swatch:${c}" style="background:${c}"></button>`).join('')}</div><p class="note">${esc(r.desc)}<br>${r.ratio}∶1 contrast · ${r.densityPc}% low detail</p><details class="promptDetails"><summary>Style prompt</summary><textarea class="field" id="styleText" rows="7" aria-label="Style prompt">${esc(stylePrompt(r))}</textarea></details>`}
function updateReview(){
 let b=$('#apply');if(!b)return;
 let count=Object.keys(validPatch(merged(),current(),project.locked)).length;
 b.disabled=!count;b.innerHTML=icon('check',17)+' Apply '+count+(count===1?' change':' changes');
}
async function ask(q){
 if(busy)return;q=q.trim();if(!q){$('#ask')?.focus();return}
 let btn=$('[data-do="ask"]');if(btn){btn.disabled=true;btn.textContent='Reviewing…'}
 busy=true;let id=++rerun,page=current(),raw=localChanges(q,page,selected),ans;
 try{ans=await infer(q,page,selected,project.locked,raw)}catch(error){if(id===rerun){busy=false;if(btn){btn.disabled=false;btn.innerHTML=icon('spark',16)+' Preview'}say(error.message)}return}
 if(rerun!==id)return;busy=false;if(btn){btn.disabled=false;btn.innerHTML=icon('spark',16)+' Preview'}
 if(project&&page===current())preview(ans,q)
}
function download(blob,ext){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
 a.download=(project.name.replace(/[\\/:*?"<>|]/g,'-')||'Forma')+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function exportPage(ext){
 let p=before?current():merged(),svg=draw(p),blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
 if(ext==='svg')download(blob,ext);
 if(ext==='html'){
 svg=draw(p,{links:true});
 let doc=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(project.name)}</title><style>*{margin:0}body{background:${p.bg};display:grid;min-height:100dvh;place-items:center}svg{display:block;width:100%;height:auto;max-height:100dvh}</style></head><body>${svg}</body></html>`;
 download(new Blob([doc],{type:'text/html'}),'html')
 }
 if(ext==='png'){
 let url=URL.createObjectURL(blob);
 try{
 const img=new Image();img.src=url;await img.decode();
 const c=document.createElement('canvas');let [w,h]=dimensions(p.format);c.width=w*2;c.height=h*2;
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const png=await new Promise(resolve=>c.toBlob(resolve));if(!png)throw Error('PNG failed');download(png,'png')
 }finally{URL.revokeObjectURL(url)}
 }modal.close()
}
function controls(){return Object.fromEntries($$('[data-prop]').map(e=>[e.dataset.prop,fieldValue(e)]))}
async function copy(text){try{await navigator.clipboard.writeText(text);say('Copied')}catch{openModal('Copy',`<textarea class="field" rows="5" readonly>${esc(text)}</textarea>`);modal.querySelector('textarea').select()}}
function applyStyle(){
 let r=project.reference,cs=r.palette,base=cs[0],best=cs.slice().sort((a,b)=>Math.abs(light(b)-light(base))-Math.abs(light(a)-light(base)))[0];
 const high=(Math.max(light(best),light(base))+.05)/(Math.min(light(best),light(base))+.05);
 const fg=high>=4.5?best:contrast(base),hue=cs.filter(c=>c!==base&&c!==fg).sort((a,b)=>{const sat=x=>Math.max(...rgb(x))-Math.min(...rgb(x));return sat(b)-sat(a)})[0]||fg;
 preview({bg:base,color:fg,sub:fg,ink:fg,hue,layout:current().format==='Mobile'?'Stack':'Split'},'Apply reference palette')
}
async function loadImage(file){
 if(!file)return;
 if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>18*1024*1024){say('Choose a PNG, JPG, AVIF or WebP under 18 MB.');return}
 let old=project,url=URL.createObjectURL(file);
 try{
 const img=new Image();img.src=url;await img.decode();
 if(old!==project)return;
 const c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 const ref={src:c.toDataURL(file.type==='image/png'&&file.size<2500000?'image/png':'image/jpeg',.94),...palette(img)};
 if(project){project.reference=ref;save();mode='Style';panel();canvas()}else{reference=ref;$('#attachment').innerHTML=attachment(ref);if(analyzing){analyzing=false;action('refInfo')}}
 }catch{say('Could not read this image. Try a JPG or PNG.')}finally{URL.revokeObjectURL(url)}
}
const ideas=[['Website','A minimal portfolio for an architecture studio called North'],['Mobile','A calm meditation app with a soft purple palette'],['Poster','An editorial fashion poster for “ÉDIT” in black and white']];
async function action(key,el){
 const [a,v]=key.split(':');let i=Number(v);if(a==='connection'||a==='settings'){showConnection();return}if(a==='toggleCloud'){switchCloud();return}if(a==='demoRefs'){saveDemoStyle();return}if(studioAction(a,v,i))return;
 if(a==='close'){modal.close();return}
 if(a==='home'){if(project&&pending){openModal('Leave this preview?',`<p>Your applied changes are saved. This preview will be discarded.</p><div class="right"><button class="btn" data-do="close">Stay</button><button class="primary" data-do="leave">Leave</button></div>`);return}if(!project)draft=$('#brief').value;shelf=files.length?'Recent':'Templates';home()}
 if(a==='leave'){modal.close();shelf='Recent';home()}
 if(a==='projects'||a==='recent'||a==='templates'){shelf=a==='templates'?'Templates':'Recent';renderShelf();if(a==='projects')$('#shelf').scrollIntoView({behavior:'smooth'})}
 if(a==='grid'||a==='list'){listing=a==='list';renderShelf()}
 if(a==='idea'){[format,draft]=ideas[i];$('#format').value=format;$('#fmticon').innerHTML=icon(format);$('#brief').value=draft;$('#brief').focus()}
 if(a==='help')openModal('How Forma works',`<div class="stack"><p>Start from a brief or a template. Add an image to use your own artwork.</p><p><b>Agent</b> understands short English and Chinese edits. Try “Make the title bigger, keep the photo” or “标题放大，按钮改成紫色”.</p><p><b>Adjust</b> gives you direct control. Lock a layer to protect its settings, then select the changes you want to apply.</p><p><b>Style</b> samples an image’s colors. You can copy a swatch or apply the palette.</p><p>Each design is one screen. Your projects and version history stay in this browser.</p><button class="primary" data-do="close">Got it</button></div>`)
 if(a==='refInfo')openModal('Image palette',`<div class="stack">${styleInfo(reference)}<button class="btn" data-do="copyHome">${icon('copy',16)}Copy style prompt</button><button class="primary" data-do="useAsRef">Use this style</button></div>`);
 if(a==='swatch'){await copy(v);return}
 if(a==='create'){await create();return}
 if(a==='clearRef'){reference=null;$('#attachment').innerHTML='';$('#brief').placeholder='Describe your idea or drop an image…'}
 if(a==='copyHome')await copy($('#styleText').value);
 if(a==='useAsRef'){reference.useStyle=true;reference.prompt=$('#styleText').value;$('#attachment').innerHTML=attachment(reference);modal.close();$('#brief').placeholder='What should we make in this style?';$('#brief').focus();say('Style selected. Add a brief or create a draft.')}
 if(a==='analyze'&&reference){await action('refInfo');return}
 if(a==='attach'||a==='analyze'){analyzing=a==='analyze';$('#file').value='';$('#file').click()}
 if(a==='start'){rememberInk();let p=useProfile({...templates[i]});if(reference)p.asset=reference.src;let style=reference?.useStyle;start(p,'',reference);if(style)applyStyle()}
 if(a==='open'){project=files[i];selected='Page';pending=null;mode='Agent';plain=before=false;editor();window.scrollTo(0,0)}
 if(a==='options'){openModal(files[i].name,`<div class="stack"><button class="btn" data-do="duplicate:${i}">Duplicate</button><button class="btn" data-do="remove:${i}">Delete…</button></div>`)}
 if(a==='duplicate'){const f=files[i];modal.close();start({...f.steps[f.at].page,name:f.name+' copy'},f.brief,f.reference)}
 if(a==='remove'){openModal('Delete this project?',`<p>${esc(files[i].name)} and its saved versions will be removed from this browser.</p><div class="right"><button class="btn" data-do="close">Cancel</button><button class="primary" data-do="delete:${i}">Delete</button></div>`)}
 if(a==='delete'){let f=files[i];if(db)db.transaction('projects','readwrite').objectStore('projects').delete(f.id);files.splice(i,1);modal.close();renderShelf()}
 if(!project)return;
 if(a==='rename'){openModal('Rename project',`<input aria-label="Project name" class="field" id="newName" maxlength="52" value="${esc(project.name)}"><div class="right"><button class="primary" data-do="saveName">Rename</button></div>`);$('#newName').select()}
 if(a==='saveName'){project.name=$('#newName').value.trim()||project.name;modal.close();save();editor()}
 if(a==='plain'){plain=!plain;editor()}
 if(a==='mode'||a==='history'){canvas();mode=a==='mode'?v:'History';panel();$('.inspector').scrollTop=0}
 if(a==='select'&&!pending){selected=v;plain=false;if(mode!=='Adjust')mode='Agent';editor()}
 if(a==='lock'){project.locked=project.locked.includes(selected)?project.locked.filter(l=>l!==selected):[...project.locked,selected];save();editor()}
 if(a==='suggest'){await ask(el.textContent.trim())}
 if(a==='ask'){await ask($('#ask').value)}
 if(a==='manual'){const bad=$$('input[type=url]').find(t=>!validLink(t.value.trim()));if(bad){bad.focus();say('Use a full https:// address or leave the link blank.');return}preview(controls(),'Adjust '+selected.toLowerCase())}
 if(a==='before'||a==='after'){before=a==='before';editor()}
 if(a==='discard'){pending=null;before=false;editor()}
 if(a==='apply'){const bad=$$('input[type=url]').find(t=>!validLink(t.value.trim()));if(bad){bad.focus();say('Enter a valid link.');return}commit(merged(),pending.label)}
 if(a==='undo'||a==='redo'){project.at=clamp(project.at+(a==='undo'?-1:1),0,project.steps.length-1);save();editor()}
 if(a==='restore'){preview(project.steps[i].page,'Restore from version '+(i+1))}
 if(a==='useImage'){preview({asset:project.reference.src,showImage:true},'Replace artwork')}
 if(a==='useStyle')applyStyle();
 if(a==='copyStyle'){
 await copy($('#styleText').value)
 }
 if(a==='export'&&mode==='Adjust'&&!pending&&Object.keys(validPatch(controls(),current(),project.locked)).length){preview(controls(),'Adjust '+selected.toLowerCase());say('Review the edits before exporting.');return}
 if(a==='export'){
 let p=before?current():merged();openModal('Export design',`<div class="stack"><p>${esc(project.name)} · ${dimensions(p.format).join(' × ')}${pending?before?' · Before':' · Preview':''}</p>
 <button class="primary" data-do="download:png">PNG @2x</button><button class="btn" data-do="download:svg">Editable SVG</button><button class="btn" data-do="download:html">HTML page</button>${p.showIcon?`<button class="btn" data-do="iconExport">Icon only · SVG</button>`:''}</div>`)
 }
 if(a==='download')await exportPage(v)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do],[data-layer]');if(!b||b.disabled)return;
 action(b.dataset.do||'select:'+b.dataset.layer,b).catch(err=>{console.warn(err);busy=false;modal.close();say('Could not finish that action. Please retry.')})
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='newName'){e.preventDefault();action('saveName');return}
 if(e.key==='Enter'&&e.target.closest('[data-layer]')){e.preventDefault();action('select:'+e.target.closest('[data-layer]').dataset.layer);return}
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&['ask','brief'].includes(e.target.id)){e.preventDefault();action(e.target.id==='ask'?'ask':'create');return}
 if(modal.open)return;
 if(project&&!pending&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();action(e.shiftKey?'redo':'undo')}
 if(e.key==='Escape'&&pending)action('discard')
});
document.addEventListener('input',e=>{
 let t=e.target;if(t.id==='brief')draft=t.value;
 if(t.dataset.prop){
  if(t.type==='range')t.nextElementSibling.textContent=t.value;
  if(t.type==='color')t.nextElementSibling.textContent=t.value.toUpperCase();
  if(pending){let k=t.dataset.prop;if(t.type==='url'&&!validLink(t.value.trim())){t.setCustomValidity('Use a full URL');return}t.setCustomValidity('');pending.patch[k]=fieldValue(t)||((t.type==='text')?current()[k]:fieldValue(t));canvas();updateReview()}
  else if(project){let p={...current(),...validPatch(controls(),current(),project.locked)};$('#canvas').innerHTML=draw(p,{select:true,layer:selected,locked:project.locked})}
 }
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='smart')try{localStorage.setItem('forma-smart',t.checked?'on':'off')}catch{}
 if(t.id==='format'){format=t.value;$('#fmticon').innerHTML=icon(format)}
 if(t.id==='canvasFormat'){preview({format:t.value},'Resize for '+t.value)}
 if(t.id==='file')loadImage(t.files[0]);
 if(t.dataset.accept){
  t.checked?pending.off.delete(t.dataset.accept):pending.off.add(t.dataset.accept);t.closest('.planitem').classList.toggle('off',!t.checked);canvas();updateReview()
 }
});
document.addEventListener('dragover',e=>{e.preventDefault();if(!tourState)document.body.classList.add('dragging')});
document.addEventListener('dragleave',()=>document.body.classList.remove('dragging'));
document.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('dragging');if(!pending&&!modal.open&&!tourState)project?loadImage(e.dataTransfer.files[0]):takeArt(Array.from(e.dataTransfer.files))});
document.addEventListener('paste',e=>{let f=e.clipboardData.files[0];if(f&&f.type.startsWith('image/')&&!pending&&!modal.open&&!tourState){e.preventDefault();project?loadImage(f):takeArt([f])}});
listenDemo();listenStudio();home();probe();connectCloud();initDB().then(()=>{if(!project){renderShelf();refreshStyle();if(!touchPen)$("#padHost").innerHTML=sheetView(sheet)}});


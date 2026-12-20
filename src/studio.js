// Local sketchbook and vector icon generation.
Object.assign(paths,{erase:'m3 13 10-10 8 8-9 9H9zm4-4 8 8M12 20h9',stroke:'M3 18c6 0 3-12 9-12s2 12 9 12',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',move:'M3 12h18M12 3v18M7 8l-4 4 4 4m10-8 4 4-4 4m-9-9 4-4 4 4m-8 10 4 4 4-4',brush:'m9 12 9-9a2 2 0 1 1 3 3l-9 9M3 21c6 0 9-1 9-5a4 4 0 0 0-8 0q0 3-2 4z',layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'});
const lilac='#c3a6ff',fgWhite='#f8f7fb',validColor=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
const ptsOf=a=>a.flatMap(s=>s.pts), round=n=>Math.round(n*10)/10;
function bounds(lines){
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const s of lines)for(const [x,y] of s.pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 return {x:x0,y:y0,w:x1-x0,h:y1-y0}
}
function fitInk(lines,w=200,h=w,margin=22){
 const b=bounds(lines),s=Math.min((w-margin*2)/Math.max(b.w,1),(h-margin*2)/Math.max(b.h,1));
 return lines.map(line=>({...line,width:round(clamp(line.width*s,2,w*.11)),pts:line.pts.map(([x,y])=>[round(w/2+(x-b.x-b.w/2)*s),round(h/2+(y-b.y-b.h/2)*s)])}))
}
function inkPath(pts,hard=false){
 if(!pts.length)return '';
 let d='M'+pts[0].join(' ');if(pts.length===1)return d+'l.1 0';
 if(hard)return d+pts.slice(1).map(a=>'L'+a.join(' ')).join('');
 for(let i=1;i<pts.length-1;i++){let [x,y]=pts[i],b=pts[i+1];d+='Q'+x+' '+y+' '+round((x+b[0])/2)+' '+round((y+b[1])/2)}
 return d+'L'+pts.at(-1).join(' ')
}
const inkSVG=(lines,mono='',weight=1)=>lines.map(s=>`<path d="${inkPath(s.pts,s.hard)}" stroke="${mono||s.color}" stroke-width="${round(s.width*weight)}" fill="none" stroke-linecap="${s.hard?'square':'round'}" stroke-linejoin="${s.hard?'bevel':'round'}"/>`).join('');
const thumbInk=(lines,fill='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${inkSVG(fitInk(lines),fill)}</svg>`;
function safeInk(v){
 return Array.isArray(v)&&v.length<=600&&v.every(s=>s&&validColor(s.color)&&Number.isFinite(s.width)&&s.width>0&&s.width<=120&&Array.isArray(s.pts)&&s.pts.length&&s.pts.length<=16000&&s.pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<5000)))
}
function flower(){
 let pts=[];for(let i=0;i<=136;i++){let a=Math.PI*2*i/136,r=56+25*Math.cos(a*6+.4);pts.push([round(100+r*Math.cos(a)),round(100+r*Math.sin(a))])}
 return [{width:12,color:lilac,pts},{width:18,color:lilac,pts:[[100,100]]}]
}
const blankPad=()=>({lines:[],undo:[],redo:[],color:lilac,width:7,eraser:false});
let book=[],sheet=blankPad(),workspaceReady=false,styleFocus=null,inkLab=null,touchPen=null,uploading=false;
let screenTool='home',styleTimer,profileRevision=0;
const clone=x=>JSON.parse(JSON.stringify(x));
const padNow=()=>inkLab?inkLab.drafts[inkLab.index]:sheet;
function putStudio(immediate=true){
 clearTimeout(styleTimer);
 if(!workspaceReady||!db){if(immediate&&workspaceReady&&!db)say('Session only. Save a style backup before closing.');return}
 const write=()=>{try{
 let tx=db.transaction('studio','readwrite');
 tx.objectStore('studio').put({book,styleFocus,lines:sheet.lines,color:sheet.color,width:sheet.width},'myStyle');
 tx.onabort=()=>say('Storage full. Save a style backup before closing.')
 }catch{say('Style saved for this session only.')}};
 if(immediate)write();else styleTimer=setTimeout(write,250)
}
function setStyleData(s){
 if(s){book=s.book||[];styleFocus=s.styleFocus||null;sheet.lines=s.lines||[];sheet.width=s.width||7;sheet.color=s.color||lilac}
 workspaceReady=true;
}
function profileItem(lines){
 const b=bounds(lines),freq={};let angle=0,turns=0,length=0,sum=0;
 for(let l of lines){
  let last,dist=1;
  for(let i=1;i<l.pts.length;i++){
   let dx=l.pts[i][0]-l.pts[i-1][0],dy=l.pts[i][1]-l.pts[i-1][1],d=Math.hypot(dx,dy);
   if(d<1)continue;dist+=d;
   let a=Math.atan2(dy,dx);
   if(last!==undefined){angle+=Math.min(1,Math.abs(Math.atan2(Math.sin(a-last),Math.cos(a-last))));turns++}last=a
  }
  freq[l.color]=(freq[l.color]||0)+dist*l.width;sum+=l.width*dist;length+=dist
 }
 const palette=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]);
 return {id:uid(),kind:'ink',palette,lines:clone(lines),curve:turns?clamp(1-(angle/turns)*1.7,.15,.98):.6,
 weight:clamp(sum/Math.max(1,length),2,28),air:clamp(1-sum/(Math.max(b.w,25)*Math.max(b.h,25)),0,1),quiet:'center'}
}
function artItem(src,img){
 const a=palette(img);
 return {id:uid(),kind:'image',src,...a,curve:a.densityPc/140+.16,weight:clamp((100-a.densityPc)/5,3,17),air:a.densityPc/100}
}
function mixStyle(items=book){
 if(!items.length)return null;
 const clusters=[],average=k=>items.reduce((s,t)=>s+t[k],0)/items.length;
 const dist=(a,b)=>Math.hypot(...rgb(a).map((c,i)=>c-rgb(b)[i]));
 for(let a of items)for(let [i,c] of a.palette.slice(0,5).entries()){
  let f=clusters.find(o=>dist(o.color,c)<48),w=1/(1+i*.72);
  if(f)f.score+=w;else clusters.push({color:c,score:w})
 }
 const cs=clusters.sort((a,b)=>b.score-a.score).slice(0,6).map(o=>o.color);
 const sat=c=>Math.max(...rgb(c))-Math.min(...rgb(c));
 let accent=cs.find(c=>sat(c)>26)||cs[0],base=items.some(a=>a.kind==='image')?items.filter(a=>a.kind==='image').map(a=>a.palette[0]).sort((a,b)=>light(a)-light(b))[Math.floor(items.filter(a=>a.kind==='image').length/2)]:'#111115';
 if(!items.some(a=>a.kind==='image')&&light(accent)<.22)base='#f5f3f1';
 const ratio=(a,b)=>(Math.max(light(a),light(b))+.05)/(Math.min(light(a),light(b))+.05);
 if(ratio(accent,base)<2.4)accent=cs.find(c=>ratio(c,base)>=2.4)||contrast(base);
 const ink=cs.find(c=>ratio(c,base)>=5)||contrast(base);
 let curve=average('curve'),weight=average('weight'),air=average('air');
 const style=[curve>=.56?'Rounded':'Angular',weight>=10?'bold lines':'fine lines',air>=.54?'open spacing':'compact spacing'].join(' · ');
 let quiet=items.map(a=>a.quiet).sort((a,b)=>items.filter(v=>v.quiet===b).length-items.filter(v=>v.quiet===a).length)[0];
 return {palette:cs,base,ink,accent,weight:round(weight),air:round(air),curve:round(curve),quiet,style,count:items.length,
 prompt:'Use a '+base+' background, '+ink+' for type and '+accent+' for accents. '+style+'. '+(quiet==='center'?'Center the focal point.':'Leave more room on the '+quiet+'.')+' Keep the hierarchy simple.'}
}
function activeStyle(){return mixStyle(sheet.lines.length?[profileItem(sheet.lines),...book]:book)}
function rememberInk(){
 if(!sheet.lines.length)return false;
 book.unshift(profileItem(sheet.lines));sheet=blankPad();styleFocus=null;putStudio();return true
}
function useProfile(p,q='',s=mixStyle(),source=book.find(x=>x.id===styleFocus)){
 if(!s)return p;

 const shape=flower();
 shape[0].pts=shape[0].pts.map((pair,j)=>{const a=Math.PI*2*j/136,r=57+(17+s.air*13)*Math.cos(a*(s.weight>9?5:6)+.4);return [round(100+r*Math.cos(a)),round(100+r*Math.sin(a))]});
 if(s.curve<.45){shape[0].hard=true;shape[0].pts=polyCut(shape[0].pts,8)}
 if(s.air>.65)shape.pop();
 let changes={layout:p.format==='Mobile'?'Stack':'Split',bg:s.base,ink:s.ink,color:s.ink,sub:s.ink,hue:s.accent,
  navColor:s.ink,iconColor:s.accent,mark:shape,markWeight:clamp(Math.round(s.weight*10+36),65,175),corner:Math.round(50*s.curve**2),weight:s.weight>=10?650:450,
  align:s.quiet==='right'?'Right':s.quiet==='center'&&p.format!=='Website'?'Center':'Left',size:Math.round(clamp(p.size*(s.air>.6?.92:1.07),65,173)),
  font:s.curve<.43?'Mono':s.weight<5?'Serif':'Sans',shade:0,
  ...(source?.kind==='image'?{asset:source.src}:{}),
  ...(source?.kind==='ink'?{drawing:clone(source.lines),showDrawing:true,showImage:false}:{})};

 if(p.format==='Mobile'||p.format==='Poster')changes.navMode='Menu';
 return {...p,...changes,...edits(q,{...p,...changes},'Page',true)}
}
function profilePatch(p,q){
 const s=mixStyle();if(!s)return {};
 const next=useProfile(p,'',s);
 const keys=['bg','color','ink','sub','navColor','iconColor','hue','markWeight','corner','weight','align','font','layout'];
 return Object.fromEntries(keys.filter(k=>k!== 'layout'||p.layout==='Cover').map(k=>[k,next[k]]))
}
function deskTools(p,lab=false){
 return `<div class="drawtools row">${ib('brush','pen','Pen',!p.eraser)}${ib('erase','rub','Stroke eraser',p.eraser)}<i class="vr"></i>
 ${[lilac,fgWhite].map(c=>`<button aria-label="Draw in ${c}" data-do="paint:${c}" class="paint ${p.color===c?'chosen':''}" style="background:${c}"></button>`).join('')}
 <label class="colourpick" title="Custom ink"><input type="color" data-tools="ink" aria-label="Custom ink" value="${p.color}">${icon('plus',15)}</label>
 <i class="vr"></i><input type="range" aria-label="Stroke width" min="2" max="28" data-tools="width" value="${p.width}"><output>${p.width}</output>
 </div>`
}
function sheetView(p,lab=false){
 return `<div class="sketcharea ${lab?'squared':''}">
 <div class="between sketchbar"><div id="pens">${deskTools(p,lab)}</div>
 <div class="row sketchacts">${ib('undo','undoInk','Undo stroke',false,!p.undo.length)}${ib('redo','redoInk','Redo stroke',false,!p.redo.length)}<i class="vr"></i>${ib('trash','clearInk','Clear sketch',false,!p.lines.length)}</div></div>
 <div class="sheetwrap">
 <svg class="paper" id="paper" role="application" aria-label="Freehand drawing canvas" viewBox="0 0 ${lab?'420 420':'900 460'}" preserveAspectRatio="xMidYMid meet">
 <g class="traces">${inkSVG(p.lines)}</g></svg>
 <div id="hint" ${p.lines.length?'hidden':''}>${lab?`${icon('pen',28)}<span>Draw a direction</span>`:`<img src="${art[0]}" alt="" draggable="false"><h1>Sketch your <em>style.</em></h1><span>Draw here or drop your artwork</span>`}</div>
 </div>
 ${lab?'':`<div class="between sheetFoot"><button class="quiet" data-do="upload">${icon('image',18)}Upload artwork</button><button data-do="saveInk" class="btn" ${p.lines.length?'':'disabled'}>${icon('plus',17)}Add to style</button></div>`}
 </div>`
}
function miniature(item){return item.kind==='ink'?thumbInk(item.lines):`<img src="${item.src}" alt="Uploaded artwork">`}
function colorRow(s){return `<div class="styleColors">${s.palette.map(c=>`<button style="background:${c}" data-do="swatch:${c}" aria-label="Copy ${c}" title="${c}"></button>`).join('')}</div>`}
function styleBadge(s){return `<button class="stylebadge" data-do="collection"><span class="stackdots">${(s?.palette||['#55555a','#818186','#bbbbc2']).slice(0,3).map(c=>`<i style="background:${c}"></i>`).join('')}</span>${s?'My style':'Personal style'}</button>`}
function styleCard(big=false){
 const s=activeStyle();return `<div class="between"><h2>Personal style</h2>${ib('sliders','collection','Manage personal style')}</div>
 ${s?`${colorRow(s)}<p class="stylemetric">${esc(s.style)}</p>`:`<div class="emptystyle"><span class="glyph">${icon('layers',30)}</span><p>Add sketches or past work to guide every design.</p></div>`}
 <div class="between"><span class="small">References${s?' · '+s.count:''}</span>${ib('plus','upload','Upload artwork')}</div>
 <div class="refgrid">
 ${sheet.lines.length?`<button class="refbox live" data-do="saveInk" title="Save current sketch">${thumbInk(sheet.lines)}</button>`:''}
 ${book.slice(0,big?book.length:5).map((a,i)=>`<button class="refbox ${a.id===styleFocus?'picked':''}" data-do="piece:${i}" title="View reference">${miniature(a)}</button>`).join('')}
 ${book.length>5&&!big?`<button class="refbox" data-do="collection">+${book.length-5}</button>`:`<button class="refbox dashed" data-do="upload" aria-label="Add previous work">${icon('plus')}</button>`}
 </div>
 ${s?`<div class="row uses"><span class="lilacMark">${icon('check',15)}</span>${styleFocus?'Style + artwork':'Auto-applied to new designs'}</div>`:''}`
}
function refreshStyle(){
 if($('#styleRail'))$('#styleRail').innerHTML=styleCard();
 if($('#myBadge'))$('#myBadge').innerHTML=styleBadge(activeStyle());
}
function studioHome(){
 screenTool='home';
 root.innerHTML=`<header class="bar deskHead"><div class="row">${brand()}${cloudBadge()}</div><nav class="row">
 <button data-do="playDemo" class="demoTrigger"><svg height="15" width="15" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 2Q3 1 4 1.5L14 7.4Q15 8 14 8.6L4 14.5Q3 15 3 14Z"/></svg>Play demo</button><button data-do="projects" aria-label="My projects">${icon('folder',18)}<span>My projects</span></button><span class="vr"></span><button data-do="help" aria-label="How Forma works">${icon('help',20)}</button><button class="avatar" data-do="settings" aria-label="Preferences">JY</button></nav></header>
 <section class="desk"><div id="padHost">${sheetView(sheet)}</div><aside id="styleRail">${styleCard()}</aside>
 <div class="promptDock"><div id="attachment">${attachment(reference)}</div>
 <div class="between"><textarea id="brief" rows="1" aria-label="Design brief" placeholder="What do you want to build?" maxlength="1000">${esc(draft)}</textarea>
 <div class="row dockacts"><span id="myBadge">${styleBadge(activeStyle())}</span>
 <label class="row fmt"><span id="fmticon">${icon(format,18)}</span><select aria-label="Design format" id="format">${opts(formats,format)}</select></label>
 <button class="primary" data-do="create">${icon('spark')}Create</button></div></div></div></section>
 <section class="shelf" id="shelf"></section>`;
 renderShelf();window.scrollTo(0,0)
}
function snap(p){p.undo.push(p.lines.slice());if(p.undo.length>45)p.undo.shift();p.redo=[]}
function freshPad(){
 const p=padNow(),host=inkLab?$('#labPad'):$('#padHost');
 if(host)host.innerHTML=sheetView(p,!!inkLab);
 if(inkLab){inkLab.variants=[];updateLab()}else{refreshStyle();putStudio()}
}
function strokeEnd(){
 if(!touchPen)return;
 const {p}=touchPen;touchPen=null;
 if(!$('#paper'))return;
 $('#hint').hidden=!!p.lines.length;$('#paper .traces').innerHTML=inkSVG(p.lines);
 for(let [k,flag] of [['undoInk',p.undo.length],['redoInk',p.redo.length],['clearInk',p.lines.length],['saveInk',p.lines.length]]){
 let b=$('[data-do="'+k+'"]');if(b)b.disabled=!flag
 }
 if(inkLab){inkLab.variants=[];updateLab()}else{refreshStyle();putStudio(false)}
}
function strokePoint(e){
 if(!touchPen||touchPen.pid!==e.pointerId)return;
 const {node,p,matrix,line}=touchPen,v=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);
 const w=inkLab?420:900,h=inkLab?420:460,x=round(clamp(v.x,0,w)),y=round(clamp(v.y,0,h));
 if(p.eraser){
 const prev=p.lines.length;
 p.lines=p.lines.filter(s=>!s.pts.some(([u,v],i)=>{const [a,b]=s.pts[i-1]||[u,v],dx=u-a,dy=v-b,k=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a-k*dx,y-b-k*dy)<s.width/2+11}));
 if(p.lines.length!==prev)node.innerHTML=inkSVG(p.lines);return
 }
 const last=line.pts.at(-1);if(last&&Math.hypot(last[0]-x,last[1]-y)<1.25||line.pts.length>=15000)return;
 line.pts.push([x,y]);touchPen.el.setAttribute('d',inkPath(line.pts))
}
function penDown(e){
 const surface=e.target.closest('#paper');if(!surface||touchPen||e.button!==0)return;
 const matrix=surface.getScreenCTM()?.inverse();if(!matrix)return;
 const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);if(v.x<0||v.y<0||v.x>(inkLab?420:900)||v.y>(inkLab?420:460))return;
 e.preventDefault();surface.setPointerCapture(e.pointerId);
 const p=padNow(),node=surface.querySelector('.traces');if(!p.eraser&&p.lines.length>=260){say('Save this sketch before adding more strokes.');return}
 snap(p);const line={color:p.color,width:p.width,pts:[]};
 touchPen={p,node,line,pid:e.pointerId,matrix};
 if(!p.eraser){p.lines.push(line);$('#hint').hidden=true;node.insertAdjacentHTML('beforeend',inkSVG([line]));touchPen.el=node.lastElementChild}
 strokePoint(e)
}

// Resample by arc length, then fit a small radial basis network to each hand-drawn stroke.
function samples(pts,n){
 if(pts.length===1)return pts;
 let arc=[0];for(let i=1;i<pts.length;i++)arc.push(arc.at(-1)+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 let j=1;return Array.from({length:n},(_,i)=>{
  const t=arc.at(-1)*i/(n-1);while(j<arc.length-1&&arc[j]<t)j++;
  const a=pts[j-1],b=pts[j],d=(t-arc[j-1])/(arc[j]-arc[j-1]||1);
  return [0,1].map(k=>a[k]+(b[k]-a[k])*d)
 })
}
function learnStroke(points,units=16,reg=.012){
 if(points.length<3)return points;
 let pts=samples(points,48),features=t=>{
 let h=Array.from({length:units},(_,j)=>Math.exp(-.78*(t*(units-1)-j)**2)),s=h.reduce((a,b)=>a+b,0);return h.map(v=>v/s)
 };
 let M=Array.from({length:units},(_,i)=>Array.from({length:units+2},(_,j)=>i===j?reg:0));
 pts.forEach((point,i)=>{
 let f=features(i/(pts.length-1)),row=[...f,point[0]-100,point[1]-100];
 for(let a=0;a<units;a++)for(let b=0;b<units+2;b++)M[a][b]+=row[b]*f[a]
 });
 for(let i=0;i<units;i++){
 let pivot=M[i][i];for(let b=i;b<units+2;b++)M[i][b]/=pivot;
 for(let a=0;a<units;a++){if(a===i)continue;let factor=M[a][i];for(let b=i;b<units+2;b++)M[a][b]-=factor*M[i][b]}
 }
 return Array.from({length:54},(_,i)=>i===0?pts[0]:i===53?pts.at(-1):[0,1].map(k=>100+features(i/53).reduce((s,w,j)=>s+w*M[j][units+k],0)))
}
function pairSamples(a,b){
 let x=samples(a,36),y=samples(b,36);
 if(x.length===1||y.length===1)return x;
 let score=Infinity,best=y,d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const loop=d(x[0],x.at(-1))<24&&d(y[0],y.at(-1))<24;
 for(let path of [y,[...y].reverse()])for(let i=0;i<(loop?36:1);i++){
  let q=path.slice(i).concat(path.slice(0,i)),err=x.reduce((s,p,j)=>s+d(p,q[j]),0);
  if(err<score){score=err;best=q}
 }
 let combined=x.map((p,i)=>p.map((v,k)=>.53*v+.47*best[i][k]));
 if(loop)combined[combined.length-1]=combined[0];return combined
}
function polyCut(p,tolerance){
 if(p.length<=2)return p;
 const [x,y]=p[0],[x1,y1]=p.at(-1),dx=x1-x,dy=y1-y;
 let d=tolerance,ix=0;
 for(let i=1;i<p.length-1;i++){
  let [u,v]=p[i],t=clamp(((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy||1),0,1),len=Math.hypot(u-x-dx*t,v-y-dy*t);
  if(len>d){d=len;ix=i}
 }
 return ix?polyCut(p.slice(0,ix+1),tolerance).slice(0,-1).concat(polyCut(p.slice(ix),tolerance)):[p[0],p.at(-1)]
}
function makeVariants(drafts,style,roundNo=0){
 const inks=drafts.filter(x=>x.lines.length).map(a=>fitInk(a.lines,200,200,28));if(!inks.length)return [];
 const w=clamp(style?.weight||8,4,15),c=style?.accent||lilac,cur=style?.curve??.65;
 const normalized=(lines,kind)=>lines.map((l,j)=>{
  const span=l.pts.length,units=Math.round(clamp(Math.sqrt(span)*2.6,8,24));
  let pts=l.pts;
  if(kind==='blend'&&inks.length>1){
   const other=inks[0]===lines?inks.at(-1):inks[0];if(other[j])pts=pairSamples(pts,other[j].pts)
  }
  const loop=pts.length>5&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<12;
  let p=learnStroke(pts,clamp(Math.round(units*(kind==='cut'?1:kind==='soft'?1.35:1.4)+roundNo%4),13,31),.003+cur*.011);
  if(p.length>2){
    const ref=samples(pts,p.length);
    p=p.map((a,i)=>{
     const f=ref[Math.max(0,i-2)],v=ref[i],t=ref[Math.min(i+2,p.length-1)];
     const sharp=Math.hypot(2*v[0]-t[0]-f[0],2*v[1]-t[1]-f[1]),r=clamp(.22+sharp*.036,.2,.89);
     return a.map((x,k)=>x*(1-r)+v[k]*r)
    });
    if(loop)p[p.length-1]=p[0];
  }
  if(kind==='cut'&&p.length>1)p=polyCut(p,clamp(9-(roundNo%4)*1.6,4,9));
  if(kind==='bold'&&p.length>1)p=p.map(([x,y])=>[x-(y-100)*(.09+roundNo%4*.055),y]);
  return {pts:p.map(([x,y])=>[round(x),round(y)]),color:c,width:round(clamp((w*.68+l.width*.32)*(kind==='bold'?1.85:kind==='cut'?.83:kind==='echo'?.55:1.09),2,23)),hard:kind==='cut'}
 });
 return ['soft','cut','bold',inks.length>1?'blend':'echo'].map((kind,i)=>{
  let n=(i+roundNo)%inks.length,lines=normalized(inks[n],kind);
  if(kind==='blend'&&inks.length===3){const third=inks.find(t=>t!==inks[n]&&t!==(inks[0]===inks[n]?inks.at(-1):inks[0]));if(third)lines=lines.map((l,k)=>third[k]?{...l,pts:pairSamples(l.pts,third[k].pts).map(v=>v.map(round))}:l)}
  if(kind==='echo')lines=lines.concat(lines.map(s=>({...s,width:round(s.width*.62),pts:s.pts.map(([x,y])=>[round(x*.83+29),round(y*.83+23)])})));
  return {lines:fitInk(lines,200,200,21),label:({soft:'Fluid',cut:'Geometric',bold:'Bold',blend:'Blend',echo:'Echo'})[kind],source:kind==='blend'?'Mix':String.fromCharCode(65+drafts.indexOf(drafts.filter(x=>x.lines.length)[n]))}
 })
}
function openLab(from='icon'){
 if(!project||pending)return;
 const layer=from==='icon'?'Icon':'Drawing';if(project.locked.includes(layer)){say('Unlock '+layer.toLowerCase()+' to edit it.');return}
 inkLab={index:0,drafts:[blankPad(),blankPad(),blankPad()],variants:[],chosen:0,round:0,from,layer};
 const saved=project.sketches?.[from];
 if(saved){saved.forEach((lines,i)=>{inkLab.drafts[i].lines=clone(lines)})}
 else if(from==='drawing'&&current().drawing?.length)inkLab.drafts[0].lines=fitInk(current().drawing,420,420,38);
 for(let d of inkLab.drafts)d.width=10;
 modal.classList.add('lab');
 openModal(from==='icon'?'Sketch an icon':'Sketch artwork',`<div class="labgrid"><section><div class="drafttabs" id="drafts"></div><div id="labPad">${sheetView(padNow(),true)}</div></section>
 <section id="results"></section></div>`);updateLab()
}
function updateLab(){
 if(!inkLab)return;let lab=inkLab,d=lab.drafts,first=lab.from==='icon',any=d.some(p=>p.lines.length);
 $('#drafts').innerHTML=d.map((p,i)=>`<button data-do="draft:${i}" class="${lab.index===i?'on':''}">${p.lines.length?thumbInk(p.lines):icon('plus',14)} Sketch ${String.fromCharCode(i+65)}</button>`).join('');
 $('#results').innerHTML=`<div class="between"><h3>Variations</h3><span class="small">${lab.variantSource||(cloud.enabled?'OpenAI':'Local demo')}</span></div>
 ${lab.variants.length?`<div class="resultsGrid">${lab.variants.map((t,i)=>`<button data-do="choose:${i}" class="${lab.chosen===i?'picked':''}"><div>${thumbInk(t.lines,lilac)}</div><span>${t.label}<small>${t.source}</small></span></button>`).join('')}</div>`:
 `<div class="labempty">${icon('stroke',40)}<p>Draw up to three ideas.<br>Compare four variations.</p><button class="btn" data-do="sampleDraft">Try an example</button></div>`}
 <div role="status" class="note" ${lab.cloudError?'':'hidden'}>${esc(lab.cloudError||'')}</div><div class="row"><button class="btn full" data-do="variants" ${any&&!lab.generating?'':'disabled'}>${icon('spark',17)}${lab.generating?'Generating…':lab.variants.length?'Regenerate':'Generate 4'}</button>
 <button class="primary full" data-do="chooseMark" ${any?'':'disabled'}>${lab.variants.length?'Use version':'Use sketch'}</button></div>
 <div class="row labActions"><button class="quiet" data-do="${lab.variants.length?'editVersion':'traceExisting'}">${icon('pen',16)}${lab.variants.length?'Refine version':'Edit current'}</button>
 <button class="quiet" data-do="keepDraft" ${padNow().lines.length?'':'disabled'}>${icon('plus',15)}Add to style</button></div>`
}
function useDraft(){
 const lab=inkLab,lines=lab.variants[lab.chosen]?.lines||(padNow().lines.length?padNow().lines:lab.drafts.find(p=>p.lines.length)?.lines);
 if(!lines?.length){say('Choose a sketch with strokes.');return}
 const isIcon=lab.from==='icon',patch=isIcon?{mark:fitInk(lines),showIcon:true}:{drawing:fitInk(lines,900,460,35),showDrawing:true};
 if(isIcon&&lab.variants.length){patch.markWeight=100;patch.iconInk='Solid'}
 if(isIcon&&!lab.variants.length&&lines.some(l=>l.color!==lilac))patch.iconInk='Original';
 closeStudioModal();selected=lab.layer;mode='Adjust';preview(patch,isIcon?'Replace icon':'Update sketch')
}
function rememberDrafts(){
 if(!project||!inkLab)return;
 project.sketches??={};
 project.sketches[inkLab.from]=inkLab.drafts.map(d=>clone(d.lines));
 save()
}
function closeStudioModal(){
 rememberDrafts();
 touchPen=null;inkLab=null;modal.classList.remove('lab','widebook');modal.close()
}
function showCollection(){
 modal.classList.add('widebook');
 const s=activeStyle();
 openModal('Personal style',`<div class="stack collection">
 ${s?`${colorRow(s)}<p>${s.style}</p>`:`<p>Draw on the canvas or upload your work to begin.</p>`}
 <div class="between"><span class="small">${book.length} saved references</span><button class="btn" data-do="upload">${icon('plus',15)}Upload work</button></div>
 <div class="refgrid">${book.map((a,i)=>`<button class="refbox ${a.id===styleFocus?'picked':''}" data-do="piece:${i}">${miniature(a)}</button>`).join('')}</div>
 ${s?`<div class="styleNote">${esc(s.prompt)}</div><div class="row"><button class="btn full" data-do="copyProfile">${icon('copy',16)}Style prompt</button>${project?'<button class="primary full" data-do="profileOn">Preview style</button>':'<button class="primary full" data-do="close">Done</button>'}</div>`:''}
 <div class="between"><button class="quiet" data-do="backup" ${book.length?'':'disabled'}>Save backup</button><button class="quiet" data-do="restoreStyle">Import backup</button></div></div>`)
}
function showPiece(i){
 const item=book[i];if(!item)return;
 modal.classList.add('widebook');openModal('Reference',`<div class="stack">
 <div class="largepiece">${miniature(item)}</div>${colorRow(item)}
 <p>${item.kind==='ink'?'Your sketch':esc(item.name+' · '+item.desc)}</p>
 <button class="primary" data-do="usePiece:${i}">${project?'Use as artwork':styleFocus===item.id?'Use style only':'Include as artwork'}</button>
 ${item.kind==='ink'?`<button class="btn" data-do="toIcon:${i}" ${project?.locked.includes('Icon')?'disabled':''}>${icon('stroke',16)}${project?'Use as icon':'Edit a copy'}</button>`:`<button class="btn" data-do="analyzeItem:${i}">Analyze style</button>`}
 <div class="between"><button class="quiet" data-do="collection">All work</button><button class="quiet" data-do="forget:${i}">Remove from style</button></div></div>`)
}
async function takeArt(files){
 if(uploading)return;uploading=true;
 let count=0,skipped=0;
 for(let file of files){
  if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>18*1024*1024){skipped++;continue}
  let url=URL.createObjectURL(file);
  try{
   let img=new Image();img.src=url;await img.decode();
   let canv=document.createElement('canvas'),scale=Math.min(1,1450/Math.max(img.width,img.height));
   canv.width=Math.max(1,Math.round(img.width*scale));canv.height=Math.max(1,Math.round(img.height*scale));
   let ctx=canv.getContext('2d');ctx.drawImage(img,0,0,canv.width,canv.height);
   let src=canv.toDataURL('image/webp',.91);
   book.unshift(artItem(src,img));count++
  }catch{skipped++}finally{URL.revokeObjectURL(url)}
 }
 uploading=false;putStudio();refreshStyle();
 if(modal.open&&!inkLab)showCollection();
 if(project&&!pending&&mode==='Style')panel();
 say(count?count+' added to personal style'+(skipped?' · '+skipped+' skipped':''):'Choose JPG, PNG, AVIF or WebP files under 18 MB.')
}
function markFile(){
 const p=before?current():merged();
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-15 -15 230 230">${inkSVG(p.mark,p.iconInk==='Solid'?p.iconColor:'',p.markWeight/100)}</svg>`;
 sendFile(new Blob([svg],{type:'image/svg+xml'}),'Forma-icon.svg');closeStudioModal()
}
function restoreBook(data){
 if(!Array.isArray(data?.items)||!data.items.length||data.items.length>400)throw Error();
 let next=data.items.map(a=>{
 if(a.kind==='ink'&&safeInk(a.lines)&&a.lines.length)return profileItem(a.lines);
 if(a.kind!=='image'||!/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(a.src)||!Array.isArray(a.palette)||!a.palette.length||!a.palette.every(validColor)||!['top','bottom','center','left','right'].includes(a.quiet)||![a.air,a.curve,a.weight].every(Number.isFinite))throw Error();
 return {id:uid(),kind:'image',palette:a.palette.slice(0,5),src:a.src,quiet:a.quiet,weight:clamp(a.weight,2,28),air:clamp(a.air,0,1),curve:clamp(a.curve,0,1),name:String(a.name),desc:String(a.desc),prompt:String(a.prompt),ratio:Number(a.ratio)||1,densityPc:Number(a.densityPc)||0}
 });
 book=next.concat(book);putStudio();refreshStyle();showCollection()
}
function sendFile(blob,name){
 let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

layers.splice(1,0,'Icon');layers.splice(3,0,'Nav');layers.push('Drawing');
const extraDefaults={buttonLink:'',link1:'',link2:'',link3:'',mark:flower(),iconColor:'#c8b0ff',markWeight:100,showIcon:true,navColor:'#ffffff',navMode:'Links',nav1:'Work',nav2:'About',nav3:'Contact',showNav:true,
 drawing:[],showDrawing:false,buttonText:'#ffffff',buttonAuto:true,fontBody:'Sans',fontBrand:'Sans',brandWeight:600,bodyWeight:400,buttonFont:'Sans',iconInk:'Solid',frame:'Fill'};
Object.assign(specs,{
 buttonLink:['Button','Button URL','url'],link1:['Nav','First link URL','url'],link2:['Nav','Second link URL','url'],link3:['Nav','Third link URL','url'],
 mark:['Icon','Sketch','ink'],iconColor:['Icon','Ink','color'],iconInk:['Icon','Colors',['Solid','Original']],markWeight:['Icon','Stroke weight',[30,240]],showIcon:['Icon','Icon visible','bool'],
 navColor:['Nav','Menu color','color'],navMode:['Nav','Navigation',['Menu','Links']],nav1:['Nav','First link','text'],nav2:['Nav','Second link','text'],nav3:['Nav','Third link','text'],showNav:['Nav','Menu visible','bool'],
 drawing:['Drawing','Linework','ink'],showDrawing:['Drawing','Drawing visible','bool'],
 fontBody:['Text','Typeface',fonts],fontBrand:['Brand','Typeface',fonts],brandWeight:['Brand','Weight',[300,800]],bodyWeight:['Text','Weight',[300,800]],
 buttonFont:['Button','Typeface',fonts],buttonAuto:['Button','Automatic contrast','bool'],buttonText:['Button','Label color','color'],frame:['Image','Image fit',['Fill','Fit']]
});
for(let l of layers.slice(1)){
 for(let [suffix,label,v,min,max] of [['X','Horizontal position',0,-98,98],['Y','Vertical position',0,-98,98],['Z','Scale',100,15,310],['R','Rotation',0,-180,180]]){
 extraDefaults[l+suffix]=v;specs[l+suffix]=[l,label,[min,max]]
 }
}
function expandPage(p){
 return {...extraDefaults,iconColor:p.ink,navColor:p.ink,navMode:p.format==='Website'&&p.layout!=='Split'?'Links':'Menu',...p}
}
for(let p of templates)Object.assign(p,expandPage(p));
function boxMatrix(p,layer,cx,cy,w,h){
 if(layer==='Page')return '';
 return `translate(${round((p[layer+'X']||0)*w/100)} ${round((p[layer+'Y']||0)*h/100)}) translate(${round(cx)} ${round(cy)}) rotate(${p[layer+'R']||0}) scale(${(p[layer+'Z']||100)/100}) translate(${round(-cx)} ${round(-cy)})`
}
function markTools(locked){
 if(locked)return '';
 let l=selected;
 if(l==='Icon'||l==='Drawing')return `<button data-do="${l==='Icon'?'sketchMark':'sketchArt'}" class="btn full labStart">${icon('brush')}${l==='Icon'?'Sketch icon variations':'Edit drawing'}</button>`;
 return ''
}
function adjustFields(p){
 const all=Object.entries(specs).filter(([k,[l,,t]])=>l===selected&&k!=='format'&&t!=='ink');
 const render=items=>items.slice().sort((a,b)=>(a[1][2]==='url')-(b[1][2]==='url')).map(([k,[,label]])=>`<div class="stack"><span class="label">${label}</span>${field(k,p[k])}</div>`).join('');
 const transform=all.filter(([k])=>k.startsWith(selected)&&k.length===selected.length+1);
 const form=render(all.filter(x=>!transform.includes(x)));
 return `${form}${transform.length?`<details class="promptDetails"><summary>Position & size</summary><div class="stack">${render(transform)}<button class="btn" data-do="resetBox">Reset position</button></div></details>`:''}`
}
function validLink(v){
 if(typeof v!=='string'||v.length>1500)return false;
 if(v==='')return true;
 try{const url=new URL(v);return ['https:','http:','mailto:','tel:'].includes(url.protocol)}catch{return false}
}
function localChanges(q,p,l){
 let raw=edits(q,p,l),s=mixStyle();
 if(/my style|personal style|我的风格|个人风格|风格库/i.test(q)&&s)raw={...profilePatch(p,q),...raw};
 if(/icon|图标/i.test(q))l='Icon';else if(/nav|menu|导航|菜单/i.test(q))l='Nav';
 if(['Icon','Nav','Drawing'].includes(l)){
  let col=getColor(q),big=/大|bigger|larger|enlarge/i.test(q),sm=/小|smaller|shrink/i.test(q);
  if(!/headline|title|标题/i.test(q)){delete raw.size;delete raw.weight}
  if(!/button|按钮/i.test(q)&&col){delete raw.hue;if(l==='Icon'){raw.iconColor=col;raw.iconInk='Solid'}else if(l==='Nav')raw.navColor=col;else raw.drawing=p.drawing.map(x=>({...x,color:col}))}
  if(big||sm)raw[l+'Z']=Math.round(p[l+'Z']*(sm?.8:1.25));
  if(/hide|remove|隐藏|删掉|去掉/i.test(q))raw['show'+l]=false;
  if(/show|bring back|恢复|显示/i.test(q))raw['show'+l]=true;
  if(l==='Nav'&&/simplify|simpler|简化|收起|menu icon/i.test(q))raw.navMode='Menu';
  if(l==='Nav'&&/links|展开/i.test(q))raw.navMode='Links';
  if(l==='Icon'){if(/thick|bold|加粗/i.test(q))raw.markWeight=p.markWeight+35;if(/thin|细/i.test(q))raw.markWeight=p.markWeight-25}
 }
 if(l!=='Page'){
  const dirs=[['X',-1,/move.*left|左移|往左/i],['X',1,/move.*right|右移|往右/i],['Y',-1,/move.*up|上移|往上/i],['Y',1,/move.*down|下移|往下/i]];
  for(const [k,n,r] of dirs)if(r.test(q))raw[l+k]=p[l+k]+n*5;
  let angle=q.match(/(?:rotate|旋转)\s*(-?\d+)/i);if(angle)raw[l+'R']=+angle[1]
 }
 return raw
}
function editData(){
 const p=current(),code=Object.fromEntries(Object.entries(specs).filter(([k,[l,,t]])=>t!=='asset'&&!project.locked.includes(l)).map(([k])=>[k,p[k]]));
 modal.classList.add('widebook');openModal('Design code',`<div class="stack"><p>Editable JSON · Unlocked layers</p><textarea class="field codearea" id="designJSON" rows="17" spellcheck="false" aria-label="Design JSON">${esc(JSON.stringify(code,null,2))}</textarea><small id="codeMsg"></small><div class="right"><button class="btn" data-do="copyCode">Copy</button><button class="primary" data-do="runCode">Preview changes</button></div></div>`)
}
function runData(){
 try{
  let patch=JSON.parse($('#designJSON').value);if(!patch||Array.isArray(patch)||typeof patch!=='object')throw Error('Expected a JSON object.');
  for(const [k,v] of Object.entries(patch)){
   if(!Object.hasOwn(specs,k)||k==='asset')throw Error('Unknown field “'+k+'”.');
   if(project.locked.includes(specs[k][0]))throw Error('Unlock '+specs[k][0]+' first.');
   if(JSON.stringify(v)===JSON.stringify(current()[k])){delete patch[k];continue}
   if(specs[k][2]==='ink'&&(!safeInk(v)||!v.length))throw Error('Check the coordinates for '+k+'.');
   if(!Object.hasOwn(validPatch({[k]:v},current()),k))throw Error('Invalid value for '+k+'.')
  }
  if(!Object.keys(patch).length)throw Error('No changes yet.');
  closeStudioModal();preview(patch,'Edit design code')
 }catch(e){if($('#codeMsg'))$('#codeMsg').textContent=e.message}
}
let dragLayer=null;
function dragDown(e){
 const node=e.target.closest('#canvas [data-layer]');if(!node||pending||plain||!project||e.button!==0)return;
 let l=node.dataset.layer;if(l==='Page'||project.locked.includes(l))return;
 let svg=node.ownerSVGElement,inv=svg.getScreenCTM().inverse(),point=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv);
 dragLayer={l,node,inv,point,id:e.pointerId,origin:node.getAttribute('transform')||'',start:[e.clientX,e.clientY]};
 node.setPointerCapture(e.pointerId)
}
function dragMove(e){
 let d=dragLayer;if(!d||e.pointerId!==d.id)return;
 if(!d.patch&&Math.hypot(e.clientX-d.start[0],e.clientY-d.start[1])<5)return;
 let pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(d.inv),[w,h]=dimensions(current().format),x=d.l+'X',y=d.l+'Y';
 let dx=pos.x-d.point.x,dy=pos.y-d.point.y;
 d.patch={[x]:clamp(round(current()[x]+dx*100/w),-98,98),[y]:clamp(round(current()[y]+dy*100/h),-98,98)};
 d.node.setAttribute('transform','translate('+dx+' '+dy+') '+d.origin)
}
function dragEnd(e){
 let d=dragLayer;if(!d||e.pointerId!==d.id)return;dragLayer=null;
 if(e.type==='pointercancel'){canvas();return}
 if(d.patch){selected=d.l;mode='Adjust';commit(d.patch,'Move '+selected.toLowerCase())}
}
function studioAction(a,v,i){
 const p=padNow();
 switch(a){
 case 'playDemo':launchDemo();return true;
 case 'help':openModal('Using Forma',`<div class="stack"><p>Draw or upload work. Each saved reference shapes your palette, stroke weight, curves and spacing. Your current sketch is saved when you create.</p><p>Enter a brief to create an editable screen. Drag a layer to move it or use Adjust to change its details.</p><p>Select Icon and draw up to three ideas. Forma fits curves to your strokes and produces four variations.</p><p>Undo changes or compare earlier versions. Projects and personal style stay in this browser. Save a style backup to use it elsewhere.</p><button class="primary" data-do="close">Got it</button></div>`);return true;
 case 'close':closeStudioModal();return true;
 case 'pen':case 'rub':case 'paint':p.eraser=a==='rub';if(a==='paint')p.color=v;$('#pens').innerHTML=deskTools(p);$('#paper').classList.toggle('rubbing',p.eraser);return true;
 case 'clearInk':snap(p);p.lines=[];freshPad();return true;
 case 'undoInk':case 'redoInk':{const [from,to]=a==='undoInk'?[p.undo,p.redo]:[p.redo,p.undo];if(from.length){to.push(p.lines);p.lines=from.pop();freshPad()}return true}
 case 'saveInk':if(rememberInk()){freshPad();say('Sketch added to your style')}return true;
 case 'upload':$('#artFiles').value='';$('#artFiles').click();return true;
 case 'collection':showCollection();return true;
 case 'piece':showPiece(i);return true;
 case 'copyProfile':copy(activeStyle().prompt);return true;
 case 'profileOn':closeStudioModal();preview(profilePatch(current(),''),'Apply personal style');return true;
 case 'usePiece':{
  const item=book[i],active=styleFocus===item.id;
  closeStudioModal();if(project){if(item.kind==='image'){project.reference={...item};save();preview({asset:item.src,showImage:true},'Use personal artwork')}else preview({drawing:clone(item.lines),showDrawing:true},'Add drawing')}
  else{styleFocus=active?null:item.id;putStudio();refreshStyle()}return true
 }
 case 'toIcon':{let item=book[i];closeStudioModal();if(project){selected='Icon';preview({mark:fitInk(item.lines),showIcon:true},'Use your sketch as the icon')}
 else{if(sheet.lines.length)rememberInk();sheet.lines=clone(item.lines);freshPad()}return true}
 case 'analyzeItem':{let r=book[i];closeStudioModal();if(project){project.reference={...r};save();mode='Style';panel()}else{reference={...r};$('#attachment').innerHTML=attachment(reference);action('refInfo')}return true}
 case 'forget':{let t=book.splice(i,1)[0];if(t.id===styleFocus)styleFocus=null;putStudio();refreshStyle();showCollection();return true}
 case 'backup':sendFile(new Blob([JSON.stringify({version:1,items:book})],{type:'application/json'}),'Forma-style.json');return true;
 case 'restoreStyle':$('#styleFile').value='';$('#styleFile').click();return true;
 case 'sketchMark':openLab('icon');return true;
 case 'sketchArt':openLab('drawing');return true;
 case 'draft':inkLab.index=i;$('#labPad').innerHTML=sheetView(padNow(),true);updateLab();return true;
 case 'sampleDraft':{
  const shapes=[[[65,115],[86,69],[128,60],[167,68],[196,95],[214,125],[231,98],[270,62],[321,61],[351,76],[373,118],[377,147],[374,188],[336,257],[284,303],[221,361],[207,364],[160,320],[96,258],[54,203],[53,157],[65,115]],[[40,130],[52,82],[132,22],[212,127],[274,44],[389,100],[382,197],[212,389],[40,130]]];
  shapes.forEach((pts,i)=>{const x=inkLab.drafts[i];snap(x);x.lines=[{width:12,color:lilac,pts}]});inkLab.index=0;
  $('#labPad').innerHTML=sheetView(padNow(),true);inkLab.variants=makeVariants(inkLab.drafts,mixStyle(),inkLab.round++);inkLab.variantSource='Local example';inkLab.chosen=0;updateLab();return true
 }
 case 'variants':void generateVariations();return true;
 case 'choose':inkLab.chosen=i;updateLab();return true;
 case 'chooseMark':useDraft();return true;
 case 'traceExisting':case 'editVersion':{
  let lines=a==='traceExisting'?(inkLab.from==='icon'?current().mark:current().drawing):inkLab.variants[inkLab.chosen].lines;
  if(!lines?.length){const note=$("#results .labempty p");if(note)note.textContent="No saved drawing yet. Start with a stroke.";return true}snap(p);p.lines=fitInk(lines,420,420,40);freshPad();return true
 }
 case 'keepDraft':if(p.lines.length){book.unshift(profileItem(p.lines));putStudio();let b=$('[data-do="keepDraft"]');b.disabled=true;b.textContent='Added'}return true;
 case 'resetBox':preview({[selected+'X']:0,[selected+'Y']:0,[selected+'R']:0,[selected+'Z']:100},'Reset '+selected.toLowerCase()+' placement');return true;
 case 'iconExport':markFile();return true;
 case 'code':editData();return true;
 case 'runCode':runData();return true;
 case 'copyCode':copy($('#designJSON').value);return true;
 }
 return false
}
function listenStudio(){
 if(typeof window.addEventListener==='function')window.addEventListener('pagehide',()=>putStudio());
 document.addEventListener('pointerdown',e=>{penDown(e);dragDown(e)});
 document.addEventListener('pointermove',e=>{strokePoint(e);dragMove(e)});
 for(let k of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(k,e=>{if(touchPen?.pid===e.pointerId)strokeEnd();dragEnd(e)});
 document.addEventListener('input',e=>{const t=e.target;if(t.dataset.tools==='ink'){let p=padNow();p.color=t.value;p.eraser=false;for(let el of $$('.paint'))el.classList.toggle('chosen',el.dataset.do==='paint:'+p.color)}if(t.dataset.tools==='width'){padNow().width=+t.value;t.nextElementSibling.textContent=t.value}});
 document.addEventListener('change',e=>{let t=e.target;if(t.id==='artFiles')takeArt(Array.from(t.files));if(t.id==='styleFile'&&t.files.length)t.files[0].text().then(t=>restoreBook(JSON.parse(t))).catch(()=>{openModal('Import failed','<p>Choose a Forma style backup.</p>')})});
 modal.addEventListener('cancel',()=>{rememberDrafts();touchPen=null;inkLab=null;modal.classList.remove('widebook','lab')});
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&(!project&&!modal.open||inkLab)){
   e.preventDefault();studioAction(e.shiftKey?'redoInk':'undoInk')
  }
 });
}

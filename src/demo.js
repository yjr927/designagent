
// Presentation data stays separate from the designer’s sketchbook.
const tourStops=[0,7.5,13,21.5,31,36];
const tourLabels=['Sketch','Create','Review','Icon','Result'];
const tourEnd=tourStops.at(-1);
let tourState=null;
function loopDrawing(){
 const line=(pts,width=10,color=lilac)=>({pts:pts.map(p=>p.map(round)),width,color});
 const star=(x,y,r)=>line([[x,y-r],[x+2,y-3],[x+r*.84,y],[x+2,y+3],[x,y+r],[x-2,y+3],[x-r*.84,y],[x-2,y-3],[x,y-r]],5,fgWhite);
 const path=[];
 for(let i=0;i<=240;i++){
  let a=2*Math.PI*i/240,r=97-54*Math.cos(5*a);
  path.push([460+(r+4*Math.sin(3*a))*Math.cos(a-.51),206+.96*r*Math.sin(a-.51)])
 }
 let loop=Array.from({length:53},(_,i)=>{let a=2*Math.PI*i/52;return [461+18*Math.cos(a),205+18*Math.sin(a)]});
 return [line([[126,289],[185,290],[228,282],[264,254],[281,215],[270,185],[239,195],[236,226],[264,271],[308,300],[334,306],[379,290],[422,245],[459,217],[481,192],path[0],...path,[520,188],[563,239],[621,283],[694,291],[741,268],[773,231]],10),line(loop,8,fgWhite),star(290,105,31),star(646,157,43),star(691,112,17)];
}
function loopMark(b){
 const pts=Array.from({length:151},(_,i)=>{
  let t=i/150*Math.PI*2, a=t+(b?0:-.35),r=b?79+92*Math.pow(Math.abs(Math.cos(t*2)),4):110+53*Math.cos(5*t);
  return [round(210+r*Math.cos(a)),round(210+r*Math.sin(a))];
 });
 return [{pts,width:b?17:20,color:lilac},{pts:[[210,210]],color:lilac,width:31}];
}
function prepareDemo(){
 const artRef={id:'loop-image',src:art[0],kind:'image',palette:['#010101','#b687f8','#9248ea','#cebffa','#4f3b6d'],curve:.574,weight:8.4,air:.58,quiet:'center'};
 const sketch=loopDrawing(),inkRef=profileItem(sketch),style=mixStyle([inkRef,artRef]);
 const brief='A portfolio for a creative studio called Loop';
 const basic=expandPage(makeDesign(brief,'Website'));
 const original=useProfile(basic,brief,style,artRef);
 Object.assign(original,{frame:'Fit',name:'Loop',color:fgWhite,ink:fgWhite,navColor:fgWhite,navMode:'Menu',size:112,weight:500,showText:false,IconZ:117,BrandX:.5,ImageZ:90,brand:'Loop',brandWeight:600,body:'Independent design studio.',cta:'View projects'});
 const edit='Set headline to “Play with form”, use a serif font and make the headline lavender';
 const patch=validPatch(localChanges(edit,original,'Title'),original,['Image']);
 const drafts=[{lines:loopMark(false)},{lines:loopMark(true)},{lines:[]}];
 const variants=makeVariants(drafts,style);
 return {brief,sketch,style,artRef,original,edit,patch,drafts,variants,changes:null,choice:null,compare:null};
}
function demoPages(d,t=tourEnd){
 const flags=d.changes||{title:true,font:t<18.6,color:true};
 const choice=d.choice??2;
 const updated={...d.original,...Object.fromEntries(Object.entries(d.patch).filter(([k])=>flags[k]))};
 const page={...updated,mark:fitInk(d.variants[choice].lines),markWeight:100,iconInk:'Solid'};
 return {flags,choice,updated,page}
}
function openDemoProject(d){
 const {updated,page,choice}=demoPages(d);
 const steps=[{label:'Original design',page:clone(d.original)}];
 if(Object.keys(validPatch(updated,d.original)).length)steps.push({label:'Review headline changes',page:clone(updated)});
 steps.push({label:'Use '+d.variants[choice].label.toLowerCase()+' icon',page:clone(page)});
 closeDemo();
 project={id:uid(),name:'Loop · Demo',style:clone(d.style),demoInk:clone(d.sketch),steps,at:steps.length-1,reference:{...d.artRef,name:'Loop',desc:'Dark base · open shapes',densityPc:58,ratio:12.4,prompt:d.style.prompt},brief:d.brief,locked:['Image'],sketches:{icon:clone(d.drafts.map(s=>s.lines))}};
 selected='Page';mode='Agent';pending=null;plain=before=false;
 save();editor();window.scrollTo(0,0)
}
function demoScene(t,d,video=false){
 const sec=demoPart(t),u=t-tourStops[sec];
 const {flags,choice,updated,page}=demoPages(d,t);
 const W='#f7f6fa',S='#b3b1bc',M='#88858e',P=lilac,K='#0a090c',L='#343338',B='#151417';
 const pct=(a,b,v=u)=>clamp((v-a)/(b-a),0,1),ease=n=>n*n*(3-2*n),pop=(a,b,v=u)=>ease(pct(a,b,v));
 const rect=(x,y,w,h,r,fill=B,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const circ=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const txt=(x,y,text,s=24,c=W,weight=400,anchor='start',spacing=0)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${s}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${spacing}">${esc(text)}</text>`;
 const group=(x,y,scale,html)=>`<g transform="translate(${x} ${y}) scale(${scale})">${html}</g>`;
 const fade=(f,html)=>f>0?`<g opacity="${f}">${html}</g>`:'';
 const ic=(x,y,id,sz=24,c=S)=>group(x-sz/2,y-sz/2,sz/24,`<path d="${paths[id]}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none"/>`);
 const act=(key,html)=>video?html:`<g data-demo="${key}" class="dclick">${html}</g>`;
 const button=(x,y,w,caption,id,key,active=true)=>act(key,rect(x,y,w,62,16,active?P:'#28272c')+ic(x+32,y+31,id,25,active?K:W)+txt(x+w/2+15,y+39,caption,23,active?K:W,500,'middle',-.5));
 const hand=(lines,x,y,s,f=1,drawTip=true)=>{
  const length=lines.reduce((n,l)=>n+l.pts.length,0);
  let count=f*length,ink='',end;
  for(let line of lines){
   if(count<=0)break;
   let pts=line.pts.slice(0,Math.ceil(count));end=pts.at(-1);
   ink+=inkSVG([{...line,pts}]);count-=line.pts.length
  }
  if(end&&drawTip&&f<1)ink+=circ(...end,13,'#ffffff')+circ(...end,7,P);
  return group(x,y,s,ink)
 };
 const image=(x,y,w,h,i=0)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" xlink:href="${art[i]}"/>`;
 const title=(x,y,s)=>txt(x,y,s,36,W,500,'start',-1.5);
 const tick=(x,y)=>circ(x,y,15,P)+ic(x,y,'check',21,K);
 const stage=(p,x=58,y=194,width=1000)=>group(x,y,width/1200,draw(p).replace(/^<svg [^>]*>/,'').replace(/<\/svg>$/,''));
 const artboard=(p)=>rect(52,126,1012,724,25,'url(#tourGrid)',L)+rect(57,193,1002,585,4,'#000','#343338')+stage(p)+ic(89,159,'Website',24)+txt(114,167,'Website',22,S)+txt(1031,167,'1200 × 700',20,M,400,'end')+['Icon','Brand','Nav','Title','Text','Button','Image'].map((s,i)=>{
  let xx=175+121*i,on=sec===2&&i===3;
  return (on?rect(xx-54,794,108,41,11,'#372b49'):'')+txt(xx,822,s,21,on?P:S,400,'middle')+(i===6&&t>11.3?ic(xx+51,814,'lock',19,P):'')
 }).join('');
 const pointer=(route,taps=[])=>{
  if(u<route[0][0]||d.playing===false)return '';
  let k=route.filter(s=>u>=s[0]).length-1,a=route[k],b=route[k+1]||a,e=a===b?0:pop(a[0],b[0]),x=a[1]+(b[1]-a[1])*e,y=a[2]+(b[2]-a[2])*e;
  let tap=taps.find(n=>u>=n&&u<n+.36),z=tap===undefined?1:.85+.15*pop(tap,tap+.28);
  return (tap===undefined?'':fade(1-pct(tap,tap+.36),circ(x,y,32*pop(tap,tap+.36),'#c9aaff')))+group(x,y,z,'<path d="M0 0L8 36L15 25L24 40L31 36L22 21L36 19Z" fill="white" stroke="#17121e" stroke-linejoin="round" stroke-width="2.5"/>')
 };
 const obj=rect(0,0,1600,900,0,'#070709');
 const mark=Array.from({length:6},(_,i)=>`<rect x="16.4" y=".7" width="7.2" height="38.6" rx="2" fill="${P}" transform="rotate(${i*30+15} 20 20)"/>`).join('');
 const nav=group(55,37,1.05,mark)+txt(108,71,'Forma',39,W,600,'start',-2.3)+tourLabels.map((label,k)=>{
  const x=399+163*k,active=sec===k;
  return act('step:'+k,rect(x,35,151,48,25,active?'#282134':'transparent',active?'#534367':'none')+txt(x+75,66,label,22,active?P:k<sec?W:M,active?500:400,'middle',-.45));
 }).join('')+circ(1409,59,5,P)+txt(1547,67,'Local demo',22,S,400,'end');
 const metrics=(y)=>[d.style.accent,fgWhite,d.style.base].map((c,i)=>rect(1132+i*126,y,120,65,12,c,'#38363e')).join('')+
 [[ 'stroke','Rounded lines' ],['split','Open spacing']].map(([name,label],i)=>ic(1147,y+111+i*48,name,25,P)+txt(1176,y+119+i*48,label,23,W)).join('');
 const side=rect(1090,126,458,724,25,B,L);
 let out='';
 if(sec===0){
  const finished=u>4.05,sk=pct(.22,3.7);
  const q=d.brief.slice(0,Math.floor(pct(4.38,6.55)*d.brief.length));
  out=rect(52,126,1012,570,24,'url(#tourGrid)',L)+rect(78,151,326,58,16,'#1b1b1f',L)+rect(86,158,46,44,10,'#382e4a')+ic(109,180,'brush',27,P)+ic(165,180,'erase',25)+circ(222,180,14,P)+circ(260,180,14,W)+rect(299,178,78,4,2,P)+circ(337,180,8,W)+ic(966,180,'undo',26)+ic(1016,180,'redo',26);
  out+=hand(d.sketch,60,162,1.1,sk)+ic(102,646,'image',26)+txt(129,655,'Upload artwork',23,S);
  out+=act('save',rect(795,615,240,60,18,finished?'#25212d':'#1e1e21',finished?'#57476b':L)+ic(830,645,finished?'check':'plus',23,P)+txt(858,653,finished?'Added to style':'Add to style',22,P,500));
  out+=side+title(1132,198,'Personal style')+ic(1487,185,'sliders',28)+txt(1132,261,finished?'2 references':'1 reference',22,S);
  out+=rect(1132,286,175,150,18,'#020203',L)+image(1144,295,151,132)+rect(1323,286,180,150,18,K,L);
  out+=sk>0?hand(fitInk(d.sketch),1340,288,.73,sk,false):ic(1413,360,'plus',27,M);
  out+=fade(pop(.6,1.2),metrics(484))+fade(pop(4.05,4.34),tick(1147,787)+txt(1177,794,'Applied to new designs',22,P));
  out+=rect(52,720,1012,130,24,B,'#514460')+(q?txt(90,795,q,27,W,400,'start',-.75):txt(90,795,'What do you want to build?',26,M))+button(835,754,197,'Create','spark','step:1');
  out+=pointer([[3.62,672,482],[4,890,646],[4.3,890,646],[4.7,596,773],[6.37,596,773],[6.9,956,787]],[4.05,7.03]);
 }


 if(sec===1){
  const locked=u>=3.8;
  
  out=artboard(d.original)+side+title(1132,198,'Design agent')+rect(1132,236,373,54,15,'#211e28','#3f364d')+tick(1160,263)+txt(1189,270,'Personal style applied',22,P,500);
  out+=rect(1132,315,373,156,18,'#0e0d11',L)+txt(1154,363,'A portfolio for a creative',25,W)+txt(1154,398,'studio called Loop',25,W)+ic(1165,439,'Website',22,S)+txt(1190,446,'Website',20,S);
  out+=txt(1132,529,'Layers',22,S)+['Title','Image','Icon'].map((n,i)=>{
   let y=571+i*62;
   return rect(1132,y-28,373,55,13,'#201f23')+ic(1164,y,['type','image','stroke'][i],24,P)+txt(1195,y+8,n,23)+ic(1471,y,i===1&&locked?'lock':'unlock',24,i===1&&locked?P:S)
  }).join('')+button(1132,752,373,'Edit headline','type','step:2');
  out+=pointer([[2.57,789,579],[3.55,1473,633],[4.05,1473,633],[4.8,1355,780]],[3.8,5.04]);
 }
 if(sec===2){
  const typed=u<2.85&&!d.changes;
  const lines=['Use “Play with form” in','lavender and a serif font.'],n=Math.floor(pct(.05,2.37)*lines.join('').length);
  const body=lines.map((s,i)=>txt(1154,325+i*36,s.slice(0,Math.max(0,n-(i?lines[0].length:0))),24,W,400,'start',-.4)).join('');
  const rows=[['title','Headline','Play with form'],['font','Typeface','Serif'],['color','Headline color','Lavender']];
  out=artboard(typed?d.original:updated)+side+title(1132,198,typed?'Edit title':'Review changes')+ic(1144,238,'lock',21,P)+txt(1169,246,'Image locked',21,S);
  out+=rect(1132,277,373,133,18,'#0d0c11',L)+body;
  if(typed)out+=button(1132,440,373,'Preview','spark','review');
  else {
    out+=rows.map(([k,label,value],i)=>{
     const y=434+i*98,a=flags[k];
     return act('flag:'+k,rect(1132,y,373,86,15,a?'#242328':'#1a191d',a?'#39383f':L)+rect(1154,y+30,26,26,7,a?P:'#151418',a?P:M,1.5)+(a?ic(1167,y+43,'check',21,K):'')+txt(1202,y+33,label,20,S)+txt(1202,y+64,value,24,a?W:M,500,'start',-.4)+(k==='color'?circ(1466,y+44,15,d.patch.color):''))
    }).join('');
    const number=Object.values(flags).filter(Boolean).length;
    out+=button(1132,752,373,number?'Apply '+number+' change'+(number===1?'':'s'):'Keep original','check','step:3');
  }
  if(!d.changes&&d.playing!==false)out+=pointer([[2.17,1485,407],[2.61,1354,469],[2.93,1354,469],[3.77,937,458],[4.38,937,458],[5.36,1166,574],[6,1166,574],[7.54,1355,779]],[2.82,5.6,7.85]);
 }
 if(sec===3){
  const b=d.sketchChoice??(u>2.15),generated=u>=4.8||d.choice!==null;
  const showChoice=u>=7.35||d.choice!==null;
  out=rect(52,126,716,724,25,B,L)+title(92,197,'Sketch an icon')+rect(92,233,636,532,18,'url(#tourGrid)',L);
  out+=[0,1].map(i=>act('sketch:'+i,rect(394+170*i,155,158,54,14,i===+b?'#30273c':'#1e1d21',i===+b?'#705a91':L)+txt(473+i*170,190,'Sketch '+(i?'B':'A'),22,i===+b?P:S,500,'middle'))).join('');
  out+=hand(d.drafts[+b].lines,166,255,1.16,b?pct(2.33,3.99):pct(.14,1.76));
  out+=ic(122,808,'brush',26,P)+circ(174,808,13,P)+circ(211,808,13,W)+ic(647,808,'undo',25)+ic(701,808,'redo',25);
  out+=rect(792,126,756,724,25,B,L)+title(832,197,'Variations')+ic(1341,186,'layers',24,P)+txt(1365,194,'My style',23,P);
  out+=d.variants.map((v,i)=>{
   let x=832+345*(i%2),y=233+253*Math.floor(i/2),a=showChoice&&i===choice;
   let f=d.choice!==null?1:pop(4.78+i*.15,5.16+i*.15);
   return act('variant:'+i,rect(x,y,330,238,16,a?'#241c30':'#0c0c0f',a?P:L,a?2:1)+fade(f,group(x+68,y+5,.965,inkSVG(v.lines,P))+txt(x+25,y+214,v.label,22,a?P:S,500)+(a?tick(x+296,y+206):''))+(generated?'':ic(x+165,y+119,'spark',32,'#38363f')))
  }).join('');
  out+=generated?button(1176,758,330,'Use version','check','step:4'):button(1176,758,330,'Generate 4','spark','variants');
  out+=generated?act('regenerate',ic(849,789,'redo',24)+txt(879,797,'Regenerate',22,S)):txt(833,798,'From your sketches',22,S);
  if(d.choice===null&&(u<=2.3||u>=3.91))out+=pointer([[1.8,441,443],[2.12,636,180],[2.29,636,180],[2.38,432,317],[3.91,432,317],[4.61,1364,786],[4.88,1364,786],[5.69,1169,493],[6.38,1169,493],[7.16,1055,615],[7.66,1055,615],[8.68,1361,789]],[2.15,4.77,7.35,8.89]);
 }
 if(sec===4){
  const old=d.compare??(u<.93);
  const p=old?d.original:page;
  out=rect(51,125,1498,725,25,'#101013',L)+rect(73,144,1178,687,16,'#010101','#2b2b2f')+stage(p,86,151,1150);
  out+=txt(1402,203,'Icon',24,S,500,'middle')+rect(1292,229,222,222,24,'#0a0a0d',L)+group(1304,241,.99,inkSVG(p.mark,P,p.markWeight/100));
  out+=['Before','After'].map((n,i)=>{
   const y=490+74*i,on=i===+!old;
   return act('compare:'+i,rect(1292,y,222,62,16,on?'#30273c':'#19191e',on?'#655079':L)+txt(1403,y+40,n,24,on?P:S,500,'middle'))
  }).join('');
  if(!video)out+=button(1292,745,222,'Edit design','sliders','edit');
  else out+=ic(1402,725,'layers',38,P)+txt(1402,787,'Editable layers',23,W,500,'middle');
  if(d.compare===null&&u<1.55)out+=fade(1-pop(1.18,1.55),pointer([[.12,1430,527],[.82,1430,598]],[.92]));
 }
 const alpha=sec===0?1:.53+.47*pop(0,.24);
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1600" height="900" viewBox="0 0 1600 900" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" role="group" aria-label="Forma · ${tourLabels[sec]}"><defs><pattern id="tourGrid" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#0c0c0f"/>${circ(12,12,1,'#33323a')}</pattern></defs>${obj+nav+fade(alpha,out)}</svg>`;
}


function demoPart(t){return clamp(tourStops.filter(x=>x<=t).length-1,0,4)}
function launchDemo(){
 if(tourState||project||busy||touchPen)return;
 let dialog=$('#tour');
 tourState={...prepareDemo(),playing:true,t:0,last:performance.now(),round:0,raf:0};
 dialog.innerHTML=`<div class="tourWrap"><div id="demoStage"></div>
 <div class="tourBar"><button class="iconbtn" aria-label="Previous step" title="Previous step (←)" data-demo="back">‹</button>
 <button class="iconbtn" id="togglePlay" aria-label="Pause" title="Play or pause (Space)" data-demo="toggle"></button>
 <button class="iconbtn" aria-label="Next step" title="Next step (→)" data-demo="next">›</button>
 <input type="range" aria-label="Demo position" id="demoTime" value="0" min="0" step="0.04" max="${tourEnd}">
 <span id="tourClock"></span><button data-demo="edit" class="btn demoEdit" title="Open this example in the full editor">Edit design</button>
 <button data-demo="close" class="quiet exitTour">${icon('x',18)}<span>Exit demo</span></button>
 </div></div>`;
 dialog.showModal();document.body.classList.add('presenting');updateDemo();
}
function closeDemo(){
 const d=tourState;if(!d)return;
 cancelAnimationFrame(d.raf);tourState=null;const dialog=$('#tour');
 dialog.close();dialog.innerHTML='';document.body.classList.remove('presenting');
}
function drawDemoFrame(){
 const d=tourState;if(!d||!d.playing)return;
 let now=performance.now();
 if(now-d.last<33){d.raf=requestAnimationFrame(drawDemoFrame);return}
 d.t=Math.min(tourEnd,d.t+Math.min(.18,(now-d.last)/1000));
 d.last=now;
 if(d.t>=tourEnd)d.playing=false;
 updateDemo()
}
function updateDemo(){
 let d=tourState;if(!d)return;
 cancelAnimationFrame(d.raf);
 $('#demoStage').innerHTML=demoScene(d.t,d);
 const clock=$('#tourClock'),play=$('#togglePlay'),finished=d.t>=tourEnd;
 $('#demoTime').value=String(d.t);
 clock.textContent='0:'+String(Math.floor(d.t)).padStart(2,'0')+' / 0:36';
 if(play.dataset.mode!==String(d.playing)+'-'+finished){
  play.dataset.mode=String(d.playing)+'-'+finished;
  play.setAttribute('aria-label',d.playing?'Pause':finished?'Replay':'Play');
  play.innerHTML=d.playing?'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>':finished?icon('history',20):'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M6 3l15 9-15 9z"/></svg>';
 }
 if(d.playing)d.raf=requestAnimationFrame(drawDemoFrame)
}
function demoCmd(key){
 let d=tourState;if(!d||!key)return;
 const [k,v]=key.split(':'),i=Number(v),sec=demoPart(d.t),fromTime=d.t;
 if(k==='close'){closeDemo();return}
 if(k==='edit'){openDemoProject(d);return}
 if(k==='toggle'){
  if(d.t>=tourEnd){Object.assign(d,prepareDemo(),{t:0,round:0,sketchChoice:null,playing:true})}
  else d.playing=!d.playing
 }
 if(k==='step'||k==='next'||k==='back'){
  const target=clamp(k==='step'?i:sec+(k==='next'?1:-1),0,4);
  d.compare=null;d.sketchChoice=null;
  if(k==='next'&&sec===4){d.t=tourEnd;d.playing=false}
  else d.t=d.playing?tourStops[target]+.08:[7.12,12.2,19.76,29.25,35.5][target];
  if(k==='step'&&sec===2&&target>2&&!d.changes&&fromTime>=15.85&&fromTime<18.6)d.changes={title:true,font:true,color:true};
 }
 if(k==='seek'){d.playing=false;d.t=clamp(i,0,tourEnd);d.compare=null;d.sketchChoice=null}
 if(k==='save')d.t=4.35;
 if(k==='review')d.t=16.25;
 if(k==='flag'){
  d.changes={...demoPages(d,d.t).flags};d.changes[v]=!d.changes[v];d.playing=false;
 }
 if(k==='sketch'){d.playing=false;d.t=27.9;d.sketchChoice=!!i}
 if(k==='variants'){d.t=d.playing?26.26:27.9}
 if(k==='regenerate'){d.variants=makeVariants(d.drafts,d.style,++d.round);d.t=29.34;d.playing=false;d.choice=0}
 if(k==='variant'){d.choice=i;d.t=Math.max(d.t,27.9);d.playing=false}
 if(k==='compare'){d.compare=!i;d.playing=false;d.t=tourEnd}
 d.last=performance.now();updateDemo()
}
function listenDemo(){
 const dialog=$('#tour');
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeDemo()});
 dialog.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const hot=e.target.closest('#demoStage [data-demo]');
  if(hot){e.preventDefault();demoCmd(hot.dataset.demo);return}
  if(e.target.closest('#demoStage')){e.preventDefault();demoCmd('toggle')}
 });
 dialog.addEventListener('click',e=>{
  e.stopPropagation();
  const b=e.target.closest('.tourBar [data-demo]');if(b)demoCmd(b.dataset.demo)
 });
 dialog.addEventListener('input',e=>{if(e.target.id==='demoTime')demoCmd('seek:'+e.target.value)});
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape')return;
  let c=({' ':'toggle',ArrowLeft:'back',ArrowRight:'next',Home:'step:0',End:'step:4'})[e.key];
  if(c){e.preventDefault();demoCmd(c)}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&tourState?.playing)demoCmd('toggle')})
}


function demoStylePanel(){
 const exists=book.some(item=>item.id==='loop-image')&&book.some(item=>item.id==='loop-ink');
 return `<h2>Demo references</h2><div class="demoRef"><div><img src="${art[0]}" alt="Studio artwork"></div><div>${thumbInk(project.demoInk)}</div></div>
 <button class="btn" data-do="demoRefs" ${exists?'disabled':''}>${icon(exists?'check':'plus',16)}${exists?'Saved to my style':'Add both to my style'}</button>`
}
function saveDemoStyle(){
 if(!project?.demoInk)return;
 const sample=prepareDemo().artRef;
 for(const item of [{...profileItem(project.demoInk),id:'loop-ink'},{...sample,name:'Loop',desc:'Dark base · open shapes',ratio:12.4,densityPc:58,prompt:project.style.prompt}])
  if(!book.some(a=>a.id===item.id))book.unshift(item);
 putStudio();panel();say('References added to personal style')
}


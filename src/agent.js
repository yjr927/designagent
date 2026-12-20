const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const formats=['Website','Mobile','Poster'], layouts=['Cover','Split','Stack'], fonts=['Sans','Serif','Mono'], layers=['Page','Brand','Title','Text','Button','Image'];
const defaults={format:'Website',layout:'Cover',brand:'Forma',title:'A new perspective',body:'An independent design practice.',cta:'View work',asset:4,bg:'#17151d',ink:'#ffffff',hue:'#cab4ff',color:'#ffffff',sub:'#ffffff',font:'Sans',size:98,weight:500,align:'Left',shade:30,gray:0,zoom:100,corner:60,scale:100,showBrand:true,showText:true,showButton:true,showImage:true,showTitle:true};
const templates=[
{...defaults,name:'Atelier North',brand:'Atelier North',title:'Still Space',body:'Architecture & interiors    /    Copenhagen',cta:'View projects',asset:1,bg:'#272726',hue:'#f4f4f2',shade:34,size:120,align:'Center',showText:false,weight:500},
{...defaults,name:'Aura Audio',brand:'aura®',title:'Air One',body:'Wireless over-ear headphones',cta:'Explore Air One',asset:2,layout:'Split',bg:'#d2c5e8',color:'#1b1423',ink:'#1b1423',sub:'#312839',hue:'#21182b',shade:0,size:121},
{...defaults,name:'ÉDIT Studio',brand:'ÉDIT®',title:'ÉDIT',body:'Independent fashion journal',cta:'Discover',asset:3,shade:45,hue:'#ffffff',size:203,font:'Serif',showButton:false,align:'Left'},
{...defaults,name:'Mora',brand:'Mora®',title:'Room to move',body:'Movement, breath and mindful living.',cta:'Get started',asset:4,align:'Center',layout:'Stack',bg:'#1d1729',format:'Mobile',size:92}
];
const specs={
 format:['Page','Format',formats],layout:['Page','Layout',layouts],bg:['Page','Background','color'],align:['Page','Alignment',['Left','Center','Right']],
 brand:['Brand','Brand name','text'],ink:['Brand','Brand color','color'],showBrand:['Brand','Brand visible','bool'],
 title:['Title','Headline','text'],size:['Title','Type size',[44,210]],weight:['Title','Weight',[300,800]],color:['Title','Headline color','color'],font:['Title','Typeface',fonts],showTitle:['Title','Title visible','bool'],
 body:['Text','Description','text'],sub:['Text','Text color','color'],showText:['Text','Text visible','bool'],
 cta:['Button','Button label','text'],hue:['Button','Button fill','color'],corner:['Button','Roundness',[0,60]],scale:['Button','Button size',[65,155]],showButton:['Button','Button visible','bool'],
 asset:['Image','Artwork','asset'],shade:['Image','Shade',[0,85]],gray:['Image','Grayscale',[0,100]],zoom:['Image','Image zoom',[100,190]],showImage:['Image','Image visible','bool']
};
const colors={black:'#0a0a0a',white:'#ffffff',purple:'#bf9bff',lavender:'#c9adff',violet:'#9863ef',blue:'#669cff',green:'#94d7ac',red:'#e13e44',pink:'#ffaed3',orange:'#ff7e38',yellow:'#f6e574',cream:'#f6f2eb',gray:'#969699',grey:'#969699',teal:'#53ccc1',黑:'#090909',白:'#ffffff',淡紫:'#c8a8ff',紫:'#ba91ff',蓝:'#6998ff',绿:'#86c9ae',红:'#e74a50',粉:'#f6afd3',橙:'#ff8d4d',黄:'#f5e073',灰:'#acacae',米色:'#f2f0e7'};
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const light=c=>rgb(c).reduce((s,n,i)=>s+[.2126,.7152,.0722][i]*(n/255<=.04045?n/3294.6:((n/255+.055)/1.055)**2.4),0);
const contrast=c=>light(c)>.28?'#111015':'#ffffff';
function getColor(q){
 const hex=q.match(/#[a-f0-9]{6}\b/i)?.[0];if(hex)return hex;
 let key=Object.keys(colors).find(k=>new RegExp(/^[a-z]/.test(k)?'\\b'+k+'\\b':k,'i').test(q));return colors[key];
}
// A bilingual nearest-centroid intent model. Character features handle short queries without word segmentation.
const examples={
studio:['architecture studio minimalist building portfolio interior architect spaces','minimal studio site photographer gallery museum concrete exterior project','建筑设计师事务所空间作品集摄影师黑白极简室内设计'],
shop:['product headphones shop store ecommerce audio headset air one wireless speaker','launch landing page for hardware device electronics shopping tech product','数码产品介绍电商产品页耳机购物首页数码科技商店'],
fashion:['fashion brand sunglasses archive style clothing collection editorial poster','magazine model portrait eyewear event campaign luxury lookbook beauty','人物时装海报服装墨镜杂志潮流时尚品牌大片美妆'],
wellness:['wellness meditation yoga sleep breathe flow calm mindful journal focus','运动健身冥想健康睡眠放松瑜伽日记呼吸练习'],
studio2:['creative agency ux ui portfolio personal designer case studies projects graphic','设计工作室设计师个人作品集艺术主页平面设计师介绍'],
food:['bakery coffee restaurant food kitchen cooking cafe menu beans recipes pizza pasta','面包店餐饮餐厅咖啡店咖啡馆菜单美食餐馆茶饮'],
education:['school language tutor study students learning course education campus college','学校学习语言学生大学课程国际学生教育校园'],
tech:['ai assistant productivity app software dashboard startup data tool platform saas','智能助手应用网站数据分析科技平台软件仪表板人工智能']
};
const tokenize=s=>s.toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]+/gu)||[];
function features(s){
 const v=new Map();
 for(let t of tokenize(s)){
  const cn=/[\u3400-\u9fff]/u.test(t);if(!cn)v.set(t,3);
  t=cn?t:'_'+t+'_';
  for(let i=0;i<t.length;i++)for(let n of cn?[1,2,3]:[3,4])if(i+n<=t.length)v.set(t.slice(i,i+n),cn&&n===1?.42:cn&&n===2?1.8:1);
 }return v;
}
const corpus=Object.entries(examples).map(([k,s])=>[k,features(s.join(' '))]);
function intent(q){
 let clean=q.replace(/\b(create|make|build|the|design|landing page|poster|website|home page|mobile|app|for|an?|and|in|brand|site|called|new|minimal(?:ist)?|clean|modern|simple|page|online|black|white)\b/gi,' ').replace(/帮我|做一个|官网|网站|一个|手机|海报|极简|简约|设计一个|设计一款|首页|页面|网页|产品介绍|的|做一款|给我/g,' ');
 let f=features(clean),best=.06,key='other';
 for(let [name,v] of corpus){
  let dot=0,a=0,b=0;
  for(let [k,w] of f){dot+=(v.get(k)||0)*w;a+=w*w}for(let w of v.values())b+=w*w;
  let sim=dot/Math.sqrt(a*b||1);
  if(sim && /[\u3400-\u9fff]/.test(clean))sim*=1.9;
  if(sim>best){key=name;best=sim}
 }return key;
}
const presets={
studio2:[3,'Studio K','Selected work','Independent designer working across brand and digital.','View projects'],
wellness:[3,'Mora','Room to breathe','A daily pause for your mind.','Begin a session'],
food:[3,'Milo','Gather at Milo','Seasonal plates and freshly brewed coffee.','View menu'],
education:[3,'Open Desk','Find your voice','Practice English in everyday campus conversations.','Start practicing'],
tech:[3,'Phase','Make time for ideas','One place for notes, tasks and project decisions.','Open workspace']
};
function makeDesign(q,fmt,ref){
 let k=intent(q), p={...templates[{studio:0,shop:1,fashion:2}[k]??3]};
 if(presets[k]){let [a,b,c,d,e]=presets[k];Object.assign(p,{asset:a+1,name:b,brand:b,title:c,body:d,cta:e})}
 let cn=/[\u3400-\u9fff]/u.test(q),quoted=q.match(/["“「『‘]([^"”』」’]{1,58})["”』」’]/)?.[1];
 let named=q.match(/(?:called|named|brand is|for the brand|brand called|叫做?|名为|品牌名是?)\s*([\w\u3400-\u9fff&-]+(?:\s+[A-Z][a-z]+)?)/i)?.[1];
 if(k==='other'){
  let stem=q.replace(/^(make|create|design|build|help me (?:design|build)|a |an |the |simple |minimalist |clean |modern |portfolio |website |landing page |site |poster |mobile app |brand |for |给我|帮我|做一[个张]|设计一[张个]|关于|极简|简约|\s)+/gi,'').replace(/(?:网站|的?首页|落地页|的?海报|页面|的?网页).*$/,'').split(/[,.!，。？]/)[0].trim().split(/\s+/).slice(0,6).join(' ');
  stem=stem.length>1?stem[0].toUpperCase()+stem.slice(1,46):'Forma';
  Object.assign(p,{title:stem,name:stem,brand:stem.slice(0,20),body:'',showText:false,cta:cn?'了解更多':'Explore'});
 }
 if(cn&&k!=='other'){let ct={studio:['留下空间','建筑与室内设计','浏览项目'],shop:['聆听每一刻','无线头戴式耳机','探索产品'],fashion:['新视界','独立时尚杂志','查看系列'],studio2:['设计作品集','品牌与数字体验设计','浏览项目'],wellness:['慢慢呼吸','每天，给自己留一点时间。','开始练习'],education:['开口说英语','从真实的校园对话开始练习。','开始练习'],food:['今天，来杯咖啡','精选咖啡豆与每日烘焙。','查看菜单'],tech:['让想法落地','项目、任务和笔记，尽在一处。','开始使用']}[k];if(ct)[p.title,p.body,p.cta]=ct}
 if(named||quoted){p.brand=p.name=(quoted||named).slice(0,35);if(quoted||k==='other')p.title=p.brand}
 if(['food','tech','studio2','education','other'].includes(k))Object.assign(p,{bg:'#111116',color:'#ffffff',ink:'#ffffff',sub:'#e1dfed',hue:'#cab4ff',align:'Left',shade:40});
 if(fmt==='Poster'&&k!=='shop'){p.showButton=false}
 if(!ref&&k==='fashion'&&fmt==='Poster')p.showBrand=false;
 if(ref){p.asset=ref.src;p.showImage=true;if(ref.palette?.length)p.hue=ref.palette[1]||ref.palette[0]}
 p.format=fmt;p.layout=k==='shop'?'Split':fmt==='Mobile'?'Stack':'Cover';
 Object.assign(p,edits(q,p,'Page',true));return p;
}
function edits(q,p,target='Page',initial=false){
 let out={}, local=target;
 let chunks=q.replace(/\s+(?:but |while )?(?=keep(?:ing)?\b|preserv(?:e|ing)\b|leave\b|do not change)/gi,',').replace(/(?:但|并|且)?(保持|保留|不要动|不要改|别改|不改变)/g,',$1').split(/[,;，、。；\n]|\band\b|然后|并且|同时/i),keep=new Set();
 const identify=t=>/button|cta|按钮/i.test(t)?'Button':/headline|heading|(?<!sub)title|标题|大字/i.test(t)?'Title':/copy|description|subtitle|body text|文案|正文|简介/i.test(t)?'Text':/logo|brand name|标志|品牌名/i.test(t)?'Brand':/image|photo|artwork|picture|图片|画面|照片|配图/i.test(t)?'Image':/background|page|layout|背景|版式|页面/i.test(t)?'Page':null;
 for(let s of chunks){
  let t=s.trim().toLowerCase(),who=identify(t);if(!t)continue;
  if(/keep(?:ing)?\b|preserv|lock\b|unchanged|don.t change|leave .*alone|保留|不改|保持|不变|不要动|不要改|别改|锁定/.test(t)){if(who)keep.add(who);continue}
  let layer=who||local;if(who)local=who;
  let color=getColor(t), text=s.match(/["“‘「]([^"”’」]+)["”’」]/)?.[1]||s.match(/(?:改成|写成|改为|换成|say |rename to |label to |title to |headline to |text to )\s*(.{1,94})$/i)?.[1];
  let smaller=/smaller|reduce|shrink|compact|tiny|decrease|小一点|缩小|变小|小些|减小|紧凑|调小/.test(t),bigger=/bigger|increase|larger|enlarge|huge|scale up|large\b|大一点|放大|变大|更大|大些|调大|加大|大标题/.test(t);
  let num=+(t.match(/(\d{1,3})(?:\s?(?:px|%|号|像素))?(?![0-9a-f])/i)?.[1]||0);
  if(/mobile|\bphone\b|iphone|手机|移动端/.test(t))out.format='Mobile';
  if(/poster|海报/.test(t))out.format='Poster';
  if(/desktop|桌面端|电脑端/.test(t))out.format='Website';
  if(/side.by.side|split|two.column|image on the right|左右|分栏|双栏|右图/.test(t))out.layout='Split';
  if(/stack|上下|竖排/.test(t))out.layout='Stack';
  if(/cover|full.bleed|full.screen|铺满|全屏/.test(t))out.layout='Cover';
  if(/center|centre|居中|中间对齐/.test(t))out.align='Center';
  if(/align.*left|left.align|左对齐|靠左/.test(t))out.align='Left';
  if(/align.*right|right.align|右对齐|靠右/.test(t))out.align='Right';
  if(/sans|无衬线/.test(t))out.font='Sans';else if(/serif|editorial|elegant|衬线|宋体|高级|优雅/.test(t))out.font='Serif';
  if(/\bmono(?:space)?\b|等宽/.test(t))out.font='Mono';
  if(/bold|heavy|strong|加粗|醒目|粗体/.test(t))out.weight=700;
  if(/thin|lightweight|lighter font|细体|变细/.test(t))out.weight=300;
  if(bigger||smaller||/px|字号/.test(t)){
   let prop=({Button:'scale',Image:'zoom'})[layer]||'size';
   let n=num>0&&!t.includes('#')?num:0;
   out[prop]=Math.round(n&&!t.includes('%')?n:p[prop]*(1+(smaller?-1:1)*(n||20)/100));
  }
  if(/zoom|crop|拉近/.test(t))out.zoom=num||p.zoom+20;
  if(/darken|darker|压暗|暗一点|变暗|加深/.test(t))out.shade=p.shade+20;
  if(/brighten|brighter|提亮|亮一点|变亮|减淡/.test(t))out.shade=p.shade-20;
  if(/square|sharp|直角/.test(t))out.corner=0;
  if(/pill|\bround(ed)?\b|圆角|圆形/.test(t))out.corner=num||55;
  if(/monochrome|black and white|grayscale|黑白|去色/.test(q)){out.gray=100;out.hue=contrast(p.bg)}
  else if(color){
    if(layer==='Page'&&/background|bg\b|背景/.test(t)){out.bg=color;if(p.layout==='Cover')out.layout='Split';let ink=contrast(color);Object.assign(out,{color:ink,sub:ink,ink})}
    else out[({Button:'hue',Brand:'ink',Title:'color',Text:'sub'})[layer]||'hue']=color;
  }
  if(/dark mode|dark theme|^dark$|深色|暗黑|黑底/.test(t))Object.assign(out,{bg:'#0b0b0d',ink:'#ffffff',color:'#ffffff',sub:'#e3e3eb',shade:Math.max(45,p.shade),layout:'Split'});
  if(/light mode|light theme|浅色|亮色|白底/.test(t))Object.assign(out,{bg:'#f5f4f2',ink:'#171719',color:'#171719',sub:'#353537',shade:0,layout:'Split'});
  if(/minimal|simplify|less text|cleaner|more space|简洁|极简|精简|留白|少一点字|少点字/.test(t))Object.assign(out,{showText:false,weight:400,size:Math.min(p.size,105)});
  let ss='show'+layer;
  if(ss in specs){
   if(/remove|hide|delete|without|no button|隐藏|删掉|删除|移除|去掉|不要/.test(t))out[ss]=false;
   if(/show|add|restore|显示|恢复|加上|增加一个/.test(t))out[ss]=true;
  }
  let key=({Title:'title',Text:'body',Button:'cta',Brand:'brand'})[layer];
  if(key&&text&&!color&&!smaller&&!bigger&&(!initial||who)){out[key]=text;out[ss]=true}
 }
 for(let k of Object.keys(out)){let [l,,type]=specs[k];if(keep.has(l))delete out[k];else if(Array.isArray(type)&&typeof type[0]==='number')out[k]=clamp(out[k],...type)}
 return out;
}
function validPatch(o,p,locked=[]){
 let res={};
 for(let [key,[l,,type]] of Object.entries(specs)){
  let v=o[key];if(v==null||locked.includes(l)||v===p[key])continue;
  if(type==='url'&&validLink(v))res[key]=v;
  if(type==='ink'&&safeInk(v)&&JSON.stringify(p[key])!==JSON.stringify(v))res[key]=v;
  if(type==='asset'&&([0,1,2,3,4].includes(v)||/^data:image\/(jpeg|webp|png);base64,[a-z0-9+/=]+$/i.test(v)))res[key]=v;
  if(type==='bool'&&typeof v==='boolean')res[key]=v;
  if(type==='text'&&typeof v==='string'&&v.trim())res[key]=v.trim().slice(0,key==='title'?72:key==='body'?165:35);
  if(type==='color'&&/^#[a-f0-9]{6}$/i.test(v))res[key]=v;
  if(Array.isArray(type)&&typeof type[0]==='number'&&Number.isFinite(v))res[key]=clamp(v,...type);
  if(Array.isArray(type)&&type.includes(v))res[key]=v;
 }return res;
}
let deviceAvailable=false;
async function probe(){
 try{deviceAvailable='LanguageModel' in window && await window.LanguageModel.availability()==='available'}catch{}
}
async function infer(q,p,target,locked,base,initial=false){
 if(cloud.enabled)return generateDesign(q,p,target,locked,initial);
 if(!deviceAvailable||localStorageSafe('forma-smart')==='off')return base;
 const schema=Object.fromEntries(Object.entries(specs).filter(([k,[l]])=>k!=='asset'&&!['ink','url'].includes(specs[k][2])&&!/^[A-Z].*[XYZR]$/.test(k)&&!locked.includes(l)).map(([k,[,,t]])=>[k,t]));
 const context=Object.fromEntries(Object.keys(schema).map(k=>[k,p[k]]));let session;
 try{
  session=await window.LanguageModel.create({initialPrompts:[{role:'system',content:'You are a precise UI designer. Output only one JSON object of changed fields. Respect keep instructions. No code or markdown. For a new design write short brand-specific content. Match the language of the request. Only use schema keys. Numeric pairs represent min and max. Use 6-digit hex for colors. Use the supplied personalStyle for every creation and requested restyling. Preserve the designer’s explicit edits and locked properties. Use the minimum changes requested.'}]});
  let response=await session.prompt(JSON.stringify({personalStyle:mixStyle(),schema,task:initial?'Create hero':'Modify hero',selection:target,current:context,request:q.slice(0,1000)}),{signal:AbortSignal.timeout(16000)});
  let obj=JSON.parse(response.slice(response.indexOf('{'),response.lastIndexOf('}')+1));delete obj.asset;delete obj.mark;delete obj.drawing;for(let k of Object.keys(obj))if(specs[k]?.[2]==='url')delete obj[k];
  return {...base,...validPatch(obj,p,locked)};
 }catch{return base}finally{session?.destroy()}
}
function palette(img){
 const c=document.createElement('canvas');c.width=92;c.height=80;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,92,80);ctx.drawImage(img,0,0,92,80);
 const data=ctx.getImageData(0,0,92,80).data,pts=[];let diff=0;
 for(let i=0;i<data.length;i+=4){pts.push(Array.from(data.slice(i,i+3)));if(i%368)diff+=Math.abs(data[i]-data[i-4])}
 const dis=(p,q)=>p.reduce((d,v,i)=>d+(v-q[i])**2,0);
 let centers=[pts[0]];
 for(let i=1;i<5;i++){let far=0,pt;for(let p of pts){let d=Math.min(...centers.map(c=>dis(p,c)));if(d>far){far=d;pt=p}}if(far<340)break;centers.push(pt)}
 let counts;
 for(let j=0;j<9;j++){
  let groups=centers.map(()=>[0,0,0,0]);
  for(let p of pts){let a=0,m=1e9;centers.forEach((c,i)=>{let d=dis(p,c);if(d<m){a=i;m=d}});for(let i=0;i<3;i++)groups[a][i]+=p[i];groups[a][3]++}
  counts=groups.map(g=>g[3]);centers=groups.map((g,i)=>g[3]?g.slice(0,3).map(x=>x/g[3]):centers[i]);
 }
 let palette=centers.map((v,i)=>({n:counts[i],color:'#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')})).sort((a,b)=>b.n-a.n).map(x=>x.color);
 const l=palette.map(light);let ratio=(Math.max(...l)+.05)/(Math.min(...l)+.05);
 const tone=light(palette[0])<.19?'Dark':'Light',density=diff/pts.length>16?'fine detail':'open shapes';
 const sat=pts.reduce((s,p)=>s+Math.max(...p)-Math.min(...p),0)/pts.length;
 let busy=Array(6).fill(0),flat=0,energy=0;
 for(let y=1;y<80;y++)for(let x=1;x<92;x++){
  let i=y*92+x,g=(Math.sqrt(dis(pts[i],pts[i-1]))+Math.sqrt(dis(pts[i],pts[i-92])))/3.46;
  if(g<4)flat++;busy[Math.floor(x*3/92)+3*Math.floor(y/40)]+=g;energy+=g
 }
 let left=busy[0]+busy[3],right=busy[2]+busy[5],top=busy[0]+busy[1]+busy[2],bottom=energy-top;
 let quiet=left<right*.69?'left':right<left*.69?'right':top<bottom*.76?'top':bottom<top*.76?'bottom':'center';
 let style=sat<12?'Monochrome':sat<42?'Muted':sat<90?'Tonal':'Vivid';
 let name=style+' '+(ratio>6?'editorial':flat>3800?'minimalism':'soft focus');
 let densityPc=Math.round(flat/7189*100);
 let placement=quiet==='center'?'Use a centered headline with generous margins.':'Put the headline on the '+quiet+' and keep the detailed area clear.';
 const details=(ratio>6?'Pair bold display type with restrained supporting text.':'Separate text from the image with a solid surface.')+' '+(densityPc>48?'Leave broad areas of open space.':'Use a tight crop and one clear focal point.');
 const prompt='Create a [format] with a '+name.toLowerCase()+' look. Use '+palette[0]+' as the base, '+(palette[1]||contrast(palette[0]))+' for secondary surfaces and '+(palette[2]||contrast(palette[0]))+' for accents. '+placement+' '+details+' Keep one primary action.';
 
 return {palette,name,prompt,placement,densityPc,quiet,desc:tone+' base · '+(ratio>5?'high contrast':'soft contrast')+' · '+density,ratio:ratio.toFixed(1)};
}

const paths={
folder:'M3 7v12a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-9L9 4H4a1 1 0 0 0-1 1v2zm0 3h18',
gear:'M10 3h4l.7 2.4 2 .9 2.3-1.1 2 3.6-2 1.6v3.2l2 1.6-2 3.6-2.3-1.1-2 .9L14 21h-4l-.7-2.4-2-.9L5 18.8l-2-3.6 2-1.6v-3.2L3 8.8l2-3.6 2.3 1.1 2-.9z M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
plus:'M5 12h14M12 5v14',x:'m6 6 12 12M6 18 18 6',Website:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M3 9h18M6 6.5h.1M9 6.5h.1',
Mobile:'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1M11 19h2',
Poster:'M5 3h14v18H5zM8 16l3-4 2 2 1-1 2 3M9 8h.1',
spark:'M9.7 4.5c1.1 5.9 2.5 7.4 8.2 8.5-5.7.9-7.1 2.7-8.2 8.4C8.7 15.7 7.2 14 1.5 13 7.2 12 8.7 10.4 9.7 4.5ZM19 2v6M16 5h6',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
more:'M5 12v.2m7-.2v.2m7-.2v.2',
history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2',
undo:'M4 10h10a6 6 0 1 1 0 12h-4M4 10l6-6m-6 6 6 6',redo:'M20 10H10a6 6 0 1 0 0 12h4M20 10l-6-6m6 6-6 6',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
unlock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0M12 14v3',
check:'m4 12 5 5 11-11',
image:'M3 4h18v16H3zM3 17l5-6 4 4 3-3 6 6M15 8h.1',
paint:'M19 15a4 4 0 0 0 3-4c0-5-5-9-10-9A10 10 0 1 0 12 22c4 0 4-2 3-4-1-2 0-3 1-3h3ZM6 12h.1M9 7h.1M14 6h.1M18 10h.1',
type:'M4 7V4h16v3M12 4v16M9 20h6',split:'M3 4h18v16H3zM12 4v16',
sliders:'M4 6h8m4 0h4M4 12h3m4 0h9M4 18h9m4 0h3M12 4h4v4h-4zm-5 6h4v4H7zm6 6h4v4h-4z',
eye:'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
copy:'M8 8h12v13H8zM16 5V3H4v14h1',help:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2.2Q12 12 12 14m0 3v.1',
pen:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',
};
function icon(id,s=18){return `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${id==='more'?3.5:1.65}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`}
const ib=(id,a,name,active=false,dis=false)=>`<button class="iconbtn ${active?'active':''}" data-do="${a}" aria-label="${esc(name)}" title="${esc(name)}" ${dis?'disabled':''}>${icon(id,19)}</button>`;
function brand(full=true){return `<button class="brand" data-do="home" aria-label="Forma home"><svg viewBox="0 0 40 40" width="34" height="34" fill="currentColor">${Array.from({length:6},(_,i)=>`<rect x="16.4" y=".7" width="7.2" height="38.6" rx="2" transform="rotate(${i*30+15} 20 20)"/>`).join('')}</svg>${full?'Forma':''}</button>`}
const dimensions=f=>f==='Mobile'?[430,850]:f==='Poster'?[900,1160]:[1200,700];
const fontFamily=f=>f==='Serif'?'Georgia, Times New Roman, serif':f==='Mono'?'Menlo, Courier New, monospace':'Helvetica Neue, Helvetica, Arial, sans-serif';
function wrapLines(s,limit,sz,font,w,spacing){
 let ctx=wrapLines.ctx??(wrapLines.ctx=document.createElement('canvas').getContext('2d'));
 ctx.font=w+' '+sz+'px '+fontFamily(font);
 let lines=[],line='';
 for(let word of s.split(/(\s+|[\u3400-\u9fff])/u).filter(Boolean)){
  if(ctx.measureText(line+word).width+(line+word).length*spacing>limit&&line.trim()){lines.push(line.trim());line=''}
  if(ctx.measureText(word).width>limit){
   for(let c of word){if(ctx.measureText(line+c).width+(line+c).length*spacing>limit&&line){lines.push(line);line=''}line+=c}
  }else line+=word;
 }if(line.trim())lines.push(line.trim());return lines;
}
function draw(p,opt={}){
 p=expandPage(p);
 const [w,h]=dimensions(p.format),id='s'+uid(),mobile=p.format==='Mobile',poster=p.format==='Poster',
 m=mobile?30:poster?58:64,scale=mobile?.58:poster?.94:1,cover=p.layout==='Cover',stack=p.layout==='Stack',
 split=!stack&&!cover,left=split&&!mobile,vertical=stack||split&&mobile,ix=left?Math.round(w*.48):0,iy=0,iw=w-ix,ih=vertical?Math.floor(h*.46):h;
 let bodyX=m,bodyW=left?ix-m*1.5:w-m*2,bodyY=vertical?ih+16:mobile?103:115,bodyH=h-bodyY-(mobile?32:55);
 let anchor={Left:'start',Right:'end',Center:'middle'}[p.align],x=bodyX+({Left:0,Right:1,Center:.5}[p.align])*bodyW;
 let arr=[],inter=!!opt.select,chosen=opt.layer,active=opt.locked||[];
 const add=(layer,html,sx,sy,sw,sh)=>{
 if(opt.links&&layer==='Button'&&p.buttonLink&&validLink(p.buttonLink))html=`<a href="${esc(p.buttonLink)}" target="_blank" rel="noopener noreferrer">${html}</a>`;
 const tr=boxMatrix(p,layer,sx+sw/2,sy+sh/2,w,h);
 if(!inter){arr.push(`<g data-name="${layer}" transform="${tr}">${html}</g>`);return}
 let stroke=chosen===layer?'#b485ff':'transparent';
 arr.push(`<g transform="${tr}" role="button" aria-label="Select ${layer.toLowerCase()}" tabindex="0" data-layer="${layer}">${html}<rect class="bound" x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="transparent" stroke="${stroke}" stroke-width="1.7" vector-effect="non-scaling-stroke" ${active.includes(layer)?'stroke-dasharray="5 3"':''}/></g>`)
 };
 const txt=(s,xx,yy,sz,c,wt=450,an='start',f='Sans',sp=0)=>`<text x="${xx}" y="${yy}" fill="${c}" font-family="${fontFamily(f)}" font-size="${sz}" letter-spacing="${sp}" font-weight="${wt}" text-anchor="${an}">${esc(s)}</text>`;
 add('Page',`<rect width="${w}" height="${h}" fill="${p.bg}"/>`,1,1,w-2,h-2);
 if(p.showImage){
  let zoom=p.zoom/100,url=typeof p.asset==='string'?p.asset:art[p.asset];
  add('Image',`<g clip-path="url(#${id})"><image xlink:href="${url}" x="${ix-(zoom-1)*iw/2}" y="${iy-(zoom-1)*ih/2}" width="${iw*zoom}" height="${ih*zoom}" preserveAspectRatio="xMidYMid ${p.frame==='Fit'?'meet':'slice'}" style="filter:grayscale(${p.gray}%)"/><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="#000" opacity="${p.shade/100}"/></g>`,ix+1,iy+1,iw-2,ih-2)
 }
 if(p.showDrawing&&p.drawing.length){
  let area=fitInk(p.drawing,iw,ih,Math.max(24,Math.min(iw,ih)*.08));
  let b=bounds(area);add('Drawing',`<g transform="translate(${ix} ${iy})">${inkSVG(area)}</g>`,ix+b.x-10,iy+b.y-10,b.w+20,b.h+20)
 }
 const ty=mobile?51:68,fs=mobile?23:31,diam=mobile?32:44;
 const cap=left?ix-m:w-m,navlinks=p.navMode==='Links',nw=navlinks?Math.min(325,(cap-m)*.55):38,nx=cap-nw,ny=ty-fs*.4;
 if(p.showBrand){
  const start=m+(p.showIcon?diam+11:0),avail=(p.showNav?nx-14:cap)-start;
  const chars=Array.from(p.brand).reduce((s,c)=>s+(/[\u3400-\u9fff]/.test(c)?1:.60),0);
  const f=Math.max(5,Math.min(fs,avail/Math.max(1,chars)));
  add('Brand',txt(p.brand,start,ny+f*.35,f,p.ink,p.brandWeight,'start',p.fontBrand,-f*.03),start-4,ny-f*.66,Math.min(avail,chars*f)+10,f*1.4);
 }
 if(p.showNav){
  let text=[p.nav1,p.nav2,p.nav3],font=Math.min(mobile?13:19,nw/Math.max(7,text.reduce((s,t)=>s+t.length*.68+1.4,0)));
  let nav=navlinks?text.map((t,i)=>{let str=txt(t,nx+nw/3*(i+.5),ny+font*.34,Math.min(font,(nw/3-6)/Math.max(t.length*.8,1)),p.navColor,500,'middle');let href=p['link'+(i+1)];return opt.links&&href&&validLink(href)?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${str}</a>`:str}).join(''):`<path d="M${cap-30} ${ny-5}h30m-30 10h30" stroke="${p.navColor}" stroke-width="2.5"/>`;
  if(opt.links&&!navlinks&&p.link1&&validLink(p.link1))nav=`<a href="${esc(p.link1)}" target="_blank" rel="noopener noreferrer">${nav}</a>`;
  add('Nav',nav,nx,ny-17,nw+5,34)
 }
 if(p.showIcon&&p.mark?.length){
  add('Icon',`<g transform="translate(${m} ${ny-diam/2}) scale(${diam/200})">${inkSVG(p.mark,p.iconInk==='Solid'?p.iconColor:'',p.markWeight/100)}</g>`,m-5,ny-diam/2-5,diam+10,diam+10)
 }
 let sz=p.size*scale,bt=scale*22+(mobile?4:0),gap=mobile?21:30,pad=mobile?24:35,bw=0,bh=0,line,desc,total;
 for(let i=0;i<60;i++){
  line=p.showTitle?wrapLines(p.title,bodyW,sz,p.font,p.weight,-sz*.048):[];
  desc=p.showText?wrapLines(p.body,Math.min(bodyW,710),bt,p.fontBody,p.bodyWeight,0):[];
  if(p.showButton){bh=(mobile?47:59)*p.scale/100;bw=Math.min(bodyW,(Array.from(p.cta).reduce((s,c)=>s+(/[\u3400-\u9fff]/.test(c)?1:.58),0)*(mobile?16:20)+pad*2)*p.scale/100)}
  total=line.length*sz*.99+(desc.length?gap*.72+desc.length*bt*1.25:0)+(bh?gap+bh:0);
  if(total<bodyH||sz<17)break;
  sz*=.93;if(sz<36)bt=Math.max(13,bt*.96);
 }
 let y=bodyY+Math.max(0,(bodyH-total)*(p.font==='Serif'&&p.size>170&&!vertical?.89:vertical?.43:.44));
 if(line.length){
  add('Title',line.map((s,i)=>txt(s,x,y+sz*(.8+i*.99),sz,p.color,p.weight,anchor,p.font,-sz*.048)).join(''),bodyX-7,y-4,bodyW+14,sz*.99*line.length+8);y+=line.length*sz*.99
 }
 if(desc.length){
  y+=gap*.72;
  add('Text',desc.map((s,i)=>txt(s,x,y+bt*(1+i*1.25),bt,p.sub,p.bodyWeight,anchor,p.fontBody)).join(''),bodyX-6,y-4,bodyW+12,desc.length*bt*1.25+8);y+=desc.length*bt*1.25
 }
 if(bh){
  y+=gap;let bx=x-bw*({start:0,middle:.5,end:1}[anchor]),fs=Math.min((mobile?16:20)*p.scale/100,(bw-22)/Math.max(1,Array.from(p.cta).reduce((s,c)=>s+(/[\u3400-\u9fff]/.test(c)?1:.56),0)));
  add('Button',`<rect x="${bx}" y="${y}" rx="${Math.min(p.corner,bh/2)}" ry="${Math.min(p.corner,bh/2)}" width="${bw}" height="${bh}" fill="${p.hue}"/>`+txt(p.cta,bx+bw/2,y+bh/2+fs*.34,fs,p.buttonAuto?contrast(p.hue):p.buttonText,500,'middle',p.buttonFont),bx-5,y-5,bw+10,bh+10)
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${opt.crop?'xMidYMid slice':'xMidYMid meet'}" style="--ratio:${w}/${h}" role="${inter?'group':'img'}" aria-label="${esc(p.name||p.title)}"><defs><clipPath id="${id}"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}"/></clipPath></defs>${arr.join('')}</svg>`
}

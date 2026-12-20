// The private studio link carries a per-run Forma token. The OpenAI key stays on the server.
const cloud = {available:false, paired:false, enabled:false, token:"", server:false};
function cloudBadge() {
  return '<button class="demoStatus" data-do="connection" title="Generation settings">'+
    (cloud.enabled ? 'OpenAI' : 'Local demo')+'</button>';
}
function refreshCloudBadge() {
  for (const button of $$('[data-do="connection"]')) button.textContent=cloud.enabled?'OpenAI':'Local demo';
}
async function connectCloud() {
  if (!/^https?:$/.test(location.protocol)) return;
  try {
    const params=new URLSearchParams(location.hash.slice(1));
    if (params.has("connect")) {
      cloud.token=params.get("connect");
      history.replaceState(null,"",location.pathname+location.search);
      try { sessionStorage.setItem("formaSession",cloud.token); } catch {}
    } else {
      try { cloud.token=sessionStorage.getItem("formaSession")||""; } catch {}
    }
    const response=await fetch("/api/status",{headers:authHeaders(),cache:"no-store"});
    if (!response.ok) return;
    const state=await response.json();
    cloud.server=true;
    Object.assign(cloud,{available:state.available,paired:state.paired,textModel:state.textModel,imageModel:state.imageModel});
    cloud.enabled=cloud.paired && cloud.available && localStorageSafe("formaCloud")!=="off";
    refreshCloudBadge();
    if (modal.open && modal.querySelector('[data-connection]')) showConnection();
  } catch { /* A static preview runs locally. */ }
}
function authHeaders() {
  return cloud.token ? {"Authorization":"Bearer "+cloud.token} : {};
}
function showConnection() {
  const ready=cloud.paired && cloud.available;
  let message=ready ? 'OpenAI receives your brief, editable settings and up to four reference thumbnails when you generate. Image variations use GPT Image and are billed to your API project.' :
    cloud.available ? 'Open the private studio link printed by the running Forma server to use its OpenAI connection.' :
    'Run python3 server.py with OPENAI_API_KEY in your Codespace or on your computer to enable OpenAI.';
  openModal('Generation settings','<div class="stack" data-connection><p>'+message+'</p>'+
    (ready?'<small>'+esc(cloud.textModel)+' · '+esc(cloud.imageModel)+'</small><button class="primary" data-do="toggleCloud">'+(cloud.enabled?'Switch to local':'Use OpenAI')+'</button>':'<button class="btn" data-do="close">Done</button>')+'</div>');
}
function switchCloud() {
  if (!cloud.paired || !cloud.available) return;
  cloud.enabled=!cloud.enabled;
  try {localStorage.setItem("formaCloud",cloud.enabled?"on":"off");}catch{}
  refreshCloudBadge();
  modal.close();
}
async function callForma(action, body) {
  let response;
  try {
    response=await fetch("/api/"+action,{method:"POST",headers:{...authHeaders(),"Content-Type":"application/json"},
      body:JSON.stringify(body),signal:AbortSignal.timeout(185000)});
  } catch {
    throw Error("The request was interrupted. Check the Forma server before retrying.");
  }
  const result=await response.json().catch(()=>({}));
  if (!response.ok) throw Error(result.error || "Forma could not reach OpenAI.");
  return result;
}
async function thumbnail(uri) {
  const img=new Image();
  img.src=uri;
  await img.decode();
  const scale=Math.min(1,480/Math.max(img.width,img.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(img.width*scale));
  canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#202025";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",.8);
}
function sketchPNG(lines,reference=false) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=360;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle=reference?"#17171b":"white";
  ctx.fillRect(0,0,360,360);
  for (const line of fitInk(lines,360,360,28)) {
    ctx.strokeStyle=reference?line.color:"#111111";
    ctx.lineWidth=line.width;
    ctx.lineCap="round";
    ctx.lineJoin="round";
    ctx.stroke(new Path2D(inkPath(line.pts,line.hard)));
  }
  return canvas.toDataURL("image/png");
}
async function styleImages(limit, ref) {
  const items=[];
  if (ref?.src) items.push({src:ref.src});
  const focused=book.find(item=>item.id===styleFocus);
  for (const item of [focused,...book].filter(Boolean)) {
    if (!items.some(other=>item===other || (item.src && item.src===other.src))) items.push(item);
    if (items.length>=limit) break;
  }
  return Promise.all(items.slice(0,limit).map(item=>item.src?thumbnail(item.src):sketchPNG(item.lines,true)));
}
async function generateDesign(brief,page,layer,locked,initial) {
  const fields={}, currentValues={};
  for (const [name,[owner,label,type]] of Object.entries(specs)) {
    if (locked.includes(owner) || type==="ink" || type==="url" || name==="format" && initial) continue;
    if (type==="asset" && (reference?.src || typeof page.asset==="string")) continue;
    const range=type==="asset"?["0 sculpture","1 architecture","2 audio","3 portrait","4 silk"]:type;
    fields[name]={label,type:range};
    currentValues[name]=page[name];
  }
  const context={task:initial?"Create":"Revise",brief:brief||"Create a design in my style.",format:page.format,
    layer,locked,fields,current:currentValues,personalStyle:mixStyle()||project?.style||null};
  const refs=await styleImages(4,initial?reference:project?.reference);
  const {changes}=await callForma("design",{context,references:refs});
  if (!Array.isArray(changes)) throw Error("The server returned an unreadable design.");
  const patch={};
  for (const {field,value} of changes) {
    if (!Object.hasOwn(fields,field) || typeof value!=="string") continue;
    const type=specs[field][2];
    if (type==="bool" && !["true","false"].includes(value)) continue;
    const numeric=type==="asset" || Array.isArray(type)&&typeof type[0]==="number";
    patch[field]=numeric?Number(value):type==="bool"?value==="true":value;
  }
  return validPatch(patch,page,locked);
}
async function generateVariations() {
  const lab=inkLab;
  if (!lab || lab.generating) return;
  if (!cloud.enabled) {
    lab.variants=makeVariants(lab.drafts,mixStyle(),lab.round++);
    lab.chosen=0;
    lab.variantSource="Local";
    updateLab();
    return;
  }
  const snapshot=JSON.stringify(lab.drafts.map(d=>d.lines));
  const sketches=lab.drafts.filter(d=>d.lines.length).map(d=>sketchPNG(d.lines));
  if (!sketches.length) return;
  lab.generating=true;
  lab.cloudError="";
  updateLab();
  try {
    const style=mixStyle()||project?.style;
    const references=await styleImages(2,project?.reference);
    const {sheet}=await callForma("icons",{sketches,references,style:style?.prompt||""});
    if (lab!==inkLab) return;
    const variants=await readIconSheet(sheet,style?.accent||lilac);
    if (lab!==inkLab) return;
    if (snapshot!==JSON.stringify(lab.drafts.map(d=>d.lines))) {
      throw Error("Your sketches changed during generation. Generate again with the latest strokes.");
    }
    lab.variants=variants;
    lab.variantSource="GPT Image";
    lab.chosen=0;
  } catch (error) {
    lab.cloudError=error.message;
  } finally {
    lab.generating=false;
    if (lab===inkLab) updateLab();
  }
}


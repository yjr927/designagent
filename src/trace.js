// Convert the four monochrome image edits into Forma's editable pen strokes.
function traceIcon(pixels, side, color) {
  const mask = new Uint8Array(side * side);
  for (let y = 2; y < side - 2; y++) {
    for (let x = 2; x < side - 2; x++) {
      const pos = y * side + x, i = pos * 4;
      mask[pos] = pixels[i + 3] > 100 && pixels[i] + pixels[i + 1] + pixels[i + 2] < 420 ? 1 : 0;
    }
  }
  const offsets = [-side, -side+1, 1, side+1, side, side-1, -1, -side-1];
  const radius = Float32Array.from(mask, on => on ? side : 0);
  for (let i = side; i < mask.length-side; i++) {
    if (mask[i]) radius[i] = Math.min(radius[i-side],radius[i-1])+1;
  }
  for (let i = mask.length-side-1; i >= side; i--) {
    if (mask[i]) radius[i] = Math.min(radius[i], radius[i+side]+1, radius[i+1]+1);
  }
  // Thin each connected shape while preserving endpoints and loops (Zhang–Suen).
  for (let pass = 0; pass < side; pass++) {
    let removed = 0;
    for (let phase = 0; phase < 2; phase++) {
      const pending = [];
      for (let p = side; p < mask.length-side; p++) {
        if (!mask[p]) continue;
        const ring = offsets.map(offset => mask[p + offset]);
        const count = ring.reduce((sum, n) => sum + n, 0);
        if (count < 2 || count > 6) continue;
        const starts = ring.filter((v,k) => !v && ring[(k+1)%8]).length;
        const [n,,e,,s,,w] = ring;
        const protectedArc = phase === 0 ? (n*e*s || e*s*w) : (n*e*w || n*s*w);
        if (starts === 1 && !protectedArc) pending.push(p);
      }
      pending.forEach(p => { mask[p] = 0; });
      removed += pending.length;
    }
    if (!removed) break;
  }
  const graph = new Map();
  mask.forEach((on,p) => {
    if (!on) return;
    const adjacent = offsets.filter((off,k) => mask[p+off] && (!(k%2) ||
      !(mask[p+offsets[k-1]] || mask[p+offsets[(k+1)%8]])));
    graph.set(p, adjacent.map(off=>p+off));
  });
  const lines = [], used = new Set();
  const edge = (a,b) => Math.min(a,b)*mask.length+Math.max(a,b);
  function emit(path) {
    const widths = path.map(p => radius[p]).sort((a,b)=>a-b);
    const width = Math.max(2, Math.min(27, 1.7*widths[Math.floor(widths.length/2)]));
    if (path.length < 3 && width < 3) return;
    const points = path.map(p => [p % side, Math.floor(p/side)]);
    lines.push({ color, width, pts:polyCut(points, 0.8) });
  }
  function walk(start, next) {
    if (used.has(edge(start,next))) return;
    const path = [start];
    let here=start;
    while (next !== undefined && !used.has(edge(here,next))) {
      used.add(edge(here,next));
      path.push(next);
      const options = graph.get(next);
      if (options.length !== 2) break;
      const previous=here;
      here=next;
      next=options.find(p=>p!==previous);
    }
    emit(path);
  }
  for (const [p,neighbors] of graph) {
    if (!neighbors.length) emit([p]);
    if (neighbors.length !== 2) neighbors.forEach(q=>walk(p,q));
  }
  for (const [p,neighbors] of graph) neighbors.forEach(q=>walk(p,q));
  if (!lines.length || !safeInk(lines)) throw Error("The image could not be traced. Try a simpler line sketch.");
  return fitInk(lines, 200, 200, 20);
}

async function readIconSheet(uri, color) {
  const image = new Image();
  image.src = uri;
  await image.decode();
  if (!image.width || image.width !== image.height) throw Error("OpenAI returned an unexpected icon sheet.");
  const side=144, half=image.width/2;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=side;
  const ctx=canvas.getContext("2d", {willReadFrequently:true});
  return ["Fluid","Angular","Bold","Blend"].map((label,index)=>{
    ctx.fillStyle="white";
    ctx.fillRect(0,0,side,side);
    ctx.drawImage(image, (index%2)*half, Math.floor(index/2)*half, half, half, 0,0,side,side);
    const lines=traceIcon(ctx.getImageData(0,0,side,side).data, side, color);
    return {label, lines, source:"GPT Image"};
  });
}


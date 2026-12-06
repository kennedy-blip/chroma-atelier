<script>
  import { onMount } from 'svelte';
  import { colorFromOklch, harmony, hexToRgb, rgbToOklch, contrastRatio, apcaLc } from '$lib/engines/colorScience.js';
  import { deltaE2000 } from '$lib/engines/deltaE.js';

  let palette = [];
  let selected = 0;
  let hue = 242;
  let lightness = 0.66;
  let chroma = 0.16;
  let harmonyMode = 'analogous';
  let format = 'HEX';
  let theme = 'obsidian';
  let activeDrawer = '';
  let toast = '';
  let locked = [];
  let auditPair = [0, 1];
  let sourceName = 'Clock-inspired';
  let imageUrl = '';
  let extracted = [];
  let artwork = '';
  let isDrawing = false;
  let points = [];
  let canvas;
  const modules = [
    { id: 'palette', name: 'Palette Lab', icon: '◉', detail: 'Sculpt perceptual color' },
    { id: 'audit', name: 'Accessibility', icon: '◌', detail: 'Contrast and vision checks' },
    { id: 'generate', name: 'Generative Canvas', icon: '✳', detail: 'Procedural artwork' },
    { id: 'extract', name: 'Extract', icon: '⌁', detail: 'Build palettes from images' },
    { id: 'tokens', name: 'Token Export', icon: '⇧', detail: 'Ship design tokens' }
  ];
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function notify(message) {
    toast = message;
    setTimeout(() => { if (toast === message) toast = ''; }, 1800);
  }
  function makePalette(baseHue=hue, L=lightness, C=chroma, mode=harmonyMode) {
    const hues = harmony(baseHue, mode, 28);
    const positions = [0, 1, 2, 3, 4];
    return positions.map((n) => {
      const h = hues[n % hues.length] + (n >= hues.length ? (n-hues.length+1)*17 : 0);
      const l = clamp(L + [0.12,0.045,0,-0.07,-0.14][n],0.28,0.88);
      const c = clamp(C + [ -0.025,0.01,0.025,-0.005,-0.035 ][n],0.04,0.28);
      return { hex: colorFromOklch(l,c,h), locked: false };
    });
  }
  function regenerate() {
    const next=makePalette();
    palette=next.map((swatch,i)=>locked[i] ? palette[i] : swatch);
    notify('Palette harmonized');
  }
  function randomize() {
    hue=Math.floor(Math.random()*360);
    lightness=0.54+Math.random()*0.22;
    chroma=0.11+Math.random()*0.11;
    regenerate();
  }
  function updateSelected() {
    if(!palette.length) return;
    const next=[...palette];
    next[selected]={...next[selected],hex:colorFromOklch(lightness,chroma,hue)};
    palette=next;
  }
  function selectSwatch(i) {
    selected=i;
    const [l,c,h]=rgbToOklch(hexToRgb(palette[i].hex));
    lightness=l; chroma=c; hue=h;
  }
  async function copyColor(hex) {
    try { await navigator.clipboard.writeText(hex); window.Capacitor?.Plugins?.AtelierHaptics?.tick?.(); notify(hex+' copied'); }
    catch { notify('Clipboard permission unavailable'); }
  }
  function toggleLock(i) {
    locked=palette.map((_,n)=>n===i?!locked[n]:!!locked[n]);
    notify(locked[i]?'Swatch locked':'Swatch unlocked');
  }
  function cycleFormat() { format=['HEX','RGB','HSL','OKLCH'][(['HEX','RGB','HSL','OKLCH'].indexOf(format)+1)%4]; }
  function readout(hex) {
    const rgb=hexToRgb(hex);
    if(format==='RGB') return 'rgb('+rgb.map(v=>Math.round(v*255)).join(', ')+')';
    if(format==='HSL') { const [h,s,l]=rgbToHslLocal(rgb); return 'hsl('+Math.round(h)+' '+Math.round(s*100)+'% '+Math.round(l*100)+'%)'; }
    if(format==='OKLCH') { const [l,c,h]=rgbToOklch(rgb); return 'oklch('+l.toFixed(3)+' '+c.toFixed(3)+' '+h.toFixed(1)+')'; }
    return hex;
  }
  function rgbToHslLocal([r,g,b]) {
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
    let h=0,s=d===0?0:d/(1-Math.abs(2*l-1));
    if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;}
    return [(h+360)%360,s,l];
  }
  function onImage(event) {
    const file=event.currentTarget.files?.[0];
    if(!file) return;
    if(!file.type.startsWith('image/')) { notify('Choose an image file'); return; }
    if(imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
      c.width=96;c.height=96;ctx.drawImage(img,0,0,96,96);
      const data=ctx.getImageData(0,0,96,96).data, bins=new Map();
      for(let i=0;i<data.length;i+=16){
        const r=data[i]>>4,g=data[i+1]>>4,b=data[i+2]>>4,key=(r<<8)|(g<<4)|b;
        const item=bins.get(key)||{r:0,g:0,b:0,n:0};
        item.r+=data[i];item.g+=data[i+1];item.b+=data[i+2];item.n++;bins.set(key,item);
      }
      extracted=[...bins.values()].sort((a,b)=>b.n-a.n).slice(0,8).map(v=>'#'+[v.r/v.n,v.g/v.n,v.b/v.n].map(x=>Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase());
      notify('Extracted '+extracted.length+' image colors');
    };
    img.src=imageUrl;
  }
  function applyExtracted() {
    if(!extracted.length) return;
    palette=extracted.slice(0,5).map(hex=>({hex,locked:false}));
    selected=0;selectSwatch(0);activeDrawer='palette';
  }
  function downloadText(name,content,type='text/plain') {
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
  }
  function exportCss() {
    const vars=palette.map((s,i)=>'  --atelier-'+(i+1)+': '+s.hex+';').join('\n');
    downloadText('chroma-atelier-tokens.css',':root {\n'+vars+'\n}\n','text/css');
    notify('CSS tokens exported');
  }
  function exportJson() {
    downloadText('chroma-atelier-palette.json',JSON.stringify({version:1,name:'Chroma Atelier palette',colors:palette.map(s=>s.hex)},null,2),'application/json');
    notify('Palette JSON exported');
  }
  function startDraw(event) {
    if(!canvas) return;
    isDrawing=true;points=[];
    const rect=canvas.getBoundingClientRect();points.push([event.clientX-rect.left,event.clientY-rect.top]);
    canvas.setPointerCapture(event.pointerId);drawLine();
  }
  function moveDraw(event) {
    if(!isDrawing) return;
    const rect=canvas.getBoundingClientRect();points.push([event.clientX-rect.left,event.clientY-rect.top]);drawLine();
  }
  function endDraw() { isDrawing=false; }
  function drawLine() {
    const ctx=canvas?.getContext('2d');if(!ctx||points.length<2)return;
    const a=points[points.length-2],b=points[points.length-1];
    ctx.strokeStyle=palette[selected]?.hex||'#8B7CFF';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  }
  function clearCanvas() { const ctx=canvas?.getContext('2d');if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);notify('Canvas cleared');} }
  function exportCanvas() { if(canvas) { const link=document.createElement('a'); link.href=canvas.toDataURL('image/png'); link.download='chroma-artwork.png'; link.click(); } }
  $: selectedHex=palette[selected]?.hex||'#8B7CFF';
  $: contrast=palette.length>1?contrastRatio(palette[auditPair[0]]?.hex||'#000000',palette[auditPair[1]]?.hex||'#FFFFFF'):1;
  $: apca=palette.length>1?apcaLc(palette[auditPair[0]]?.hex||'#000000',palette[auditPair[1]]?.hex||'#FFFFFF'):0;
  onMount(()=>{
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const gyro = window.Capacitor?.Plugins?.HueGyro;
    let gyroListener;
    if (window.Capacitor?.isNativePlatform?.() && gyro) {
      gyro.addListener('hueChange', event => { hue=event.hue; updateSelected(); })
        .then(handle => { gyroListener=handle; });
      gyro.start().catch(() => {});
    }
    const hour=new Date().getHours();
    hue=hour>=6&&hour<11?34:hour>=11&&hour<17?205:hour>=17&&hour<20?18:248;
    lightness=hour>=6&&hour<18?0.69:0.58;
    chroma=0.15;
    palette=makePalette();
    sourceName='Time-of-day palette';
    const saved=localStorage.getItem('chroma-atelier-palette');
    if(saved){try{const parsed=JSON.parse(saved);if(Array.isArray(parsed)&&parsed.length)palette=parsed;}catch{}}
    const save=()=>localStorage.setItem('chroma-atelier-palette',JSON.stringify(palette));
    window.addEventListener('beforeunload',save);
    return ()=>{window.removeEventListener('beforeunload',save);gyro?.stop?.();gyroListener?.remove?.();if(imageUrl)URL.revokeObjectURL(imageUrl);};
  });
</script>

<svelte:head>
  <title>Chroma Atelier — Color Systems Studio</title>
  <meta name="theme-color" content="#111114" />
</svelte:head>

<div class:daylight={theme==='daylight'} class:darkroom={theme==='darkroom'} class="studio-shell">
  <header class="topbar">
    <a class="brand" href="/" aria-label="Chroma Atelier home"><span class="brand-mark">✳</span><span>CHROMA<span class="brand-light"> / ATELIER</span></span></a>
    <div class="header-center"><span class="live-dot"></span> COLOR SYSTEMS STUDIO <span class="header-sep">/</span> <span class="muted">BUILD 43</span></div>
    <div class="header-actions">
      <button class="quiet-chip" on:click={()=>theme=theme==='obsidian'?'daylight':theme==='daylight'?'darkroom':'obsidian'}>{theme==='obsidian'?'◐ Obsidian':theme==='daylight'?'☼ Daylight':'◉ Darkroom'}</button>
      <a class="quiet-chip" href="/download/apk">Android APK ↗</a><button class="quiet-chip" on:click={()=>activeDrawer='tokens'}>Export ↗</button>
    </div>
  </header>

  <main class="workbench">
    <section class="canvas-stage">
      <div class="stage-topline"><span>01 / PALETTE LAB</span><span class="stage-caption">{sourceName} <i></i> LOCAL SESSION</span></div>
      <div class="hero-copy">
        <p class="eyebrow">PERCEPTUAL COLOR, MADE TANGIBLE</p>
        <h1>Find your<br/><em>color language.</em></h1>
        <p class="hero-sub">A living palette, tuned in perceptual color space.</p>
      </div>
      <div class="palette-orbit" aria-label="Active color palette">
        <div class="orbit-ring"></div>
        {#each palette as swatch,i}
          <button class:active={selected===i} class="orbit-swatch" style={'--swatch:'+swatch.hex+';--index:'+i} aria-label={'Select '+swatch.hex} on:click={()=>selectSwatch(i)} on:contextmenu={(e)=>{e.preventDefault();toggleLock(i);}}>
            <span class="swatch-lock">{locked[i]?'◆':''}</span>
          </button>
        {/each}
        <div class="orbit-center"><span>ACTIVE COLOR</span><strong>{selectedHex}</strong><small>OKLCH / D65</small></div>
      </div>
      <div class="control-panel">
        <div class="control-heading"><span>SCULPT SELECTED SWATCH</span><span class="value-label">{selectedHex}</span></div>
        <label class="slider-row"><span>HUE</span><input type="range" min="0" max="359" bind:value={hue} on:input={updateSelected}/><b>{Math.round(hue)}°</b></label>
        <label class="slider-row"><span>LIGHTNESS</span><input type="range" min="0.25" max="0.92" step="0.005" bind:value={lightness} on:input={updateSelected}/><b>{lightness.toFixed(2)}</b></label>
        <label class="slider-row"><span>CHROMA</span><input type="range" min="0" max="0.32" step="0.002" bind:value={chroma} on:input={updateSelected}/><b>{chroma.toFixed(3)}</b></label>
        <div class="control-foot"><span>OKLCh · perceptually uniform controls</span><button on:click={regenerate}>HARMONIZE ↗</button></div>
      </div>
      <div class="stage-index">C / 043 <span>•</span> COLOR STUDY</div>
    </section>

    <aside class="side-rail">
      <div class="rail-label">STUDIO MODULES <span>05</span></div>
      {#each modules as module,i}
        <button class:module-active={activeDrawer===module.id} class="module-row" on:click={()=>activeDrawer=activeDrawer===module.id?'':module.id}>
          <span class="module-number">0{i+1}</span><span class="module-icon">{module.icon}</span><span class="module-copy"><b>{module.name}</b><small>{module.detail}</small></span><span class="module-arrow">↗</span>
        </button>
      {/each}
      <div class="rail-note"><span class="live-dot"></span> LOCAL ENGINE ACTIVE <small>Changes save in this browser</small></div>
      <div class="mini-metrics"><div><small>PALETTE SIZE</small><b>{palette.length} <i>COLORS</i></b></div><div><small>SELECTED HUE</small><b>{Math.round(hue)}°</b></div></div>
    </aside>
  </main>

  <footer class="palette-dock">
    <div class="dock-title"><span>YOUR PALETTE</span><small>{palette.length} SWATCHES · RIGHT CLICK TO LOCK</small></div>
    <div class="dock-swatches">
      {#each palette as swatch,i}
        <div class:chosen={selected===i} class="dock-swatch-wrap">
          <button class="dock-swatch" style={'--swatch:'+swatch.hex} aria-label={'Copy '+swatch.hex} on:click={()=>{selectSwatch(i);copyColor(swatch.hex);}} on:contextmenu={(e)=>{e.preventDefault();toggleLock(i);}}></button>
          <span>{swatch.hex}</span>
        </div>
      {/each}
    </div>
    <button class="format-button" on:click={cycleFormat}>{format} <span>↻</span></button>
    <button class="random-button" on:click={randomize}>✳ <span>NEW PALETTE</span></button>
  </footer>

  {#if activeDrawer}
    <div class="drawer-scrim" on:click={()=>activeDrawer=''} role="presentation"></div>
    <section class="drawer">
      <div class="drawer-head"><div><span class="eyebrow">CHROMA ATELIER / MODULE</span><h2>{modules.find(m=>m.id===activeDrawer)?.name||'Studio'}</h2></div><button class="close-button" on:click={()=>activeDrawer=''} aria-label="Close module">×</button></div>
      {#if activeDrawer==='palette'}
        <p class="drawer-intro">Choose a harmony relationship. Locked colors remain untouched when the palette is regenerated.</p>
        <div class="harmony-grid">{#each ['analogous','complementary','split','triadic','tetradic','square'] as mode}<button class:chosen-mode={harmonyMode===mode} on:click={()=>{harmonyMode=mode;regenerate();}}>{mode}</button>{/each}</div>
        <div class="drawer-swatches">{#each palette as swatch,i}<button style={'--swatch:'+swatch.hex} on:click={()=>selectSwatch(i)}><b>{swatch.hex}</b><small>{locked[i]?'LOCKED':'SWATCH 0'+(i+1)}</small></button>{/each}</div>
        <p class="drawer-intro">Pairwise perceptual difference: {palette.length>1?deltaE2000(palette[0].hex,palette[1].hex).toFixed(2):'—'} ΔE00</p>
      {:else if activeDrawer==='audit'}
        <p class="drawer-intro">Evaluate two palette colors as foreground and background. WCAG 2.1 ratio and an APCA-style Lc estimate are shown side by side.</p>
        <div class="audit-selects"><label>TEXT COLOR<select bind:value={auditPair[0]}>{#each palette as s,i}<option value={i}>{s.hex}</option>{/each}</select></label><label>BACKGROUND<select bind:value={auditPair[1]}>{#each palette as s,i}<option value={i}>{s.hex}</option>{/each}</select></label></div>
        <div class="audit-preview" style={'color:'+palette[auditPair[0]]?.hex+';background:'+palette[auditPair[1]]?.hex}><b>Accessible design starts here.</b><span>Sample body text · 16 px</span></div>
        <div class="audit-results"><div><small>WCAG 2.1 CONTRAST</small><strong>{contrast.toFixed(2)}:1</strong><span>{contrast>=4.5?'AA body text':contrast>=3?'Large text only':'Needs improvement'}</span></div><div><small>APCA Lc ESTIMATE</small><strong>{apca.toFixed(1)}</strong><span>{Math.abs(apca)>=60?'Strong text contrast':'Review text sizing'}</span></div></div>
        <p class="disclaimer">APCA value is an in-app estimate; validate production typography with a standards-compliant APCA implementation before release.</p>
      {:else if activeDrawer==='generate'}
        <p class="drawer-intro">Paint a procedural study with the selected palette. Strokes are rendered locally and can be exported as PNG.</p>
        <div class="paint-toolbar"><button on:click={clearCanvas}>CLEAR</button><button on:click={exportCanvas}>EXPORT PNG ↗</button></div>
        <canvas bind:this={canvas} width="900" height="480" class="paint-canvas" on:pointerdown={startDraw} on:pointermove={moveDraw} on:pointerup={endDraw} on:pointercancel={endDraw}></canvas>
        <small class="canvas-hint">PRESS / DRAG TO PAINT · COLOR {selectedHex}</small>
      {:else if activeDrawer==='extract'}
        <p class="drawer-intro">Import an image to build a quick dominant-color study. Processing stays in your browser.</p>
        <label class="upload-zone">＋ <b>Choose an image</b><small>PNG, JPG, WEBP · processed locally<input type="file" accept="image/*" on:change={onImage}/></small></label>
        {#if imageUrl}<img class="source-preview" src={imageUrl} alt="Imported palette source"/>{/if}
        <div class="extract-swatches">{#each extracted as color,i}<button style={'--swatch:'+color} on:click={()=>copyColor(color)}><span></span><b>{color}</b></button>{/each}</div>
        {#if extracted.length}<button class="primary-action" on:click={applyExtracted}>USE EXTRACTED PALETTE ↗</button>{/if}
      {:else if activeDrawer==='tokens'}
        <p class="drawer-intro">Export your current palette into reusable design-system formats.</p>
        <div class="export-list"><button on:click={exportCss}><span><b>CSS Custom Properties</b><small>Variables for your stylesheet</small></span><strong>CSS ↗</strong></button><button on:click={exportJson}><span><b>Palette JSON</b><small>Portable palette data</small></span><strong>JSON ↗</strong></button></div>
        <div class="drawer-swatches">{#each palette as swatch,i}<div style={'--swatch:'+swatch.hex}><b>{swatch.hex}</b><small>COLOR 0{i+1}</small></div>{/each}</div>
      {/if}
    </section>
  {/if}
  {#if toast}<div class="toast">{toast}</div>{/if}
</div>

function button(label, action, pressed = false) {
  return `<button type="button" class="demo-chip" data-action="${action}" aria-pressed="${pressed}">${label}</button>`;
}
function demoHeader(title, description, status = 'LIVE EXPLORER') {
  return `<div class="demo-head"><div><h3>${title}</h3><p>${description}</p></div><span class="pill"><i class="pill-dot"></i>${status}</span></div>`;
}
function softmax(values, temperature = 1) {
  const scaled = values.map(value => value / temperature);
  const max = Math.max(...scaled);
  const exp = scaled.map(value => Math.exp(value - max));
  const total = exp.reduce((a, b) => a + b, 0);
  return exp.map(value => value / total);
}

export function mountDemo(id, element) {
  const renderers = {
    softmax: mountSoftmax,
    mlp: mountMLP,
    cnn: mountCNN,
    vit: mountViT,
    bert: mountBERT,
    convnext: mountConvNeXt
  };
  (renderers[id] || (() => { element.textContent = 'No demo available.'; }))(element);
}

function mountSoftmax(element) {
  const labels = ['0','1','2','3','4','5','6','7','8','9'];
  const presets = {
    'Digit 0': [3.2, -.4, -.9, -.8, -.5, .2, 1.1, -.6, -.7, -.4],
    'Digit 4': [-.8, -.6, .1, -.7, 3.4, -.2, -.5, -.6, .2, .3],
    'Digit 7': [-.4, -.8, -.3, -.4, -.5, .1, -.7, 3.7, .1, .2]
  };
  let logits = [...presets['Digit 7']];
  let temperature = 1;
  element.innerHTML = `
    ${demoHeader('Logits → probabilities', 'Adjust class scores and temperature to see how the distribution changes.')}
    <div class="demo-controls" id="sm-presets">${Object.keys(presets).map((name, i) => button(name, `preset-${i}`, i === 2)).join('')}</div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:16px;max-width:420px">
      <label for="sm-temp" class="mono muted" style="font-size:10px;white-space:nowrap">Temperature</label>
      <input class="demo-slider" id="sm-temp" type="range" min="0.2" max="3" step="0.1" value="1">
      <output id="sm-temp-out" class="mono" style="font-size:10px;min-width:30px">1.0</output>
    </div>
    <div class="demo-bars" id="sm-bars"></div>
    <div class="hairline-top" style="margin-top:16px;padding-top:12px;display:flex;justify-content:space-between;gap:12px;font:10px var(--mono);color:var(--muted)">
      <span>Entropy · −Σ p log₂ p</span><strong id="sm-entropy" style="color:var(--ink)">—</strong>
    </div>`;

  const bars = element.querySelector('#sm-bars');
  bars.innerHTML = labels.map((label, index) => `
    <div class="demo-bar-row"><label for="sm-logit-${index}">Class ${label}</label><input id="sm-logit-${index}" class="demo-slider" type="range" min="-3" max="5" step="0.1" value="${logits[index]}"><span id="sm-prob-${index}" style="text-align:right">—</span><div class="demo-bar-track" style="grid-column:2 / 4"><div class="demo-bar-fill" id="sm-fill-${index}" style="width:0%"></div></div></div>`).join('');

  function update() {
    const probabilities = softmax(logits, temperature);
    const entropy = -probabilities.reduce((sum, value) => sum + (value > 1e-12 ? value * Math.log2(value) : 0), 0);
    element.querySelector('#sm-temp-out').textContent = temperature.toFixed(1);
    element.querySelector('#sm-entropy').textContent = `${entropy.toFixed(2)} bits`;
    labels.forEach((_, index) => {
      element.querySelector(`#sm-logit-${index}`).value = logits[index];
      element.querySelector(`#sm-prob-${index}`).textContent = `${(probabilities[index] * 100).toFixed(1)}%`;
      element.querySelector(`#sm-fill-${index}`).style.width = `${probabilities[index] * 100}%`;
    });
  }
  labels.forEach((_, index) => element.querySelector(`#sm-logit-${index}`).addEventListener('input', event => {
    logits[index] = Number(event.target.value);
    element.querySelectorAll('#sm-presets [data-action]').forEach(item => item.setAttribute('aria-pressed', 'false'));
    update();
  }));
  element.querySelector('#sm-temp').addEventListener('input', event => { temperature = Number(event.target.value); update(); });
  element.querySelector('#sm-presets').addEventListener('click', event => {
    const item = event.target.closest('[data-action]');
    if (!item) return;
    const index = Number(item.dataset.action.split('-')[1]);
    logits = [...presets[Object.keys(presets)[index]]];
    element.querySelectorAll('#sm-presets [data-action]').forEach(button => button.setAttribute('aria-pressed', String(button === item)));
    update();
  });
  update();
}

function mountMLP(element) {
  const modes = [
    { label: 'Linear', note: 'A single affine classifier can only divide the plane with a straight boundary. Concentric rings are not linearly separable.' },
    { label: 'Piecewise ReLU-like', note: 'Hidden nonlinear units can combine half-space responses into a piecewise boundary that encloses the inner region.' },
    { label: 'Smooth nonlinear', note: 'A smooth nonlinear representation can form a curved boundary. This is a conceptual capacity sketch, not a trained network result.' }
  ];
  let mode = 2;
  const points = [];
  for (let i = 0; i < 38; i++) {
    const angle = i / 38 * Math.PI * 2;
    points.push({ x: Math.cos(angle) * .3 + (Math.random() - .5) * .10, y: Math.sin(angle) * .3 + (Math.random() - .5) * .10, group: 1 });
    points.push({ x: Math.cos(angle) * .72 + (Math.random() - .5) * .12, y: Math.sin(angle) * .72 + (Math.random() - .5) * .12, group: 0 });
  }
  element.innerHTML = `
    ${demoHeader('Decision-boundary sketch', 'Switch the available nonlinear capacity. The same synthetic ring data stays fixed.', 'CONCEPT VIEW')}
    <div class="demo-controls" id="mlp-controls">${modes.map((item, i) => button(item.label, `mode-${i}`, i === mode)).join('')}</div>
    <div class="demo-canvas-box" style="height:260px;margin-top:13px"><canvas id="mlp-canvas" aria-label="Synthetic concentric ring data and a conceptual classifier decision boundary"></canvas></div>
    <p id="mlp-note" class="muted" style="font-size:11px;line-height:1.7;margin:12px 0 0"></p>`;
  const canvas = element.querySelector('#mlp-canvas');
  const ctx = canvas.getContext('2d');
  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(280, rect.width), height = Math.max(200, rect.height);
    canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const step = 5;
    for (let py = 0; py < height; py += step) for (let px = 0; px < width; px += step) {
      const x = (px / width) * 2 - 1, y = (py / height) * 2 - 1;
      let score;
      if (mode === 0) score = x * .85 + y * .35;
      else if (mode === 1) score = .68 - (Math.abs(x) + Math.abs(y));
      else score = .52 - Math.hypot(x, y);
      const p = 1 / (1 + Math.exp(-score * 8));
      ctx.fillStyle = p > .5 ? `rgba(147,197,253,${.08 + (p - .5) * .38})` : `rgba(196,181,253,${.07 + (.5 - p) * .27})`;
      ctx.fillRect(px, py, step, step);
    }
    points.forEach(point => {
      const x = (point.x + 1) * .5 * width, y = (point.y + 1) * .5 * height;
      ctx.beginPath(); ctx.arc(x, y, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = point.group ? '#93c5fd' : '#c4b5fd'; ctx.fill();
      ctx.strokeStyle = 'rgba(8,10,15,.75)'; ctx.lineWidth = 1; ctx.stroke();
    });
    element.querySelector('#mlp-note').textContent = modes[mode].note;
    element.querySelectorAll('#mlp-controls [data-action]').forEach((button, i) => button.setAttribute('aria-pressed', String(i === mode)));
  }
  element.querySelector('#mlp-controls').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    mode = Number(button.dataset.action.split('-')[1]); draw();
  });
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas.parentElement);
}

function mountCNN(element) {
  const size = 14;
  let pixels = Array.from({ length: size }, () => Array(size).fill(0));
  let activeKernel = 'vertical';
  let pointerDrawing = false;
  let pointerPaintValue = 1;
  const kernels = {
    vertical: { title: 'Vertical edge', values: [[-1,0,1],[-2,0,2],[-1,0,1]] },
    horizontal: { title: 'Horizontal edge', values: [[-1,-2,-1],[0,0,0],[1,2,1]] },
    sharpen: { title: 'Sharpen', values: [[0,-1,0],[-1,5,-1],[0,-1,0]] },
    emboss: { title: 'Emboss', values: [[-2,-1,0],[-1,1,1],[0,1,2]] }
  };
  function preset(digit) {
    pixels = Array.from({ length: size }, () => Array(size).fill(0));
    if (digit === '7') {
      for (let col = 3; col <= 10; col++) pixels[2][col] = 1;
      for (let row = 3; row <= 11; row++) pixels[row][Math.max(3, 11 - Math.floor((row - 2) * .7))] = 1;
    } else if (digit === '0') {
      for (let row = 2; row <= 11; row++) { pixels[row][4] = 1; pixels[row][9] = 1; }
      for (let col = 4; col <= 9; col++) { pixels[2][col] = 1; pixels[11][col] = 1; }
    } else if (digit === '4') {
      for (let row = 2; row <= 7; row++) pixels[row][4] = 1;
      for (let col = 4; col <= 10; col++) pixels[7][col] = 1;
      for (let row = 2; row <= 11; row++) pixels[row][8] = 1;
    }
    drawBoard(); compute();
  }
  element.innerHTML = `
    ${demoHeader('A tiny convolution lab', 'Draw a 14×14 pattern or load a digit preset, then slide a fixed 3×3 kernel across it.')}
    <div class="demo-controls" id="cnn-presets">${button('Digit 7','seven')}${button('Digit 0','zero')}${button('Digit 4','four')}${button('Clear','clear')}</div>
    <div style="display:grid;grid-template-columns:minmax(160px, .85fr) minmax(180px, 1fr);gap:20px;align-items:start;margin-top:15px">
      <div><div class="mono muted" style="font-size:10px;margin-bottom:8px">INPUT PIXELS · CLICK OR DRAG</div><div id="cnn-board" class="pixel-board" role="group" aria-label="14 by 14 drawable pixel grid"></div></div>
      <div>
        <div class="mono muted" style="font-size:10px;margin-bottom:8px">KERNEL</div>
        <label class="sr-only" for="cnn-kernel">Choose convolution kernel</label>
        <select id="cnn-kernel" class="demo-chip" style="width:100%;margin-bottom:10px">
          <option value="vertical">Vertical edge</option><option value="horizontal">Horizontal edge</option><option value="sharpen">Sharpen</option><option value="emboss">Emboss</option>
        </select>
        <div class="kernel-grid" id="cnn-kernel-grid"></div>
        <div class="mono muted" style="font-size:10px;margin:16px 0 8px">OUTPUT FEATURE MAP · 12×12</div>
        <div id="cnn-output" class="demo-grid" style="grid-template-columns:repeat(12,1fr);width:min(100%,270px);aspect-ratio:1"></div>
        <p id="cnn-result-note" class="muted" style="font-size:10px;line-height:1.6;margin:9px 0 0"></p>
      </div>
    </div>`;
  const board = element.querySelector('#cnn-board');
  const output = element.querySelector('#cnn-output');
  function drawBoard() {
    board.innerHTML = pixels.flatMap((row, r) => row.map((value, c) => `<button type="button" class="pixel-cell ${value ? 'on' : ''}" data-pixel="${r},${c}" aria-label="Pixel row ${r + 1}, column ${c + 1}, ${value ? 'on' : 'off'}" aria-pressed="${Boolean(value)}"></button>`)).join('');
  }
  function toggleCell(target, value = null) {
    const coords = target?.dataset.pixel?.split(',').map(Number);
    if (!coords) return;
    const [r,c] = coords; pixels[r][c] = value === null ? 1 - pixels[r][c] : value;
    target.classList.toggle('on', Boolean(pixels[r][c]));
    target.setAttribute('aria-pressed', String(Boolean(pixels[r][c])));
    target.setAttribute('aria-label', `Pixel row ${r + 1}, column ${c + 1}, ${pixels[r][c] ? 'on' : 'off'}`);
    compute();
  }
  board.addEventListener('click', event => { const cell = event.target.closest('[data-pixel]'); if (cell && event.detail === 0) toggleCell(cell); });
  board.addEventListener('pointerdown', event => {
    const cell = event.target.closest('[data-pixel]');
    if (!cell) return;
    const [row, col] = cell.dataset.pixel.split(',').map(Number);
    pointerPaintValue = 1 - pixels[row][col];
    pointerDrawing = true;
    toggleCell(cell, pointerPaintValue);
  });
  board.addEventListener('pointerover', event => { if (!pointerDrawing) return; const cell = event.target.closest('[data-pixel]'); if (cell) toggleCell(cell, pointerPaintValue); });
  window.addEventListener('pointerup', () => { pointerDrawing = false; }, { once: false });
  function compute() {
    const kernel = kernels[activeKernel].values;
    const values = [];
    for (let row = 0; row < size - 2; row++) for (let col = 0; col < size - 2; col++) {
      let sum = 0;
      for (let kr = 0; kr < 3; kr++) for (let kc = 0; kc < 3; kc++) sum += pixels[row + kr][col + kc] * kernel[kr][kc];
      values.push(sum);
    }
    const maxAbs = Math.max(1, ...values.map(Math.abs));
    output.innerHTML = values.map(value => {
      const strength = Math.abs(value) / maxAbs;
      const alpha = .08 + strength * .82;
      const color = value >= 0 ? `rgba(59,130,246,${alpha})` : `rgba(167,139,250,${alpha})`;
      return `<div title="Activation ${value.toFixed(1)}" style="background:${color};border-radius:2px;min-width:0"></div>`;
    }).join('');
    element.querySelector('#cnn-result-note').textContent = `${kernels[activeKernel].title}: values are shown by magnitude; blue indicates positive response and lavender indicates negative response.`;
    element.querySelector('#cnn-kernel-grid').innerHTML = kernel.flat().map(value => `<div class="kernel-cell">${Number(value.toFixed(2))}</div>`).join('');
  }
  element.querySelector('#cnn-kernel').addEventListener('change', event => { activeKernel = event.target.value; compute(); });
  element.querySelector('#cnn-presets').addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    const map = { seven: '7', zero: '0', four: '4' };
    if (action === 'clear') preset('clear'); else preset(map[action]);
  });
  preset('7');
}

function mountViT(element) {
  const patchFeatures = [.12,.18,.25,.83, .14,.22,.72,.88, .19,.68,.78,.32, .08,.74,.29,.16];
  const patchColors = patchFeatures.map(value => Math.round(value * 100));
  let selected = 5;
  element.innerHTML = `
    ${demoHeader('Image patches as tokens', 'Select one patch. The sketch assigns higher attention to patches with similar toy feature values.', 'ATTENTION SKETCH')}
    <div style="display:grid;grid-template-columns:minmax(150px,.8fr) minmax(180px,1fr);gap:20px;align-items:start">
      <div><div class="mono muted" style="font-size:10px;margin-bottom:8px">4 × 4 IMAGE PATCHES</div><div id="vit-grid" class="demo-grid" style="grid-template-columns:repeat(4,1fr);width:min(100%,260px);aspect-ratio:1"></div></div>
      <div><div class="mono muted" style="font-size:10px;margin-bottom:8px">TOKEN SEQUENCE</div><div id="vit-sequence" class="demo-controls" style="margin-bottom:16px"></div><div class="mono muted" style="font-size:10px;margin-bottom:9px">ATTENTION DISTRIBUTION FROM SELECTED PATCH</div><div class="demo-bars" id="vit-bars"></div></div>
    </div>`;
  function render() {
    const query = patchFeatures[selected];
    const scores = patchFeatures.map((value, index) => Math.exp(-Math.abs(query - value) * 5 + (index === selected ? .22 : 0)));
    const sum = scores.reduce((a,b) => a + b, 0);
    const weights = scores.map(score => score / sum);
    element.querySelector('#vit-grid').innerHTML = patchFeatures.map((value, index) => `
      <button type="button" class="demo-chip" data-patch="${index}" aria-pressed="${index === selected}" style="aspect-ratio:1;padding:4px;border-radius:8px;background:rgba(147,197,253,${.08 + value * .38});border-color:${index === selected ? 'var(--blue)' : 'var(--hairline)'};color:var(--ink)">
        <span style="display:block;font:10px var(--mono)">P${index + 1}</span><span style="font:9px var(--mono);color:var(--muted)">${(weights[index] * 100).toFixed(0)}%</span>
      </button>`).join('');
    element.querySelector('#vit-sequence').innerHTML = `<span class="pill" style="color:var(--purple)">[CLS]</span>` + patchFeatures.map((_, index) => `<span class="pill" style="border-color:${index === selected ? 'var(--blue)' : 'var(--hairline)'};color:${index === selected ? 'var(--blue)' : 'var(--muted)'}">p${index + 1}</span>`).join('');
    element.querySelector('#vit-bars').innerHTML = weights.map((weight,index) => `<div class="demo-bar-row"><span>Patch ${index + 1}</span><div class="demo-bar-track"><div class="demo-bar-fill" style="width:${weight * 100}%;background:${index === selected ? 'var(--purple)' : 'var(--blue)'}"></div></div><span style="text-align:right">${(weight * 100).toFixed(1)}%</span></div>`).join('');
  }
  element.querySelector('#vit-grid').addEventListener('click', event => {
    const button = event.target.closest('[data-patch]');
    if (!button) return;
    selected = Number(button.dataset.patch); render();
  });
  render();
}

function mountBERT(element) {
  const samples = [
    { name: 'Context A', tokens: ['The','neural','network','learned','[MASK]','from','raw','pixels.'], target: 4, predictions: [['features',.62],['patterns',.19],['edges',.09],['representations',.06],['signals',.04]] },
    { name: 'Context B', tokens: ['Self-attention','connects','distant','[MASK]','in','a','single','step.'], target: 3, predictions: [['tokens',.58],['words',.21],['patches',.11],['positions',.06],['vectors',.04]] },
    { name: 'Context C', tokens: ['She','sat','by','the','river','[MASK]','watching','the','water.'], target: 5, predictions: [['bank',.74],['shore',.12],['edge',.07],['side',.04],['bend',.03]] }
  ];
  let current = 0;
  element.innerHTML = `
    ${demoHeader('Masked language modeling', 'Change the sentence and inspect candidate completions informed by context on both sides.', 'TOY EXAMPLE')}
    <div class="demo-controls" id="bert-samples">${samples.map((sample,index) => button(sample.name, `sample-${index}`, index === 0)).join('')}</div>
    <div class="demo-sentence" id="bert-sentence" style="margin-top:14px"></div>
    <div class="mono muted" style="font-size:10px;margin:14px 0 9px">ILLUSTRATIVE CANDIDATE SCORES</div><div class="demo-bars" id="bert-predictions"></div>`;
  function render() {
    const sample = samples[current];
    element.querySelectorAll('#bert-samples [data-action]').forEach((button,index) => button.setAttribute('aria-pressed', String(index === current)));
    element.querySelector('#bert-sentence').innerHTML = sample.tokens.map((token,index) => {
      const type = token === '[MASK]' ? 'mask' : index < sample.target ? 'context' : '';
      return `<span class="demo-token ${type}">${token}</span>`;
    }).join('');
    element.querySelector('#bert-predictions').innerHTML = sample.predictions.map(([word,probability]) => `
      <div class="demo-bar-row"><span>${word}</span><div class="demo-bar-track"><div class="demo-bar-fill" style="width:${probability * 100}%;background:var(--purple)"></div></div><span style="text-align:right">${(probability * 100).toFixed(0)}%</span></div>`).join('');
  }
  element.querySelector('#bert-samples').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    current = Number(button.dataset.action.split('-')[1]); render();
  });
  render();
}

function mountConvNeXt(element) {
  const steps = [
    { title: 'Patchify stem', note: 'A 4×4 stride-4 convolution creates a lower-resolution feature map at the start of the hierarchy.' },
    { title: 'Stage hierarchy', note: 'The network has four stages with downsampling between stages; the reference ConvNeXt-T uses block depths 3, 3, 9, and 3.' },
    { title: '7×7 depthwise convolution', note: 'Each channel gets its own 7×7 spatial kernel. This widens the local receptive field without mixing channels inside the depthwise operation.' },
    { title: 'Inverted bottleneck', note: 'Pointwise linear layers expand C channels to 4C, apply GELU, then project back to C.' },
    { title: 'LayerNorm + residual', note: 'A LayerNorm-centered block with LayerScale and a residual connection stabilizes the transformed features.' }
  ];
  let kernel = 7, active = 2;
  element.innerHTML = `
    ${demoHeader('Modernizing a ConvNet', 'Inspect a spatial kernel and step through the design choices in a ConvNeXt block.', 'STRUCTURE VIEW')}
    <div style="display:grid;grid-template-columns:minmax(160px,.8fr) minmax(190px,1.2fr);gap:20px;align-items:start">
      <div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:9px"><span class="mono muted" style="font-size:10px">9 × 9 FEATURE GRID</span><div class="demo-controls">${button('3×3','k3')}${button('7×7','k7',true)}</div></div><div class="feature-grid" id="cn-grid"></div><p class="muted" style="font-size:10px;line-height:1.6">Highlighted area shows the local spatial neighborhood around the center position.</p></div>
      <div><div class="mono muted" style="font-size:10px;margin-bottom:9px">RESNET-STYLE → CONVNEXT IDEAS</div><div class="demo-controls" id="cn-steps" style="flex-direction:column;align-items:stretch"></div><div class="note-box" style="margin-top:10px"><div class="note-title" id="cn-title">Design note</div><p id="cn-note"></p></div></div>
    </div>`;
  function draw() {
    const radius = Math.floor(kernel / 2);
    element.querySelector('#cn-grid').innerHTML = Array.from({length:81},(_,index) => {
      const row = Math.floor(index / 9), col = index % 9;
      const activeCell = Math.abs(row - 4) <= radius && Math.abs(col - 4) <= radius;
      const center = row === 4 && col === 4;
      return `<span class="feature-cell" title="${activeCell ? 'Inside kernel' : 'Outside kernel'}" style="background:${center ? 'var(--purple)' : activeCell ? 'color-mix(in srgb,var(--blue) 55%,var(--surface))' : 'var(--elevated)'}"></span>`;
    }).join('');
    element.querySelector('#cn-steps').innerHTML = steps.map((step,index) => `<button type="button" class="demo-chip" data-step="${index}" aria-pressed="${index === active}" style="text-align:left">0${index + 1} · ${step.title}</button>`).join('');
    element.querySelector('#cn-title').textContent = steps[active].title;
    element.querySelector('#cn-note').textContent = steps[active].note;
    element.querySelectorAll('#cn-steps [data-step]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.step) === active)));
    element.querySelectorAll('#cn-steps [data-step]').forEach(button => button.addEventListener('click', () => { active = Number(button.dataset.step); if (active === 2) kernel = 7; draw(); }));
    element.querySelectorAll('[data-action="k3"],[data-action="k7"]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.action === `k${kernel}`)));
  }
  element.querySelectorAll('[data-action="k3"],[data-action="k7"]').forEach(button => button.addEventListener('click', () => { kernel = Number(button.dataset.action.slice(1)); draw(); }));
  draw();
}

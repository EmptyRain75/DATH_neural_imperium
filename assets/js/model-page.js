import { MODELS, MODEL_MAP, EXPANSIONS } from './model-data.js';
import { mountDemo } from './demos.js';

const modelId = document.body.dataset.modelId;
const model = MODEL_MAP[modelId];
const expansion = EXPANSIONS[modelId];
const root = document.querySelector('#model-content');

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function linkCard(related) {
  return `<a class="connected-card" href="${related.id}.html"><small>${related.index} · ${esc(related.domain)}</small><strong>${esc(related.name)}</strong></a>`;
}
function resourceLink(resource) {
  return `<a class="resource-link" href="${esc(resource.url)}" target="_blank" rel="noopener noreferrer"><span><strong>${esc(resource.title)}</strong><span>${esc(resource.note)}</span></span><em>↗</em></a>`;
}

if (!model || !expansion) {
  root.innerHTML = `<section class="page-intro"><p class="eyebrow">Unknown world</p><h1>Archive entry not found.</h1><p><a class="btn" href="../index.html">Return to galaxy →</a></p></section>`;
} else {
  const connected = model.connected.map(id => MODEL_MAP[id]).filter(Boolean);
  const currentIndex = MODELS.findIndex(item => item.id === model.id);
  const previous = currentIndex > 0 ? MODELS[currentIndex - 1] : null;
  const next = currentIndex < MODELS.length - 1 ? MODELS[currentIndex + 1] : null;
  const datasetUrl = model.id === 'bert'
    ? 'https://arxiv.org/abs/1810.04805'
    : model.id === 'vit' || model.id === 'convnext'
      ? 'https://www.image-net.org/'
      : 'https://pytorch.org/vision/stable/generated/torchvision.datasets.MNIST.html';
  const datasetName = model.id === 'bert' ? 'Original pretraining corpora & task datasets' : model.id === 'vit' || model.id === 'convnext' ? 'ImageNet' : 'MNIST';

  root.innerHTML = `
    <div class="surface-station-bar"><span>IMPERIAL ARCHIVE / SURFACE RESEARCH OUTPOST · ${esc(model.index)} / ${esc(model.domain.toUpperCase())}</span><span><a href="../orbit.html?planet=${model.id}&arrival=0">↗ RETURN TO ORBIT</a> &nbsp;·&nbsp; <a href="../index.html">GALAXY</a></span></div>
    <article class="model-article">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="../index.html">Galaxy</a><span>/</span><span>Planetary archive</span><span>/</span><span>${esc(model.name)}</span></nav>
      <header class="model-hero">
        <div class="model-hero-meta"><span>${esc(model.index)}</span><span>·</span><span>${esc(model.domain)}</span><span>·</span><span>${esc(model.year)}</span><span class="pill"><i class="pill-dot"></i>${model.group === 'core' ? 'Core progression' : 'Related branch'}</span></div>
        <h1>${esc(model.fullName)}</h1>
        <p class="essence">${esc(expansion.summary)}</p>
        <p class="question">${esc(expansion.question)}</p>
      </header>
      <nav class="anchor-nav" aria-label="On this page">
        <a href="#core-tech">01 · Core tech</a><a href="#pipeline">02 · Pipeline</a><a href="#code">03 · Code</a><a href="#dataset-demo">04 · Dataset & demo</a><a href="#reading">Reading</a>
      </nav>

      <section class="content-section" id="core-tech">
        <div class="section-label">01 · Core technology</div>
        <h2>The central idea</h2>
        <p>${esc(model.coreTech)}</p>
        <div class="note-box"><div class="note-title">Why it matters</div><p>${esc(expansion.summary)}</p></div>
        <div class="equation-grid">${expansion.equations.map(eq => `<div class="equation-card"><span>${esc(eq.label)}</span><code>${esc(eq.value)}</code></div>`).join('')}</div>
        <details class="deep-notes" open>
          <summary>Deeper architectural notes <span class="muted">${model.deeperNotes.length} topics</span></summary>
          <div class="deep-notes-content">${model.deeperNotes.map(note => `<div class="deep-note"><strong>${esc(note.label)}</strong><p>${esc(note.text)}</p></div>`).join('')}</div>
        </details>
        <div class="paired-lists">
          <div class="list-panel"><h3>Keep in mind</h3><ul>${expansion.takeaways.map(item => `<li>${esc(item)}</li>`).join('')}</ul></div>
          <div class="list-panel"><h3>Common pitfalls</h3><ul>${expansion.pitfalls.map(item => `<li>${esc(item)}</li>`).join('')}</ul></div>
        </div>
      </section>

      <section class="content-section" id="pipeline">
        <div class="section-label">02 · Model pipeline</div>
        <h2>From input to output</h2>
        <p>Choose a stage to inspect what happens and how the tensor shape changes. Shapes use <code class="mono">B</code> for batch size.</p>
        <div class="pipeline-track" id="pipeline-track" aria-label="Pipeline stages"></div>
        <div class="pipeline-detail" id="pipeline-detail" aria-live="polite"></div>
      </section>

      <section class="content-section" id="code">
        <div class="section-label">03 · Reference implementation</div>
        <h2>Code / pseudocode</h2>
        <p>The PyTorch block is a readable architecture sketch, not a complete training script. The pseudocode makes the forward pass explicit.</p>
        <div class="code-toolbar">
          <div class="code-tabs" role="group" aria-label="Code format">
            <button type="button" class="code-tab" data-code-tab="pytorch" aria-pressed="true">PyTorch</button>
            <button type="button" class="code-tab" data-code-tab="pseudo" aria-pressed="false">Pseudocode</button>
          </div>
          <button type="button" class="btn" id="copy-code">Copy code ⧉</button>
        </div>
        <div class="code-block"><pre><code id="code-display"></code></pre><div class="code-caption">Python · PyTorch reference sketch · tensor comments included</div></div>
        <div class="note-box"><div class="note-title">Training context</div><p>${esc(expansion.trainingNotes)}</p></div>
      </section>

      <section class="content-section" id="dataset-demo">
        <div class="section-label">04 · Dataset & interactive demo</div>
        <h2>Make the mechanism visible</h2>
        <div class="note-box"><div class="note-title">Dataset / learning setup · ${esc(datasetName)}</div><p>${esc(expansion.datasetNotes)} <a href="${datasetUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--blue);text-decoration:underline">Dataset / source ↗</a></p></div>
        <div class="demo-shell" id="demo-mount"></div>
        <p class="demo-disclaimer">${esc(expansion.demoNote)}</p>
      </section>

      <section class="content-section" id="reading">
        <div class="section-label">Further reading</div>
        <h2>Go one layer deeper</h2>
        <div class="resource-list">${expansion.references.map(resourceLink).join('')}</div>
      </section>

      <section class="content-section">
        <div class="section-label">Connected architectures</div>
        <h2>Continue exploring</h2>
        <div class="connected-grid">${connected.map(linkCard).join('')}</div>
        <div class="page-bottom">
          ${previous ? `<a href="${previous.id}.html">← Previous · ${esc(previous.name)}</a>` : '<a href="../index.html">← Back to index</a>'}
          ${next ? `<a href="${next.id}.html">Next · ${esc(next.name)} →</a>` : '<a href="../graph.html">Explore relationship graph ↗</a>'}
        </div>
      </section>
    </article>`;

  const pipelineTrack = document.querySelector('#pipeline-track');
  const pipelineDetail = document.querySelector('#pipeline-detail');
  let activeStage = 0;
  function drawPipeline() {
    pipelineTrack.innerHTML = model.pipeline.map((stage, index) => `
      ${index ? '<span class="pipeline-arrow" aria-hidden="true">→</span>' : ''}
      <button type="button" class="pipeline-step" data-stage="${index}" aria-pressed="${index === activeStage}">
        <span class="step-index">STAGE ${String(index + 1).padStart(2, '0')}</span><strong>${esc(stage.stage)}</strong><code>${esc(stage.shape)}</code>
      </button>`).join('');
    const selected = model.pipeline[activeStage];
    pipelineDetail.innerHTML = `<div class="pipeline-detail-head"><strong>${esc(selected.stage)}</strong><code>${esc(selected.shape)}</code></div><p>${esc(selected.detail)}</p>`;
    pipelineTrack.querySelectorAll('[data-stage]').forEach(button => button.addEventListener('click', () => {
      activeStage = Number(button.dataset.stage);
      drawPipeline();
    }));
  }
  drawPipeline();

  let codeMode = 'pytorch';
  const codeDisplay = document.querySelector('#code-display');
  const codeTabs = [...document.querySelectorAll('[data-code-tab]')];
  function drawCode() {
    codeDisplay.textContent = codeMode === 'pytorch' ? model.pytorch : model.pseudocode;
    codeTabs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.codeTab === codeMode)));
  }
  codeTabs.forEach(button => button.addEventListener('click', () => { codeMode = button.dataset.codeTab; drawCode(); }));
  document.querySelector('#copy-code').addEventListener('click', () => window.atlasCopy(codeMode === 'pytorch' ? model.pytorch : model.pseudocode));
  drawCode();
  mountDemo(model.id, document.querySelector('#demo-mount'));

  if (new URLSearchParams(location.search).get('landed') === '1') {
    const arrival = document.createElement('div');
    arrival.className = 'surface-landing';
    arrival.innerHTML = `<span class="landing-ring"></span><span>PLANETARY LANDING COMPLETE · SURFACE ARCHIVE ONLINE</span>`;
    document.body.appendChild(arrival);
    requestAnimationFrame(() => arrival.classList.add('is-leaving'));
    window.setTimeout(() => arrival.remove(), 850);
  }
}

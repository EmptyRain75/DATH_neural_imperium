import { FAMILIES, getFamilyWorlds } from './world-data.js';

const canvas = document.querySelector('#galaxy-canvas');
const labelRoot = document.querySelector('[data-scene-labels]');
const loading = document.querySelector('[data-scene-loading]');
const travelOverlay = document.querySelector('[data-travel-overlay]');
let engine;

function travel(worldId) {
  travelOverlay?.classList.add('is-active');
  window.setTimeout(() => {
    location.href = `orbit.html?planet=${encodeURIComponent(worldId)}&arrival=1`;
  }, 520);
}

function buildSystemCards() {
  const root = document.querySelector('#system-grid');
  root.innerHTML = FAMILIES.map((family, index) => {
    const worlds = getFamilyWorlds(family.id);
    return `
      <article class="system-card" style="--family-color:${family.color}">
        <div class="system-card-head"><span>${family.code}</span><span>${String(index + 1).padStart(2, '0')} / 03</span></div>
        <div class="system-star-mark"><i></i><span></span><span></span></div>
        <h3>${family.name}</h3>
        <p>${family.description}</p>
        <div class="system-world-list">
          ${worlds.map(world => `<button type="button" data-go-world="${world.id}"><span class="world-index">${world.designation}</span><strong>${world.name}</strong><span class="world-arrow">↗</span></button>`).join('')}
        </div>
      </article>`;
  }).join('');
  root.querySelectorAll('[data-go-world]').forEach(button => {
    button.addEventListener('click', () => engine ? engine.travelTo(button.dataset.goWorld) : (location.href = `orbit.html?planet=${button.dataset.goWorld}&arrival=1`));
    button.addEventListener('mouseenter', () => engine?.setHotWorld(button.dataset.goWorld));
    button.addEventListener('mouseleave', () => engine?.setHotWorld(null));
  });
}

buildSystemCards();
try {
  const { SpaceEngine } = await import('./space-engine.js');
  engine = new SpaceEngine(canvas, {
    mode: 'galaxy',
    labelRoot,
    travelOverlay,
    onTravelComplete: worldId => travel(worldId)
  });
  loading?.classList.add('is-hidden');
  const returningWorld = new URLSearchParams(location.search).get('return');
  if (returningWorld) engine.returnFromWorld(returningWorld);
  document.querySelectorAll('[data-world-label]').forEach(button => {
    button.addEventListener('mouseenter', () => engine?.setHotWorld(button.dataset.worldLabel));
    button.addEventListener('mouseleave', () => engine?.setHotWorld(null));
  });
} catch (error) {
  console.error('Galaxy renderer failed:', error);
  loading?.classList.add('is-error');
  if (loading) loading.textContent = '3D MAP UNAVAILABLE · USE THE EXPEDITION REGISTER BELOW';
}

window.addEventListener('pagehide', () => engine?.dispose());

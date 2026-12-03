import { FAMILIES, WORLDS, getFamilyWorlds } from './world-data.js';

const canvas = document.querySelector('#chart-canvas');
const labels = document.querySelector('[data-scene-labels]');
const loading = document.querySelector('[data-scene-loading]');
const travelOverlay = document.querySelector('[data-travel-overlay]');
const index = document.querySelector('#chart-index');
let engine;

function travel(id) {
  travelOverlay?.classList.add('is-active');
  window.setTimeout(() => { location.href = `orbit.html?planet=${encodeURIComponent(id)}&arrival=1`; }, 520);
}

index.innerHTML = FAMILIES.map(family => `
  <article class="chart-family" style="--family-color:${family.color}">
    <header><span>${family.code}</span><h2>${family.name}</h2></header>
    <p>${family.description}</p>
    <div>${getFamilyWorlds(family.id).map(world => `<button type="button" data-chart-world="${world.id}"><span>${world.designation}</span><strong>${world.name}</strong><b>↗</b></button>`).join('')}</div>
  </article>`).join('');

try {
  const { SpaceEngine } = await import('./space-engine.js');
  engine = new SpaceEngine(canvas, { mode: 'galaxy', labelRoot: labels, centerGalaxy: true, travelOverlay, onTravelComplete: travel });
  loading?.classList.add('is-hidden');
} catch (error) {
  console.error('Star chart renderer failed:', error);
  loading?.classList.add('is-error');
  if (loading) loading.textContent = '3D CHART UNAVAILABLE · USE THE WORLD INDEX BELOW';
}

index.querySelectorAll('[data-chart-world]').forEach(button => {
  button.addEventListener('click', () => engine ? engine.travelTo(button.dataset.chartWorld) : (location.href = `orbit.html?planet=${button.dataset.chartWorld}&arrival=1`));
  button.addEventListener('mouseenter', () => engine?.setHotWorld(button.dataset.chartWorld));
  button.addEventListener('mouseleave', () => engine?.setHotWorld(null));
});

document.querySelectorAll('[data-family-filter]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-family-filter]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    engine?.setFamilyFilter(button.dataset.familyFilter);
  });
});

const search = document.querySelector('#world-search');
search?.addEventListener('input', () => {
  const value = search.value.trim().toLowerCase();
  const match = WORLDS.find(world => world.name.toLowerCase().includes(value) || world.fullName.toLowerCase().includes(value) || world.designation.toLowerCase().includes(value));
  index.querySelectorAll('[data-chart-world]').forEach(button => {
    const world = WORLDS.find(item => item.id === button.dataset.chartWorld);
    button.closest('.chart-family').classList.toggle('is-muted', !!value && !world.name.toLowerCase().includes(value) && !world.fullName.toLowerCase().includes(value) && !world.designation.toLowerCase().includes(value));
  });
  if (!value) { engine?.setFamilyFilter('all'); engine?.setHotWorld(null); }
  else if (match) {
    engine?.setFamilyFilter(match.familyId);
    engine?.setHotWorld(match.id);
  } else { engine?.setFamilyFilter('all'); engine?.setHotWorld(null); }
});
window.addEventListener('pagehide', () => engine?.dispose());

import { getWorldFromLocation } from './world-data.js';

const world = getWorldFromLocation();
const loading = document.querySelector('[data-scene-loading]');
const arrivalOverlay = document.querySelector('[data-arrival-overlay]');
const landingOverlay = document.querySelector('[data-landing-overlay]');
const departureOverlay = document.querySelector('[data-departure-overlay]');
const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };

setText('[data-orbit-designation]', world.designation);
setText('[data-orbit-family-code]', `${world.familyCode} / ${world.designation}`);
setText('[data-orbit-title]', world.name);
setText('[data-orbit-fullname]', world.fullName);
setText('[data-orbit-description]', world.essence);
setText('[data-orbit-domain]', world.domain.toUpperCase());
setText('[data-orbit-year]', world.year);
document.title = `${world.name} — Planetary Orbit | NEURAL IMPERIUM`;

let engine;
try {
  const { SpaceEngine } = await import('./space-engine.js');
  const shouldAnimateArrival = new URLSearchParams(location.search).get('arrival') !== '0';
  engine = new SpaceEngine(document.querySelector('#orbit-canvas'), {
    mode: 'orbit', worldId: world.id, startArrival: shouldAnimateArrival,
    onLand: id => { landingOverlay?.classList.add('is-active'); window.setTimeout(() => { location.href = `models/${id}.html?landed=1`; }, 520); },
    onDepart: () => { departureOverlay?.classList.add('is-active'); window.setTimeout(() => { location.href = `index.html?return=${encodeURIComponent(world.id)}`; }, 420); }
  });
  loading?.classList.add('is-hidden');
  if (shouldAnimateArrival) {
    arrivalOverlay?.classList.add('is-active');
    engine.arrive().then(() => window.setTimeout(() => arrivalOverlay?.classList.remove('is-active'), 350));
  }
} catch (error) {
  console.error('Orbital renderer failed:', error);
  loading?.classList.add('is-error');
  if (loading) loading.textContent = '3D PLANETARY VIEW UNAVAILABLE';
}

document.querySelector('[data-land-button]')?.addEventListener('click', () => engine ? engine.land() : (location.href = `models/${world.id}.html`));
document.querySelector('[data-depart-button]')?.addEventListener('click', () => engine ? engine.depart() : (location.href = 'index.html'));
window.addEventListener('pagehide', () => engine?.dispose());

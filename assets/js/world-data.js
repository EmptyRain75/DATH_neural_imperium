import { MODELS, MODEL_MAP } from './model-data.js';

export const FAMILIES = [
  {
    id: 'foundation', code: 'SYS-01', name: 'Foundational Systems', short: 'FOUNDATIONS',
    description: 'The first principles: linear class scores, probability and learned nonlinear representations.',
    color: '#8dc8ff', position: [1.0, 0.55, -3.8], type: 'blue'
  },
  {
    id: 'convolution', code: 'SYS-02', name: 'Convolutional Systems', short: 'CONVOLUTION',
    description: 'Architectures built around spatial structure, local filters and efficient visual feature hierarchies.',
    color: '#8caeff', position: [7.3, -0.95, 3.3], type: 'ice'
  },
  {
    id: 'transformer', code: 'SYS-03', name: 'Transformer Systems', short: 'TRANSFORMERS',
    description: 'Token-based representations and attention mechanisms that connect information across a sequence.',
    color: '#c4a5ff', position: [16.0, 1.45, -6.1], type: 'violet'
  }
];

const WORLD_LAYOUT = {
  softmax:  { family: 'foundation', orbit: 1.55, angle: 32, speed: 0.035, size: 0.48, terrain: 'ice', color: '#80c9ff', code: 'FND-01', tiltX: 0.58, tiltY: -0.18, flatten: 0.76 },
  mlp:      { family: 'foundation', orbit: 2.45, angle: 214, speed: 0.022, size: 0.61, terrain: 'terrestrial', color: '#80aaff', code: 'FND-02', tiltX: 0.94, tiltY: 0.22, flatten: 0.68 },
  cnn:      { family: 'convolution', orbit: 1.65, angle: 34, speed: 0.031, size: 0.61, terrain: 'ocean', color: '#6faeff', code: 'CV-01', tiltX: 0.72, tiltY: 0.36, flatten: 0.72 },
  convnext: { family: 'convolution', orbit: 2.52, angle: 218, speed: 0.019, size: 0.74, terrain: 'metal', color: '#a7b8d5', code: 'CV-02', tiltX: 1.12, tiltY: -0.28, flatten: 0.64 },
  bert:     { family: 'transformer', orbit: 1.65, angle: 145, speed: 0.028, size: 0.67, terrain: 'gas', color: '#be9bff', code: 'TR-01', tiltX: 0.42, tiltY: -0.48, flatten: 0.78 },
  vit:      { family: 'transformer', orbit: 2.52, angle: 326, speed: 0.018, size: 0.58, terrain: 'crystal', color: '#8ab9ff', code: 'TR-02', tiltX: 1.0, tiltY: 0.2, flatten: 0.66 }
};

export const WORLDS = MODELS.map(model => {
  const layout = WORLD_LAYOUT[model.id];
  const family = FAMILIES.find(item => item.id === layout.family);
  return {
    id: model.id,
    index: model.index,
    name: model.name,
    fullName: model.fullName,
    domain: model.domain,
    year: model.year,
    essence: model.essence,
    familyId: family.id,
    familyName: family.name,
    familyCode: family.code,
    designation: layout.code,
    orbit: layout.orbit,
    angle: layout.angle * Math.PI / 180,
    speed: layout.speed,
    orbitTiltX: layout.tiltX,
    orbitTiltY: layout.tiltY,
    orbitFlatten: layout.flatten,
    size: layout.size,
    terrain: layout.terrain,
    color: layout.color,
    href: `models/${model.id}.html`,
    model
  };
});

export const WORLD_MAP = Object.fromEntries(WORLDS.map(world => [world.id, world]));
export const FAMILY_MAP = Object.fromEntries(FAMILIES.map(family => [family.id, family]));

export function getFamilyWorlds(familyId) {
  return WORLDS.filter(world => world.familyId === familyId);
}

export function getWorldFromLocation(location = window.location) {
  const id = new URLSearchParams(location.search).get('planet') || 'softmax';
  return WORLD_MAP[id] || WORLD_MAP.softmax;
}

export { MODEL_MAP };

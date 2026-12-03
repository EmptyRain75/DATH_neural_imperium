import * as THREE from 'three';
import { FAMILIES, WORLDS, FAMILY_MAP } from './world-data.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function createAtmosphere(radius, color) {
  const material = new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(color) }, intensity: { value: 0.78 } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView; void main(){ vec4 mvPosition = modelViewMatrix * vec4(position,1.0); vNormal = normalize(normalMatrix * normal); vView = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition; }`,
    fragmentShader: `uniform vec3 glowColor; uniform float intensity; varying vec3 vNormal; varying vec3 vView; void main(){ float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.2); gl_FragColor = vec4(glowColor, rim * intensity); }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 48, 32), material);
  mesh.renderOrder = 3;
  return mesh;
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.12, 'rgba(190,220,255,0.7)');
  gradient.addColorStop(0.38, 'rgba(95,155,255,0.22)');
  gradient.addColorStop(1, 'rgba(40,90,180,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function addStar(scene, position, color = '#b7d8ff', radius = 0.18) {
  const group = new THREE.Group();
  group.position.copy(position);
  const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), material);
  group.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGlowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.scale.set(radius * 11, radius * 11, 1);
  group.add(glow);
  scene.add(group);
  const light = new THREE.PointLight(color, 1.6, 13, 1.7);
  light.position.copy(position);
  scene.add(light);
  return group;
}

function createShip() {
  // A clean imperial interceptor glyph: a crisp, readable triangular arrow.
  const ship = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.48);
  shape.lineTo(-0.19, -0.27);
  shape.lineTo(0, -0.13);
  shape.lineTo(0.19, -0.27);
  shape.closePath();
  const hull = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color: '#f1f7ff', side: THREE.DoubleSide, toneMapped: false })
  );
  ship.add(hull);
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(hull.geometry),
    new THREE.LineBasicMaterial({ color: '#8bdcff', transparent: true, opacity: 0.95 })
  );
  edge.position.z = 0.012;
  ship.add(edge);
  const wake = new THREE.Mesh(
    new THREE.CircleGeometry(0.10, 28),
    new THREE.MeshBasicMaterial({ color: '#84d9ff', transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  wake.position.set(0, -0.32, -0.02);
  ship.add(wake);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGlowTexture(), color: '#7dcfff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(0.85, 0.85, 1);
  glow.position.set(0, -0.33, -0.03);
  ship.add(glow);
  ship.scale.setScalar(0.95);
  return ship;
}

function makeOrbitLine(radius, color = '#7aa7d8', opacity = 0.18, segments = 160) {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const angle = i / segments * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
}

function addBlackHole(parent, color) {
  const core = new THREE.Group();
  const voidSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 40, 32), new THREE.MeshBasicMaterial({ color: '#010207' }));
  core.add(voidSphere);
  const diskA = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.055, 12, 128), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
  diskA.rotation.set(0.22, 0.16, 0.06);
  core.add(diskA);
  const diskB = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  diskB.rotation.set(0.22, 0.16, 0.06);
  core.add(diskB);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGlowTexture(), color, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(2.8, 2.8, 1);
  core.add(glow);
  const light = new THREE.PointLight(color, 0.8, 8, 1.8);
  core.add(light);
  parent.add(core);
  return core;
}

function createContourMaterial(world) {
  const accent = new THREE.Color(world.color);
  const base = new THREE.Color('#07111f');
  const seed = (world.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % 97) / 97;
  return new THREE.ShaderMaterial({
    uniforms: {
      uAccent: { value: accent },
      uBase: { value: base },
      uSeed: { value: seed },
      uGas: { value: world.terrain === 'gas' ? 1 : 0 },
      uCrystal: { value: world.terrain === 'crystal' ? 1 : 0 },
      uMetal: { value: world.terrain === 'metal' ? 1 : 0 },
      uHot: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uAccent;
      uniform vec3 uBase;
      uniform float uSeed;
      uniform float uGas;
      uniform float uCrystal;
      uniform float uMetal;
      uniform float uHot;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float value = 0.0;
        float amp = 0.55;
        for (int i = 0; i < 4; i++) {
          value += noise2(p) * amp;
          p *= 2.03;
          amp *= 0.5;
        }
        return value;
      }
      void main() {
        vec2 uv = vUv;
        float broad = fbm(uv * vec2(8.0, 4.0) + vec2(uSeed * 13.0, 2.7));
        float detail = fbm(uv * vec2(18.0, 9.0) + vec2(4.1, uSeed * 8.0));
        float field = broad * 0.78 + detail * 0.22;
        float gasBands = 0.5 + 0.5 * sin((uv.y * 42.0 + sin(uv.x * 10.0 + uSeed * 20.0) * 1.5) * 6.28318);
        field = mix(field, gasBands * 0.72 + broad * 0.28, uGas);
        field = mix(field, floor(field * 13.0) / 13.0, uCrystal);
        field += sin((uv.x * 28.0 + uv.y * 7.0) * 6.28318) * 0.025 * uMetal;

        float finePhase = fract(field * 27.0);
        float fineDistance = min(finePhase, 1.0 - finePhase);
        float fineLines = 1.0 - smoothstep(0.012, 0.045, fineDistance);
        float majorPhase = fract(field * 6.0);
        float majorDistance = min(majorPhase, 1.0 - majorPhase);
        float majorLines = 1.0 - smoothstep(0.018, 0.06, majorDistance);

        vec3 n = normalize(vNormal);
        vec3 viewDir = normalize(vView);
        vec3 lightDir = normalize(vec3(-0.42, 0.56, 0.78));
        float diffuse = 0.24 + 0.76 * max(dot(n, lightDir), 0.0);
        float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 2.35);
        vec3 terrain = mix(uBase, uBase + uAccent * 0.17, smoothstep(0.2, 0.88, field));
        terrain = mix(terrain, uAccent * 0.92, fineLines * 0.63);
        terrain = mix(terrain, vec3(0.79, 0.91, 1.0), majorLines * 0.5);
        terrain *= diffuse;
        terrain += uAccent * rim * 0.28;
        terrain += uAccent * 0.045 * uMetal;
        terrain += uAccent * uHot * 0.2;
        gl_FragColor = vec4(terrain, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.FrontSide
  });
}

function makePlanet(world, radius, seedOffset = 0) {
  const group = new THREE.Group();
  const material = createContourMaterial(world);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 112, 80), material);
  mesh.rotation.z = 0.16;
  mesh.userData.worldId = world.id;
  group.add(mesh);
  const atmosphere = createAtmosphere(radius, world.color);
  atmosphere.scale.setScalar(1.015);
  group.add(atmosphere);

  // Fine cartographic meridians are deliberately restrained; the shader draws
  // the terrain contour field at full fragment resolution instead of a raster map.
  const grid = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: world.color, transparent: true, opacity: 0.11, depthWrite: false });
  for (let i = 1; i <= 5; i++) {
    const latitude = (i / 6 - 0.5) * Math.PI;
    const r = radius * Math.cos(latitude) * 1.002;
    const y = radius * Math.sin(latitude) * 1.002;
    const points = [];
    for (let j = 0; j <= 96; j++) {
      const a = j / 96 * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMat));
  }
  for (let i = 0; i < 8; i++) {
    const longitude = i / 8 * Math.PI;
    const points = [];
    for (let j = 0; j <= 80; j++) {
      const a = -Math.PI / 2 + j / 80 * Math.PI;
      points.push(new THREE.Vector3(radius * Math.cos(a) * Math.cos(longitude) * 1.002, radius * Math.sin(a) * 1.002, radius * Math.cos(a) * Math.sin(longitude) * 1.002));
    }
    grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMat));
  }
  grid.renderOrder = 2;
  group.add(grid);

  if (world.terrain === 'gas') {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 1.25, radius * 1.72, 144), new THREE.MeshBasicMaterial({ color: '#c9a8ed', side: THREE.DoubleSide, transparent: true, opacity: 0.2, depthWrite: false }));
    ring.rotation.set(Math.PI * 0.36, 0.14, 0.1); group.add(ring);
  }
  if (world.terrain === 'crystal') {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 1.18, radius * 1.28, 144), new THREE.MeshBasicMaterial({ color: '#8bc8ff', side: THREE.DoubleSide, transparent: true, opacity: 0.24, depthWrite: false }));
    ring.rotation.set(Math.PI * 0.44, 0.1, -0.12); group.add(ring);
  }
  return { group, mesh, clouds: null, grid, radius };
}

function deterministicStars(count, radius = 65) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const r = radius * (0.55 + Math.random() * 0.45);
    const s = Math.sqrt(1 - u * u);
    positions[i * 3] = r * s * Math.cos(theta);
    positions[i * 3 + 1] = r * u;
    positions[i * 3 + 2] = r * s * Math.sin(theta);
    sizes[i] = 0.35 + Math.random() * 1.45;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  return geometry;
}

export class SpaceEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = options;
    this.mode = options.mode || 'galaxy';
    this.worldId = options.worldId || null;
    this.world = this.worldId ? WORLDS.find(item => item.id === this.worldId) || WORLDS[0] : null;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#050912', 0.007);
    this.camera = new THREE.PerspectiveCamera(this.mode === 'orbit' ? 42 : 38, 1, 0.1, 180);
    this.lookTarget = new THREE.Vector3(0, 0, 0);
    this.worldObjects = new Map();
    this.clusterObjects = new Map();
    this.labels = new Map();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(3, 3);
    this.mouseParallax = new THREE.Vector2(0, 0);
    this.mouseNdc = new THREE.Vector2();
    this.hotWorld = null;
    this.transition = null;
    this.transitioning = false;
    this.disposed = false;
    this.elapsed = 0;
    this.lastFrame = performance.now();
    this.ship = createShip();
    this.shipPath = null;
    this.shipOrbit = 0;
    this.signalWaves = [];
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement || canvas);
    this.scene.add(new THREE.HemisphereLight('#a8caff', '#111a2c', this.mode === 'orbit' ? 1.0 : 0.7));
    const keyLight = new THREE.DirectionalLight('#dceaff', this.mode === 'orbit' ? 2.2 : 1.5);
    keyLight.position.set(-7, 10, 12); this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#567fc0', 0.8); rimLight.position.set(8, -6, -7); this.scene.add(rimLight);
    this.addStarfield();
    if (this.mode === 'orbit') this.buildOrbitScene();
    else this.buildGalaxyScene();
    this.bindEvents();
    this.resize();
    this.frame();
  }

  addStarfield() {
    const geometry = deterministicStars(this.mode === 'orbit' ? 1500 : 2100, 75);
    const material = new THREE.PointsMaterial({ color: '#d7e8ff', size: 0.075, transparent: true, opacity: 0.72, sizeAttenuation: true, depthWrite: false });
    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
    const farGeometry = deterministicStars(480, 105);
    this.farStars = new THREE.Points(farGeometry, new THREE.PointsMaterial({ color: '#758db4', size: 0.045, transparent: true, opacity: 0.35, depthWrite: false }));
    this.scene.add(this.farStars);
  }

  buildGalaxyScene() {
    this.camera.position.set(this.options.centerGalaxy ? 8.1 : 0.0, 3.6, 31.5);
    this.lookTarget.set(this.options.centerGalaxy ? 8.1 : 0.0, 0, 0);
    for (const family of FAMILIES) {
      const familyGroup = new THREE.Group();
      familyGroup.position.set(...family.position);
      this.scene.add(familyGroup);
      const blackHole = addBlackHole(familyGroup, family.color);
      this.clusterObjects.set(family.id, { group: familyGroup, family, blackHole, label: null });
      const familyWorlds = WORLDS.filter(world => world.familyId === family.id);
      for (const world of familyWorlds) {
        const orbitFrame = new THREE.Group();
        orbitFrame.rotation.set(world.orbitTiltX, world.orbitTiltY, 0);
        familyGroup.add(orbitFrame);
        const orbit = makeOrbitLine(world.orbit, family.color, 0.26, 192);
        orbit.scale.y = world.orbitFlatten;
        orbitFrame.add(orbit);
        const planet = makePlanet(world, world.size, Number(world.index));
        const orbitGroup = new THREE.Group();
        orbitFrame.add(orbitGroup);
        orbitGroup.add(planet.group);
        planet.group.position.set(world.orbit, 0, 0);
        planet.group.scale.setScalar(1);
        planet.group.userData.worldId = world.id;
        orbitGroup.rotation.z = world.angle;
        orbitGroup.userData.speed = world.speed;
        orbitGroup.userData.worldId = world.id;
        orbitGroup.userData.baseAngle = world.angle;
        this.worldObjects.set(world.id, { world, familyGroup, orbitFrame, orbitGroup, planet, mesh: planet.mesh, label: null });
      }
    }
    this.createGalaxyLabels();
    this.shipPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.5, -3.8, 3.5), new THREE.Vector3(3.0, 4.8, -1.5),
      new THREE.Vector3(8.0, -4.3, 4.0), new THREE.Vector3(13.0, 4.4, -4.0),
      new THREE.Vector3(19.5, -2.8, 2.2)
    ], false, 'catmullrom', 0.42);
    this.ship.position.copy(this.shipPath.getPointAt(0.12));
    this.scene.add(this.ship);
  }

  createGalaxyLabels() {
    const root = this.options.labelRoot;
    if (!root) return;
    root.innerHTML = '';
    for (const family of FAMILIES) {
      const familyLabel = document.createElement('div');
      familyLabel.className = 'cluster-label';
      familyLabel.dataset.familyLabel = family.id;
      familyLabel.innerHTML = `<span>${family.code}</span><strong>${family.short}</strong>`;
      root.appendChild(familyLabel);
      this.clusterObjects.get(family.id).label = familyLabel;
    }
    for (const world of WORLDS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'planet-label';
      button.dataset.worldLabel = world.id;
      button.innerHTML = `<span class="planet-label-dot"></span><span>${world.name}</span>`;
      button.setAttribute('aria-label', `Travel to ${world.fullName}`);
      button.addEventListener('click', () => this.travelTo(world.id));
      root.appendChild(button);
      this.worldObjects.get(world.id).label = button;
    }
  }

  buildOrbitScene() {
    this.camera.position.set(0, 0, 27);
    this.lookTarget.set(0, 0, 0);
    const world = this.world;
    const centralLight = new THREE.PointLight(world.color, 2.2, 40, 1.45);
    centralLight.position.set(-5, 6, 10); this.scene.add(centralLight);
    this.planet = makePlanet(world, 4.15, Number(world.index) + 91);
    this.planet.group.position.set(0, 0, 0);
    this.scene.add(this.planet.group);
    this.orbitRing = makeOrbitLine(6.7, world.color, 0.3, 180);
    this.orbitRing.rotation.x = 0.22;
    this.orbitRing.scale.set(1.0, 0.72, 1);
    this.scene.add(this.orbitRing);
    const outerRing = makeOrbitLine(8.5, '#7890b2', 0.09, 180);
    outerRing.rotation.x = 0.12; outerRing.scale.y = 0.72; this.scene.add(outerRing);
    this.ship.scale.setScalar(1.0);
    this.shipOrbit = 0.5;
    this.scene.add(this.ship);
    this.ship.position.set(7.1, 0.8, 0.5);
    const beacon = new THREE.PointLight(world.color, 0.4, 16, 1.9); beacon.position.set(0, 0, 0); this.scene.add(beacon);
  }

  bindEvents() {
    this.onPointerMove = event => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointer.set(this.mouseNdc.x, this.mouseNdc.y);
      this.mouseParallax.copy(this.mouseNdc);
    };
    this.onPointerLeave = () => { this.pointer.set(3, 3); this.mouseParallax.set(0, 0); this.setHotWorld(null); };
    this.onClick = event => {
      if (this.mode !== 'galaxy' || this.transitioning) return;
      const rect = this.canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(pointer, this.camera);
      const hits = this.raycaster.intersectObjects([...this.worldObjects.values()].filter(item => item.familyGroup.visible).map(item => item.mesh), false);
      if (hits.length) {
        this.travelTo(hits[0].object.userData.worldId);
      } else {
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
        const point = this.raycaster.ray.intersectPlane(plane, new THREE.Vector3());
        if (point) this.spawnSignalWave(point);
      }
    };
    this.onWheel = event => {
      if (this.mode !== 'galaxy' || this.transitioning) return;
      event.preventDefault();
      this.camera.position.z = clamp(this.camera.position.z + Math.sign(event.deltaY) * 1.25, 18, 34);
    };
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('click', this.onClick);
    if (this.mode === 'galaxy') this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  setFamilyFilter(familyId = 'all') {
    for (const [id, item] of this.clusterObjects) {
      const visible = familyId === 'all' || id === familyId;
      item.group.visible = visible;
      if (item.label) item.label.style.display = visible ? '' : 'none';
    }
    for (const [id, item] of this.worldObjects) {
      if (item.label) item.label.style.display = familyId === 'all' || item.world.familyId === familyId ? '' : 'none';
    }
  }

  setHotWorld(id) {
    if (this.hotWorld === id) return;
    this.hotWorld = id;
    for (const [worldId, item] of this.worldObjects) {
      if (item.planet.mesh.material.uniforms?.uHot) item.planet.mesh.material.uniforms.uHot.value = id === worldId ? 1 : 0;
      item.planet.group.scale.setScalar(id === worldId ? 1.1 : 1);
      item.label?.classList.toggle('is-hot', id === worldId);
    }
  }

  updateHover() {
    if (this.mode !== 'galaxy' || this.transitioning) return;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.worldObjects.values()].filter(item => item.familyGroup.visible).map(item => item.mesh), false);
    const id = hits.length ? hits[0].object.userData.worldId : null;
    this.setHotWorld(id);
    this.canvas.style.cursor = id ? 'pointer' : 'default';
  }

  tween(duration, update, complete) {
    return new Promise(resolve => {
      this.transition = { start: performance.now(), duration, update, complete: () => { complete?.(); resolve(); } };
      this.transitioning = true;
    });
  }

  spawnSignalWave(position) {
    const group = new THREE.Group();
    group.position.copy(position);
    const shells = [];
    for (let index = 0; index < 3; index++) {
      const material = new THREE.MeshBasicMaterial({
        color: index === 0 ? '#ffffff' : '#c6e7ff',
        wireframe: true,
        transparent: true,
        opacity: index === 0 ? 0.72 : 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), material);
      shell.scale.setScalar(0.08);
      shell.position.z = index * 0.03;
      group.add(shell);
      shells.push({ mesh: shell, delay: index * 0.16, material });
    }
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGlowTexture(), color: '#f4fbff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    flash.scale.set(1.5, 1.5, 1);
    group.add(flash);
    this.scene.add(group);
    this.signalWaves.push({ group, shells, flash, elapsed: 0, duration: 2.1 });
  }

  async travelTo(worldId) {
    const target = this.worldObjects.get(worldId);
    if (!target || this.transitioning) return;
    this.scene.updateMatrixWorld(true);
    const worldPosition = target.planet.group.getWorldPosition(new THREE.Vector3());
    const startCamera = this.camera.position.clone();
    const endCamera = worldPosition.clone().add(new THREE.Vector3(-0.8, 1.4, 16.8));
    const startLook = this.lookTarget.clone();
    const endLook = worldPosition.clone();
    const startShip = this.ship.position.clone();
    const nearDestination = worldPosition.clone().add(new THREE.Vector3(-1.8, 1.1, 3.2));
    const midpoint = startShip.clone().lerp(nearDestination, 0.48).add(new THREE.Vector3(0, 2.2, -1.8));
    const flight = new THREE.CatmullRomCurve3([startShip, midpoint, nearDestination], false, 'centripetal', 0.32);
    const orientation = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 0, 1);
    document.body.classList.add('is-travelling');
    this.setHotWorld(worldId);
    await this.tween(2850, t => {
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      const progress = 0.88 * e;
      const point = flight.getPoint(progress);
      const tangent = flight.getTangent(progress).normalize();
      const heading = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      orientation.setFromAxisAngle(up, heading);
      this.ship.position.copy(point);
      this.ship.quaternion.slerp(orientation, 0.12 + e * 0.08);
      this.ship.scale.setScalar(0.9 + e * 0.14);
      this.camera.position.lerpVectors(startCamera, endCamera, e);
      this.lookTarget.lerpVectors(startLook, endLook, e);
    }, () => this.options.onTravelComplete?.(worldId));
  }

  async returnFromWorld(worldId) {
    if (this.mode !== 'galaxy' || this.transitioning) return;
    const target = this.worldObjects.get(worldId);
    if (!target) return;
    this.scene.updateMatrixWorld(true);
    const worldPosition = target.planet.group.getWorldPosition(new THREE.Vector3());
    const endCamera = this.camera.position.clone();
    const endLook = this.lookTarget.clone();
    const startCamera = worldPosition.clone().add(new THREE.Vector3(-0.6, 1.7, 12.5));
    const startShip = worldPosition.clone().add(new THREE.Vector3(2.2, 1.8, 3.3));
    const endShip = this.shipPath.getPointAt((this.elapsed * 0.012 + 0.11) % 1);
    const curve = new THREE.CatmullRomCurve3([
      startShip,
      worldPosition.clone().add(new THREE.Vector3(0.5, 5.0, 0.2)),
      endShip
    ], false, 'centripetal', 0.28);
    this.camera.position.copy(startCamera);
    this.lookTarget.copy(worldPosition);
    this.ship.position.copy(startShip);
    this.ship.scale.setScalar(1.08);
    document.body.classList.add('is-returning');
    await this.tween(2300, t => {
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      const point = curve.getPoint(e);
      const tangent = curve.getTangent(e).normalize();
      const heading = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      this.ship.position.copy(point);
      const angleDelta = Math.atan2(Math.sin(heading - this.ship.rotation.z), Math.cos(heading - this.ship.rotation.z));
      this.ship.rotation.z += angleDelta * 0.16;
      this.ship.scale.setScalar(1.08 - e * 0.18);
      this.camera.position.lerpVectors(startCamera, endCamera, e);
      this.lookTarget.lerpVectors(worldPosition, endLook, e);
    }, () => {
      document.body.classList.remove('is-returning');
      history.replaceState(null, '', 'index.html');
    });
  }

  async arrive() {
    if (this.mode !== 'orbit') return;
    const startZ = this.camera.position.z;
    const target = this.camera.aspect < 0.78 ? 18.4 : 15.0;
    const startShip = new THREE.Vector3(-1.2, 1.0, 10.8);
    const orbitX = this.camera.aspect < 0.78 ? 5.6 : 7.1;
    const orbitY = this.camera.aspect < 0.78 ? 4.45 : 5.05;
    const endShip = new THREE.Vector3(Math.cos(this.shipOrbit) * orbitX, Math.sin(this.shipOrbit) * orbitY, Math.sin(this.shipOrbit * 1.2) * 1.45);
    const flight = new THREE.CatmullRomCurve3([
      startShip,
      new THREE.Vector3(3.2, 4.4, 5.2),
      endShip
    ], false, 'centripetal', 0.3);
    this.ship.position.copy(startShip);
    document.body.classList.add('is-arriving');
    await this.tween(1850, t => {
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      const point = flight.getPoint(e);
      const tangent = flight.getTangent(e).normalize();
      this.ship.position.copy(point);
      this.ship.rotation.z = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      this.ship.scale.setScalar(1.04 - e * 0.08);
      this.camera.position.z = THREE.MathUtils.lerp(startZ, target, e);
    }, () => document.body.classList.remove('is-arriving'));
  }

  async land() {
    if (this.mode !== 'orbit' || this.transitioning) return;
    const startZ = this.camera.position.z;
    const startShip = this.ship.position.clone();
    const endShip = new THREE.Vector3(0.75, 0.55, 4.25);
    const flight = new THREE.CatmullRomCurve3([
      startShip,
      new THREE.Vector3(3.8, 2.8, 5.4),
      endShip
    ], false, 'centripetal', 0.28);
    document.body.classList.add('is-landing');
    await this.tween(2050, t => {
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      const point = flight.getPoint(e);
      const tangent = flight.getTangent(e).normalize();
      this.ship.position.copy(point);
      this.ship.rotation.z = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      this.ship.scale.setScalar(1.0 - e * 0.38);
      this.camera.position.z = THREE.MathUtils.lerp(startZ, 7.7, e);
      this.planet.group.scale.setScalar(THREE.MathUtils.lerp(1, 1.055, e));
    }, () => this.options.onLand?.(this.world.id));
  }

  async depart() {
    if (this.mode !== 'orbit' || this.transitioning) return;
    const startZ = this.camera.position.z;
    const startShip = this.ship.position.clone();
    const endShip = new THREE.Vector3(18.0, 8.5, 3.0);
    const flight = new THREE.CatmullRomCurve3([
      startShip,
      new THREE.Vector3(8.2, 6.0, 2.6),
      endShip
    ], false, 'centripetal', 0.3);
    document.body.classList.add('is-departing');
    await this.tween(2250, t => {
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      const point = flight.getPoint(e);
      const tangent = flight.getTangent(e).normalize();
      this.ship.position.copy(point);
      this.ship.rotation.z = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      this.ship.scale.setScalar(1 - e * 0.45);
      this.camera.position.z = THREE.MathUtils.lerp(startZ, 30, e);
      this.lookTarget.lerpVectors(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 0, 0), e);
    }, () => this.options.onDepart?.());
  }

  updateLabels() {
    if (this.mode !== 'galaxy' || !this.options.labelRoot) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const toScreen = (object, offsetY = 0) => {
      const point = object.getWorldPosition(new THREE.Vector3());
      point.project(this.camera);
      return { x: (point.x * 0.5 + 0.5) * rect.width, y: (-point.y * 0.5 + 0.5) * rect.height + offsetY, z: point.z };
    };
    for (const [familyId, item] of this.clusterObjects) {
      if (!item.label) continue;
      const pos = toScreen(item.group, -105);
      item.label.style.transform = `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px)`;
      item.label.style.opacity = pos.z > 1 ? '0' : '1';
    }
    for (const [id, item] of this.worldObjects) {
      if (!item.label) continue;
      const pos = toScreen(item.planet.group, 32);
      item.label.style.transform = `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px)`;
      item.label.style.opacity = pos.z > 1 ? '0' : (id === this.hotWorld ? '1' : '0.78');
    }
  }

  resize() {
    if (this.disposed) return;
    const parent = this.canvas.parentElement || this.canvas;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    if (this.mode === 'galaxy') {
      if (this.camera.aspect < 0.82) {
        const mobilePositions = { foundation: [-3.1, -3.6, -2.0], convolution: [3.2, -3.9, 2.4], transformer: [0.1, -8.2, -3.4] };
        for (const [id, item] of this.clusterObjects) item.group.position.set(...mobilePositions[id]);
        this.camera.position.set(0, -5.0, 29);
        this.lookTarget.set(0, -5.8, 0);
        this.baseCameraX = 0; this.baseCameraY = -5.8;
      } else {
        for (const [id, item] of this.clusterObjects) {
          const family = FAMILY_MAP[id];
          item.group.position.set(...family.position);
        }
        const centerX = this.options.centerGalaxy ? 8.1 : 0;
        this.camera.position.set(centerX, 3.6, 31.5);
        this.lookTarget.set(centerX, 0, 0);
        this.baseCameraX = centerX; this.baseCameraY = 3.6;
      }
    } else if (this.mode === 'orbit') {
      const compact = this.camera.aspect < 0.78;
      this.camera.position.z = this.options.startArrival ? (compact ? 30 : 27) : (compact ? 17.6 : 14.5);
      this.planet?.group.scale.setScalar(compact ? 0.88 : 1);
    }
    this.camera.updateProjectionMatrix();
  }

  frame = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;
    this.elapsed += dt;
    if (this.stars) this.stars.rotation.y += dt * 0.0018;
    if (this.farStars) this.farStars.rotation.y -= dt * 0.0007;
    if (this.mode === 'galaxy') {
      for (const item of this.clusterObjects.values()) {
        if (item.blackHole) item.blackHole.rotation.z += dt * 0.035;
      }
      for (const item of this.worldObjects.values()) {
        item.orbitGroup.rotation.z += item.orbitGroup.userData.speed * dt;
        item.planet.mesh.rotation.y += dt * (item.world.terrain === 'gas' ? 0.13 : 0.075);
        if (item.planet.grid) item.planet.grid.rotation.y += dt * 0.018;
      }
      if (!this.transitioning) {
        const point = this.shipPath.getPointAt((this.elapsed * 0.012 + 0.11) % 1);
        const tangent = this.shipPath.getTangentAt((this.elapsed * 0.012 + 0.11) % 1);
        this.ship.position.copy(point);
        this.ship.rotation.z = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      }
      this.updateHover();
      this.updateLabels();
      // Subtle cursor parallax, not free panning.
      if (!this.transitioning) {
        this.camera.position.x = (this.baseCameraX ?? 0) + this.mouseParallax.x * 0.3;
        this.camera.position.y = (this.baseCameraY ?? 0) + this.mouseParallax.y * 0.19;
      }
    } else {
      this.planet.mesh.rotation.y += dt * 0.038;
      if (this.planet.grid) this.planet.grid.rotation.y += dt * 0.012;
      if (!this.transitioning) {
        this.shipOrbit += dt * 0.22;
        const angle = this.shipOrbit;
        const orbitX = this.camera.aspect < 0.78 ? 5.6 : 7.1;
        const orbitY = this.camera.aspect < 0.78 ? 4.45 : 5.05;
        const position = new THREE.Vector3(Math.cos(angle) * orbitX, Math.sin(angle) * orbitY, Math.sin(angle * 1.2) * 1.45);
        this.ship.position.copy(position);
        this.ship.rotation.z = Math.atan2(-Math.sin(angle) * orbitY, -Math.cos(angle) * orbitX) - Math.PI / 2;
      }
    }
    if (this.signalWaves.length) {
      for (let i = this.signalWaves.length - 1; i >= 0; i--) {
        const wave = this.signalWaves[i];
        wave.elapsed += dt;
        const t = clamp(wave.elapsed / wave.duration, 0, 1);
        for (const shell of wave.shells) {
          const local = clamp((t - shell.delay) / (1 - shell.delay), 0, 1);
          shell.mesh.scale.setScalar(0.08 + local * 13.5);
          shell.material.opacity = 0.7 * (1 - local) * (1 - local);
        }
        wave.flash.material.opacity = Math.max(0, 0.82 * (1 - t * 3.2));
        wave.flash.scale.setScalar(1.5 + t * 2.2);
        if (t >= 1) {
          this.scene.remove(wave.group);
          wave.group.traverse(object => {
            object.geometry?.dispose?.();
            if (object.material) {
              if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
              else object.material.dispose();
            }
          });
          this.signalWaves.splice(i, 1);
        }
      }
    }
    if (this.transition) {
      const t = clamp((performance.now() - this.transition.start) / this.transition.duration, 0, 1);
      this.transition.update(easeInOut(t));
      if (t >= 1) {
        const current = this.transition;
        this.transition = null;
        current.complete();
        this.transitioning = false;
      }
    }
    this.camera.lookAt(this.lookTarget);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.frame);
  };

  dispose() {
    this.disposed = true;
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('click', this.onClick);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.renderer.dispose();
  }
}

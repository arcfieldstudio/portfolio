/* ==========================================================================
   CEU 2147 — Persistent Fullscreen Three.js Scrollytelling Engine (Etappe 4)
   - Real Blender Cycles Vertex-AO baked into 7 Rhino assemblies (ceu-2147.glb)
   - High-res seamless procedural PBR textures:
       * Regolith-Geopolymer: rough volcanic mineral basalt (normal + roughness + albedo)
       * GRX-810+ Superalloy: fine CNC-milled directional grooves (normal + roughness)
   - 3 Live Procedural Environments with smooth scroll transitions & Free-Inspect toggle:
       * A) Small Curved Asteroid (cratered horizon + InstancedMesh rocks + stars + planet limb)
       * B) Alien Mountain Range (BTS Poster teal-slate ridges + fog + under-chassis scan/booster cone)
       * C) Architectural CAD Studio (distraction-free explosion, 1px pins, live clipping -> Paper #F7F7F4)
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
import { DRACOLoader } from './vendor/three/DRACOLoader.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const stageEl = document.getElementById('webgl-stage');
const canvasEl = document.getElementById('webgl-canvas');
const loaderEl = document.getElementById('webgl-loader');
const scrollyEl = document.getElementById('scrolly-stage');
const calloutSvg = document.getElementById('callout-svg');

if (stageEl && canvasEl) {
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth < 820;

  /* ---------------- 1. RENDERER, SCENE, IBL, FOG -------------------------- */
  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const COLOR_SPACE    = new THREE.Color(0x06090e); // Act 1: Deep Space / Asteroid
  const COLOR_MOUNTAIN = new THREE.Color(0x0b1c26); // Act 2: BTS Poster Teal-Slate Fog
  const COLOR_STUDIO   = new THREE.Color(0x0b0f14); // Act 3: CAD Obsidian
  const COLOR_PAPER    = new THREE.Color(0xf7f7f4); // Act 4-5: Swiss Daylight Paper
  const bgColor = COLOR_SPACE.clone();
  scene.background = bgColor;

  const fog = new THREE.FogExp2(0x06090e, 0.008);
  scene.fog = fog;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.52;

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.08, 90);
  camera.position.set(2.55, 1.32, 3.45);

  const controls = new OrbitControls(camera, canvasEl);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.45;
  controls.maxDistance = 6.8;
  controls.maxPolarAngle = Math.PI * 0.88;
  controls.target.set(0, 0.92, 0);
  controls.enabled = false;

  /* ---------------- 2. PROCEDURAL SEAMLESS PBR TEXTURE FACTORY ------------ */
  function hash2D(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function tileNoise(u, v, freq, seed) {
    const x = u * freq;
    const y = v * freq;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % freq) + freq) % freq;
    const y0 = ((iy % freq) + freq) % freq;
    const x1 = (x0 + 1) % freq;
    const y1 = (y0 + 1) % freq;
    const a = hash2D(x0, y0, seed);
    const b = hash2D(x1, y0, seed);
    const c = hash2D(x0, y1, seed);
    const d = hash2D(x1, y1, seed);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  }

  function makeNormalFromHeight(heightArr, size, strength) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heightArr[y * size + xp] - heightArr[y * size + xm]) * strength;
        const dy = (heightArr[yp * size + x] - heightArr[ym * size + x]) * strength;
        let nx = -dx;
        let ny = -dy;
        let nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv; ny *= inv; nz *= inv;
        const idx = (y * size + x) * 4;
        data[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  function buildRegolithPBR(size = 512) {
    const height = new Float32Array(size * size);
    const albC = document.createElement('canvas');
    const rghC = document.createElement('canvas');
    albC.width = rghC.width = size;
    albC.height = rghC.height = size;
    const albCtx = albC.getContext('2d');
    const rghCtx = rghC.getContext('2d');
    const albImg = albCtx.createImageData(size, size);
    const rghImg = rghCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Multi-octave sintered basalt + micro-pitting + mineral grain
        const n1 = tileNoise(u, v, 8, 11);
        const n2 = tileNoise(u, v, 18, 29);
        const n3 = tileNoise(u, v, 44, 53);
        const n4 = tileNoise(u, v, 110, 97);
        const pit = tileNoise(u, v, 32, 131);
        const pitCarve = pit < 0.22 ? (pit / 0.22) * 0.45 : 1.0;

        const h = (n1 * 0.36 + n2 * 0.28 + n3 * 0.22 + n4 * 0.14) * pitCarve;
        height[y * size + x] = h;

        // Warm-dark lunar basalt with fine pale mineral flecks
        const fleck = n4 > 0.86 ? 26 : 0;
        const base = 66 + h * 58 + fleck;
        const idx = (y * size + x) * 4;
        albImg.data[idx]     = Math.min(255, Math.round(base * 1.03));
        albImg.data[idx + 1] = Math.min(255, Math.round(base * 1.00));
        albImg.data[idx + 2] = Math.min(255, Math.round(base * 0.96));
        albImg.data[idx + 3] = 255;

        // Dead-matte mineral roughness: 0.84 .. 0.98
        const rVal = Math.round((0.83 + (1 - h) * 0.14) * 255);
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = rVal;
        rghImg.data[idx + 3] = 255;
      }
    }
    albCtx.putImageData(albImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);

    const map = new THREE.CanvasTexture(albC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const roughnessMap = new THREE.CanvasTexture(rghC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const normalMap = makeNormalFromHeight(height, size, 3.6);
    return { map, normalMap, roughnessMap };
  }

  function buildGRXPBR(size = 512) {
    const height = new Float32Array(size * size);
    const rghC = document.createElement('canvas');
    rghC.width = rghC.height = size;
    const rghCtx = rghC.getContext('2d');
    const rghImg = rghCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      // Precision CNC-milled linear micro-grooves + subtle machining chatter
      const groove = Math.sin(v * Math.PI * 2 * 64) * 0.5 + 0.5;
      const band = tileNoise(0.25, v, 24, 71);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const streak = tileNoise(u, v, 12, 41) * 0.35 + tileNoise(u, v * 0.15, 64, 83) * 0.25;
        const h = groove * 0.48 + band * 0.28 + streak * 0.24;
        height[y * size + x] = h;

        // Aerospace brushed titanium roughness: 0.22 .. 0.42
        const r = Math.round((0.22 + (1 - h) * 0.20) * 255);
        const idx = (y * size + x) * 4;
        rghImg.data[idx] = rghImg.data[idx + 1] = rghImg.data[idx + 2] = r;
        rghImg.data[idx + 3] = 255;
      }
    }
    rghCtx.putImageData(rghImg, 0, 0);

    const roughnessMap = new THREE.CanvasTexture(rghC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const normalMap = makeNormalFromHeight(height, size, 1.85);
    return { normalMap, roughnessMap };
  }

  const regolithPBR = buildRegolithPBR(512);
  const grxPBR = buildGRXPBR(512);

  function createSoftRadialTexture(stops) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------------- 3. CALIBRATED 3-POINT + THERMAL LIGHTING -------------- */
  const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.75); // Harsh cosmic sun key
  keyLight.position.set(4.0, 4.6, 3.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7cc8ff, 2.35); // Crisp cool silver-blue silhouette rim
  rimLight.position.set(-3.8, 2.8, -3.0);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x52718a, 0.55);
  fillLight.position.set(-1.5, -1.8, 2.4);
  scene.add(fillLight);

  // Warm molten internal core light shining out through porous shells
  const coreLight = new THREE.PointLight(0xff6018, 5.2, 2.9, 1.55);
  coreLight.position.set(0, 1.326, 0);
  scene.add(coreLight);

  // Under-chassis Scan / Booster Light (activates in Act 2 & Mountain env)
  const boosterLight = new THREE.PointLight(0xff7828, 0.0, 2.4, 1.7);
  boosterLight.position.set(0, 0.28, 0);
  scene.add(boosterLight);

  /* ---------------- 4. LIVE ENVIRONMENT A: SMALL CURVED ASTEROID ---------- */
  const envAsteroid = new THREE.Group();
  scene.add(envAsteroid);

  const AST_R = 5.4;
  const astGeo = new THREE.SphereGeometry(AST_R, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.44);
  const astPos = astGeo.attributes.position;
  const astColors = new Float32Array(astPos.count * 3);

  // Deterministic sculpted craters on the curved asteroid crest
  const craters = [
    { x: 1.55, z: 0.95, r: 0.72, d: 0.14 },
    { x: -1.45, z: 1.25, r: 0.92, d: 0.17 },
    { x: -1.85, z: -1.10, r: 0.85, d: 0.16 },
    { x: 1.80, z: -1.35, r: 0.65, d: 0.12 },
    { x: 0.25, z: 2.05, r: 0.58, d: 0.11 },
    { x: -0.55, z: -2.15, r: 0.78, d: 0.15 }
  ];

  function asteroidHeightAt(x, z) {
    const dist = Math.hypot(x, z);
    // Keep landing pad directly under the 4 feet gently leveled
    const padBlend = THREE.MathUtils.smoothstep(dist, 0.68, 1.25);
    const n = (Math.sin(x * 2.1 + z * 1.7) * 0.032 + Math.cos(x * 4.7 - z * 3.9) * 0.016 + Math.sin(x * 9.3 + z * 8.1) * 0.007) * padBlend;
    let cDisp = 0;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r;
      if (d < 1.35) {
        if (d < 1.0) {
          cDisp -= c.d * (1 - d * d);
        } else {
          const rimT = (d - 1.0) / 0.35;
          cDisp += c.d * 0.26 * Math.sin((1 - rimT) * Math.PI);
        }
      }
    }
    return n + cDisp * padBlend;
  }

  const tmpV = new THREE.Vector3();
  const astUv = astGeo.attributes.uv;
  for (let i = 0; i < astPos.count; i++) {
    tmpV.fromBufferAttribute(astPos, i);
    const disp = asteroidHeightAt(tmpV.x, tmpV.z);
    const radialScale = (AST_R + disp) / AST_R;
    tmpV.multiplyScalar(radialScale);
    astPos.setXYZ(i, tmpV.x, tmpV.y, tmpV.z);
    // Planar XZ UVs eliminate the spherical pole UV pinch beneath the CEU
    if (astUv) astUv.setXY(i, tmpV.x * 0.55, tmpV.z * 0.55);

    // Subtle dark basalt shading (darker in craters & near dropping horizon)
    const horizonFade = THREE.MathUtils.clamp((tmpV.y - AST_R * 0.45) / (AST_R * 0.55), 0.15, 1.0);
    const shade = THREE.MathUtils.clamp((0.36 + disp * 1.4) * horizonFade, 0.10, 0.62);
    astColors[i * 3]     = shade * 0.94;
    astColors[i * 3 + 1] = shade * 0.98;
    astColors[i * 3 + 2] = shade * 1.06;
  }
  astGeo.setAttribute('color', new THREE.BufferAttribute(astColors, 3));
  astGeo.computeVertexNormals();

  const astMat = new THREE.MeshStandardMaterial({
    color: 0x7c848c,
    vertexColors: true,
    normalMap: regolithPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: regolithPBR.roughnessMap,
    roughness: 0.96,
    metalness: 0.04,
    transparent: true,
    opacity: 1
  });
  const asteroidMesh = new THREE.Mesh(astGeo, astMat);
  asteroidMesh.position.y = -AST_R + 0.015;
  envAsteroid.add(asteroidMesh);

  // InstancedMesh: 88 angular regolith boulders scattered on the curved asteroid crest
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i), ry = rPos.getY(i), rz = rPos.getZ(i);
    const j = 0.72 + 0.44 * hash2D(Math.round(rx * 100), Math.round(ry * 100 + rz * 37), 211);
    rPos.setXYZ(i, rx * j, ry * j * 0.72, rz * j);
  }
  rockGeo.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4149,
    normalMap: regolithPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.94,
    metalness: 0.06,
    transparent: true,
    opacity: 1
  });
  const rockCount = 88;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const surfaceNormal = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < rockCount; i++) {
    const theta = hash2D(i, 3, 501) * Math.PI * 2;
    const phi = 0.19 + hash2D(i, 7, 509) * 0.56; // Avoid CEU footprint (phi < 0.18)
    const sx = Math.sin(phi) * Math.cos(theta) * AST_R;
    const sz = Math.sin(phi) * Math.sin(theta) * AST_R;
    const sy = Math.cos(phi) * AST_R + asteroidHeightAt(sx, sz);

    surfaceNormal.set(sx, sy, sz).normalize();
    const s = 0.04 + Math.pow(hash2D(i, 13, 521), 2.2) * 0.22;
    dummy.position.set(sx, sy - AST_R + 0.015 - s * 0.22, sz);
    dummy.quaternion.setFromUnitVectors(upVec, surfaceNormal);
    dummy.rotateY(hash2D(i, 19, 541) * Math.PI * 2);
    dummy.scale.set(s * (0.8 + hash2D(i, 23, 557) * 0.6), s * 0.75, s);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  envAsteroid.add(rockInst);

  // Crisp Cosmic Starfield
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = hash2D(i, 1, 701) * Math.PI * 2;
    const v = Math.acos(2 * hash2D(i, 2, 709) - 1);
    const r = 28 + hash2D(i, 3, 719) * 16;
    starPos[i * 3]     = r * Math.sin(v) * Math.cos(u);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(v)) - 3.5;
    starPos[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.14,
    map: createSoftRadialTexture([[0, 'rgba(240,248,255,1)'], [0.3, 'rgba(190,220,255,0.5)'], [1, 'rgba(180,210,255,0)']]),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending
  });
  const starField = new THREE.Points(starGeo, starMat);
  envAsteroid.add(starField);

  // Subtle Illuminated Planetary Limb on the Cosmic Horizon
  const planetGroup = new THREE.Group();
  const planetBodyMat = new THREE.MeshBasicMaterial({ color: 0x05080d, transparent: true, opacity: 1, fog: false });
  const planetBody = new THREE.Mesh(new THREE.SphereGeometry(7.2, 48, 32), planetBodyMat);
  planetGroup.add(planetBody);

  const limbMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0.75 } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 4.2);
        float sunSide = smoothstep(-0.15, 0.85, vNormal.x * 0.65 + vNormal.y * 0.75);
        vec3 col = mix(vec3(0.32, 0.58, 0.78), vec3(0.86, 0.94, 1.0), rim);
        gl_FragColor = vec4(col, rim * sunSide * uOpacity);
      }
    `
  });
  const planetLimb = new THREE.Mesh(new THREE.SphereGeometry(7.32, 48, 32), limbMat);
  planetGroup.add(planetLimb);
  planetGroup.position.set(-9.5, -2.6, -18.5);
  envAsteroid.add(planetGroup);

  /* ---------------- 5. LIVE ENVIRONMENT B: ALIEN MOUNTAIN RANGE (PLAKAT) -- */
  const envMountain = new THREE.Group();
  scene.add(envMountain);

  function buildRidgeRing(radius, heightScale, colorHex, seed) {
    const segs = 128;
    const geo = new THREE.CylinderGeometry(radius, radius * 1.18, heightScale, segs, 12, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const normY = (y + heightScale * 0.5) / heightScale; // 0 bottom .. 1 peak
      // Sharp jagged alpine ridges inspired by BTS Plakat
      const p1 = Math.abs(Math.sin(ang * 5 + seed)) * 0.55;
      const p2 = Math.abs(Math.sin(ang * 13 - seed * 1.7)) * 0.28;
      const p3 = Math.abs(Math.cos(ang * 27 + seed * 0.6)) * 0.14;
      const ridge = (p1 + p2 + p3) * heightScale;
      const radialPinch = 1.0 - normY * 0.12;
      pos.setXYZ(i, x * radialPinch, -1.6 + normY * ridge, z * radialPinch);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.94,
      metalness: 0.05,
      flatShading: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    return { mesh: new THREE.Mesh(geo, mat), mat };
  }

  const ridge1 = buildRidgeRing(11.5, 4.2, 0x132833, 1.3);
  const ridge2 = buildRidgeRing(19.0, 7.6, 0x10222c, 4.1);
  const ridge3 = buildRidgeRing(30.0, 12.2, 0x0b1821, 7.7);
  envMountain.add(ridge1.mesh, ridge2.mesh, ridge3.mesh);

  // Basalt shelf plateau directly beneath CEU in Mountain world
  const plateauGeo = new THREE.CircleGeometry(10.5, 72);
  plateauGeo.rotateX(-Math.PI / 2);
  const plPos = plateauGeo.attributes.position;
  for (let i = 0; i < plPos.count; i++) {
    const px = plPos.getX(i), pz = plPos.getZ(i);
    const d = Math.hypot(px, pz);
    const blend = THREE.MathUtils.smoothstep(d, 0.85, 2.5);
    const h = (Math.sin(px * 1.4 + pz * 1.1) * 0.16 + Math.cos(px * 3.1 - pz * 2.7) * 0.07) * blend;
    plPos.setY(i, h);
  }
  plateauGeo.computeVertexNormals();
  const plateauMat = new THREE.MeshStandardMaterial({
    color: 0x162934,
    normalMap: regolithPBR.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.95,
    metalness: 0.06,
    transparent: true,
    opacity: 0
  });
  const plateauMesh = new THREE.Mesh(plateauGeo, plateauMat);
  plateauMesh.position.y = -0.005;
  envMountain.add(plateauMesh);

  // Under-chassis Scan & Booster Volumetric Cone + Ground Pulse Ring (Act 2!)
  const scanGroup = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(0.68, 0.72, 48, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uIntensity: { value: 0.0 }, uTime: { value: 0.0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float fadeY = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float scan = 0.65 + 0.35 * sin(vUv.y * 28.0 - uTime * 5.0);
        vec3 col = mix(vec3(0.24, 0.74, 0.92), vec3(1.0, 0.48, 0.16), pow(vUv.y, 1.6));
        gl_FragColor = vec4(col, fadeY * scan * 0.34 * uIntensity);
      }
    `
  });
  const scanCone = new THREE.Mesh(coneGeo, coneMat);
  scanCone.position.y = 0.36;
  scanGroup.add(scanCone);

  const pulseRingGeo = new THREE.RingGeometry(0.42, 0.455, 64);
  pulseRingGeo.rotateX(-Math.PI / 2);
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: 0xff8c42,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  pulseRing.position.y = 0.012;
  scanGroup.add(pulseRing);
  scene.add(scanGroup);

  /* ---------------- 6. SUBTLE REGOLITH DUST MOTES & CORE HALO ------------- */
  const moteCount = 160;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const r = 0.75 + Math.random() * 2.8;
    const theta = Math.random() * Math.PI * 2;
    motePositions[i * 3]     = Math.cos(theta) * r;
    motePositions[i * 3 + 1] = 0.06 + Math.random() * 2.4;
    motePositions[i * 3 + 2] = Math.sin(theta) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.036,
    map: createSoftRadialTexture([[0, 'rgba(255,216,174,0.95)'], [0.35, 'rgba(232,124,58,0.35)'], [1, 'rgba(232,106,36,0)']]),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.5);
  const activeClipPlanes = [];

  const coreHaloMat = new THREE.SpriteMaterial({
    map: createSoftRadialTexture([[0, 'rgba(255,232,185,1)'], [0.32, 'rgba(255,104,32,0.48)'], [1, 'rgba(232,96,24,0)']]),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.position.set(0, 1.326, 0);
  coreHalo.scale.set(0.95, 0.95, 1);
  scene.add(coreHalo);

  /* ---------------- 7. LOAD GLB & BIND UPGRADED REALISTIC PBR ------------- */
  const modelPivot = new THREE.Group();
  scene.add(modelPivot);

  const parts = { outerShell: null, bayonet: null, chassis: null, core: null, legs: [] };
  const basePos = new Map();
  const baseRot = new Map();
  const clippableMaterials = [];

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./vendor/three/draco/');
  dracoLoader.setDecoderConfig({ type: 'wasm' });

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  gltfLoader.load(
    './assets/ceu-2147.glb',
    (gltf) => {
      const root = gltf.scene;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const n = (obj.name || '').toLowerCase();
        const hasVCol = Boolean(obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color);

        if (n.includes('outer_shell')) {
          const mat = new THREE.MeshStandardMaterial({
            color: 0xdad5ce, // Multiplied by baked Cycles Vertex-AO & dark basalt albedo map
            map: regolithPBR.map,
            normalMap: regolithPBR.normalMap,
            normalScale: new THREE.Vector2(1.55, 1.55),
            roughnessMap: regolithPBR.roughnessMap,
            roughness: 0.94,
            metalness: 0.05,
            vertexColors: hasVCol,
            side: THREE.DoubleSide,
            clipShadows: true,
            envMapIntensity: 0.65
          });
          obj.material = mat;
          clippableMaterials.push(mat);
          parts.outerShell = obj;
        } else if (n.includes('bayonet')) {
          const mat = new THREE.MeshStandardMaterial({
            color: 0x5c6773,
            normalMap: grxPBR.normalMap,
            normalScale: new THREE.Vector2(0.75, 0.75),
            roughnessMap: grxPBR.roughnessMap,
            roughness: 0.34,
            metalness: 0.88,
            vertexColors: hasVCol,
            side: THREE.DoubleSide,
            clipShadows: true,
            envMapIntensity: 1.35
          });
          obj.material = mat;
          clippableMaterials.push(mat);
          parts.bayonet = obj;
        } else if (n.includes('chassis') || n.includes('leg_')) {
          const isChassis = n.includes('chassis');
          const mat = new THREE.MeshStandardMaterial({
            color: isChassis ? 0x3a424c : 0x343c46,
            normalMap: grxPBR.normalMap,
            normalScale: new THREE.Vector2(0.68, 0.68),
            roughnessMap: grxPBR.roughnessMap,
            roughness: 0.32,
            metalness: 0.91,
            vertexColors: hasVCol,
            side: isChassis ? THREE.DoubleSide : THREE.FrontSide,
            clipShadows: true,
            envMapIntensity: 1.45
          });
          obj.material = mat;
          if (isChassis) {
            clippableMaterials.push(mat);
            parts.chassis = obj;
          } else {
            parts.legs.push({ obj, name: n });
          }
        } else if (n.includes('core')) {
          obj.material = new THREE.MeshStandardMaterial({
            color: 0xffba64,
            emissive: 0xff5514,
            emissiveIntensity: 3.8,
            roughness: 0.14,
            metalness: 0.0
          });
          parts.core = obj;
        }

        basePos.set(obj, obj.position.clone());
        baseRot.set(obj, obj.rotation.clone());
      });

      modelPivot.add(root);
      stageEl.classList.add('is-ready');
      if (loaderEl) loaderEl.classList.add('is-hidden');
    },
    undefined,
    (err) => {
      console.error('CEU GLB load error:', err);
      if (loaderEl) loaderEl.textContent = '3D FALLBACK · STATIC POSTER';
    }
  );

  /* ---------------- 8. 5-ACT SCROLL TIMELINE WITH 3 LIVE ENVIRONMENTS ----- */
  const KEYFRAMES = [
    // Act 1: Small Curved Asteroid (Opening)
    { p: 0.00, cam: [2.55, 1.32, 3.45], tgt: [-0.36, 0.90, 0.0], explode: 0.00, clip: 0.00, daylight: 0.00, pins: 0.00, envA: 1.00, envB: 0.00, scan: 0.00 },
    { p: 0.14, cam: [2.25, 1.20, 3.15], tgt: [-0.24, 0.88, 0.0], explode: 0.00, clip: 0.00, daylight: 0.00, pins: 0.00, envA: 0.95, envB: 0.08, scan: 0.15 },

    // Act 2: Alien Mountain Range (BTS Poster Palette) + Scan/Booster Cone
    { p: 0.25, cam: [2.72, 0.56, 2.55], tgt: [0.16, 0.68, 0.0],  explode: 0.00, clip: 0.00, daylight: 0.00, pins: 0.00, envA: 0.00, envB: 1.00, scan: 1.00 },
    { p: 0.36, cam: [-2.48, 0.84, 2.72], tgt: [-0.22, 0.88, 0.0], explode: 0.08, clip: 0.00, daylight: 0.00, pins: 0.00, envA: 0.00, envB: 1.00, scan: 0.95 },
    { p: 0.47, cam: [-2.12, 1.98, 2.48], tgt: [0.14, 1.24, 0.0],  explode: 0.05, clip: 0.00, daylight: 0.00, pins: 0.00, envA: 0.00, envB: 0.82, scan: 0.35 },

    // Act 3: Distraction-Free CAD Studio -> 7-Assembly Explosion + 1px Callout Pins
    { p: 0.58, cam: [3.10, 1.48, 3.95], tgt: [-0.28, 1.08, 0.0], explode: 0.88, clip: 0.00, daylight: 0.00, pins: 1.00, envA: 0.00, envB: 0.00, scan: 0.00 },
    { p: 0.69, cam: [2.85, 1.56, 4.10], tgt: [-0.26, 1.10, 0.0], explode: 1.00, clip: 0.00, daylight: 0.00, pins: 1.00, envA: 0.00, envB: 0.00, scan: 0.00 },

    // Act 4: Live Clipping Section through 4 Nested Shells -> Smooth Paper Handoff
    { p: 0.78, cam: [2.15, 1.48, 2.58], tgt: [-0.18, 1.18, 0.0], explode: 0.00, clip: 0.56, daylight: 0.15, pins: 0.75, envA: 0.00, envB: 0.00, scan: 0.00 },
    { p: 0.89, cam: [1.98, 1.54, 2.75], tgt: [-0.22, 1.12, 0.0], explode: 0.00, clip: 0.64, daylight: 0.92, pins: 0.45, envA: 0.00, envB: 0.00, scan: 0.00 },

    // Act 5: Daylight Studio Bridge
    { p: 1.00, cam: [2.65, 1.38, 3.30], tgt: [-0.30, 0.94, 0.0], explode: 0.00, clip: 0.00, daylight: 1.00, pins: 0.00, envA: 0.00, envB: 0.00, scan: 0.00 }
  ];

  // Smootherstep (C2 continuous acceleration/deceleration — cinema grade!)
  function smootherstep(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function sampleTimeline(p) {
    const clamped = Math.max(0, Math.min(1, p));
    let a = KEYFRAMES[0];
    let b = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (clamped >= KEYFRAMES[i].p && clamped <= KEYFRAMES[i + 1].p) {
        a = KEYFRAMES[i];
        b = KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(1e-5, b.p - a.p);
    const t = smootherstep((clamped - a.p) / span);
    const mobile = isMobile();

    return {
      cam: [
        THREE.MathUtils.lerp(a.cam[0], b.cam[0], t) * (mobile ? 1.28 : 1),
        THREE.MathUtils.lerp(a.cam[1], b.cam[1], t),
        THREE.MathUtils.lerp(a.cam[2], b.cam[2], t) * (mobile ? 1.28 : 1)
      ],
      tgt: [
        mobile ? 0 : THREE.MathUtils.lerp(a.tgt[0], b.tgt[0], t),
        THREE.MathUtils.lerp(a.tgt[1], b.tgt[1], t),
        THREE.MathUtils.lerp(a.tgt[2], b.tgt[2], t)
      ],
      explode: THREE.MathUtils.lerp(a.explode, b.explode, t),
      clip: THREE.MathUtils.lerp(a.clip, b.clip, t),
      daylight: THREE.MathUtils.lerp(a.daylight, b.daylight, t),
      pins: THREE.MathUtils.lerp(a.pins, b.pins, t),
      envA: THREE.MathUtils.lerp(a.envA, b.envA, t),
      envB: THREE.MathUtils.lerp(a.envB, b.envB, t),
      scan: THREE.MathUtils.lerp(a.scan, b.scan, t)
    };
  }

  /* ---------------- 9. ASSEMBLY EXPLOSION & CLIPPING ---------------------- */
  function applyAssemblyTransforms(explodeAmt, clipAmt) {
    if (parts.outerShell) {
      const bp = basePos.get(parts.outerShell);
      parts.outerShell.position.set(bp.x, bp.y + explodeAmt * 0.46, bp.z);
    }
    if (parts.bayonet) {
      const bp = basePos.get(parts.bayonet);
      const br = baseRot.get(parts.bayonet);
      parts.bayonet.position.set(bp.x, bp.y - explodeAmt * 0.14, bp.z);
      parts.bayonet.rotation.set(br.x, br.y + explodeAmt * 0.72, br.z);
    }
    if (parts.chassis) {
      const bp = basePos.get(parts.chassis);
      parts.chassis.position.set(bp.x, bp.y - explodeAmt * 0.10, bp.z);
    }
    for (const leg of parts.legs) {
      const bp = basePos.get(leg.obj);
      const dist = explodeAmt * 0.28;
      let dx = 0, dz = 0;
      if (leg.name.includes('leg_px')) dx = dist;
      else if (leg.name.includes('leg_nx')) dx = -dist;
      else if (leg.name.includes('leg_py')) dz = -dist;
      else if (leg.name.includes('leg_ny')) dz = dist;
      leg.obj.position.set(bp.x + dx, bp.y - explodeAmt * 0.08, bp.z + dz);
    }

    const shouldClip = clipAmt > 0.015;
    if (shouldClip) {
      clipPlane.constant = THREE.MathUtils.lerp(1.94, 0.74, clipAmt);
      if (activeClipPlanes.length === 0) activeClipPlanes.push(clipPlane);
    } else if (activeClipPlanes.length > 0) {
      activeClipPlanes.length = 0;
    }

    for (const mat of clippableMaterials) {
      if (mat.clippingPlanes !== activeClipPlanes) {
        mat.clippingPlanes = activeClipPlanes;
        mat.needsUpdate = true;
      }
    }
  }

  function applyEnvironments(wA, wB, scanAmt, elapsed) {
    // Environment A: Curved Small Asteroid
    envAsteroid.visible = wA > 0.01;
    if (envAsteroid.visible) {
      envAsteroid.position.y = (1 - wA) * -1.4;
      astMat.opacity = wA;
      rockMat.opacity = wA;
      starMat.opacity = 0.75 * wA;
      planetBodyMat.opacity = wA;
      limbMat.uniforms.uOpacity.value = 0.78 * wA;
    }

    // Environment B: Alien Mountain Range (BTS Poster)
    envMountain.visible = wB > 0.01;
    if (envMountain.visible) {
      envMountain.position.y = (1 - wB) * -2.2;
      ridge1.mat.opacity = wB;
      ridge2.mat.opacity = wB * 0.92;
      ridge3.mat.opacity = wB * 0.85;
      plateauMat.opacity = wB;
    }

    // Scan / Booster Cone + Ground Pulse Ring
    scanGroup.visible = scanAmt > 0.02;
    if (scanGroup.visible) {
      coneMat.uniforms.uIntensity.value = scanAmt;
      coneMat.uniforms.uTime.value = elapsed;
      const ringPhase = reducedMotion ? 0.45 : ((elapsed * 0.65) % 1);
      const ringScale = 0.65 + ringPhase * 1.65;
      pulseRing.scale.set(ringScale, ringScale, 1);
      pulseRingMat.opacity = Math.sin(ringPhase * Math.PI) * 0.55 * scanAmt;
      boosterLight.intensity = (2.6 + Math.sin(elapsed * 5.2) * 0.55) * scanAmt;
    } else {
      boosterLight.intensity = 0;
    }
  }

  /* ---------------- 10. 3D -> 2D PROJECTED 1PX CALLOUT PINS --------------- */
  const pinConfigs = [
    {
      id: 'pin-shell', lineId: 'line-shell', dotOuterId: 'doto-shell', dotInnerId: 'doti-shell',
      offset: [92, -32],
      anchor: (explode, clip) => {
        const rawY = 1.52 + explode * 0.46;
        const cutY = clip > 0.02 ? THREE.MathUtils.lerp(1.94, 0.74, clip) - 0.14 : 2.5;
        return new THREE.Vector3(0.48, Math.min(rawY, Math.max(0.86, cutY)), 0.16);
      }
    },
    {
      id: 'pin-core', lineId: 'line-core', dotOuterId: 'doto-core', dotInnerId: 'doti-core',
      offset: [112, 6],
      anchor: () => new THREE.Vector3(0.08, 1.32, 0.08)
    },
    {
      id: 'pin-bayonet', lineId: 'line-bayonet', dotOuterId: 'doto-bayonet', dotInnerId: 'doti-bayonet',
      offset: [104, 18],
      anchor: (explode) => new THREE.Vector3(0.24, 0.72 - explode * 0.14, 0.18)
    },
    {
      id: 'pin-legs', lineId: 'line-legs', dotOuterId: 'doto-legs', dotInnerId: 'doti-legs',
      offset: [84, 34],
      anchor: (explode) => new THREE.Vector3(0.56 + explode * 0.28, 0.36 - explode * 0.08, 0.04)
    }
  ].map((cfg) => ({
    ...cfg,
    el: document.getElementById(cfg.id),
    line: document.getElementById(cfg.lineId),
    dotOuter: document.getElementById(cfg.dotOuterId),
    dotInner: document.getElementById(cfg.dotInnerId)
  }));

  const projVec = new THREE.Vector3();

  function updateCalloutPins(alpha, explodeAmt, clipAmt) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const visible = alpha > 0.03;

    if (calloutSvg) {
      calloutSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      calloutSvg.style.opacity = visible ? String(alpha) : '0';
    }

    for (const pin of pinConfigs) {
      if (!pin.el) continue;
      if (!visible) {
        pin.el.style.opacity = '0';
        continue;
      }

      const worldPt = pin.anchor(explodeAmt, clipAmt);
      worldPt.applyMatrix4(modelPivot.matrixWorld);
      projVec.copy(worldPt).project(camera);

      if (projVec.z > 1) {
        pin.el.style.opacity = '0';
        continue;
      }

      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;

      const ox = isMobile() ? pin.offset[0] * 0.45 : pin.offset[0];
      const oy = isMobile() ? pin.offset[1] * 0.65 : pin.offset[1];
      let lx = sx + ox;
      let ly = sy + oy;

      const pinW = pin.el.offsetWidth || 150;
      if (lx + pinW > w - 16) lx = sx - pinW - 28;
      lx = Math.max(14, Math.min(w - pinW - 14, lx));
      ly = Math.max(66, Math.min(h - 60, ly));

      pin.el.style.opacity = String(alpha);
      pin.el.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly - 18)}px, 0)`;

      const elbowX = lx > sx ? lx - 10 : lx + pinW + 10;
      const lineEndX = lx > sx ? lx : lx + pinW;
      if (pin.line) {
        pin.line.setAttribute('points', `${sx.toFixed(1)},${sy.toFixed(1)} ${elbowX.toFixed(1)},${ly.toFixed(1)} ${lineEndX.toFixed(1)},${ly.toFixed(1)}`);
      }
      if (pin.dotOuter) {
        pin.dotOuter.setAttribute('cx', sx.toFixed(1));
        pin.dotOuter.setAttribute('cy', sy.toFixed(1));
      }
      if (pin.dotInner) {
        pin.dotInner.setAttribute('cx', sx.toFixed(1));
        pin.dotInner.setAttribute('cy', sy.toFixed(1));
      }
    }
  }

  /* ---------------- 11. INTERACTION & FREE-INSPECT CONTROLS --------------- */
  let rawScrollP = 0;
  let smoothScrollP = 0;
  let pointerX = 0, pointerY = 0, smoothPX = 0, smoothPY = 0;

  let inspectMode = false;
  let inspectEnv = 'asteroid'; // 'asteroid' | 'mountain' | 'studio'
  let manualExplode = 0;
  let manualClip = 0;

  let curExplode = 0, curClip = 0, curDaylight = 0, curPins = 0;
  let curEnvA = 1, curEnvB = 0, curScan = 0;
  let inspectCamGoal = null, inspectTgtGoal = null;

  function computeScrollProgress() {
    if (!scrollyEl) return 0;
    const rect = scrollyEl.getBoundingClientRect();
    const total = Math.max(1, scrollyEl.offsetHeight - window.innerHeight);
    return Math.max(0, Math.min(1, -rect.top / total));
  }

  window.addEventListener('scroll', () => {
    rawScrollP = computeScrollProgress();
    if (scrollyEl) {
      const rect = scrollyEl.getBoundingClientRect();
      document.body.classList.toggle('is-editorial-zone', rect.bottom < window.innerHeight * 0.32);
    }
  }, { passive: true });
  rawScrollP = computeScrollProgress();
  smoothScrollP = rawScrollP;

  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const INSPECT_VIEWS = {
    overall:   { cam: [2.85, 1.50, 3.75], tgt: [0, 0.84, 0] },
    bayonet:   { cam: [1.55, 0.90, 1.65], tgt: [0, 0.72, 0] },
    underside: { cam: [1.75, 0.30, 1.75], tgt: [0, 0.62, 0] },
    section:   { cam: [2.15, 1.54, 2.50], tgt: [0, 1.14, 0] }
  };

  window.addEventListener('ceu:inspect', (e) => {
    const d = e.detail || {};
    if (d.type === 'toggle') {
      inspectMode = Boolean(d.active);
      controls.enabled = inspectMode;
      document.body.classList.toggle('is-inspecting', inspectMode);
      if (inspectMode) {
        manualExplode = d.explode ?? curExplode;
        manualClip = d.clip ?? curClip;
        if (d.env) inspectEnv = d.env;
        const mScale = isMobile() ? 1.24 : 1;
        inspectCamGoal = new THREE.Vector3(INSPECT_VIEWS.overall.cam[0] * mScale, INSPECT_VIEWS.overall.cam[1], INSPECT_VIEWS.overall.cam[2] * mScale);
        inspectTgtGoal = new THREE.Vector3(0, isMobile() ? 0.68 : INSPECT_VIEWS.overall.tgt[1], 0);
      }
    } else if (d.type === 'explode') {
      manualExplode = Math.max(0, Math.min(1, d.value || 0));
    } else if (d.type === 'clip') {
      manualClip = Math.max(0, Math.min(1, d.value || 0));
    } else if (d.type === 'env') {
      inspectEnv = d.env || 'studio';
    } else if (d.type === 'view' && INSPECT_VIEWS[d.view]) {
      const v = INSPECT_VIEWS[d.view];
      inspectCamGoal = new THREE.Vector3(...v.cam);
      inspectTgtGoal = new THREE.Vector3(...v.tgt);
      if (d.view === 'section' && manualClip < 0.1) manualClip = 0.56;
      if (d.view === 'overall' && d.reset) { manualExplode = 0; manualClip = 0; }
    }
  });

  controls.addEventListener('start', () => {
    inspectCamGoal = null;
    inspectTgtGoal = null;
  });

  /* ---------------- 12. 60 FPS RENDER & CHOREOGRAPHY LOOP ----------------- */
  const clock = new THREE.Clock();
  const desiredCam = new THREE.Vector3();
  const desiredTgt = new THREE.Vector3();
  const tempBg = new THREE.Color();
  let lastDaylightClass = false;

  function tick() {
    requestAnimationFrame(tick);
    const elapsed = clock.getElapsedTime();

    const pEase = reducedMotion ? 1 : 0.05;
    smoothPX += (pointerX - smoothPX) * pEase;
    smoothPY += (pointerY - smoothPY) * pEase;

    // Breathing molten core
    const breath = reducedMotion ? 0.5 : (Math.sin(elapsed * 1.45) * 0.5 + 0.5);
    const coreBoost = 1 + curExplode * 0.55 + curClip * 0.45;
    coreLight.intensity = (4.4 + breath * 1.65) * coreBoost;
    coreHaloMat.opacity = (0.74 + breath * 0.22) * (1 - curDaylight * 0.48);
    const haloS = 0.88 + breath * 0.15 + curExplode * 0.22;
    coreHalo.scale.set(haloS, haloS, 1);

    if (parts.core && parts.core.material) {
      parts.core.material.emissiveIntensity = 3.2 + breath * 1.3;
    }

    if (!reducedMotion) {
      motes.rotation.y = elapsed * 0.024;
      motes.position.y = Math.sin(elapsed * 0.45) * 0.05;
      starField.rotation.y = elapsed * 0.004;
    }

    if (inspectMode) {
      curExplode += (manualExplode - curExplode) * 0.1;
      curClip += (manualClip - curClip) * 0.1;
      curDaylight += (0 - curDaylight) * 0.08;
      curPins += ((curExplode > 0.25 ? 0.92 : 0) - curPins) * 0.1;

      const tA = inspectEnv === 'asteroid' ? 1 : 0;
      const tB = inspectEnv === 'mountain' ? 1 : 0;
      const tScan = inspectEnv === 'mountain' ? 0.72 : 0;
      curEnvA += (tA - curEnvA) * 0.08;
      curEnvB += (tB - curEnvB) * 0.08;
      curScan += (tScan - curScan) * 0.08;

      modelPivot.rotation.y += (0 - modelPivot.rotation.y) * 0.08;
      modelPivot.rotation.x += (0 - modelPivot.rotation.x) * 0.08;

      if (inspectCamGoal && inspectTgtGoal) {
        camera.position.lerp(inspectCamGoal, 0.09);
        controls.target.lerp(inspectTgtGoal, 0.09);
        if (camera.position.distanceTo(inspectCamGoal) < 0.02) {
          inspectCamGoal = null;
          inspectTgtGoal = null;
        }
      }
      controls.update();
    } else {
      const sEase = reducedMotion ? 1 : 0.072;
      smoothScrollP += (rawScrollP - smoothScrollP) * sEase;

      const frame = sampleTimeline(smoothScrollP);
      curExplode = frame.explode;
      curClip = frame.clip;
      curDaylight = frame.daylight;
      curPins = frame.pins;
      curEnvA = frame.envA;
      curEnvB = frame.envB;
      curScan = frame.scan;

      const parallaxStrength = reducedMotion ? 0 : (1 - curDaylight * 0.4);
      const idleYaw = reducedMotion ? 0 : Math.sin(elapsed * 0.26) * 0.05;
      modelPivot.rotation.y = smoothPX * 0.13 * parallaxStrength + idleYaw;
      modelPivot.rotation.x = smoothPY * 0.045 * parallaxStrength;

      desiredCam.set(frame.cam[0], frame.cam[1], frame.cam[2]);
      desiredTgt.set(frame.tgt[0], frame.tgt[1], frame.tgt[2]);
      camera.position.lerp(desiredCam, reducedMotion ? 1 : 0.11);
      controls.target.lerp(desiredTgt, reducedMotion ? 1 : 0.11);
      camera.lookAt(controls.target);

      if (window.__CEU_TELEMETRY__) {
        window.__CEU_TELEMETRY__(smoothScrollP, curExplode, curClip, curEnvA, curEnvB);
      }
    }

    // Lighting temperature & atmospheric background blend across all 3 worlds + Daylight Paper
    tempBg.copy(COLOR_STUDIO);
    if (curEnvA > 0.001) tempBg.lerp(COLOR_SPACE, curEnvA);
    if (curEnvB > 0.001) tempBg.lerp(COLOR_MOUNTAIN, curEnvB);
    bgColor.copy(tempBg).lerp(COLOR_PAPER, curDaylight);
    fog.color.copy(bgColor);
    fog.density = THREE.MathUtils.lerp(0.004 + curEnvB * 0.042 + curEnvA * 0.012, 0.0, curDaylight);

    scene.environmentIntensity = THREE.MathUtils.lerp(0.50 + curEnvB * 0.12, 1.18, curDaylight);
    keyLight.intensity = THREE.MathUtils.lerp(2.75 - curEnvB * 0.35, 2.95, curDaylight);
    rimLight.intensity = THREE.MathUtils.lerp(2.45 + curEnvA * 0.3, 0.72, curDaylight);
    moteMat.opacity = Math.max(0, (0.38 + curEnvB * 0.24) * (1 - curDaylight * 1.4));

    document.documentElement.style.setProperty('--daylight', curDaylight.toFixed(3));
    const isDaylightNow = curDaylight > 0.55;
    if (isDaylightNow !== lastDaylightClass) {
      lastDaylightClass = isDaylightNow;
      document.body.classList.toggle('is-daylight-ui', isDaylightNow);
    }

    applyEnvironments(curEnvA, curEnvB, curScan, elapsed);
    applyAssemblyTransforms(curExplode, curClip);
    modelPivot.updateMatrixWorld(true);
    updateCalloutPins(curPins, curExplode, curClip);

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }, { passive: true });

  tick();
}

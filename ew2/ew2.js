/* ==========================================================================
   Über dem Strom | Interactive 3D Architectural Model & Swiss Editorial UI
   - Zero-CDN local Three.js r169 + DRACOLoader + RoomEnvironment
   - Georeferenced Duisburg context (EPSG:25832, True North: +X=E, +Y=Up, -Z=N)
   - Clickable 3D directional camera standpoints (point + sightline cone + 2D arrow)
   - 1:1 Congruent 3D <-> Render Crossfade & Split-Wipe
   - True-North Duisburg Sun Simulator (51.4076° N, 6.7470° E)
   - Real-time Longitudinal / Cross / Floor Clipping Planes
   - BIM-Light 6-Group Layer Inspector + Isolate + Level NRF Breakdown
   - Zoom & Pan Lightbox + Portfolio Project Switcher
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from '../ceu-2147/vendor/three/OrbitControls.js';
import { GLTFLoader } from '../ceu-2147/vendor/three/GLTFLoader.js';
import { DRACOLoader } from '../ceu-2147/vendor/three/DRACOLoader.js';
import { RoomEnvironment } from '../ceu-2147/vendor/three/RoomEnvironment.js';

const LAT_DEG = 51.407605;
const LON_DEG = 6.747008;
const MODEL_URL = 'assets/ew2-modell.glb';
const CAMERAS_URL = 'assets/cameras.json';
const BIM_URL = 'assets/ew2-bim.json';
const DRACO_PATH = '../ceu-2147/vendor/three/draco/';

const GROUP_IDS = [
  '00_Kontext_Duisburg',
  '01_Rhein_Hafen',
  '02_Tragwerk',
  '03_Geschosse',
  '04_Fassade',
  '05_Dach',
];
const BUILDING_GROUP_IDS = new Set(['02_Tragwerk', '03_Geschosse', '04_Fassade', '05_Dach']);

const SEASONS = {
  spring: { label: '21. Mär', decl: 0.0, tzOffset: 1 },
  summer: { label: '21. Jun', decl: 23.44, tzOffset: 2 },
  autumn: { label: '21. Sep', decl: 0.0, tzOffset: 2 },
  winter: { label: '21. Dez', decl: -23.44, tzOffset: 1 },
};

const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==================== 1. PORTFOLIO PROJECT SWITCHER ======================= */
function initProjectSwitcher() {
  const btn = document.getElementById('project-switcher-btn');
  const menu = document.getElementById('project-switcher-menu');
  if (!btn || !menu) return;

  const close = () => {
    btn.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    menu.hidden = open;
  });

  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      close();
      btn.focus();
    }
  });
}

/* ==================== 2. ZOOM & PAN LIGHTBOX ============================== */
function initLightbox() {
  const lb = document.getElementById('lightbox');
  const stage = document.getElementById('lightboxStage');
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCap');
  const closeBtn = document.getElementById('lightboxClose');
  const zoomBtns = Array.from(document.querySelectorAll('[data-lb-zoom]'));
  if (!lb || !stage || !img) return { open: () => {} };

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragging = false;
  let sx = 0;
  let sy = 0;

  function applyTransform() {
    if (scale <= 1.01) {
      tx = 0;
      ty = 0;
    }
    img.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    zoomBtns.forEach((b) => {
      const zv = parseFloat(b.dataset.lbZoom);
      b.setAttribute('aria-pressed', String(Math.abs(zv - scale) < 0.15));
    });
  }

  function setZoom(z) {
    scale = Math.max(1, Math.min(3.5, z));
    applyTransform();
  }

  function open(src, caption) {
    img.src = src;
    img.alt = caption || '';
    if (cap) cap.textContent = caption || '';
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
    lb.hidden = false;
    document.body.classList.add('lightbox-open');
    closeBtn?.focus();
  }

  function close() {
    lb.hidden = true;
    document.body.classList.remove('lightbox-open');
  }

  closeBtn?.addEventListener('click', close);
  lb.addEventListener('click', (e) => {
    if (e.target === lb || e.target === stage) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lb.hidden) close();
  });

  zoomBtns.forEach((b) => {
    b.addEventListener('click', () => setZoom(parseFloat(b.dataset.lbZoom)));
  });

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(scale * (e.deltaY < 0 ? 1.18 : 0.85));
  }, { passive: false });

  stage.addEventListener('dblclick', () => setZoom(scale > 1.3 ? 1 : 2));

  stage.addEventListener('pointerdown', (e) => {
    if (scale <= 1.01) return;
    dragging = true;
    sx = e.clientX - tx;
    sy = e.clientY - ty;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tx = e.clientX - sx;
    ty = e.clientY - sy;
    applyTransform();
  });
  stage.addEventListener('pointerup', () => { dragging = false; });
  stage.addEventListener('pointercancel', () => { dragging = false; });

  document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      open(btn.dataset.lightboxSrc, btn.dataset.lightboxCap || '');
    });
  });

  return { open, close };
}

/* ==================== 3. SOLAR POSITION (51.41° N DUISBURG) =============== */
function computeSolarPosition(hourLocal, seasonKey) {
  const s = SEASONS[seasonKey] || SEASONS.summer;
  const lat = THREE.MathUtils.degToRad(LAT_DEG);
  const decl = THREE.MathUtils.degToRad(s.decl);
  // Local solar time = clockTime - tzOffset + lon/15
  const solarHour = hourLocal - s.tzOffset + LON_DEG / 15.0;
  const ha = THREE.MathUtils.degToRad((solarHour - 12.0) * 15.0);

  const sinAlt = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const cosAlt = Math.max(0.001, Math.cos(alt));

  // Azimuth clockwise from North (0°=N, 90°=E, 180°=S, 270°=W)
  const sinAz = (-Math.cos(decl) * Math.sin(ha)) / cosAlt;
  const cosAz = (Math.sin(decl) - Math.sin(lat) * sinAlt) / (Math.cos(lat) * cosAlt);
  let az = Math.atan2(sinAz, cosAz);
  if (az < 0) az += Math.PI * 2;

  // glTF True North: +X = East, +Y = Up, -Z = North
  const x = Math.cos(alt) * Math.sin(az);
  const y = Math.sin(alt);
  const z = -Math.cos(alt) * Math.cos(az);

  const azDeg = THREE.MathUtils.radToDeg(az);
  const altDeg = THREE.MathUtils.radToDeg(alt);
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const compass = dirs[Math.round(azDeg / 45) % 8];

  return { vec: new THREE.Vector3(x, y, z), altDeg, azDeg, compass };
}

function fmtHour(h) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} Uhr`;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* ==================== 4. MAIN 3D VIEWER & WORKBENCH ======================= */
async function initStudio(lightbox) {
  const viewerEl = document.getElementById('viewer');
  const canvas = document.getElementById('model-canvas');
  const pinsEl = document.getElementById('pins');
  const loaderEl = document.getElementById('viewer-loader');
  const loaderText = document.getElementById('viewer-loader-text');
  const noteEl = document.getElementById('viewer-note');
  const compassRose = document.getElementById('compass-rose');
  const hudSunReadout = document.getElementById('hud-sun-readout');

  if (!viewerEl || !canvas) return;

  const showError = (msg) => {
    if (loaderEl) loaderEl.classList.add('is-hidden');
    if (noteEl) {
      if (msg) noteEl.textContent = msg;
      noteEl.hidden = false;
    }
  };

  // Load synchronized cameras.json & ew2-bim.json first
  let camData = null;
  let bimData = null;
  try {
    const [cRes, bRes] = await Promise.all([fetch(CAMERAS_URL), fetch(BIM_URL)]);
    if (cRes.ok) camData = await cRes.json();
    if (bRes.ok) bimData = await bRes.json();
  } catch (err) {
    console.warn('Metadata fetch failed:', err);
  }

  // Fallback presets if JSON missing
  const presets = (camData && camData.presets) || [
    { id: 'overview', label: 'Übersicht Duisburg', fov: 36, position: [-230, 165, 250], target: [0, 4, -10] },
  ];
  const standpoints = (camData && camData.standpoints) || [];

  /* --- Renderer & Scene --- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    showError('WebGL konnte in diesem Browser nicht initialisiert werden.');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color('#DCE5EE');
  scene.background = skyColor;
  // Soft atmospheric river haze fading the 2.57 km Duisburg silhouette smoothly at horizon
  scene.fog = new THREE.Fog('#DCE5EE', 540, 1520);

  // Studio PMREM environment so silver Streckgitter, brushed steel V-columns & Rhine water gleam!
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.25, 3600);
  const initPreset = presets.find((p) => p.id === 'overview') || presets[0];
  camera.position.set(...initPreset.position);
  camera.fov = initPreset.fov || 36;
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...initPreset.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.minDistance = 8;
  controls.maxDistance = 1150;
  controls.autoRotateSpeed = 0.45;
  controls.update();

  /* --- Lighting (Calibrated Duisburg Daylight + Dynamic Shadows) --- */
  const hemiLight = new THREE.HemisphereLight('#F2F7FD', '#8A939C', 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF7EA', 2.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 650;
  const shHalf = 165;
  sunLight.shadow.camera.left = -shHalf;
  sunLight.shadow.camera.right = shHalf;
  sunLight.shadow.camera.top = shHalf;
  sunLight.shadow.camera.bottom = -shHalf;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  sunLight.target.position.set(-12, 4, -2.6);
  scene.add(sunLight);
  scene.add(sunLight.target);

  const fillLight = new THREE.DirectionalLight('#C8DCF0', 0.42);
  fillLight.position.set(140, 85, -160);
  scene.add(fillLight);

  /* --- Clipping Plane State --- */
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 999);
  const clippableMaterials = new Set();
  let clipMode = 'off';

  /* --- BIM Group Storage --- */
  const groupMeshes = new Map(GROUP_IDS.map((id) => [id, []]));
  const origMaterials = new Map();
  const groupVisible = new Map(GROUP_IDS.map((id) => [id, true]));
  let isolatedGroupId = null;
  let gipsMode = false;

  const gipsMat = new THREE.MeshStandardMaterial({
    color: '#ECE9E2',
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
    clipShadows: true,
  });
  clippableMaterials.add(gipsMat);

  const ghostMat = new THREE.MeshStandardMaterial({
    color: '#D5DCE2',
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
    clipShadows: false,
  });
  clippableMaterials.add(ghostMat);

  function resolveGroupId(obj) {
    let cur = obj;
    while (cur) {
      const n = cur.name || '';
      for (const gid of GROUP_IDS) {
        if (n === gid || n.startsWith(gid + '_') || n.startsWith(gid + '.')) return gid;
      }
      cur = cur.parent;
    }
    return '04_Fassade';
  }

  function applyMaterialState() {
    for (const gid of GROUP_IDS) {
      const meshes = groupMeshes.get(gid) || [];
      const vis = groupVisible.get(gid) !== false;
      const isBldg = BUILDING_GROUP_IDS.has(gid);
      const dimmed = isolatedGroupId && isolatedGroupId !== gid && isBldg;

      for (const m of meshes) {
        m.visible = vis;
        if (!isBldg) continue;
        if (dimmed) {
          m.material = ghostMat;
        } else if (gipsMode) {
          m.material = gipsMat;
        } else {
          m.material = origMaterials.get(m);
        }
      }
    }
  }

  function applyClipping() {
    const planes = clipMode === 'off' ? [] : [clipPlane];
    clippableMaterials.forEach((mat) => {
      mat.clippingPlanes = planes;
      mat.needsUpdate = true;
    });
  }

  /* --- 3D Directional Camera Standpoint Markers (Point + Sightline Cone!) --- */
  const markers3DGroup = new THREE.Group();
  markers3DGroup.name = 'EW2_Camera_Markers';
  scene.add(markers3DGroup);

  const marker3DItems = [];
  const markerPickables = [];
  let markersVisible = true;
  let activeStandpointId = null;

  function build3DStandpointMarkers() {
    standpoints.forEach((sp) => {
      const isInt = sp.kind === 'interior';
      const baseColor = isInt ? 0x0e7c86 : 0xd4652a;
      const pos = new THREE.Vector3(...sp.position);
      const dir = new THREE.Vector3(...sp.direction).normalize();

      const holder = new THREE.Group();
      holder.position.copy(pos);
      holder.userData.standpointId = sp.id;

      // 1. Position dot sphere
      const dotRadius = isInt ? 0.65 : 1.75;
      const dotGeo = new THREE.SphereGeometry(dotRadius, 16, 12);
      const dotMat = new THREE.MeshBasicMaterial({ color: baseColor });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.userData.standpointId = sp.id;
      holder.add(dotMesh);
      markerPickables.push(dotMesh);

      // 2. Grounded precision halo ring
      const ringGeo = new THREE.RingGeometry(dotRadius * 1.45, dotRadius * 1.95, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      holder.add(new THREE.Mesh(ringGeo, ringMat));

      // 3. Oriented viewing-direction sightline shaft + translucent frustum cone
      const sightLen = isInt ? 5.2 : 16.5;
      const coneLen = isInt ? 4.2 : 13.5;
      const coneRad = isInt ? 1.5 : 4.8;

      const coneGroup = new THREE.Group();
      // Point +Y of cone toward viewing direction `dir`
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      coneGroup.quaternion.copy(quat);

      // Viewing cone expanding outward from camera point (apex at origin, base at +Y)
      const frustumGeo = new THREE.ConeGeometry(coneRad, coneLen, 16, 1, true);
      frustumGeo.rotateX(Math.PI); // apex at -Y -> shift up by coneLen/2 so apex sits at camera point!
      frustumGeo.translate(0, coneLen * 0.5 + dotRadius * 0.9, 0);
      const frustumMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const frustumMesh = new THREE.Mesh(frustumGeo, frustumMat);
      frustumMesh.userData.standpointId = sp.id;
      coneGroup.add(frustumMesh);
      markerPickables.push(frustumMesh);

      // Crisp sightline centerline arrow
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, dotRadius, 0),
        new THREE.Vector3(0, sightLen, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({ color: baseColor, transparent: true, opacity: 0.95 });
      coneGroup.add(new THREE.Line(lineGeo, lineMat));

      holder.add(coneGroup);
      markers3DGroup.add(holder);

      // 4. Projected 2D HTML/SVG badge with live rotated viewing arrow
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cam-marker${isInt ? ' cam-marker--interior' : ''}`;
      btn.dataset.spId = sp.id;
      btn.setAttribute('aria-label', `${sp.code}: ${sp.label}`);
      btn.innerHTML = `
        <span class="cam-marker__dir" aria-hidden="true">
          <svg viewBox="0 0 12 12"><path d="M2 6h7M6.5 3l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span>${sp.code}</span>
        <span class="cam-marker__tip">${sp.label}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        activateStandpoint(sp.id, { openCrossfade: true });
      });
      btn.addEventListener('pointerenter', () => { frustumMat.opacity = 0.48; });
      btn.addEventListener('pointerleave', () => {
        frustumMat.opacity = activeStandpointId === sp.id ? 0.42 : 0.24;
      });
      pinsEl.appendChild(btn);

      const arrowSvg = btn.querySelector('svg');
      marker3DItems.push({ sp, pos, dir, holder, frustumMat, btn, arrowSvg });
    });
  }

  /* --- Crossfade & Split-Wipe Controller --- */
  const overlayEl = document.getElementById('render-overlay');
  const cfImg = document.getElementById('crossfade-img');
  const wipeDivider = document.getElementById('wipe-divider');
  const cfDock = document.getElementById('crossfade-dock');
  const cfCode = document.getElementById('cf-code');
  const cfTitle = document.getElementById('cf-title');
  const cfSub = document.getElementById('cf-sub');
  const cfClose = document.getElementById('cf-close');
  const cfRange = document.getElementById('cf-range');
  const cfPct = document.getElementById('cf-pct');
  const cfModeBtn = document.getElementById('cf-mode-btn');
  const cfLegacyBtn = document.getElementById('cf-legacy-btn');
  const cfBlendControls = document.getElementById('cf-blend-controls');
  const cfInteriorControls = document.getElementById('cf-interior-controls');
  const cfOpenInterior = document.getElementById('cf-open-interior');

  let splitMode = false;
  let cfValue = 0;

  function applyCrossfadeUI() {
    if (!overlayEl || !cfImg) return;
    if (cfPct) cfPct.textContent = `${cfValue}%`;
    if (cfRange) cfRange.value = String(cfValue);

    if (cfValue <= 0) {
      overlayEl.hidden = true;
      cfImg.style.opacity = '0';
      cfImg.style.clipPath = '';
      if (wipeDivider) wipeDivider.hidden = true;
      return;
    }

    overlayEl.hidden = false;
    if (splitMode) {
      cfImg.style.opacity = '1';
      cfImg.style.clipPath = `inset(0 ${(100 - cfValue).toFixed(1)}% 0 0)`;
      if (wipeDivider) {
        wipeDivider.hidden = false;
        wipeDivider.style.left = `${cfValue}%`;
      }
    } else {
      cfImg.style.opacity = (cfValue / 100).toFixed(3);
      cfImg.style.clipPath = '';
      if (wipeDivider) wipeDivider.hidden = true;
    }
  }

  function closeCrossfadeDock() {
    activeStandpointId = null;
    cfValue = 0;
    applyCrossfadeUI();
    if (cfDock) cfDock.hidden = true;
    syncActiveButtons();
  }

  cfRange?.addEventListener('input', () => {
    cfValue = Number(cfRange.value);
    applyCrossfadeUI();
  });

  document.querySelectorAll('[data-cf-val]').forEach((b) => {
    b.addEventListener('click', () => {
      cfValue = Number(b.dataset.cfVal);
      applyCrossfadeUI();
    });
  });

  cfModeBtn?.addEventListener('click', () => {
    splitMode = !splitMode;
    cfModeBtn.setAttribute('aria-pressed', String(splitMode));
    if (splitMode && cfValue === 0) cfValue = 50;
    applyCrossfadeUI();
  });

  cfClose?.addEventListener('click', closeCrossfadeDock);

  cfLegacyBtn?.addEventListener('click', () => {
    const sp = standpoints.find((s) => s.id === activeStandpointId);
    if (sp && sp.legacyRender) {
      lightbox.open(`assets/${sp.legacyRender}`, `${sp.code} · ${sp.renderLabel || sp.label} (Endabgabe)`);
    }
  });

  cfOpenInterior?.addEventListener('click', () => {
    const sp = standpoints.find((s) => s.id === activeStandpointId);
    if (sp && sp.legacyRender) {
      lightbox.open(`assets/${sp.legacyRender}`, `${sp.code} · ${sp.renderLabel || sp.label}`);
    }
  });

  /* --- Smooth Camera Flight --- */
  let flight = null;
  function flyTo(posArr, tgtArr, fovDeg, onArrive) {
    controls.autoRotate = false;
    const rotBtn = document.getElementById('rotateBtn');
    if (rotBtn) rotBtn.setAttribute('aria-pressed', 'false');

    const toPos = new THREE.Vector3(...posArr);
    const toTgt = new THREE.Vector3(...tgtArr);
    const toFov = fovDeg || 36;

    if (reducedMotion) {
      camera.position.copy(toPos);
      controls.target.copy(toTgt);
      camera.fov = toFov;
      camera.updateProjectionMatrix();
      controls.update();
      onArrive?.();
      return;
    }

    flight = {
      start: performance.now(),
      duration: 850,
      fromPos: camera.position.clone(),
      toPos,
      fromTgt: controls.target.clone(),
      toTgt,
      fromFov: camera.fov,
      toFov,
      onArrive,
    };
  }

  // User starts orbiting -> cancel flight & fade out render overlay cleanly
  controls.addEventListener('start', () => {
    flight = null;
    if (cfValue > 0) {
      cfValue = 0;
      applyCrossfadeUI();
    }
  });

  function syncActiveButtons() {
    document.querySelectorAll('[data-preset]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.preset === activeStandpointId);
    });
    document.querySelectorAll('[data-sp-select]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.spSelect === activeStandpointId);
    });
    marker3DItems.forEach((item) => {
      const isAct = item.sp.id === activeStandpointId;
      item.btn.classList.toggle('is-active', isAct);
      item.frustumMat.opacity = isAct ? 0.42 : 0.24;
    });
  }

  function activateStandpoint(spId, { openCrossfade = true } = {}) {
    const sp = standpoints.find((s) => s.id === spId);
    if (!sp) return;
    activeStandpointId = sp.id;
    syncActiveButtons();

    // Reset overlay during camera flight
    cfValue = 0;
    applyCrossfadeUI();

    const isInt = sp.kind === 'interior';
    if (cfDock) {
      cfDock.hidden = false;
      if (cfCode) {
        cfCode.textContent = sp.code;
        cfCode.classList.toggle('is-interior', isInt);
      }
      if (cfTitle) cfTitle.textContent = sp.label;
      if (cfSub) cfSub.textContent = sp.subtitle || '';
      if (cfBlendControls) cfBlendControls.hidden = isInt;
      if (cfInteriorControls) cfInteriorControls.hidden = !isInt;
    }

    const renderSrc = sp.finalRender || sp.baseRender;
    if (!isInt && renderSrc && cfImg) {
      cfImg.src = `assets/${renderSrc}`;
      cfImg.alt = `${sp.code} · ${sp.label}`;
    }

    flyTo(sp.position, sp.target, sp.fov, () => {
      if (!isInt && openCrossfade && renderSrc) {
        // Gentle preview fade to 65% so user immediately sees 1:1 congruency, then can drag 0..100%
        cfValue = 65;
        applyCrossfadeUI();
      }
    });
  }

  /* --- Raycast Click Directly on 3D Standpoint Cones/Spheres --- */
  const raycaster = new THREE.Raycaster();
  const pointerDownPos = new THREE.Vector2();
  canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos.set(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!markersVisible || Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(markerPickables, false);
    if (hits.length && hits[0].object.userData.standpointId) {
      activateStandpoint(hits[0].object.userData.standpointId, { openCrossfade: true });
    }
  });

  /* --- Toolbar Controls --- */
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.preset;
      const matchingSp = standpoints.find((s) => s.id === pid);
      if (matchingSp) {
        activateStandpoint(matchingSp.id, { openCrossfade: true });
        return;
      }
      const p = presets.find((x) => x.id === pid);
      if (!p) return;
      closeCrossfadeDock();
      activeStandpointId = p.id;
      syncActiveButtons();
      flyTo(p.position, p.target, p.fov);
    });
  });

  const gipsBtn = document.getElementById('gipsBtn');
  gipsBtn?.addEventListener('click', () => {
    gipsMode = !gipsMode;
    gipsBtn.setAttribute('aria-pressed', String(gipsMode));
    applyMaterialState();
  });

  const markersBtn = document.getElementById('markersBtn');
  markersBtn?.addEventListener('click', () => {
    markersVisible = !markersVisible;
    markersBtn.setAttribute('aria-pressed', String(markersVisible));
    markersBtn.classList.toggle('is-active', markersVisible);
    markers3DGroup.visible = markersVisible;
    pinsEl.style.display = markersVisible ? '' : 'none';
  });

  const rotateBtn = document.getElementById('rotateBtn');
  rotateBtn?.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    rotateBtn.setAttribute('aria-pressed', String(controls.autoRotate));
    if (controls.autoRotate && cfValue > 0) {
      cfValue = 0;
      applyCrossfadeUI();
    }
  });

  const resetBtn = document.getElementById('resetBtn');
  resetBtn?.addEventListener('click', () => {
    closeCrossfadeDock();
    isolatedGroupId = null;
    GROUP_IDS.forEach((gid) => groupVisible.set(gid, true));
    gipsMode = false;
    if (gipsBtn) gipsBtn.setAttribute('aria-pressed', 'false');
    setClipMode('off');
    syncBimUI();
    applyMaterialState();
    activeStandpointId = 'overview';
    syncActiveButtons();
    flyTo(initPreset.position, initPreset.target, initPreset.fov);
  });

  /* --- Sun Simulator Controls --- */
  let currentSeason = 'summer';
  const sunRange = document.getElementById('sunRange');
  const sunVal = document.getElementById('sunVal');
  const sunMetrics = document.getElementById('sun-metrics');

  function updateSun() {
    const hour = sunRange ? parseFloat(sunRange.value) : 15.5;
    const { vec, altDeg, azDeg, compass } = computeSolarPosition(hour, currentSeason);

    const clampedAlt = Math.max(4, altDeg);
    const dirVec = vec.clone();
    if (altDeg < 4) {
      const r = Math.cos(THREE.MathUtils.degToRad(4));
      const az = THREE.MathUtils.degToRad(azDeg);
      dirVec.set(r * Math.sin(az), Math.sin(THREE.MathUtils.degToRad(4)), -r * Math.cos(az));
    }

    const center = new THREE.Vector3(-12, 4, -2.6);
    sunLight.position.copy(center).addScaledVector(dirVec, 280);

    // Physical intensity & color temperature curve
    const dayFactor = THREE.MathUtils.clamp((altDeg + 2) / 36, 0.08, 1.0);
    sunLight.intensity = altDeg > 0 ? 0.55 + 2.15 * dayFactor : 0.18;
    const warm = THREE.MathUtils.clamp(1 - (clampedAlt - 5) / 22, 0, 1);
    sunLight.color.setRGB(1.0, 0.97 - 0.17 * warm, 0.92 - 0.34 * warm);
    hemiLight.intensity = 0.45 + 0.45 * dayFactor;

    // Subtle sky & fog adaptation
    const sky = new THREE.Color('#DCE5EE').lerp(new THREE.Color('#C8B9B2'), warm * 0.45);
    if (altDeg < 0) sky.lerp(new THREE.Color('#1E2A38'), 0.72);
    scene.background.copy(sky);
    scene.fog.color.copy(sky);

    const hStr = fmtHour(hour);
    if (sunVal) sunVal.textContent = hStr;
    if (sunMetrics) sunMetrics.textContent = `Höhe ${Math.round(altDeg)}° · ${Math.round(azDeg)}° ${compass}`;
    if (hudSunReadout) hudSunReadout.textContent = `${SEASONS[currentSeason].label} · ${hStr.replace(' Uhr', '')}`;
  }

  document.querySelectorAll('[data-season]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSeason = btn.dataset.season;
      document.querySelectorAll('[data-season]').forEach((b) => b.classList.toggle('is-active', b === btn));
      updateSun();
    });
  });
  sunRange?.addEventListener('input', updateSun);
  updateSun();

  /* --- Clipping Plane Controls --- */
  const clipRange = document.getElementById('clipRange');
  const clipVal = document.getElementById('clipVal');
  const clipMeters = document.getElementById('clipMeters');

  const CLIP_CONFIGS = {
    off:   { label: 'Aus', min: -60, max: 60, val: 60, normal: [-1, 0, 0] },
    long:  { label: 'Längsschnitt (W→O)', min: -48, max: 34, val: -10, normal: [-1, 0, 0] },
    cross: { label: 'Querschnitt (S→N)', min: -52, max: 52, val: 0, normal: [0, 0, -1] },
    horiz: { label: 'Geschossschnitt (Z)', min: -1, max: 15.5, val: 8.5, normal: [0, -1, 0] },
  };

  function updateClipPlane() {
    if (clipMode === 'off') {
      if (clipVal) clipVal.textContent = 'Aus';
      if (clipMeters) clipMeters.textContent = '—';
      applyClipping();
      return;
    }
    const cfg = CLIP_CONFIGS[clipMode];
    const v = clipRange ? parseFloat(clipRange.value) : cfg.val;
    clipPlane.normal.set(...cfg.normal);
    // Plane equation: normal . p + constant >= 0
    clipPlane.constant = clipMode === 'horiz' ? v : -v;
    if (clipVal) clipVal.textContent = cfg.label;
    if (clipMeters) clipMeters.textContent = `${v >= 0 ? '+' : ''}${v.toFixed(1)} m`;
    applyClipping();
  }

  function setClipMode(mode) {
    clipMode = mode;
    const cfg = CLIP_CONFIGS[mode] || CLIP_CONFIGS.off;
    document.querySelectorAll('[data-clip-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.clipMode === mode);
    });
    if (clipRange) {
      clipRange.disabled = mode === 'off';
      clipRange.min = String(cfg.min);
      clipRange.max = String(cfg.max);
      clipRange.value = String(cfg.val);
    }
    updateClipPlane();
  }

  document.querySelectorAll('[data-clip-mode]').forEach((b) => {
    b.addEventListener('click', () => setClipMode(b.dataset.clipMode));
  });
  clipRange?.addEventListener('input', updateClipPlane);

  /* --- Populate Standpoint Index List --- */
  const spListEl = document.getElementById('standpoint-list');
  if (spListEl && standpoints.length) {
    spListEl.innerHTML = '';
    standpoints.forEach((sp) => {
      const li = document.createElement('li');
      const isInt = sp.kind === 'interior';
      li.innerHTML = `
        <button type="button" class="sp-btn" data-sp-select="${sp.id}">
          <span class="sp-badge${isInt ? ' sp-badge--interior' : ''}">${sp.code}</span>
          <span class="sp-text">
            <strong>${sp.label}</strong>
            <span>${isInt ? 'Innenraum · Rendering' : 'Außen · 3D↔Render'}</span>
          </span>
        </button>
      `;
      li.querySelector('button').addEventListener('click', () => activateStandpoint(sp.id, { openCrossfade: true }));
      spListEl.appendChild(li);
    });
  }

  /* --- Populate BIM-Light 6-Group List --- */
  const bimListEl = document.getElementById('bim-list');
  const showAllBtn = document.getElementById('showAllGroupsBtn');

  function syncBimUI() {
    if (!bimListEl) return;
    bimListEl.querySelectorAll('.bim-row').forEach((row) => {
      const gid = row.dataset.gid;
      const vis = groupVisible.get(gid) !== false;
      const isIso = isolatedGroupId === gid;
      row.classList.toggle('is-hidden', !vis);
      row.classList.toggle('is-isolated', isIso);
      const cb = row.querySelector('input[type="checkbox"]');
      if (cb) cb.checked = vis;
      const isoBtn = row.querySelector('.bim-iso-btn');
      if (isoBtn) isoBtn.setAttribute('aria-pressed', String(isIso));
    });
  }

  if (bimListEl && bimData && Array.isArray(bimData.groups)) {
    bimListEl.innerHTML = '';
    bimData.groups.forEach((g) => {
      const li = document.createElement('li');
      li.className = 'bim-row';
      li.dataset.gid = g.id;
      const canIsolate = BUILDING_GROUP_IDS.has(g.id);
      li.innerHTML = `
        <input type="checkbox" checked aria-label="${g.label} ein-/ausblenden">
        <label class="bim-info">
          <strong>${g.label}</strong>
          <span>${g.material || g.summary}</span>
        </label>
        <span class="bim-metric">${g.metricLabel || ''}</span>
        ${canIsolate ? `<button type="button" class="bim-iso-btn" aria-pressed="false" title="${g.label} isoliert hervorheben">Isolieren</button>` : '<span></span>'}
      `;
      const cb = li.querySelector('input');
      const info = li.querySelector('.bim-info');
      cb.addEventListener('change', () => {
        groupVisible.set(g.id, cb.checked);
        if (!cb.checked && isolatedGroupId === g.id) isolatedGroupId = null;
        syncBimUI();
        applyMaterialState();
      });
      info.addEventListener('click', () => {
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event('change'));
      });
      const isoBtn = li.querySelector('.bim-iso-btn');
      isoBtn?.addEventListener('click', () => {
        isolatedGroupId = isolatedGroupId === g.id ? null : g.id;
        if (isolatedGroupId) groupVisible.set(g.id, true);
        syncBimUI();
        applyMaterialState();
      });
      bimListEl.appendChild(li);
    });
  }

  showAllBtn?.addEventListener('click', () => {
    isolatedGroupId = null;
    GROUP_IDS.forEach((gid) => groupVisible.set(gid, true));
    syncBimUI();
    applyMaterialState();
  });

  /* --- Populate Levels & NRF Breakdown Tabs --- */
  const levelTabsEl = document.getElementById('level-tabs');
  const levelPanelEl = document.getElementById('level-panel');
  if (levelTabsEl && levelPanelEl && bimData && bimData.rooms) {
    const levelDefs = [
      { key: 'ebene0', tab: 'E0 ±0,00', title: 'Ebene 0 · Ankunft, Info IGA & Mobility Hub', nrf: '1.700 m² NRF (+930 m² Piazza)' },
      { key: 'ebene1', tab: 'E1 +2,90', title: 'Ebene 1 · Forum Duisburg & Stadtgalerie', nrf: '988 m² NRF' },
      { key: 'ebene2', tab: 'E2 +6,80', title: 'Ebene 2 · Brückengeschoss & Kultus-Bar', nrf: '1.030 m² NRF' },
      { key: 'ebene3', tab: 'E3 +11,10', title: 'Ebene 3 · Activated Rooftop', nrf: '1.025 m² Dachfläche' },
    ];

    function renderLevel(key) {
      const def = levelDefs.find((d) => d.key === key) || levelDefs[0];
      const rooms = bimData.rooms[def.key] || [];
      levelTabsEl.querySelectorAll('.level-tab').forEach((t) => {
        t.setAttribute('aria-selected', String(t.dataset.levelKey === def.key));
      });
      levelPanelEl.innerHTML = `
        <div class="level-panel__head">
          <strong>${def.title}</strong>
          <span class="wb-mono">${def.nrf}</span>
        </div>
        <ul class="level-rooms">
          ${rooms.map((r) => `<li><span>${r.name}</span><span>${r.areaM2} m²</span></li>`).join('')}
        </ul>
      `;
    }

    levelDefs.forEach((d, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-tab';
      btn.role = 'tab';
      btn.dataset.levelKey = d.key;
      btn.setAttribute('aria-selected', String(idx === 0));
      btn.textContent = d.tab;
      btn.addEventListener('click', () => renderLevel(d.key));
      levelTabsEl.appendChild(btn);
    });
    renderLevel('ebene0');
  }

  /* --- Build Standpoint Markers & Load Draco GLB --- */
  build3DStandpointMarkers();

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_PATH);
  dracoLoader.setDecoderConfig({ type: 'wasm' });

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  gltfLoader.load(
    MODEL_URL,
    (gltf) => {
      const root = gltf.scene;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const gid = resolveGroupId(obj);
        const isBldg = BUILDING_GROUP_IDS.has(gid);
        const isWater = gid === '01_Rhein_Hafen';

        obj.castShadow = isBldg || gid === '00_Kontext_Duisburg';
        obj.receiveShadow = true;

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (!mat) return;
          if (isBldg) {
            mat.clipShadows = true;
            clippableMaterials.add(mat);
          }
          // Ensure Streckgitter expanded-metal alpha mask renders crisp & metallic from both sides!
          const mn = (mat.name || '').toLowerCase();
          if (mn.includes('streckgitter') || mn.includes('lochblech')) {
            mat.side = THREE.DoubleSide;
            mat.alphaTest = 0.45;
            mat.envMapIntensity = 1.35;
          } else if (mn.includes('glas')) {
            mat.side = THREE.DoubleSide;
            mat.depthWrite = false;
            mat.envMapIntensity = 1.2;
          } else if (isWater) {
            mat.envMapIntensity = 1.15;
            mat.roughness = 0.16;
          } else if (gid === '00_Kontext_Duisburg') {
            mat.envMapIntensity = 0.45;
          }
          mat.needsUpdate = true;
        });

        origMaterials.set(obj, obj.material);
        (groupMeshes.get(gid) || []).push(obj);
      });

      scene.add(root);
      applyMaterialState();
      applyClipping();

      viewerEl.classList.add('is-ready');
      if (loaderEl) loaderEl.classList.add('is-hidden');
      dracoLoader.dispose();
    },
    (xhr) => {
      if (xhr.total && loaderText) {
        const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
        loaderText.textContent = `3D-Modell & Duisburg-Kontext (${pct} %) …`;
      }
    },
    (err) => {
      console.error(' GLB load error:', err);
      showError('Das 3D-Modell (assets/ew2-modell.glb) konnte nicht geladen werden.');
    }
  );

  /* --- Resize Observer --- */
  function resize() {
    const w = viewerEl.clientWidth;
    const h = viewerEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(viewerEl);
  resize();

  /* --- Project 2D Directional Camera Badges + Compass --- */
  const projPos = new THREE.Vector3();
  const projTip = new THREE.Vector3();
  const camFwd = new THREE.Vector3();

  function updateOverlays() {
    // 1. Live True-North Compass (-Z is North, +X is East)
    if (compassRose) {
      camera.getWorldDirection(camFwd);
      const yawRad = Math.atan2(camFwd.x, -camFwd.z);
      compassRose.style.transform = `rotate(${(-THREE.MathUtils.radToDeg(yawRad)).toFixed(1)}deg)`;
    }

    if (!markersVisible) return;

    const w = viewerEl.clientWidth;
    const h = viewerEl.clientHeight;
    const camDistToCenter = camera.position.length();

    marker3DItems.forEach((item) => {
      const distToCam = camera.position.distanceTo(item.pos);
      const standingHere = distToCam < 10.0 || (activeStandpointId === item.sp.id && cfValue > 0);
      // Hide this standpoint's 3D cone when standing inside it or crossfading/splitting so 3D half stays spotless!
      item.holder.visible = markersVisible && !standingHere;

      if (standingHere || (item.sp.kind === 'interior' && camDistToCenter > 240)) {
        item.btn.style.opacity = '0';
        item.btn.style.pointerEvents = 'none';
        return;
      }

      projPos.copy(item.pos).project(camera);
      if (projPos.z > 1 || projPos.x < -1.02 || projPos.x > 1.02 || projPos.y < -1.02 || projPos.y > 1.02) {
        item.btn.style.opacity = '0';
        item.btn.style.pointerEvents = 'none';
        return;
      }

      const rawSx = (projPos.x * 0.5 + 0.5) * w;
      const rawSy = (-projPos.y * 0.5 + 0.5) * h;
      // Keep badges cleanly inside canvas frame on narrow mobile screens
      const sx = Math.max(36, Math.min(w - 36, rawSx));
      const sy = Math.max(24, Math.min(h - 24, rawSy));

      // Project viewing-direction tip to rotate the 2D direction arrow!
      projTip.copy(item.pos).addScaledVector(item.dir, item.sp.kind === 'interior' ? 4 : 14).project(camera);
      const tx = (projTip.x * 0.5 + 0.5) * w;
      const ty = (-projTip.y * 0.5 + 0.5) * h;
      const angDeg = THREE.MathUtils.radToDeg(Math.atan2(ty - sy, tx - sx));

      item.btn.style.left = `${sx.toFixed(1)}px`;
      item.btn.style.top = `${sy.toFixed(1)}px`;
      item.btn.style.opacity = '1';
      item.btn.style.pointerEvents = 'auto';
      if (item.arrowSvg) {
        item.arrowSvg.style.transform = `rotate(${angDeg.toFixed(1)}deg)`;
      }
    });
  }

  /* --- Render Loop --- */
  function animate(now) {
    requestAnimationFrame(animate);

    if (flight) {
      const t = Math.min(1, (now - flight.start) / flight.duration);
      const k = easeInOutCubic(t);
      camera.position.lerpVectors(flight.fromPos, flight.toPos, k);
      controls.target.lerpVectors(flight.fromTgt, flight.toTgt, k);
      camera.fov = THREE.MathUtils.lerp(flight.fromFov, flight.toFov, k);
      camera.updateProjectionMatrix();
      if (t >= 1) {
        const done = flight.onArrive;
        flight = null;
        done?.();
      }
    }

    controls.update();
    renderer.render(scene, camera);
    updateOverlays();
  }
  requestAnimationFrame(animate);
}

/* ==================== BOOT ================================================ */
initProjectSwitcher();
const lightbox = initLightbox();
initStudio(lightbox);

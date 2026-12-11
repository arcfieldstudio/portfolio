/* ==========================================================================
   Flow & Grow — festival supply system | Orbit 3D Viewer + Zoom Lightbox
   - Zero-CDN local Three.js + DRACOLoader (decoder: ../ceu-2147/vendor/three/draco/)
   - Plain orbit + zoom viewer, fog horizon, poster until the GLB is ready
   - Patterns adapted from ew2/ew2.js (switcher, lightbox, loader, error note)
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from '../ceu-2147/vendor/three/OrbitControls.js';
import { GLTFLoader } from '../ceu-2147/vendor/three/GLTFLoader.js';
import { DRACOLoader } from '../ceu-2147/vendor/three/DRACOLoader.js';
import { RoomEnvironment } from '../ceu-2147/vendor/three/RoomEnvironment.js';

const MODEL_URL = 'assets/flow-and-grow.glb';
const DRACO_PATH = '../ceu-2147/vendor/three/draco/';
const SKY_COLOR = '#DCE5EE';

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
  if (!lb || !stage || !img) return;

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
}

/* ==================== 3. ORBIT 3D VIEWER ================================== */
function initStudio() {
  const viewerEl = document.getElementById('viewer');
  const canvas = document.getElementById('model-canvas');
  const loaderEl = document.getElementById('viewer-loader');
  const loaderText = document.getElementById('viewer-loader-text');
  const noteEl = document.getElementById('viewer-note');
  const rotateBtn = document.getElementById('rotateBtn');
  const resetBtn = document.getElementById('resetBtn');
  if (!viewerEl || !canvas) return;

  const showError = (msg) => {
    if (loaderEl) loaderEl.classList.add('is-hidden');
    if (noteEl) {
      if (msg) noteEl.textContent = msg;
      noteEl.hidden = false;
    }
  };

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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_COLOR);
  // Fog horizon: geometry dissolves into the sky colour with distance.
  scene.fog = new THREE.Fog(SKY_COLOR, 300, 1400);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, 16 / 10, 0.25, 5000);
  camera.position.set(120, 70, 120);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.autoRotateSpeed = 0.6;
  controls.update();

  /* --- Lighting --- */
  const hemiLight = new THREE.HemisphereLight('#F2F7FD', '#8A939C', 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF7EA', 2.3);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const fillLight = new THREE.DirectionalLight('#C8DCF0', 0.42);
  fillLight.position.set(140, 85, -160);
  scene.add(fillLight);

  /* --- Home view, derived from the loaded model bounds --- */
  const homePos = new THREE.Vector3();
  const homeTarget = new THREE.Vector3();
  let homeRadius = 100;

  function frameModel(root) {
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    homeRadius = Math.max(size.x, size.y, size.z) * 0.5 || 50;

    homeTarget.copy(center);
    homeTarget.y = box.min.y + size.y * 0.42;

    const fovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const dist = (homeRadius / Math.sin(fovRad)) * 0.62;
    const dir = new THREE.Vector3(0.95, 0.52, 0.95).normalize();
    homePos.copy(homeTarget).addScaledVector(dir, dist);

    controls.minDistance = homeRadius * 0.25;
    controls.maxDistance = homeRadius * 9;
    controls.target.copy(homeTarget);
    camera.position.copy(homePos);
    controls.update();

    // Fog and shadow frustum follow the model scale.
    scene.fog.near = dist * 1.15;
    scene.fog.far = dist * 3.4;
    const shHalf = homeRadius * 1.35;
    sunLight.shadow.camera.left = -shHalf;
    sunLight.shadow.camera.right = shHalf;
    sunLight.shadow.camera.top = shHalf;
    sunLight.shadow.camera.bottom = -shHalf;
    sunLight.shadow.camera.near = dist * 0.15;
    sunLight.shadow.camera.far = dist * 3.2;
    sunLight.shadow.camera.updateProjectionMatrix();
    sunLight.position.copy(homeTarget).add(new THREE.Vector3(dist * 0.9, dist * 1.15, dist * 0.55));
    sunLight.target.position.copy(homeTarget);
  }

  /* --- Rotation & Reset --- */
  rotateBtn?.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    rotateBtn.setAttribute('aria-pressed', String(controls.autoRotate));
  });

  resetBtn?.addEventListener('click', () => {
    controls.autoRotate = false;
    rotateBtn?.setAttribute('aria-pressed', 'false');
    camera.position.copy(homePos);
    controls.target.copy(homeTarget);
    controls.update();
  });

  /* --- Load Draco-compressed GLB --- */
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
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (!mat) return;
          const mn = (mat.name || '').toLowerCase();
          if (mn.includes('streckgitter') || mn.includes('lochblech') || mn.includes('gitter')) {
            mat.side = THREE.DoubleSide;
            mat.alphaTest = 0.45;
            mat.envMapIntensity = 1.35;
          } else if (mn.includes('glas') || mn.includes('polycarbonat')) {
            mat.side = THREE.DoubleSide;
            mat.depthWrite = false;
            mat.envMapIntensity = 1.2;
          }
          mat.needsUpdate = true;
        });
      });

      scene.add(root);
      frameModel(root);

      viewerEl.classList.add('is-ready');
      if (loaderEl) loaderEl.classList.add('is-hidden');
      dracoLoader.dispose();
    },
    (xhr) => {
      if (xhr.total && loaderText) {
        const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
        loaderText.textContent = `3D-Modell wird geladen (${pct} %) …`;
      }
    },
    (err) => {
      console.error('Flow & Grow GLB load error:', err);
      showError('Das 3D-Modell (assets/flow-and-grow.glb) konnte nicht geladen werden.');
    }
  );

  /* --- Resize & Render Loop --- */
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

  if (!reducedMotion) {
    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });
  } else {
    // Reduced motion: render on demand instead of a continuous loop.
    const renderOnce = () => { controls.update(); renderer.render(scene, camera); };
    controls.addEventListener('change', renderOnce);
    ro.observe(viewerEl);
    renderOnce();
    const poll = window.setInterval(renderOnce, 500);
    window.addEventListener('beforeunload', () => window.clearInterval(poll), { once: true });
  }
}

/* ==================== BOOT ================================================ */
initProjectSwitcher();
initLightbox();
initStudio();

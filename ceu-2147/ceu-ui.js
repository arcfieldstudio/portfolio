/* ==========================================================================
   CEU 2147 — UI Controller (Telemetry Rail, Free-Inspect HUD, Project Switcher,
   Dual Comparison Slider, Evolution Gen 01-04 Switcher & Hover-Peek Loupe)
   ========================================================================== */
(() => {
  'use strict';

  const lang = document.documentElement.lang === 'en' ? 'en' : 'de';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 1. MINIMALIST PORTFOLIO PROJECT SWITCHER -------------- */
  const switcherBtn = document.getElementById('project-switcher-btn');
  const switcherMenu = document.getElementById('project-switcher-menu');

  if (switcherBtn && switcherMenu) {
    const closeMenu = () => {
      switcherBtn.setAttribute('aria-expanded', 'false');
      switcherMenu.hidden = true;
    };

    switcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = switcherBtn.getAttribute('aria-expanded') === 'true';
      switcherBtn.setAttribute('aria-expanded', String(!open));
      switcherMenu.hidden = open;
    });

    document.addEventListener('click', (e) => {
      if (!switcherMenu.hidden && !switcherMenu.contains(e.target) && e.target !== switcherBtn) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !switcherMenu.hidden) {
        closeMenu();
        switcherBtn.focus();
      }
    });
  }

  /* ---------------- 2. VERTICAL TELEMETRY RAIL & ACT TRACKING ------------- */
  const railFill = document.getElementById('rail-track-fill');
  const railAct = document.getElementById('rail-act');
  const railEnv = document.getElementById('rail-env');
  const railExpl = document.getElementById('rail-expl');
  const railClip = document.getElementById('rail-clip');
  const railDots = document.querySelectorAll('[data-act-jump]');
  const phaseBeats = document.querySelectorAll('.phase-beat');

  function getActFromProgress(p) {
    if (p < 0.16) return 1;
    if (p < 0.51) return 2;
    if (p < 0.72) return 3;
    if (p < 0.92) return 4;
    return 5;
  }

  let lastAct = 1;
  window.__CEU_TELEMETRY__ = (progress, explode, clip, envA = 0, envB = 0) => {
    if (railFill) railFill.style.transform = `scaleY(${Math.max(0.02, Math.min(1, progress)).toFixed(3)})`;
    const act = getActFromProgress(progress);
    if (act !== lastAct) {
      lastAct = act;
      if (railAct) railAct.textContent = (lang === 'en' ? 'ACT ' : 'AKT ') + `0${act} / 05`;
      railDots.forEach((d) => d.classList.toggle('is-active', Number(d.dataset.actJump) === act));
    }
    if (railEnv) {
      if (envA > 0.45) railEnv.textContent = 'ASTEROID';
      else if (envB > 0.45) railEnv.textContent = lang === 'en' ? 'MOUNTAINS' : 'BERGWELT';
      else railEnv.textContent = 'CAD STUDIO';
    }
    if (railExpl) railExpl.textContent = `EXPL ${String(Math.round(explode * 100)).padStart(2, '0')}%`;
    if (railClip) railClip.textContent = (lang === 'en' ? 'CUT ' : 'SCHN ') + `${String(Math.round(clip * 100)).padStart(2, '0')}%`;
  };

  railDots.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(`act-${btn.dataset.actJump}`);
      if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // Highlight active phase beat while scrolling Act 2
  if ('IntersectionObserver' in window && phaseBeats.length) {
    const beatIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-current', entry.isIntersecting);
      });
    }, { threshold: 0.45 });
    phaseBeats.forEach((el) => beatIO.observe(el));
  }

  /* ---------------- 3. FREE-INSPECT MODE CONTROLLER ----------------------- */
  const inspectTriggers = document.querySelectorAll('[data-inspect-open]');
  const inspectCloseBtn = document.getElementById('inspect-close-btn');
  const inspectExplSlider = document.getElementById('inspect-explode');
  const inspectExplOut = document.getElementById('inspect-explode-out');
  const inspectClipSlider = document.getElementById('inspect-clip');
  const inspectClipOut = document.getElementById('inspect-clip-out');
  const inspectViewBtns = document.querySelectorAll('[data-inspect-view]');
  const inspectEnvBtns = document.querySelectorAll('[data-inspect-env]');

  let inspecting = false;
  let activeInspectEnv = 'asteroid';

  function emitInspect(detail) {
    window.dispatchEvent(new CustomEvent('ceu:inspect', { detail }));
  }

  function setInspectMode(active, opts = {}) {
    inspecting = active;
    const explodeVal = opts.explode !== undefined ? opts.explode : 0;
    const clipVal = opts.clip !== undefined ? opts.clip : 0;

    if (active) {
      if (inspectExplSlider) inspectExplSlider.value = String(Math.round(explodeVal * 100));
      if (inspectExplOut) inspectExplOut.textContent = `${Math.round(explodeVal * 100)}%`;
      if (inspectClipSlider) inspectClipSlider.value = String(Math.round(clipVal * 100));
      if (inspectClipOut) inspectClipOut.textContent = `${Math.round(clipVal * 100)}%`;
    }

    inspectTriggers.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(active));
    });

    emitInspect({ type: 'toggle', active, explode: explodeVal, clip: clipVal, env: activeInspectEnv });
  }

  inspectEnvBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeInspectEnv = btn.dataset.inspectEnv || 'studio';
      inspectEnvBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      emitInspect({ type: 'env', env: activeInspectEnv });
    });
  });

  inspectTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.id === 'topbar-inspect-btn' && inspecting) {
        setInspectMode(false);
      } else {
        setInspectMode(true);
      }
    });
  });

  if (inspectCloseBtn) {
    inspectCloseBtn.addEventListener('click', () => setInspectMode(false));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inspecting) setInspectMode(false);
  });

  if (inspectExplSlider) {
    inspectExplSlider.addEventListener('input', () => {
      const pct = Number(inspectExplSlider.value);
      if (inspectExplOut) inspectExplOut.textContent = `${pct}%`;
      emitInspect({ type: 'explode', value: pct / 100 });
    });
  }

  if (inspectClipSlider) {
    inspectClipSlider.addEventListener('input', () => {
      const pct = Number(inspectClipSlider.value);
      if (inspectClipOut) inspectClipOut.textContent = `${pct}%`;
      emitInspect({ type: 'clip', value: pct / 100 });
    });
  }

  inspectViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.inspectView;
      const isReset = btn.dataset.inspectReset === 'true';
      inspectViewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (isReset) {
        if (inspectExplSlider) inspectExplSlider.value = '0';
        if (inspectExplOut) inspectExplOut.textContent = '0%';
        if (inspectClipSlider) inspectClipSlider.value = '0';
        if (inspectClipOut) inspectClipOut.textContent = '0%';
      } else if (v === 'section' && inspectClipSlider && Number(inspectClipSlider.value) < 10) {
        inspectClipSlider.value = '56';
        if (inspectClipOut) inspectClipOut.textContent = '56%';
      }
      emitInspect({ type: 'view', view: v, reset: isReset });
    });
  });

  /* ---------------- 4. DUAL COMPARISON SLIDER (PLAKAT-BLATT 2) ------------ */
  const compareStage = document.getElementById('compare-stage');
  const compareRange = document.getElementById('compare-range');
  const compareBefore = document.getElementById('compare-before');
  const compareAfter = document.getElementById('compare-after');
  const compareLabelL = document.getElementById('compare-label-left');
  const compareLabelR = document.getElementById('compare-label-right');
  const compareLegend = document.getElementById('compare-legend');
  const compareTabs = document.querySelectorAll('[data-compare-plane]');

  const COMPARE_DATA = {
    de: {
      vertical: {
        before: 'assets/ortho-side-view.webp',
        after: 'assets/ortho-side-section.webp',
        altBefore: 'Orthografische Seitenansicht der CEU 2147',
        altAfter: 'Orthografischer Vertikalschnitt durch die vier versetzten Schalen der CEU 2147',
        left: 'Seitenansicht',
        right: 'Vertikalschnitt · 1,90 m',
        legend: 'Ansicht ↔ Schnitt (1:1 ausgerichtet)'
      },
      horizontal: {
        before: 'assets/ortho-top-view.webp',
        after: 'assets/ortho-top-section.webp',
        altBefore: 'Orthografische Draufsicht der CEU 2147',
        altAfter: 'Orthografischer Horizontalschnitt durch die konzentrischen Schalen der CEU 2147',
        left: 'Draufsicht',
        right: 'Horizontalschnitt · Ø 1,19 m',
        legend: 'Draufsicht ↔ Horizontalschnitt (1:1)'
      }
    },
    en: {
      vertical: {
        before: 'assets/ortho-side-view.webp',
        after: 'assets/ortho-side-section.webp',
        altBefore: 'Orthographic side elevation of CEU 2147',
        altAfter: 'Orthographic vertical section through the four offset porous shells of CEU 2147',
        left: 'Side Elevation',
        right: 'Vertical Section · 1.90 m',
        legend: 'Elevation ↔ Section (1:1 aligned)'
      },
      horizontal: {
        before: 'assets/ortho-top-view.webp',
        after: 'assets/ortho-top-section.webp',
        altBefore: 'Orthographic top plan view of CEU 2147',
        altAfter: 'Orthographic horizontal section through concentric porous shells of CEU 2147',
        left: 'Top Plan',
        right: 'Horizontal Section · Ø 1.19 m',
        legend: 'Plan ↔ Horizontal Section (1:1)'
      }
    }
  };

  if (compareStage && compareRange) {
    const applySplit = (val) => {
      const clamped = Math.max(0, Math.min(100, Number(val)));
      compareStage.style.setProperty('--split', `${clamped}%`);
      compareRange.value = String(clamped);
    };

    compareRange.addEventListener('input', () => applySplit(compareRange.value));

    compareTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const plane = tab.dataset.comparePlane;
        const cfg = COMPARE_DATA[lang][plane];
        if (!cfg) return;
        compareTabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.comparePlane === plane)));
        compareStage.classList.toggle('is-horizontal', plane === 'horizontal');
        if (compareBefore) { compareBefore.src = cfg.before; compareBefore.alt = cfg.altBefore; }
        if (compareAfter) { compareAfter.src = cfg.after; compareAfter.alt = cfg.altAfter; }
        if (compareLabelL) compareLabelL.textContent = cfg.left;
        if (compareLabelR) compareLabelR.textContent = cfg.right;
        if (compareLegend) compareLegend.textContent = cfg.legend;
        applySplit(50);
      });
    });

    applySplit(50);
  }

  /* ---------------- 5. EVOLUTION SWITCHER (GEN 01 - 04) ------------------- */
  const evoTabs = document.querySelectorAll('[data-evo-filter]');
  const evoCards = document.querySelectorAll('[data-evo-card]');

  evoTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const sel = tab.dataset.evoFilter;
      evoTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      evoCards.forEach((card) => {
        const id = card.dataset.evoCard;
        if (sel === 'all') {
          card.classList.remove('is-dimmed', 'is-highlighted');
        } else {
          card.classList.toggle('is-highlighted', id === sel);
          card.classList.toggle('is-dimmed', id !== sel);
        }
      });
    });
  });

  /* ---------------- 6. CONTEXTUAL HOVER-PEEK SPECIMEN LOUPE --------------- */
  const loupe = document.getElementById('peek-loupe');
  const loupeCode = document.getElementById('peek-loupe-code');
  const loupeImg = document.getElementById('peek-loupe-img');
  const loupeCap = document.getElementById('peek-loupe-cap');

  const PEEK_ASSETS = {
    de: {
      'rhino-open-mesh': {
        code: 'RHINO CAD // OPEN MESH',
        img: 'assets/peek/rhino-open-mesh.webp',
        cap: 'Kantenfehler (Magenta) am Übergang zum Drehverschluss vor der wasserdichten Bereinigung.'
      },
      'rhino-bayonet': {
        code: 'RHINO CAD // BAJONETT',
        img: 'assets/peek/rhino-bayonet.webp',
        cap: 'Mechanischer Drehverschluss zwischen poröser Kugel und GRX-810+-Unterbau.'
      },
      'material-contrast': {
        code: 'MATERIALSTUDIE // HYBRID',
        img: 'assets/peek/material-contrast.webp',
        cap: 'Kontrastprinzip: gefräste Superlegierung neben additiv gefertigtem Regolith-Komposit.'
      }
    },
    en: {
      'rhino-open-mesh': {
        code: 'RHINO CAD // OPEN MESH',
        img: 'assets/peek/rhino-open-mesh.webp',
        cap: 'Naked-edge errors (magenta) along the bayonet cylinder prior to watertight mesh repair.'
      },
      'rhino-bayonet': {
        code: 'RHINO CAD // BAYONET LOCK',
        img: 'assets/peek/rhino-bayonet.webp',
        cap: 'Mechanical twist-lock bayonet coupling the porous shell to the GRX-810+ chassis.'
      },
      'material-contrast': {
        code: 'MATERIAL STUDY // HYBRID',
        img: 'assets/peek/material-contrast.webp',
        cap: 'Material contrast: CNC-machined superalloy paired with additively printed regolith composite.'
      }
    }
  };

  if (loupe && loupeImg) {
    let activePeek = null;

    const positionLoupe = (clientX, clientY) => {
      const w = 272;
      const h = 275;
      const pad = 16;
      let x = clientX + 18;
      let y = clientY - h * 0.45;
      if (x + w + pad > window.innerWidth) x = clientX - w - 18;
      if (x < pad) x = pad;
      if (y + h + pad > window.innerHeight) y = window.innerHeight - h - pad;
      if (y < 64) y = 64;
      loupe.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    };

    const showPeek = (key, x, y) => {
      const item = PEEK_ASSETS[lang][key];
      if (!item) return;
      activePeek = key;
      if (loupeCode) loupeCode.textContent = item.code;
      loupeImg.src = item.img;
      loupeImg.alt = item.cap;
      if (loupeCap) loupeCap.textContent = item.cap;
      positionLoupe(x, y);
      loupe.classList.add('is-active');
    };

    const hidePeek = () => {
      activePeek = null;
      loupe.classList.remove('is-active');
    };

    document.querySelectorAll('[data-peek]').forEach((el) => {
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') showPeek(el.dataset.peek, e.clientX, e.clientY);
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' && activePeek) positionLoupe(e.clientX, e.clientY);
      });
      el.addEventListener('pointerleave', () => hidePeek());
      el.addEventListener('click', (e) => {
        if (activePeek === el.dataset.peek) {
          hidePeek();
        } else {
          const r = el.getBoundingClientRect();
          showPeek(el.dataset.peek, r.left + r.width / 2, r.bottom + 12);
        }
        e.stopPropagation();
      });
    });

    document.addEventListener('click', () => { if (activePeek) hidePeek(); });
    window.addEventListener('scroll', () => { if (activePeek) hidePeek(); }, { passive: true });
  }

  /* ---------------- 7. ORIGINAL POSTER ZOOM & PAN LIGHTBOX ---------------- */
  const lb = document.getElementById('poster-lightbox');
  const lbStage = document.getElementById('lightbox-stage');
  const lbImg = document.getElementById('lightbox-img');
  const lbClose = document.getElementById('lightbox-close');
  const lbSheetBtns = document.querySelectorAll('[data-lightbox-sheet]');
  const lbZoomBtns = document.querySelectorAll('[data-lightbox-zoom]');
  const lbOpenBtns = document.querySelectorAll('[data-open-poster]');

  if (lb && lbStage && lbImg) {
    const SHEETS = {
      '1': { src: 'assets/plakat-01.webp', alt: lang === 'en' ? 'Original BTS Poster Sheet 01 — System & Operational Phases' : 'Originales BTS-Plakat Blatt 01 — System & Funktionsphasen' },
      '2': { src: 'assets/plakat-02.webp', alt: lang === 'en' ? 'Original BTS Poster Sheet 02 — Section, Materiality & Evolution' : 'Originales BTS-Plakat Blatt 02 — Schnitt, Material & Evolution' }
    };

    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;

    const applyTransform = () => {
      if (zoom <= 1.01) { panX = 0; panY = 0; }
      lbImg.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${zoom.toFixed(2)})`;
      lbZoomBtns.forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.lightboxZoom) - zoom) < 0.15)));
    };

    const setSheet = (id) => {
      const s = SHEETS[String(id)] || SHEETS['1'];
      lbImg.src = s.src;
      lbImg.alt = s.alt;
      lbSheetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lightboxSheet === String(id))));
      zoom = 1; panX = 0; panY = 0;
      applyTransform();
    };

    const openLightbox = (sheetId) => {
      setSheet(sheetId);
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      lb.hidden = true;
      if (!document.body.classList.contains('is-inspecting')) {
        document.body.style.overflow = '';
      }
    };

    lbOpenBtns.forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(btn.dataset.openPoster));
    });
    lbSheetBtns.forEach((btn) => {
      btn.addEventListener('click', () => setSheet(btn.dataset.lightboxSheet));
    });
    lbZoomBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        zoom = Number(btn.dataset.lightboxZoom) || 1;
        applyTransform();
      });
    });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);

    lbStage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      zoom = Math.max(1, Math.min(3.5, zoom + delta));
      applyTransform();
    }, { passive: false });

    lbStage.addEventListener('dblclick', () => {
      zoom = zoom > 1.3 ? 1 : 2.1;
      applyTransform();
    });

    lbStage.addEventListener('pointerdown', (e) => {
      if (zoom <= 1.01) return;
      dragging = true;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      lbStage.classList.add('is-dragging');
      lbStage.setPointerCapture(e.pointerId);
    });

    lbStage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      applyTransform();
    });

    const endDrag = () => {
      dragging = false;
      lbStage.classList.remove('is-dragging');
    };
    lbStage.addEventListener('pointerup', endDrag);
    lbStage.addEventListener('pointercancel', endDrag);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lb.hidden) closeLightbox();
    });
  }
})();

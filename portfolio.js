/* ==========================================================================
   portfolio.arcfield.studio — Interactive Work Index, Switcher & Dossier
   Zero dependencies · Progressive enhancement · Bilingual (DE / EN)
   ========================================================================== */

(() => {
  'use strict';

  const lang = document.documentElement.lang === 'en' ? 'en' : 'de';

  const WORKS = {
    ew2: {
      num: '01',
      module: { de: 'EW2 · Entwerfen 2', en: 'EW2 · Architectural Design 2' },
      year: { de: 'SoSe 2026', en: 'Summer 2026' },
      image: 'assets/ew2-ueber-dem-strom.jpg',
      alt: {
        de: 'Visualisierung des Besucherzentrums Über dem Strom am Kultushafen Duisburg',
        en: 'Visualization of the Über dem Strom visitor center at Kultushafen Duisburg'
      },
      title: {
        de: 'Über dem Strom',
        en: 'Über dem Strom'
      },
      coords: {
        de: 'Duisburg · Kultushafen / Hochfelder Eisenbahnbrücke',
        en: 'Duisburg · Kultushafen / Hochfeld Railway Bridge'
      },
      summary: {
        de: '80 m langer Stahlriegel auf V-Stützen über dem Hochwasserschutzdamm — IGA 2027 Besucherzentrum & Mobility Hub.',
        en: '80 m steel bar elevated on V-columns across the flood levee — IGA 2027 visitor center & mobility hub.'
      },
      desc: {
        de: 'Die IGA 2027 braucht am Kultushafen einen Ort, der Landschaft, Wasser und Ankunft zugleich organisiert. Der Entwurf legt einen 80 m langen Hauptriegel auf V-Stützen über den Hochwasserschutzdamm: Die Aussichtsebene bleibt frei, der Damm darunter unangetastet, und das Gebäude tritt dennoch bis an die Uferkante. Damm und mobile Schotts definieren den Schutzgrad, ein Mobility Hub verknüpft Ankunft, Rad- und Fußwege. Die Konstruktion ist als klar gerasterter Stahlbau bis in die Fassadenfügung durchgezeichnet.',
        en: 'At Kultushafen, IGA 2027 calls for a structure that organizes landscape, river edge, and arrival simultaneously. The proposal lifts an 80 m steel bar on V-columns over the flood levee, keeping the dike intact while projecting the public viewing level directly toward the Rhine. Mobile floodgates define the protection line, and a mobility hub connects transit, cycling, and pedestrian paths in a repeatable steel-frame grid.'
      },
      aufgabe: {
        de: 'Besucherzentrum IGA 2027 mit Hochwasserschutz, Mobility Hub und öffentlicher Uferpromenade.',
        en: 'IGA 2027 visitor center with flood protection, mobility hub, and public riverfront promenade.'
      },
      ort: {
        de: 'Duisburg, Kultushafen — vom städtebaulichen Kontext bis zur konstruktiven Stahlbau-Fügung.',
        en: 'Duisburg, Kultushafen — from urban siting to structural steel detailing.'
      },
      tools: {
        de: 'ArchiCAD, Rhino, Blender · EW2 Entwerfen 2 (SoSe 2026)',
        en: 'ArchiCAD, Rhino, Blender · EW2 Architectural Design 2 (Summer 2026)'
      },
      statusNote: {
        de: 'Status: Ausgearbeitete Online-Präsentation in Vorbereitung',
        en: 'Status: Dedicated online showcase in preparation'
      }
    },
    k2: {
      num: '02',
      module: { de: 'K2 · Konstruieren 2', en: 'K2 · Building Construction 2' },
      year: { de: 'SoSe 2026', en: 'Summer 2026' },
      image: 'assets/k2-flow-grow.jpg',
      alt: {
        de: 'Plakat und Systemkonstruktion Flow & Grow für ein Festivalgelände',
        en: 'Flow & Grow poster and modular steel construction system for a festival site'
      },
      title: {
        de: 'Flow & Grow',
        en: 'Flow & Grow'
      },
      coords: {
        de: 'Festivalgelände · Temporäre Infrastruktur',
        en: 'Festival Grounds · Temporary Infrastructure'
      },
      summary: {
        de: 'Rückbaubares Stahl- und Containersystem für Festivalversorgung — geordnet in eine Logistikachse und zwei Wegschlaufen.',
        en: 'Demountable steel and container system for festival operations — organized into one service spine and two visitor loops.'
      },
      desc: {
        de: 'FLOW & GROW übersetzt die Logistik eines Festivals in eine lesbare räumliche Ordnung. Eine Containerachse bildet das Rückgrat für Anlieferung, Lager und Versorgung; zwei Wegschlaufen lenken die Besucherströme als FLOW- und GROW-Route. Der Stahlbau arbeitet mit wiederkehrenden Profilen und lösbaren Knoten für schnellen Auf-, Um- und Rückbau.',
        en: 'FLOW & GROW translates festival logistics into a legible spatial framework. A central container spine handles delivery, storage, and supply, while two circulation loops separate visitor movement into FLOW and GROW routes. Standardized steel sections and dry bolted joints allow rapid assembly, reconfiguration, and reuse.'
      },
      aufgabe: {
        de: 'Temporäre Versorgungs- und Wegeinfrastruktur als rückbaubares Konstruktionssystem.',
        en: 'Temporary supply and circulation infrastructure designed for full disassembly and reuse.'
      },
      ort: {
        de: 'Festivalgelände (Rock am Ring) — Konstruktions- und Montagemaßstab.',
        en: 'Festival grounds (Rock am Ring) — tectonic and assembly scale.'
      },
      tools: {
        de: 'Rhino, ArchiCAD, Blender, Layout · K2 Konstruieren 2 (SoSe 2026)',
        en: 'Rhino, ArchiCAD, Blender, Editorial Layout · K2 Building Construction 2 (Summer 2026)'
      },
      statusNote: {
        de: 'Vollständiges Plakat- und Detail-PDF auf Anfrage',
        en: 'Full poster and construction detail PDF on request'
      }
    },
    xenia: {
      num: '03',
      module: { de: 'SD2 · Auslandssemester', en: 'SD2 · Study Abroad' },
      year: { de: 'WS 24/25', en: 'Winter 24/25' },
      image: 'assets/xenia-campus-views.jpg',
      previewImage: 'assets/xenia-campus-preview.jpg',
      previewAlt: {
        de: 'Einzelne Campusansicht mit Wasserbecken und schattigen Wegen.',
        en: 'Single campus view with a water basin and shaded paths.'
      },
      alt: {
        de: 'Außenraumansichten des Xenia-Campus mit Wasserbecken, Wegen und Freiflächen.',
        en: 'Exterior views of the Xenia campus with a water basin, paths, and open spaces.'
      },
      title: {
        de: 'Xenia — Campus am See',
        en: 'Xenia — Lakeside Campus'
      },
      coords: {
        de: 'Seeufer-Campus · Bestand und Ergänzung',
        en: 'Lakeside campus · adaptive reuse'
      },
      summary: {
        de: 'Adaptive Reuse der ehemaligen Xenia-Gebäude zu einem offenen Seeufer-Campus mit Holz-/Stahl-Ergänzungen und PV-Dächern.',
        en: 'Adaptive reuse of the former Xenia buildings into an open lakeside campus with timber-steel additions and PV canopies.'
      },
      desc: {
        de: 'Die ehemaligen Xenia-Gebäude werden zu einem offenen Campus weiterentwickelt. Der Entwurf erhält ihre Grundstruktur und ergänzt sie mit leichten Holz- und Stahlaufbauten. Photovoltaikdächer verbinden Verschattung und Energiegewinnung; eine durchgehende Promenade öffnet das Gelände zum Wasser.',
        en: 'The former Xenia buildings are reworked as an open campus. The design retains their primary structure and adds lightweight timber-and-steel elements. Photovoltaic canopies combine shade and energy generation, while a continuous promenade opens the site to the water.'
      },
      aufgabe: {
        de: 'Weiterbau und Umnutzung der Xenia-Bestandsbauten zu einem öffentlichen Campus.',
        en: 'Adaptive reuse and extension of the existing Xenia buildings into an open public campus.'
      },
      ort: {
        de: 'Seeufer-Campus — vom städtebaulichen Zusammenhang bis zum Tragwerksprinzip.',
        en: 'Lakeside campus — from urban framework to structural principle.'
      },
      tools: {
        de: 'Rhino, ArchiCAD, Blender · SD2 (WS 24/25)',
        en: 'Rhino, ArchiCAD, Blender · SD2 (Winter 24/25)'
      },
      statusNote: {
        de: 'Entwurf aus dem Auslandssemester',
        en: 'Design studio developed during a study-abroad semester'
      }
    },
    riftgarden: {
      num: '04',
      module: { de: 'LAT · Landschaftsarchitektur', en: 'LAT · Landscape Architecture' },
      year: { de: 'SoSe 2025', en: 'Summer 2025' },
      image: 'assets/riftgarden.jpg',
      previewImage: 'assets/riftgarden-ubahn-preview.jpg',
      previewAlt: {
        de: 'Visualisierung des Platzraums am U-Bahn-Zugang im Entwurf Riftgarden.',
        en: 'Riftgarden plaza rendering near the underground station entrance.'
      },
      alt: {
        de: 'Freiraumvisualisierung Riftgarden am Neumarkt',
        en: 'Landscape architecture visualization of Riftgarden at Neumarkt'
      },
      title: {
        de: 'Riftgarden',
        en: 'Riftgarden'
      },
      coords: {
        de: 'Neumarkt · Freiraumtransformation',
        en: 'Neumarkt · Urban Square Transformation'
      },
      summary: {
        de: 'Tektonisches Rissmotiv gliedert den Stadtplatz in Markt, Aufenthalt und lokalen Regenwasserkreislauf.',
        en: 'A tectonic rift geometry organizes an urban square into market, gathering zones, and local stormwater retention.'
      },
      desc: {
        de: 'Der Neumarkt wird über ein präzises tektonisches Rissmotiv neu gelesen: Der Einschnitt öffnet die versiegelte Fläche, legt Wasser frei und ordnet Markt, Veranstaltung und ruhigen Aufenthalt zu einer zusammenhängenden Freiraumfigur. Regenwasser wird vor Ort gesammelt, verzögert und gestalterisch erlebbar gemacht.',
        en: 'Neumarkt is re-read through a tectonic rift motif: the cut opens the sealed square, exposes water, and organizes market use, events, and quiet seating into one continuous landscape figure. Stormwater is retained and made visible on site rather than piped away.'
      },
      aufgabe: {
        de: 'Freiraumplanerische Transformation eines innerstädtischen Platzes mit Regenwasserkreislauf.',
        en: 'Landscape transformation of an inner-city square integrating local stormwater retention.'
      },
      ort: {
        de: 'Neumarkt — vom Stadtgrundriss über Geländeschnitt bis zur Materialstudie.',
        en: 'Neumarkt — from urban plan and topographic section to surface materiality.'
      },
      tools: {
        de: 'Rhino, Blender, A0-Plakat · LAT Landschaftsarchitektur (SoSe 2025)',
        en: 'Rhino, Blender, A0 Poster · LAT Landscape Architecture (Summer 2025)'
      },
      statusNote: {
        de: 'A0-Entwurfsplakat und Schnittzeichnungen auf Anfrage',
        en: 'A0 competition-style poster and sections available on request'
      }
    },
    ceu: {
      num: '05',
      module: { de: 'BTS · Baustofftechnologie', en: 'BTS · Building Materials' },
      year: { de: 'WS 25/26', en: 'Winter 25/26' },
      image: 'ceu-2147/assets/ceu-3d-poster.webp',
      alt: {
        de: '3D-Studioansicht der Core Extractor Unit CEU 2147',
        en: '3D studio view of the Core Extractor Unit CEU 2147'
      },
      title: {
        de: 'Habitat 7 / CEU 2147',
        en: 'Habitat 7 / CEU 2147'
      },
      coords: {
        de: 'Habitat 7 (L5) · Spekulative Material- & Konstruktionsstudie',
        en: 'Habitat 7 (L5) · Speculative Material & Assembly Study'
      },
      summary: {
        de: 'Autonome Core Extractor Unit aus Regolith-Geopolymer und GRX-810+ — vollständig als interaktive 3D-Online-Präsentation ausgearbeitet.',
        en: 'Autonomous Core Extractor Unit in regolith geopolymer and GRX-810+ — fully realized as an interactive 3D online showcase.'
      },
      desc: {
        de: 'Die Core Extractor Unit (CEU 2147) untersucht, woraus wir unter extremen Bedingungen bauen und wie Material und Fügung als geschlossenes System funktionieren: eine poröse, additiv gefertigte Regolith-Geopolymer-Hülle auf einem GRX-810+-Tragwerk mit Bajonett-Drehverschluss. Vollständig erlebbar in der interaktiven 3D-Präsentation mit allen 7 CAD-Baugruppen, Echtzeit-Explosion, Schnitt und Original-Plakat.',
        en: 'The Core Extractor Unit (CEU 2147) investigates how architecture, materials, and assembly operate under extreme extraterrestrial conditions: a porous 3D-printed regolith geopolymer shell locked onto a GRX-810+ superalloy chassis via a 38-degree bayonet ring. Explore all 7 real CAD assemblies live in the interactive 3D showcase.'
      },
      aufgabe: {
        de: 'Material-, Fügungs- und Prototypenstudie (SPEC:DOMUS / Baustofftechnologie Sondergebiete).',
        en: 'Material, assembly, and prototype study (SPEC:DOMUS / Advanced Building Materials).'
      },
      ort: {
        de: 'Spekulatives Szenario Habitat 7 · Höhe 1,90 m · 7 CAD-Baugruppen.',
        en: 'Speculative scenario Habitat 7 · Height 1.90 m · 7 CAD sub-assemblies.'
      },
      tools: {
        de: 'Rhino, Blender, Three.js WebGL · BTS Baustofftechnologie (WS 25/26)',
        en: 'Rhino, Blender, Three.js WebGL · BTS Building Materials (Winter 25/26)'
      },
      statusNote: {
        de: 'Verfügbar als interaktive 3D-Online-Präsentation (DE / EN)',
        en: 'Available as a full interactive 3D online showcase (DE / EN)'
      },
      showcaseUrl: lang === 'en' ? 'ceu-2147/en.html' : 'ceu-2147/'
    }
  };

  /* -------------------- 1. Topbar Tone Transition (Obsidian -> Greyboard) -------------------- */
  const topbar = document.getElementById('portfolio-topbar');
  const boardZone = document.getElementById('board-zone');

  if (topbar && boardZone) {
    const syncTopbarTone = () => {
      const rect = boardZone.getBoundingClientRect();
      topbar.classList.toggle('is-board', rect.top <= topbar.offsetHeight + 4);
    };
    window.addEventListener('scroll', syncTopbarTone, { passive: true });
    window.addEventListener('resize', syncTopbarTone, { passive: true });
    syncTopbarTone();
  }

  /* -------------------- 2. Minimalist Project Switcher Dropdown -------------------- */
  const switcherBtn = document.getElementById('project-switcher-btn');
  const switcherMenu = document.getElementById('project-switcher-menu');

  const closeSwitcher = () => {
    if (!switcherBtn || !switcherMenu) return;
    switcherBtn.setAttribute('aria-expanded', 'false');
    switcherMenu.hidden = true;
  };

  if (switcherBtn && switcherMenu) {
    switcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = switcherBtn.getAttribute('aria-expanded') === 'true';
      switcherBtn.setAttribute('aria-expanded', String(!open));
      switcherMenu.hidden = open;
    });

    document.addEventListener('click', (e) => {
      if (!switcherMenu.hidden && !switcherMenu.contains(e.target) && e.target !== switcherBtn) {
        closeSwitcher();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !switcherMenu.hidden) {
        closeSwitcher();
        switcherBtn.focus();
      }
    });
  }

  /* -------------------- 3. Work Index Filter & Sticky Preview Plate -------------------- */
  const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));
  const workRows = Array.from(document.querySelectorAll('.work-row'));
  const previewFrame = document.getElementById('preview-frame');
  const previewImg = document.getElementById('preview-img');
  const previewFig = document.getElementById('preview-fig');
  const previewYear = document.getElementById('preview-year');
  const previewTitle = document.getElementById('preview-title');
  const previewSummary = document.getElementById('preview-summary');
  const previewAction = document.getElementById('preview-action');

  let activeWorkKey = 'ew2';

  const setActivePreview = (key) => {
    const item = WORKS[key];
    if (!item) return;
    activeWorkKey = key;

    workRows.forEach((row) => {
      row.classList.toggle('is-active', row.dataset.work === key);
    });

    if (!previewImg) return;

    const previewImage = item.previewImage || item.image;
    const previewAlt = item.previewAlt ? item.previewAlt[lang] : item.alt[lang];

    if (previewImg.getAttribute('src') !== previewImage && previewFrame) {
      previewFrame.classList.add('is-swapping');
      window.setTimeout(() => {
        previewImg.src = previewImage;
        previewImg.alt = previewAlt;
        previewFrame.classList.remove('is-swapping');
      }, 90);
    } else {
      previewImg.alt = previewAlt;
    }

    if (previewFig) previewFig.textContent = `FIG. ${item.num} — ${item.module[lang]}`;
    if (previewYear) previewYear.textContent = item.year[lang];
    if (previewTitle) previewTitle.textContent = item.title[lang];
    if (previewSummary) previewSummary.textContent = item.summary[lang];

    if (previewAction) {
      if (item.showcaseUrl) {
        previewAction.textContent = lang === 'en' ? 'Open 3D Showcase →' : '3D-Präsentation öffnen →';
        previewAction.dataset.openShowcase = item.showcaseUrl;
        delete previewAction.dataset.openDossier;
      } else {
        previewAction.textContent = lang === 'en' ? 'Read Project Dossier ↗' : 'Projektdossier öffnen ↗';
        previewAction.dataset.openDossier = key;
        delete previewAction.dataset.openShowcase;
      }
    }
  };

  workRows.forEach((row) => {
    const key = row.dataset.work;
    row.addEventListener('mouseenter', () => setActivePreview(key));
    row.addEventListener('focusin', () => setActivePreview(key));
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => t.setAttribute('aria-pressed', 'false'));
      tab.setAttribute('aria-pressed', 'true');
      const filter = tab.dataset.filter;
      let firstVisibleKey = null;

      workRows.forEach((row) => {
        const cats = (row.dataset.category || '').split(/\s+/);
        const hidden = filter !== 'all' && !cats.includes(filter);
        row.classList.toggle('is-hidden', hidden);
        row.hidden = hidden;
        if (!hidden && !firstVisibleKey) firstVisibleKey = row.dataset.work;
      });

      const currentRow = workRows.find((r) => r.dataset.work === activeWorkKey);
      if (firstVisibleKey && (!currentRow || currentRow.hidden)) {
        setActivePreview(firstVisibleKey);
      }
    });
  });

  if (previewAction) {
    previewAction.addEventListener('click', () => {
      if (previewAction.dataset.openShowcase) {
        window.location.href = previewAction.dataset.openShowcase;
      } else if (previewAction.dataset.openDossier) {
        openDossier(previewAction.dataset.openDossier);
      }
    });
  }

  /* -------------------- 4. Architectural Dossier Dialog -------------------- */
  const dialog = document.getElementById('dossier-dialog');
  const dTag = document.getElementById('dossier-tag');
  const dImg = document.getElementById('dossier-img');
  const dTitle = document.getElementById('dossier-title');
  const dCoords = document.getElementById('dossier-coords');
  const dDesc = document.getElementById('dossier-desc');
  const dAufgabe = document.getElementById('dossier-aufgabe');
  const dOrt = document.getElementById('dossier-ort');
  const dTools = document.getElementById('dossier-tools');
  const dNote = document.getElementById('dossier-note');
  const dExt = document.getElementById('dossier-ext');

  function openDossier(key) {
    const item = WORKS[key];
    if (!item || !dialog || typeof dialog.showModal !== 'function') return;

    dTag.textContent = `${item.num} // ${item.module[lang]} · ${item.year[lang]}`;
    dImg.src = item.image;
    dImg.alt = item.alt[lang];
    dTitle.textContent = item.title[lang];
    dCoords.textContent = item.coords[lang];
    dDesc.textContent = item.desc[lang];
    dAufgabe.textContent = item.aufgabe[lang];
    dOrt.textContent = item.ort[lang];
    dTools.textContent = item.tools[lang];
    dNote.textContent = item.statusNote[lang];

    if (item.showcaseUrl) {
      dExt.href = item.showcaseUrl;
      dExt.hidden = false;
    } else {
      dExt.hidden = true;
    }

    setActivePreview(key);
    closeSwitcher();
    dialog.showModal();
  }

  document.querySelectorAll('[data-dossier]').forEach((el) => {
    el.addEventListener('click', () => {
      openDossier(el.dataset.dossier);
    });
  });

  if (dialog) {
    dialog.querySelectorAll('[data-close-dossier]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  /* -------------------- 5. Deep-link Support from Sub-Showcases (?work=ew2) -------------------- */
  const params = new URLSearchParams(window.location.search);
  const initialWork = params.get('work');
  if (initialWork && WORKS[initialWork]) {
    setActivePreview(initialWork);
    const indexEl = document.getElementById('index');
    if (indexEl) indexEl.scrollIntoView({ behavior: 'auto' });
    openDossier(initialWork);
  } else {
    setActivePreview('ew2');
  }
})();

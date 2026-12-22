/* ========================================================================
   TEAM PHOENIX — Shared JavaScript
   ======================================================================== */

/* ------------------------------------------------------------------
   AMBER / CRIMSON EMBER BACKGROUND CANVAS
   ------------------------------------------------------------------ */
(function() {
  const canvas = document.getElementById('ambient-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width, height, particles = [];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.35;
      this.vy = (Math.random() - 0.5) * 0.35;
      this.size = Math.random() * 140 + 70;
      this.life = Math.random();
      this.hue = 335 + Math.random() * 45;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life += 0.0018;
      if (this.x < -250 || this.x > width + 250 || this.y < -250 || this.y > height + 250) this.reset();
    }
    draw() {
      const alpha = Math.sin(this.life * Math.PI) * 0.14;
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
      g.addColorStop(0, `hsla(${this.hue}, 100%, 50%, ${alpha})`);
      g.addColorStop(1, 'hsla(0,0%,0%,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < 16; i++) particles.push(new Particle());

  function animate() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animate);
  }
  animate();
})();

/* ------------------------------------------------------------------
   NAVBAR SCROLL EFFECT
   ------------------------------------------------------------------ */
const navbar = document.querySelector('nav');
window.addEventListener('scroll', () => {
  if (window.scrollY > 40) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

/* ------------------------------------------------------------------
   HIGHLIGHT ACTIVE NAV LINK BASED ON CURRENT PAGE
   ------------------------------------------------------------------ */
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-links a').forEach(link => {
  const href = link.getAttribute('href');
  if (href === currentPage || (currentPage === '' && href === 'index.html')) {
    link.classList.add('active');
  }
});

/* ------------------------------------------------------------------
   MOBILE MENU
   ------------------------------------------------------------------ */
const mobileMenu = document.getElementById('mobileMenu');
const navLinks = document.getElementById('navLinks');
if (mobileMenu && navLinks) {
  mobileMenu.addEventListener('click', () => {
    const isOpen = navLinks.style.display === 'flex';
    navLinks.style.display = isOpen ? 'none' : 'flex';
    if (!isOpen) {
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '100%';
      navLinks.style.left = '0';
      navLinks.style.width = '100%';
      navLinks.style.background = 'rgba(7,7,8,0.98)';
      navLinks.style.padding = '2rem 0';
      navLinks.style.borderTop = '1px solid var(--border)';
      navLinks.style.gap = '1.75rem';
      navLinks.style.alignItems = 'center';
    }
  });
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.addEventListener('click', () => { navLinks.style.display = 'none'; });
  });
}

/* ------------------------------------------------------------------
   SCROLL REVEAL
   ------------------------------------------------------------------ */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -80px 0px' });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

/* ------------------------------------------------------------------
   MEMBER MODAL LOGIC
   ------------------------------------------------------------------ */
const memberData = {
  ena: {
    name: 'Oussema Korkad',
    role: 'Team Leader',
    bio: 'Leads the flame — guides Team Phoenix with vision, precision, and unshakable direction.',
    stat1: 'Leadership', stat2: 'Strategy',
    img: './assets/ena.jpeg'
  },
  fatma: {
    name: 'Fatma Zahra Hadouaj',
    role: 'Designer & Artistic',
    bio: 'Gives shape to the fire — artistic direction, design, and the visual soul of every project.',
    stat1: 'Design', stat2: 'Artistic',
    img: './assets/fatma.jpeg'
  },
  aziz: {
    name: 'Ahmed Aziz Aouani',
    role: 'Logistic & Materiel',
    bio: 'Keeps the engine running — handles logistics, equipment, and every material detail behind the scenes.',
    stat1: 'Logistics', stat2: 'Materiel',
    img: './assets/aziz.jpeg'
  },
  yasmine: {
    name: 'Yasmine Ben Ahmed',
    role: 'Star Animator',
    bio: 'The spark that moves the group — energy, motion, and the life that animates Team Phoenix.',
    stat1: 'Animation', stat2: 'Energy',
    img: './assets/yasmine.jpeg'
  }
};

const modal = document.getElementById('memberModal');
const modalClose = document.getElementById('modalClose');
const modalName = document.getElementById('modalName');
const modalRole = document.getElementById('modalRole');
const modalBio = document.getElementById('modalBio');
const modalPhoto = document.getElementById('modalPhoto');
const modalStat1 = document.getElementById('modalStat1');
const modalStat2 = document.getElementById('modalStat2');

function openMember(key) {
  const data = memberData[key];
  if (!data) return;
  modalName.textContent = data.name;
  modalRole.textContent = data.role;
  modalBio.textContent = data.bio;
  modalPhoto.src = data.img;
  modalPhoto.alt = data.name;
  modalStat1.textContent = data.stat1;
  modalStat2.textContent = data.stat2;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

document.querySelectorAll('.member-card, .mural-node').forEach(card => {
  card.addEventListener('click', () => {
    openMember(card.getAttribute('data-member'));
  });
});

if (modalClose) modalClose.addEventListener('click', closeModal);
if (modal) modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

/* ------------------------------------------------------------------
   TEAM MURAL — Repetitive zoom fly-through (members.html only)
   Each member (photo + name + role + bio) flies toward the camera
   along a looping path, connected by a glowing line. Pauses when
   off-screen; respects prefers-reduced-motion.
   ------------------------------------------------------------------ */
(function() {
  const mural = document.getElementById('teamMural');
  if (!mural) return;
  const nodes = [...mural.querySelectorAll('.mural-node')];
  const lineCanvas = document.getElementById('muralLine');
  if (!nodes.length || !lineCanvas) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    mural.classList.add('no-motion');
    if (mural.parentElement) mural.parentElement.style.height = 'auto';
    return;
  }

  const ctx = lineCanvas.getContext('2d');
  const LOOP = 4200;        // world units per full loop
  const SPEED = 220;        // gentle base loop (world units/s); scrolling adds to / reverses this
  const FOCAL = 950;        // z at which a node renders at scale 1
  const items = nodes.map((el, i) => ({
    el,
    x: parseFloat(el.dataset.x) || 0,
    y: parseFloat(el.dataset.y) || 0,
    z0: i * (LOOP / nodes.length),
    sx: 0, sy: 0, z: LOOP, op: 0
  }));

  let W = 0, H = 0, cam = 0, last = performance.now();
  let running = true, onScreen = true, raf = null;
  let swayX = 0, swayY = 0, swayTX = 0, swayTY = 0;
  // Scroll-driven zoom: scroll down pushes the camera forward (speed up),
  // scroll up pulls it back (rewind). Impulse decays smoothly after scrolling stops.
  let lastScrollY = window.scrollY, scrollImpulse = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = mural.clientWidth; H = mural.clientHeight;
    lineCanvas.width = Math.round(W * dpr);
    lineCanvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const clamp01 = v => Math.max(0, Math.min(1, v));

  function frame(now) {
    raf = null;
    if (!running || !onScreen) return;
    const dt = Math.min(now - last, 50) / 1000;
    last = now;

    // Scroll velocity -> camera velocity (down = faster zoom, up = rewind)
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (dy) scrollImpulse = Math.max(-900, Math.min(900, scrollImpulse + dy * 3));
    const advance = Math.max(-45, Math.min(45, SPEED * dt + scrollImpulse));
    cam += advance;
    scrollImpulse *= Math.exp(-1.8 * dt);
    if (Math.abs(scrollImpulse) < 0.5) scrollImpulse = 0;

    // Damped pointer sway (frame-rate independent), like Paradiso's damped follow
    const k = 1 - Math.exp(-3 * dt);
    swayX += (swayTX - swayX) * k;
    swayY += (swayTY - swayY) * k;

    const cx = W / 2 + swayX * 34;
    const cy = H * 0.54 + swayY * 22;

    ctx.clearRect(0, 0, W, H);

    for (const it of items) {
      it.z = (((it.z0 - cam) % LOOP) + LOOP) % LOOP;
      const scale = Math.min(FOCAL / Math.max(it.z, 1), 2.4);
      it.sx = cx + it.x * scale;
      it.sy = cy + it.y * scale;
      const fadeFar = clamp01((LOOP - it.z) / (LOOP * 0.16));
      const fadeNear = clamp01((it.z - 260) / 520);
      it.op = Math.min(fadeFar, fadeNear);
      it.el.style.transform = `translate3d(${it.sx}px, ${it.sy}px, 0) translate(-50%, -50%) scale(${scale})`;
      it.el.style.opacity = it.op.toFixed(3);
      it.el.style.zIndex = String(10 + Math.round(((LOOP - it.z) / LOOP) * 80));
      it.el.style.pointerEvents = (it.op > 0.65 && it.z > 500) ? 'auto' : 'none';
      if (it.z < 650) {
        it.el.style.filter = `blur(${((650 - it.z) / 650 * 12).toFixed(1)}px)`;
      } else if (it.el.style.filter) {
        it.el.style.filter = '';
      }
    }

    // Glowing line through the members, far -> near (the Paradiso "string")
    const ordered = [...items].sort((a, b) => b.z - a.z);
    if (ordered.length > 1) {
      ctx.save();
      ctx.beginPath();
      ordered.forEach((it, idx) => {
        if (idx === 0) ctx.moveTo(it.sx, it.sy); else ctx.lineTo(it.sx, it.sy);
      });
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.75)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(220, 38, 38, 0.9)';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ordered.forEach(it => {
        ctx.beginPath();
        ctx.arc(it.sx, it.sy, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || !running || !onScreen) return;
    last = performance.now();
    lastScrollY = window.scrollY; // avoid a scroll-impulse spike when re-entering the screen
    scrollImpulse = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  new IntersectionObserver(entries => {
    onScreen = entries[0].isIntersecting;
    if (onScreen) start(); else stop();
  }, { threshold: 0.05 }).observe(mural);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else { last = performance.now(); start(); }
  });

  mural.addEventListener('pointermove', e => {
    const r = mural.getBoundingClientRect();
    swayTX = ((e.clientX - r.left) / r.width) * 2 - 1;
    swayTY = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  mural.addEventListener('pointerleave', () => { swayTX = 0; swayTY = 0; });

  nodes.forEach(el => {
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (typeof openMember === 'function') openMember(el.getAttribute('data-member'));
      }
    });
  });

  start();
})();

/* ------------------------------------------------------------------
   CONTACT FORM
   ------------------------------------------------------------------ */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const original = btn.textContent;
    const formData = new FormData(e.target);

    btn.textContent = 'Sending...';
    btn.disabled = true;

    try {
      const response = await fetch(e.target.action, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        btn.textContent = 'Message Sent! 🔥';
        e.target.reset();
      } else {
        btn.textContent = 'Failed to send';
      }
    } catch (err) {
      btn.textContent = 'Error sending';
    }

    setTimeout(() => {
      btn.textContent = original;
      btn.disabled = false;
    }, 2000);
  });
}

/* ------------------------------------------------------------------
   YEAR
   ------------------------------------------------------------------ */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ------------------------------------------------------------------
   VIDEO ENTRANCE OVERLAY — Home page only, plays only once
   ------------------------------------------------------------------ */
(function() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  if (page !== 'index.html') return; // entrance video: home page only
  const overlay = document.getElementById('entranceOverlay');
  const skipBtn = document.getElementById('entranceSkip');
  const entranceVideo = document.getElementById('entranceVideo');
  if (!overlay || !entranceVideo) return;

  // Play ONLY ONCE (checked in sessionStorage AND localStorage so it
  // never replays on reload/navigation, even if one storage is unavailable)
  const ENTRANCE_KEY = 'phoenixEntranceShown';
  let alreadyShown = false;
  try {
    alreadyShown = sessionStorage.getItem(ENTRANCE_KEY) === '1' || localStorage.getItem(ENTRANCE_KEY) === '1';
  } catch (e) { /* ignore storage errors */ }

  if (alreadyShown) {
    overlay.style.display = 'none';
    overlay.classList.add('fade-out');
    entranceVideo.removeAttribute('src');
    entranceVideo.load();
    return;
  }

  try { sessionStorage.setItem(ENTRANCE_KEY, '1'); } catch (e) { /* ignore */ }
  try { localStorage.setItem(ENTRANCE_KEY, '1'); } catch (e) { /* ignore */ }

  document.body.style.overflow = 'hidden';

  let hideCalled = false;
  let started = false;
  let endPoll = null;

  const showSkip = () => { if (skipBtn) skipBtn.classList.add('visible'); };

  const hideEntrance = () => {
    if (hideCalled) return;
    hideCalled = true;
    if (endPoll) { clearInterval(endPoll); endPoll = null; }
    overlay.classList.add('fade-out');
    setTimeout(() => {
      overlay.style.display = 'none';
      document.body.style.overflow = '';
      // Release video resources after hiding to avoid lag/memory use
      try {
        entranceVideo.pause();
        entranceVideo.removeAttribute('src');
        entranceVideo.load();
      } catch (e) { /* ignore */ }
      // Re-trigger reveals for content in view
      try {
        document.querySelectorAll('.reveal').forEach(el => el.classList.remove('active'));
        requestAnimationFrame(() => {
          document.querySelectorAll('.reveal').forEach(el => {
            if (typeof observer !== 'undefined') observer.observe(el);
          });
        });
      } catch (e) { /* ignore */ }
    }, 600);
  };

  if (skipBtn) skipBtn.addEventListener('click', hideEntrance);
  // Show skip immediately so users on slow PCs can bypass lag
  showSkip();

  // Loader intro: crimson logo plays first, then fades out to reveal the video
  const loader = document.getElementById('entranceLoader');
  if (loader) {
    setTimeout(() => {
      loader.classList.add('done');
      setTimeout(() => loader.remove(), 700);
    }, 1500);
  }

  // Video setup (important for autoplay on mobile/desktop)
  entranceVideo.muted = true;
  entranceVideo.defaultMuted = true;
  entranceVideo.volume = 0;
  entranceVideo.playsInline = true;
  entranceVideo.setAttribute('muted', '');
  entranceVideo.setAttribute('playsinline', '');
  entranceVideo.setAttribute('webkit-playsinline', '');
  entranceVideo.preload = 'metadata';
  entranceVideo.loop = false;

  const tryPlay = () => {
    if (hideCalled || started) return;
    try {
      const p = entranceVideo.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { started = true; }).catch(() => {
          // Autoplay blocked — let user skip
          showSkip();
        });
      } else {
        // Older browsers
        started = !entranceVideo.paused;
      }
    } catch (e) {
      showSkip();
    }
  };

  let finishing = false;
  const finishEntrance = () => {
    if (finishing || hideCalled) return;
    finishing = true;
    showSkip();
    try { entranceVideo.pause(); } catch (e) { /* ignore */ }
    setTimeout(hideEntrance, 300);
  };

  const maybeFinished = () => {
    if (hideCalled || finishing) return;
    if (entranceVideo.ended) { finishEntrance(); return; }
    const d = entranceVideo.duration;
    const t = entranceVideo.currentTime;
    if (Number.isFinite(d) && d > 0 && Number.isFinite(t) && t >= d - 0.35) {
      finishEntrance();
    }
  };

  entranceVideo.addEventListener('playing', () => {
    started = true;
    showSkip();
  });

  entranceVideo.addEventListener('ended', finishEntrance);
  entranceVideo.addEventListener('timeupdate', maybeFinished);
  entranceVideo.addEventListener('pause', maybeFinished);
  entranceVideo.addEventListener('waiting', () => { /* ignore buffering */ });
  entranceVideo.addEventListener('stalled', () => { /* ignore */ });

  // Polling fallback: some mobile browsers don't fire 'ended' reliably
  endPoll = setInterval(() => {
    if (hideCalled || finishing) { clearInterval(endPoll); endPoll = null; return; }
    maybeFinished();
    // If video played and is now paused at (near) end without ended event
    const d = entranceVideo.duration;
    const t = entranceVideo.currentTime;
    if (started && entranceVideo.paused && Number.isFinite(d) && d > 0 && Number.isFinite(t) && t >= d - 0.5) {
      finishEntrance();
      clearInterval(endPoll);
      endPoll = null;
    }
  }, 250);

  entranceVideo.addEventListener('error', () => {
    // Video missing/unsupported — don't block the site
    showSkip();
    setTimeout(hideEntrance, 500);
  });

  // Try playing as soon as possible
  if (entranceVideo.readyState >= 2) {
    tryPlay();
  } else {
    entranceVideo.addEventListener('loadedmetadata', tryPlay, { once: true });
    entranceVideo.addEventListener('canplay', tryPlay, { once: true });
  }

  // Also try on window load (covers some mobile cases)
  window.addEventListener('load', tryPlay, { once: true });

  // If it still hasn't started, show skip (user can enter). Do NOT auto-hide early.
  setTimeout(() => {
    if (!started && !hideCalled) showSkip();
  }, 1500);

  // Safety net based on video duration (fallback to 15s)
  const scheduleDurationFallback = () => {
    const d = entranceVideo.duration;
    const ms = (Number.isFinite(d) && d > 0) ? (d * 1000 + 1500) : 15000;
    setTimeout(() => {
      if (!hideCalled) finishEntrance();
    }, ms);
  };
  if (entranceVideo.readyState >= 1 && Number.isFinite(entranceVideo.duration)) {
    scheduleDurationFallback();
  } else {
    entranceVideo.addEventListener('loadedmetadata', scheduleDurationFallback, { once: true });
    setTimeout(() => { if (!hideCalled) finishEntrance(); }, 18000); // absolute last resort
  }
})();

/* ------------------------------------------------------------------
   PROJECT GALLERY MODAL LOGIC
   ------------------------------------------------------------------ */
const projectData = {
  v1: {
    name: 'Phoenix Version 1',
    type: 'Indoor • Version 1',
    desc: 'Our first indoor showcase — precision engineering meets creative design in a controlled environment. This project laid the foundation for Team Phoenix, demonstrating our ability to build with precision and passion.',
    stat1: 'Indoor', stat2: 'Version 1',
    photos: ['./phoenix version 1.jpeg', './phoenix v1.jpeg', './phoenix 1.jpeg']
  },
  v2: {
    name: 'Phoenix Version 2',
    type: 'Outdoor • Version 2',
    desc: 'Taking the flame outside — built for the elements, proven in the open air. Our outdoor project pushed the boundaries of what Team Phoenix can achieve, tested in real-world conditions.',
    stat1: 'Outdoor', stat2: 'Version 2',
    photos: ['./phoenix version 2.jpeg', './phoenix v2.jpeg', './phoenix 2.jpeg']
  }
};

const projectModal = document.getElementById('projectModal');
const projectModalClose = document.getElementById('projectModalClose');
const galleryModalName = document.getElementById('galleryModalName');
const galleryModalType = document.getElementById('galleryModalType');
const galleryModalDesc = document.getElementById('galleryModalDesc');
const galleryPhoto = document.getElementById('galleryPhoto');
const galleryCounter = document.getElementById('galleryCounter');
const galleryModalStat1 = document.getElementById('galleryModalStat1');
const galleryModalStat2 = document.getElementById('galleryModalStat2');
const galleryPrev = document.getElementById('galleryPrev');
const galleryNext = document.getElementById('galleryNext');

let currentProjectKey = null;
let currentPhotoIndex = 0;

function openProject(key) {
  const data = projectData[key];
  if (!data) return;

  currentProjectKey = key;
  currentPhotoIndex = 0;

  galleryModalName.textContent = data.name;
  galleryModalType.textContent = data.type;
  galleryModalDesc.textContent = data.desc;
  galleryModalStat1.textContent = data.stat1;
  galleryModalStat2.textContent = data.stat2;

  updateGalleryPhoto();
  projectModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function updateGalleryPhoto() {
  const data = projectData[currentProjectKey];
  if (!data) return;

  galleryPhoto.src = data.photos[currentPhotoIndex];
  galleryPhoto.alt = `${data.name} - Photo ${currentPhotoIndex + 1}`;
  galleryCounter.textContent = `${currentPhotoIndex + 1} / ${data.photos.length}`;
}

function nextPhoto() {
  const data = projectData[currentProjectKey];
  if (!data) return;
  currentPhotoIndex = (currentPhotoIndex + 1) % data.photos.length;
  updateGalleryPhoto();
}

function prevPhoto() {
  const data = projectData[currentProjectKey];
  if (!data) return;
  currentPhotoIndex = (currentPhotoIndex - 1 + data.photos.length) % data.photos.length;
  updateGalleryPhoto();
}

function closeProjectModal() {
  projectModal.classList.remove('open');
  document.body.style.overflow = '';
}

document.querySelectorAll('.view-details').forEach(btn => {
  btn.addEventListener('click', () => {
    openProject(btn.getAttribute('data-project'));
  });
});

if (galleryNext) galleryNext.addEventListener('click', nextPhoto);
if (galleryPrev) galleryPrev.addEventListener('click', prevPhoto);
if (projectModalClose) projectModalClose.addEventListener('click', closeProjectModal);
if (projectModal) projectModal.addEventListener('click', (e) => {
  if (e.target === projectModal) closeProjectModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeProjectModal();
  if (e.key === 'ArrowRight') nextPhoto();
  if (e.key === 'ArrowLeft') prevPhoto();
});

/* ------------------------------------------------------------------
   REACTIVE GIANT TITLE (home) — letters glow, split RGB and warp
   near the pointer, with damped follow (Programatorio-style)
   ------------------------------------------------------------------ */
(function() {
  const title = document.querySelector('.hero h1.reactive-title');
  if (!title) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  title.textContent = '';
  const letters = [];
  [...text].forEach(ch => {
    const s = document.createElement('span');
    if (ch === ' ') {
      s.className = 'rt-letter rt-space';
      s.innerHTML = '&nbsp;';
    } else {
      s.className = 'rt-letter';
      s.textContent = ch;
    }
    s.setAttribute('aria-hidden', 'true');
    title.appendChild(s);
    letters.push({ el: s, glow: 0 });
  });

  const hero = document.querySelector('.hero') || title;
  let mx = -9999, my = -9999, visible = true, raf = null, last = performance.now();

  hero.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  hero.addEventListener('pointerleave', () => { mx = -9999; my = -9999; });

  function frame(now) {
    raf = null;
    if (!visible) return;
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    const R = Math.max(170, Math.min(340, window.innerWidth * 0.3));
    const k = 1 - Math.exp(-10 * dt);
    for (const L of letters) {
      const r = L.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = mx - cx, dy = my - cy;
      const dist = Math.hypot(dx, dy);
      const target = dist < R ? Math.pow(1 - dist / R, 2) : 0;
      L.glow += (target - L.glow) * k;
      const g = L.glow;
      if (g > 0.004) {
        const nx = dist > 0 ? dx / dist : 0, ny = dist > 0 ? dy / dist : 0;
        L.el.style.transform = `translate3d(${(nx * 8 * g).toFixed(2)}px, ${(ny * 6 * g).toFixed(2)}px, 0) scale(${(1 + 0.12 * g).toFixed(4)}) rotate(${(nx * 3 * g).toFixed(2)}deg)`;
        const split = 4 * g;
        L.el.style.textShadow = `${(-split).toFixed(2)}px 0 0 rgba(255,45,85,${(0.85 * g).toFixed(3)}), ${split.toFixed(2)}px 0 0 rgba(80,210,255,${(0.75 * g).toFixed(3)}), 0 0 ${(30 * g).toFixed(1)}px rgba(220,38,38,${(0.9 * g).toFixed(3)})`;
      } else if (L.el.style.transform) {
        L.el.style.transform = '';
        L.el.style.textShadow = '';
      }
    }
    raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { threshold: 0.05 }).observe(hero);

  raf = requestAnimationFrame(frame);
})();

/* ------------------------------------------------------------------
   CIRCULAR PAGE TRANSITION — crimson iris closes on the old page,
   then opens from the centre on the new page (Programatorio-style)
   ------------------------------------------------------------------ */
(function() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const KEY = 'phoenixIrisEnter';
  let iris = null, animating = false;

  function ensureIris() {
    if (!iris) {
      iris = document.createElement('div');
      iris.className = 'page-iris';
      iris.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iris);
    }
    return iris;
  }
  function maxR() { return Math.hypot(window.innerWidth, window.innerHeight) / 2 + 80; }
  function setR(r) { ensureIris().style.setProperty('--iris-r', r.toFixed(1) + 'px'); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function animateR(from, to, dur, done) {
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      setR(from + (to - from) * easeInOutCubic(p));
      if (p < 1) requestAnimationFrame(step);
      else if (done) done();
    }
    requestAnimationFrame(step);
  }
  function cleanup() {
    if (iris) { iris.remove(); iris = null; }
    document.body.style.overflow = '';
  }

  // Arrival: open the iris on the new page
  try {
    if (sessionStorage.getItem(KEY) === '1') {
      sessionStorage.removeItem(KEY);
      animating = true;
      setR(0);
      document.body.style.overflow = 'hidden';
      animateR(0, maxR(), 760, () => { animating = false; cleanup(); });
      setTimeout(() => { if (animating) { animating = false; cleanup(); } }, 2500);
    }
  } catch (e) { /* ignore storage errors */ }

  document.addEventListener('click', e => {
    if (animating) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    e.preventDefault();
    animating = true;
    try { sessionStorage.setItem(KEY, '1'); } catch (err) { /* ignore */ }
    ensureIris();
    document.body.style.overflow = 'hidden';
    setR(maxR());
    let navigated = false;
    const go = () => { if (!navigated) { navigated = true; window.location.href = url.href; } };
    animateR(maxR(), 0, 620, go);
    setTimeout(go, 1800); // safety net if rAF stalls
  });
})();

/* ------------------------------------------------------------------
   CIRCLE MENU — click the circle to open the fullscreen page menu
   ------------------------------------------------------------------ */
(function() {
  const btn = document.getElementById('menuCircle');
  if (!btn || document.getElementById('siteMenu')) return;

  const pages = [
    ['index.html', 'Home'],
    ['members.html', 'Meet the Team'],
    ['achievements.html', 'Achievements'],
    ['projects.html', 'Projects'],
    ['contact.html', 'Contact / Socials']
  ];
  const current = window.location.pathname.split('/').pop() || 'index.html';

  const menu = document.createElement('div'); // div, NOT nav: the header `nav { pointer-events:none }` rule must not apply here
  menu.className = 'site-menu';
  menu.id = 'siteMenu';
  menu.setAttribute('role', 'navigation');
  menu.setAttribute('aria-label', 'Main navigation');
  menu.setAttribute('aria-hidden', 'true');

  const wrap = document.createElement('div');
  wrap.className = 'site-menu-links';
  pages.forEach(([href, label], i) => {
    const a = document.createElement('a');
    a.href = './' + href;
    const s = document.createElement('span');
    s.textContent = label;
    const n = document.createElement('small');
    n.textContent = String(i + 1).padStart(2, '0');
    a.append(s, n);
    if (href === current) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
    wrap.appendChild(a);
  });
  menu.appendChild(wrap);
  document.body.appendChild(menu);

  let open = false;
  function setOpen(v) {
    open = v;
    menu.classList.toggle('open', v);
    menu.setAttribute('aria-hidden', String(!v));
    btn.classList.toggle('open', v);
    btn.setAttribute('aria-expanded', String(v));
    btn.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
    document.body.style.overflow = v ? 'hidden' : '';
    if (v) {
      const first = menu.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    }
  }

  btn.addEventListener('click', () => setOpen(!open));
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      btn.focus();
    }
  });
})();

/* ------------------------------------------------------------------
   SCROLL PROGRESS BAR + WORD SCRUB + CLIP REVEAL (home)
   ------------------------------------------------------------------ */
(function() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('div');
  fill.className = 'scroll-progress-fill';
  bar.appendChild(fill);
  document.body.appendChild(bar);

  const scrubBlocks = [...document.querySelectorAll('[data-word-scrub]')].map(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="word-scrub">${w}</span>`).join(' ');
    const spans = [...el.querySelectorAll('.word-scrub')];
    spans.forEach(s => { s.style.opacity = '0.18'; });
    return { el, spans };
  });

  const clips = [...document.querySelectorAll('[data-clip-reveal]')];
  clips.forEach(el => { el.style.clipPath = 'circle(0% at 50% 50%)'; });

  function update() {
    const max = document.scrollingElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    fill.style.transform = `scaleX(${p})`;

    for (const { el, spans } of scrubBlocks) {
      const r = el.getBoundingClientRect();
      const prog = Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / (window.innerHeight * 0.45)));
      const lit = Math.floor(prog * spans.length);
      spans.forEach((s, i) => { s.style.opacity = i < lit ? '1' : '0.18'; });
    }
    for (const el of clips) {
      const r = el.getBoundingClientRect();
      const prog = Math.max(0, Math.min(1, (window.innerHeight * 0.9 - r.top) / (window.innerHeight * 0.55)));
      el.style.clipPath = `circle(${(prog * 75).toFixed(1)}% at 50% 50%)`;
    }
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* ------------------------------------------------------------------
   CUSTOM CURSOR — lagged dot that squishes with velocity and
   grows (with label) over interactive / [data-cursor] elements.
   Fine pointers only; native cursor hidden via body class.
   ------------------------------------------------------------------ */
(function() {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.body.classList.add('has-custom-cursor');
  const cur = document.createElement('div');
  cur.className = 'cursor';
  cur.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'cursor-label';
  cur.appendChild(label);
  document.body.appendChild(cur);

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let x = mx, y = my;
  let shown = false;

  window.addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY; shown = true;
  }, { passive: true });

  document.addEventListener('pointerover', e => {
    const labeled = e.target.closest && e.target.closest('[data-cursor]');
    const inter = e.target.closest && e.target.closest('a, button, [role="button"], input, textarea, select, label, .member-card, .mural-node');
    cur.classList.toggle('is-label', !!labeled);
    cur.classList.toggle('is-hover', !labeled && !!inter);
    label.textContent = labeled ? labeled.getAttribute('data-cursor') : '';
  });

  function frame() {
    const px = x, py = y;
    x += (mx - x) * 0.22;
    y += (my - y) * 0.22;
    const sp = Math.hypot(x - px, y - py);
    const sx = 1 + Math.min(sp * 0.04, 0.55);
    const sy = 1 / Math.sqrt(sx);
    cur.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    cur.style.opacity = shown ? '1' : '0';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ------------------------------------------------------------------
   LIVING PHOENIX LOGO (home hero) — the head pivots toward the
   cursor and press-and-hold squashes it (springy release).
   Dissolution into background particles: see PARTICLE FIELD below.
   ------------------------------------------------------------------ */
(function() {
  const wrap = document.getElementById('heroLogoFollow');
  const img = document.getElementById('heroLogoImg');
  const hero = document.querySelector('.hero');
  if (!wrap || !img || !hero) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let mx = -9999, my = -9999, pressing = false, visible = true;
  let rot = 0, tx = 0, ty = 0, sc = 1, scV = 0;
  hero.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  hero.addEventListener('pointerleave', () => { mx = -9999; my = -9999; pressing = false; });
  wrap.addEventListener('pointerdown', () => { pressing = true; });
  window.addEventListener('pointerup', () => { pressing = false; });

  let raf = null, last = performance.now();
  function frame(now) {
    raf = null;
    if (!visible) return;
    const dt = Math.min(now - last, 50) / 1000;
    last = now;

    // Head follow (pivot at 50% / 38% of the logo)
    const r = wrap.getBoundingClientRect();
    const hx = r.left + r.width / 2, hy = r.top + r.height * 0.38;
    let tRot = 0, tX = 0, tY = 0;
    if (!reduced && mx > -9000) {
      const dx = mx - hx, dy = my - hy;
      const dist = Math.hypot(dx, dy) || 1;
      const influence = Math.max(0, 1 - dist / (Math.max(window.innerWidth, window.innerHeight) * 0.75));
      tRot = clamp(dx * 0.02 * influence + (dx / dist) * 6 * influence, -9, 9);
      tX = clamp(dx * 0.03 * influence, -12, 12);
      tY = clamp(dy * 0.025 * influence, -9, 9);
    }
    const k = reduced ? 1 : 1 - Math.exp(-8 * dt);
    rot += (tRot - rot) * k;
    tx += (tX - tx) * k;
    ty += (tY - ty) * k;

    // Squash spring while pressed (overshoots back on release)
    const targetScale = pressing ? 0.9 : 1;
    scV += (targetScale - sc) * 260 * dt;
    scV *= Math.exp(-9 * dt);
    sc += scV * dt;

    wrap.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;

    raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { threshold: 0.02 }).observe(hero);

  raf = requestAnimationFrame(frame);
})();

/* ------------------------------------------------------------------
   PARTICLE FIELD (whole-page background) — ambient embers that
   drift and lean toward the cursor, plus the logo's own points:
   on scroll the logo dissolves into points that detach, stay in
   the background and roam the page following the cursor; they
   reform into the logo when scrolling back up.
   ------------------------------------------------------------------ */
(function() {
  const canvas = document.createElement('canvas');
  canvas.id = 'particleField';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const hero = document.querySelector('.hero');
  const img = document.getElementById('heroLogoImg');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clamp01 = v => clamp(v, 0, 1);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, dpr = 1;
  let mx = -9999, my = -9999;
  window.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });

  // Ambient embers
  const COLORS = ['220,38,38', '245,158,11', '255,255,255', '239,68,68'];
  const ambient = [];
  function seedAmbient() {
    ambient.length = 0;
    const n = Math.round(clamp((W * H) / 11000, 60, 170));
    for (let i = 0; i < n; i++) {
      ambient.push({
        x: Math.random() * W, y: Math.random() * H,
        s: 0.8 + Math.random() * 1.7,
        c: COLORS[i % COLORS.length],
        ph: Math.random() * 6.2832,
        sp: 0.2 + Math.random() * 0.5
      });
    }
  }

  // Logo points sampled from the emblem pixels
  let logoPts = [];
  function buildLogo() {
    if (!img || !img.naturalWidth) return;
    const w = img.clientWidth, h = img.clientHeight;
    if (!w || !h) return;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const o = off.getContext('2d');
    o.drawImage(img, 0, 0, w, h);
    let data;
    try { data = o.getImageData(0, 0, w, h).data; } catch (e) { return; }
    logoPts = [];
    const step = Math.max(4, Math.round(w / 100));
    const cx = w / 2, cy = h * 0.38;
    for (let yy = 0; yy < h; yy += step) {
      for (let xx = 0; xx < w; xx += step) {
        const i = (yy * w + xx) * 4;
        if (data[i + 3] > 24) {
          const dx = xx - cx, dy = yy - cy;
          const d = Math.hypot(dx, dy) || 1;
          logoPts.push({
            sx: xx, sy: yy,
            r: data[i], g: data[i + 1], b: data[i + 2],
            th: Math.random(),
            ivx: (dx / d) * (14 + Math.random() * 36),
            ivy: (dy / d) * (10 + Math.random() * 30) - 14,
            s: 1 + Math.random() * 1.8,
            active: false, fx: 0, fy: 0, cvx: 0, cvy: 0
          });
        }
      }
    }
  }
  if (img) {
    if (img.complete && img.naturalWidth) buildLogo();
    else img.addEventListener('load', buildLogo, { once: true });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    seedAmbient();
  }
  resize();
  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { resize(); buildLogo(); }, 160);
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Ambient embers: drift, twinkle, lean toward the cursor
    for (const a of ambient) {
      let x = a.x + Math.sin(t * a.sp + a.ph) * 12;
      let y = a.y + Math.cos(t * a.sp * 0.8 + a.ph) * 9;
      if (!reduced && mx > -9000) {
        const dx = mx - x, dy = my - y;
        const d = Math.hypot(dx, dy) || 1;
        const att = Math.max(0, 1 - d / 240);
        x += (dx / d) * att * 16;
        y += (dy / d) * att * 16;
      }
      ctx.globalAlpha = (0.22 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.3 + a.ph * 2))).toFixed(3);
      ctx.fillStyle = `rgb(${a.c})`;
      ctx.beginPath();
      ctx.arc(x, y, a.s, 0, 6.2832);
      ctx.fill();
    }

    // Logo points: dissolve on scroll, roam the background, reform on the way back
    if (hero && img) {
      const p = clamp01(window.scrollY / ((hero.offsetHeight || 1) * 0.55));
      img.style.opacity = String(Math.max(0, 1 - p * 1.6));
      const r = img.getBoundingClientRect();
      for (const pt of logoPts) {
        const homeX = r.left + pt.sx, homeY = r.top + pt.sy;
        if (!pt.active && p > pt.th) {
          pt.active = true;
          pt.fx = homeX; pt.fy = homeY;
          pt.cvx = pt.ivx; pt.cvy = pt.ivy;
        }
        if (pt.active) {
          if (p <= pt.th) {
            // Reform back into the logo
            const kf = 1 - Math.exp(-7 * dt);
            pt.fx += (homeX - pt.fx) * kf;
            pt.fy += (homeY - pt.fy) * kf;
            pt.cvx = 0; pt.cvy = 0;
            if (Math.hypot(homeX - pt.fx, homeY - pt.fy) < 1.2 && p < 0.02) pt.active = false;
            ctx.globalAlpha = 0.9;
          } else {
            // Free flight in the background, attracted to the cursor
            if (!reduced && mx > -9000) {
              const dx = mx - pt.fx, dy = my - pt.fy;
              const d = Math.hypot(dx, dy) || 1;
              const att = clamp01(1 - d / 700);
              const near = clamp01(1 - d / 240);
              const acc = 120 * att + 620 * near * near;
              pt.cvx += (dx / d) * acc * dt;
              pt.cvy += (dy / d) * acc * dt;
            }
            pt.cvy -= 10 * dt; // gentle buoyancy
            const damp = Math.exp(-0.7 * dt);
            pt.cvx *= damp; pt.cvy *= damp;
            pt.fx += pt.cvx * dt;
            pt.fy += pt.cvy * dt;
            if (pt.fx < 4) { pt.fx = 4; pt.cvx *= -0.5; }
            if (pt.fx > W - 4) { pt.fx = W - 4; pt.cvx *= -0.5; }
            if (pt.fy < 4) { pt.fy = 4; pt.cvy *= -0.5; }
            if (pt.fy > H - 4) { pt.fy = H - 4; pt.cvy *= -0.5; }
            ctx.globalAlpha = (clamp01((p - pt.th) * 5) * 0.95).toFixed(3);
          }
          ctx.fillStyle = `rgb(${pt.r},${pt.g},${pt.b})`;
          ctx.beginPath();
          ctx.arc(pt.fx, pt.fy, pt.s, 0, 6.2832);
          ctx.fill();
        } else if (p > 0.01) {
          // Not yet detached: speckle over the fading logo
          ctx.globalAlpha = (clamp01(p * 2.5) * 0.9).toFixed(3);
          ctx.fillStyle = `rgb(${pt.r},${pt.g},${pt.b})`;
          ctx.beginPath();
          ctx.arc(homeX, homeY, pt.s, 0, 6.2832);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

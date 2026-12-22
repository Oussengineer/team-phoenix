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

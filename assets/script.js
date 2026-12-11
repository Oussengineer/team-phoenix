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

document.querySelectorAll('.member-card').forEach(card => {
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
   FIRE ENTRANCE OVERLAY — Plays once per session
   ------------------------------------------------------------------ */
(function() {
  const overlay = document.getElementById('entranceOverlay');
  const skipBtn = document.getElementById('entranceSkip');
  const logoWrap = document.querySelector('.entrance-logo-wrap');
  const logoImg = document.querySelector('.entrance-logo');
  const flash = document.querySelector('.entrance-flash');
  const title = document.querySelector('.entrance-title');
  const divider = document.querySelector('.entrance-divider');
  const fireCanvas = document.getElementById('entranceFireCanvas');
  if (!overlay) return;

  /* ---- Only show entrance once per browser session ---- */
  let alreadyShown = false;
  try {
    alreadyShown = sessionStorage.getItem('phoenixEntranceShown') === 'true';
  } catch (e) {
    // sessionStorage blocked (private mode) — allow entrance
  }

  if (alreadyShown) {
    overlay.style.display = 'none';
    document.body.style.overflow = '';
    // Trigger reveal animations for content already in view
    setTimeout(() => {
      document.querySelectorAll('.reveal').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 100) {
          el.classList.add('active');
        }
      });
    }, 100);
    return;
  }

  /* ---- Mark as shown so other pages skip it ---- */
  try {
    sessionStorage.setItem('phoenixEntranceShown', 'true');
  } catch (e) {
    // sessionStorage blocked — entrance will show on each page in private mode
  }

  /* ---- Safety net: always hide entrance after 6 seconds ---- */
  const forceHide = () => {
    overlay.classList.add('fade-out');
    setTimeout(() => {
      overlay.style.display = 'none';
      document.body.style.overflow = '';
      try {
        document.querySelectorAll('.reveal').forEach(el => el.classList.remove('active'));
        requestAnimationFrame(() => {
          document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
        });
      } catch (e) { /* ignore */ }
    }, 700);
  };

  const hideEntrance = () => {
    clearTimeout(window.__entranceTimer);
    forceHide();
  };

  skipBtn.addEventListener('click', hideEntrance);
  window.__entranceTimer = setTimeout(forceHide, 6000);

  document.body.style.overflow = 'hidden';

  /* ---- Fire particle canvas — fewer particles on mobile for performance ---- */
  try {
    const fCtx = fireCanvas.getContext('2d');
    let fWidth, fHeight, fParticles = [];
    const isMobile = window.innerWidth <= 600;
    const particleCount = isMobile ? 60 : 200;

    function fResize() {
      fWidth = fireCanvas.width = window.innerWidth;
      fHeight = fireCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', fResize);
    fResize();

    class FireParticle {
      constructor() { this.reset(); }
      reset() {
        this.x = Math.random() * fWidth;
        this.y = Math.random() * fHeight;
        this.vx = (Math.random() - 0.5) * 1.2;
        this.vy = (Math.random() - 0.5) * 1.2;
        this.size = Math.random() * 14 + 5;
        this.life = Math.random() * 100 + 60;
        this.hue = 10 + Math.random() * 45;
        this.brightness = Math.random() * 0.5 + 0.5;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.size *= 0.97;
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.vy -= 0.08;
        if (this.x < 0) this.x = fWidth;
        if (this.x > fWidth) this.x = 0;
        if (this.y < 0) this.y = fHeight;
        if (this.y > fHeight) this.y = 0;
      }
      draw() {
        const p = 1 - this.life / 160;
        const a = Math.sin(p * Math.PI) * this.brightness * 0.9;
        const g = fCtx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 2);
        g.addColorStop(0, `hsla(${this.hue}, 100%, 55%, ${a})`);
        g.addColorStop(0.4, `hsla(${this.hue}, 100%, 60%, ${a * 0.4})`);
        g.addColorStop(1, 'hsla(0,0%,0%,0)');
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        fCtx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) fParticles.push(new FireParticle());

    function fAnimate() {
      fCtx.clearRect(0, 0, fWidth, fHeight);
      fParticles.forEach(p => {
        p.update();
        p.draw();
        if (p.life <= 0 || p.size < 0.5) p.reset();
      });
      requestAnimationFrame(fAnimate);
    }
    fAnimate();
  } catch (e) {
    // Canvas failed — entrance still works without fire
  }

  /* ---- Sequence ---- */
  setTimeout(() => {
    try { flash.style.animation = 'entranceFlash 0.5s ease'; } catch (e) {}
  }, 400);

  setTimeout(() => {
    try {
      logoWrap.style.opacity = '1';
      logoWrap.style.animation = 'entranceLogoIn 1s cubic-bezier(0.23, 1, 0.32, 1) forwards';
      logoImg.style.opacity = '1';
      logoImg.style.animation = 'entranceLogoPop 0.8s ease forwards';
    } catch (e) {}
  }, 800);

  setTimeout(() => {
    try { title.style.animation = 'entranceTitleIn 0.8s ease forwards'; } catch (e) {}
  }, 1500);

  setTimeout(() => {
    try { divider.style.animation = 'entranceDivide 0.8s ease forwards'; } catch (e) {}
  }, 2000);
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

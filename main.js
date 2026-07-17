// ------------------------------------------------------------------
// Pure helper functions (no DOM / side effects) — easy to unit test.
// ------------------------------------------------------------------

// Read the persisted theme, defaulting to 'dark' when nothing is stored.
function getInitialTheme(storage) {
  return storage.getItem('theme') || 'dark';
}

// Toggle between the two supported themes.
function nextTheme(current) {
  return current === 'light' ? 'dark' : 'light';
}

// Whether the header should be in its "scrolled" state.
function shouldHeaderBeScrolled(scrollY, threshold = 50) {
  return scrollY > threshold;
}

// Per-frame increment used by the animated stat counters.
function computeCounterIncrement(target, duration = 1500, frameMs = 16) {
  return target / (duration / frameMs);
}

// Target scroll position for smooth anchor scrolling.
function computeScrollPosition(rectTop, scrollY, headerHeight) {
  return rectTop + scrollY - headerHeight;
}

// ------------------------------------------------------------------
// Setup functions — wire behaviour to DOM elements. Each guards its
// own dependencies so it can be exercised in isolation from tests.
// ------------------------------------------------------------------

function setupNavToggle(navToggle, nav, links, body) {
  if (!navToggle || !nav) return;

  navToggle.addEventListener('click', () => {
    nav.classList.toggle('active');
    navToggle.classList.toggle('active');
    body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
  });

  links.forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('active');
      navToggle.classList.remove('active');
      body.style.overflow = '';
    });
  });
}

function setupThemeToggle(themeBtn, root, storage) {
  const savedTheme = getInitialTheme(storage);
  root.setAttribute('data-theme', savedTheme);

  if (!themeBtn) return;

  themeBtn.addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    const next = nextTheme(current);
    root.setAttribute('data-theme', next);
    storage.setItem('theme', next);
  });
}

function setupHeaderScroll(header, win) {
  if (!header) return;

  const onScroll = () => {
    if (shouldHeaderBeScrolled(win.scrollY)) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  win.addEventListener('scroll', onScroll, { passive: true });
  return onScroll;
}

function revealOnIntersect(entries) {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
    }
  });
}

function animateCounters(doc, raf) {
  const counters = doc.querySelectorAll('.stat__num');
  counters.forEach(counter => {
    const target = +counter.getAttribute('data-count');
    if (target > 0) {
      let count = 0;
      const increment = computeCounterIncrement(target);

      const update = () => {
        count += increment;
        if (count < target) {
          counter.textContent = Math.floor(count);
          raf(update);
        } else {
          counter.textContent = target;
        }
      };
      update();
    }
  });
}

function setupContactForm(contactForm, win) {
  if (!contactForm) return;

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;

    btn.innerHTML = 'Mengirim...';
    btn.disabled = true;

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      win.alert('✅ Pesan berhasil dikirim! Saya akan segera membalas.');
      contactForm.reset();
    } catch (error) {
      win.alert('❌ Terjadi kesalahan. Silakan coba lagi atau hubungi via WhatsApp.');
    } finally {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  });
}

function setupSmoothScroll(anchors, doc, win) {
  anchors.forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;

      const target = doc.querySelector(href);
      if (target) {
        e.preventDefault();
        const headerHeight = doc.getElementById('header').offsetHeight;
        const targetPosition = computeScrollPosition(
          target.getBoundingClientRect().top,
          win.scrollY,
          headerHeight
        );

        win.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });
}

// ------------------------------------------------------------------
// Initialisation — wires everything together against the live DOM.
// ------------------------------------------------------------------

function init(doc, win) {
  // 📱 Mobile Navigation Toggle
  setupNavToggle(
    doc.getElementById('nav-toggle'),
    doc.getElementById('nav'),
    doc.querySelectorAll('.nav__link'),
    doc.body
  );

  // 🌗 Theme Toggle with localStorage
  setupThemeToggle(doc.getElementById('theme-toggle'), doc.documentElement, win.localStorage);

  // Header Scroll Effect
  setupHeaderScroll(doc.getElementById('header'), win);

  // 🎬 Scroll Reveal Animation (Intersection Observer)
  const revealElements = doc.querySelectorAll('.reveal, .reveal-on-scroll');
  const revealObserver = new win.IntersectionObserver(revealOnIntersect, {
    threshold: 0.12,
    rootMargin: '0px 0px -50px 0px',
  });
  revealElements.forEach(el => revealObserver.observe(el));

  // 🔢 Animated Counter for Stats — triggered when hero is visible
  const hero = doc.getElementById('hero');
  const heroObserver = new win.IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      animateCounters(doc, win.requestAnimationFrame.bind(win));
      heroObserver.unobserve(hero);
    }
  }, { threshold: 0.5 });
  if (hero) heroObserver.observe(hero);

  // 📤 Contact Form Handler
  setupContactForm(doc.getElementById('contactForm'), win);

  // 🖱️ Smooth Scroll for Anchor Links
  setupSmoothScroll(doc.querySelectorAll('a[href^="#"]'), doc, win);
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => init(document, window));
}

// CommonJS export for the test runner. Skipped in the browser where
// `module` is undefined, so this file still works as a classic script.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getInitialTheme,
    nextTheme,
    shouldHeaderBeScrolled,
    computeCounterIncrement,
    computeScrollPosition,
    setupNavToggle,
    setupThemeToggle,
    setupHeaderScroll,
    revealOnIntersect,
    animateCounters,
    setupContactForm,
    setupSmoothScroll,
    init,
  };
}

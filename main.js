document.addEventListener('DOMContentLoaded', () => {

  // Shared DOM helpers
  const byId = (id) => document.getElementById(id);

  /**
   * Observe elements and run a callback the first time each becomes visible.
   * @param {Element[]} targets - elements to observe (nullish entries are skipped)
   * @param {(el: Element, observer: IntersectionObserver) => void} onEnter
   * @param {IntersectionObserverInit} [options]
   * @param {{ once?: boolean }} [config] - unobserve after the first intersection
   */
  const observeVisible = (targets, onEnter, options = {}, { once = false } = {}) => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        onEnter(entry.target, observer);
        if (once) observer.unobserve(entry.target);
      });
    }, options);
    targets.forEach((target) => target && observer.observe(target));
    return observer;
  };

  // 📱 Mobile Navigation Toggle
  const navToggle = byId('nav-toggle');
  const nav = byId('nav');

  if (navToggle && nav) {
    const closeNav = () => {
      nav.classList.remove('active');
      navToggle.classList.remove('active');
      document.body.style.overflow = '';
    };

    navToggle.addEventListener('click', () => {
      nav.classList.toggle('active');
      navToggle.classList.toggle('active');
      document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
    });

    // Close nav when clicking a link
    document.querySelectorAll('.nav__link').forEach((link) => {
      link.addEventListener('click', closeNav);
    });
  }

  // 🌗 Theme Toggle with localStorage
  const themeBtn = byId('theme-toggle');
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
    });
  }

  //  Header Scroll Effect
  const header = byId('header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 50);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // 🎬 Scroll Reveal Animation (Intersection Observer)
  const revealElements = document.querySelectorAll('.reveal, .reveal-on-scroll');
  observeVisible(
    [...revealElements],
    (el) => el.classList.add('active'),
    { threshold: 0.12, rootMargin: '0px 0px -50px 0px' }
  );

  // 🔢 Animated Counter for Stats
  const animateCounters = () => {
    const counters = document.querySelectorAll('.stat__num');
    counters.forEach((counter) => {
      const target = +counter.getAttribute('data-count');
      if (target > 0) {
        let count = 0;
        const duration = 1500;
        const increment = target / (duration / 16);

        const update = () => {
          count += increment;
          if (count < target) {
            counter.textContent = Math.floor(count);
            requestAnimationFrame(update);
          } else {
            counter.textContent = target;
          }
        };
        update();
      }
    });
  };

  // Trigger counters when hero is visible
  observeVisible([byId('hero')], animateCounters, { threshold: 0.5 }, { once: true });

  // 📤 Contact Form Handler
  const contactForm = byId('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;

      btn.innerHTML = 'Mengirim...';
      btn.disabled = true;

      try {
        // Simulasi sukses (hapus jika sudah connect backend)
        await new Promise((resolve) => setTimeout(resolve, 1500));

        alert('✅ Pesan berhasil dikirim! Saya akan segera membalas.');
        contactForm.reset();
      } catch (error) {
        alert('❌ Terjadi kesalahan. Silakan coba lagi atau hubungi via WhatsApp.');
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  // 🖱️ Smooth Scroll untuk Anchor Links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;

      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const headerHeight = header ? header.offsetHeight : 0;
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;

        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });
});

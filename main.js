document.addEventListener('DOMContentLoaded', () => {

  // 🖼️ Image Fallback (CSP-safe, replaces inline onerror)
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    img.addEventListener('error', () => {
      const fallback = img.getAttribute('data-fallback');
      if (fallback && img.src !== fallback) {
        img.src = fallback;
      }
    });
  });

  // 📱 Mobile Navigation Toggle
  const navToggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');
  
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      nav.classList.toggle('active');
      navToggle.classList.toggle('active');
      document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
    });
    
    // Close nav when clicking a link
    document.querySelectorAll('.nav__link').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('active');
        navToggle.classList.remove('active');
        document.body.style.overflow = '';
      });
    });
  }

  // 🌗 Theme Toggle with localStorage
  const themeBtn = document.getElementById('theme-toggle');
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
  const header = document.getElementById('header');
  const onScroll = () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // 🎬 Scroll Reveal Animation (Intersection Observer)
  const revealElements = document.querySelectorAll('.reveal, .reveal-on-scroll');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  
  revealElements.forEach(el => revealObserver.observe(el));

  // 🔢 Animated Counter for Stats
  const animateCounters = () => {
    const counters = document.querySelectorAll('.stat__num');
    counters.forEach(counter => {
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
  const hero = document.getElementById('hero');
  const heroObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      animateCounters();
      heroObserver.unobserve(hero);
    }
  }, { threshold: 0.5 });
  if (hero) heroObserver.observe(hero);

  // 📤 Contact Form Handler
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;
      
      btn.innerHTML = 'Mengirim...';
      btn.disabled = true;

      try {
        // Simulasi sukses (hapus jika sudah connect backend)
        await new Promise(resolve => setTimeout(resolve, 1500));
        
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
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const headerHeight = document.getElementById('header').offsetHeight;
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;
        
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });
});
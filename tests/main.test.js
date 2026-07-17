import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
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
} from '../main.js';

// A minimal in-memory Storage stand-in for the localStorage cases.
function createStorage(initial = {}) {
  const store = { ...initial };
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
  };
}

describe('pure helpers', () => {
  describe('getInitialTheme', () => {
    it('returns the stored theme when present', () => {
      expect(getInitialTheme(createStorage({ theme: 'light' }))).toBe('light');
    });

    it("defaults to 'dark' when nothing is stored", () => {
      expect(getInitialTheme(createStorage())).toBe('dark');
    });
  });

  describe('nextTheme', () => {
    it("flips 'light' to 'dark'", () => {
      expect(nextTheme('light')).toBe('dark');
    });

    it("flips 'dark' to 'light'", () => {
      expect(nextTheme('dark')).toBe('light');
    });

    it("treats any non-'light' value as 'light'", () => {
      expect(nextTheme(null)).toBe('light');
      expect(nextTheme('sepia')).toBe('light');
    });
  });

  describe('shouldHeaderBeScrolled', () => {
    it('is false at or below the threshold', () => {
      expect(shouldHeaderBeScrolled(0)).toBe(false);
      expect(shouldHeaderBeScrolled(50)).toBe(false);
    });

    it('is true above the threshold', () => {
      expect(shouldHeaderBeScrolled(51)).toBe(true);
    });

    it('respects a custom threshold', () => {
      expect(shouldHeaderBeScrolled(80, 100)).toBe(false);
      expect(shouldHeaderBeScrolled(120, 100)).toBe(true);
    });
  });

  describe('computeCounterIncrement', () => {
    it('spreads the target across the default frame budget', () => {
      // 1500 / 16 ≈ 93.75 frames -> target / 93.75
      expect(computeCounterIncrement(93.75)).toBeCloseTo(1, 5);
    });

    it('honours custom duration and frame length', () => {
      expect(computeCounterIncrement(100, 1000, 10)).toBe(1);
    });
  });

  describe('computeScrollPosition', () => {
    it('adds scroll offset and subtracts the header height', () => {
      expect(computeScrollPosition(200, 300, 80)).toBe(420);
    });

    it('can produce negative positions near the top', () => {
      expect(computeScrollPosition(10, 0, 80)).toBe(-70);
    });
  });
});

describe('setupNavToggle', () => {
  let navToggle;
  let nav;
  let link;
  let body;

  beforeEach(() => {
    document.body.innerHTML = `
      <button id="nav-toggle"></button>
      <nav id="nav"><a class="nav__link" href="#about">About</a></nav>
    `;
    navToggle = document.getElementById('nav-toggle');
    nav = document.getElementById('nav');
    link = document.querySelector('.nav__link');
    body = document.body;
    body.style.overflow = '';
  });

  it('does nothing when the toggle or nav is missing', () => {
    expect(() => setupNavToggle(null, nav, [], body)).not.toThrow();
    expect(() => setupNavToggle(navToggle, null, [], body)).not.toThrow();
  });

  it('toggles active classes and locks scroll on open', () => {
    setupNavToggle(navToggle, nav, [link], body);

    navToggle.click();
    expect(nav.classList.contains('active')).toBe(true);
    expect(navToggle.classList.contains('active')).toBe(true);
    expect(body.style.overflow).toBe('hidden');

    navToggle.click();
    expect(nav.classList.contains('active')).toBe(false);
    expect(body.style.overflow).toBe('');
  });

  it('closes the nav when a link is clicked', () => {
    setupNavToggle(navToggle, nav, [link], body);
    navToggle.click();
    expect(nav.classList.contains('active')).toBe(true);

    link.click();
    expect(nav.classList.contains('active')).toBe(false);
    expect(navToggle.classList.contains('active')).toBe(false);
    expect(body.style.overflow).toBe('');
  });
});

describe('setupThemeToggle', () => {
  let root;
  let themeBtn;

  beforeEach(() => {
    document.body.innerHTML = '<button id="theme-toggle"></button>';
    root = document.documentElement;
    root.removeAttribute('data-theme');
    themeBtn = document.getElementById('theme-toggle');
  });

  it('applies the saved theme on setup', () => {
    setupThemeToggle(themeBtn, root, createStorage({ theme: 'light' }));
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  it('applies the default theme and still works without a button', () => {
    setupThemeToggle(null, root, createStorage());
    expect(root.getAttribute('data-theme')).toBe('dark');
  });

  it('toggles and persists the theme on click', () => {
    const storage = createStorage({ theme: 'dark' });
    setupThemeToggle(themeBtn, root, storage);

    themeBtn.click();
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(storage.getItem('theme')).toBe('light');

    themeBtn.click();
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(storage.getItem('theme')).toBe('dark');
  });
});

describe('setupHeaderScroll', () => {
  it('returns undefined when there is no header', () => {
    expect(setupHeaderScroll(null, window)).toBeUndefined();
  });

  it('adds/removes the scrolled class based on scrollY', () => {
    document.body.innerHTML = '<header id="header"></header>';
    const header = document.getElementById('header');
    const onScroll = setupHeaderScroll(header, window);

    Object.defineProperty(window, 'scrollY', { value: 100, configurable: true });
    onScroll();
    expect(header.classList.contains('scrolled')).toBe(true);

    Object.defineProperty(window, 'scrollY', { value: 10, configurable: true });
    onScroll();
    expect(header.classList.contains('scrolled')).toBe(false);
  });

  it('registers a passive scroll listener', () => {
    document.body.innerHTML = '<header id="header"></header>';
    const header = document.getElementById('header');
    const spy = vi.spyOn(window, 'addEventListener');
    setupHeaderScroll(header, window);
    expect(spy).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true });
    spy.mockRestore();
  });
});

describe('revealOnIntersect', () => {
  it("adds 'active' only to intersecting targets", () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    revealOnIntersect([
      { isIntersecting: true, target: a },
      { isIntersecting: false, target: b },
    ]);
    expect(a.classList.contains('active')).toBe(true);
    expect(b.classList.contains('active')).toBe(false);
  });
});

describe('animateCounters', () => {
  it('counts up to the target using requestAnimationFrame', () => {
    document.body.innerHTML = '<span class="stat__num" data-count="3"></span>';
    const counter = document.querySelector('.stat__num');

    // Drain the rAF queue synchronously so the animation runs to completion.
    const raf = (cb) => cb();
    animateCounters(document, raf);

    expect(counter.textContent).toBe('3');
  });

  it('ignores counters whose target is not positive', () => {
    document.body.innerHTML = '<span class="stat__num" data-count="0"></span>';
    const counter = document.querySelector('.stat__num');
    animateCounters(document, (cb) => cb());
    expect(counter.textContent).toBe('');
  });
});

describe('setupContactForm', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('does nothing when there is no form', () => {
    expect(() => setupContactForm(null, window)).not.toThrow();
  });

  it('shows a success alert and resets the form on submit', async () => {
    document.body.innerHTML = `
      <form id="contactForm">
        <button type="submit">Kirim</button>
      </form>`;
    const form = document.getElementById('contactForm');
    const btn = form.querySelector('button[type="submit"]');
    const alertSpy = vi.fn();
    const resetSpy = vi.spyOn(form, 'reset');

    setupContactForm(form, { alert: alertSpy });

    form.dispatchEvent(new window.Event('submit', { cancelable: true }));

    // While the fake "request" is in flight the button is disabled.
    expect(btn.disabled).toBe(true);
    expect(btn.innerHTML).toBe('Mengirim...');

    await vi.runAllTimersAsync();

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][0]).toContain('berhasil');
    expect(resetSpy).toHaveBeenCalled();
    expect(btn.disabled).toBe(false);
    expect(btn.innerHTML).toBe('Kirim');
  });
});

describe('setupSmoothScroll', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <header id="header"></header>
      <a id="anchor" href="#target">go</a>
      <a id="noop" href="#">noop</a>
      <a id="missing" href="#nowhere">missing</a>
      <section id="target"></section>
    `;
    Object.defineProperty(document.getElementById('header'), 'offsetHeight', {
      value: 60,
      configurable: true,
    });
  });

  it('scrolls to the computed position for a valid anchor', () => {
    const scrollTo = vi.fn();
    const win = { scrollY: 200, scrollTo };
    const target = document.getElementById('target');
    target.getBoundingClientRect = () => ({ top: 300 });

    setupSmoothScroll([document.getElementById('anchor')], document, win);

    const evt = new window.MouseEvent('click', { cancelable: true, bubbles: true });
    document.getElementById('anchor').dispatchEvent(evt);

    expect(scrollTo).toHaveBeenCalledWith({ top: 440, behavior: 'smooth' });
    expect(evt.defaultPrevented).toBe(true);
  });

  it('ignores bare "#" anchors', () => {
    const scrollTo = vi.fn();
    setupSmoothScroll([document.getElementById('noop')], document, { scrollY: 0, scrollTo });
    document.getElementById('noop').dispatchEvent(
      new window.MouseEvent('click', { cancelable: true })
    );
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does nothing when the target element is missing', () => {
    const scrollTo = vi.fn();
    setupSmoothScroll([document.getElementById('missing')], document, { scrollY: 0, scrollTo });
    const evt = new window.MouseEvent('click', { cancelable: true });
    document.getElementById('missing').dispatchEvent(evt);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(evt.defaultPrevented).toBe(false);
  });
});

describe('init', () => {
  it('wires up the full document without throwing', () => {
    document.body.innerHTML = `
      <header id="header"></header>
      <button id="nav-toggle"></button>
      <nav id="nav"><a class="nav__link" href="#hero">Home</a></nav>
      <button id="theme-toggle"></button>
      <section id="hero"><span class="stat__num" data-count="5"></span></section>
      <form id="contactForm"><button type="submit">Kirim</button></form>
      <a href="#hero">Hero</a>
    `;

    const observed = [];
    class FakeObserver {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        observed.push(el);
      }
      unobserve() {}
    }

    const win = {
      localStorage: createStorage(),
      IntersectionObserver: FakeObserver,
      requestAnimationFrame: (cb) => cb(),
      addEventListener: vi.fn(),
      scrollY: 0,
      scrollTo: vi.fn(),
      alert: vi.fn(),
    };

    expect(() => init(document, win)).not.toThrow();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(observed.length).toBeGreaterThan(0);
  });
});

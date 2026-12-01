import { PROJECTS } from './data.js';

function initThemeToggle() {
  const btn = document.getElementById('themeToggle');
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!btn || !meta) return;

  const sysDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

  const currentRendered = () => {
    if (meta.content === 'dark') return 'dark';
    if (meta.content === 'light') return 'light';
    return sysDark() ? 'dark' : 'light';
  };

  btn.addEventListener('click', () => {
    const target = currentRendered() === 'dark' ? 'light' : 'dark';
    const system = sysDark() ? 'dark' : 'light';

    try {
      if (target === system) {
        localStorage.removeItem('color-scheme');
        meta.content = 'light dark';
      } else {
        localStorage.setItem('color-scheme', target);
        meta.content = target;
      }
    } catch {
      meta.content = target;
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      meta.content = e.newValue ?? 'light dark';
    }
  });
}

function renderWork(filter = 'all') {
  const grid = document.getElementById('workGrid');
  if (!grid) return;

  const list = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  grid.innerHTML = list
    .map(
      (p) => `
      <button
        type="button"
        class="work-item"
        data-youtube-id="${p.youtubeId}"
        data-title="${p.title} — ${p.client}"
        aria-label="Play ${p.title} for ${p.client}"
      >
        <div class="work-thumb">
          <img src="${p.image}" alt="${p.title} — ${p.client}" loading="lazy">
          <span class="work-reveal" aria-hidden="true">Play Film &rarr;</span>
        </div>
        <div class="work-caption">
          <span class="work-title">${p.title}</span>
          <span class="work-client">${p.client}</span>
        </div>
      </button>
    `
    )
    .join('');
}

function initFilters() {
  const bar = document.getElementById('filterLinks');
  if (!bar) return;

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-link');
    if (!btn) return;

    bar.querySelectorAll('.filter-link').forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('is-active');
    btn.setAttribute('aria-selected', 'true');
    renderWork(btn.dataset.filter || 'all');
  });
}

function initDialogs() {
  const modal = document.getElementById('cinemaModal');
  const iframe = document.getElementById('cinemaIframe');
  const titleEl = document.getElementById('cinemaModalTitle');

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, d) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((d) => {
      let downOutside = false;
      d.addEventListener('pointerdown', (e) => {
        downOutside = outside(e, d);
      });
      d.addEventListener('pointerup', (e) => {
        if (downOutside && outside(e, d)) d.close();
      });
    });
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-youtube-id]');
    if (!trigger || !modal) return;
    const yt = trigger.dataset.youtubeId;
    if (!yt) return;
    titleEl.textContent = trigger.dataset.title || 'Cinesquad.in Production';
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(yt)}?autoplay=1&rel=0`;
    modal.showModal();
  });

  if (modal) {
    modal.addEventListener('close', () => {
      iframe.src = '';
      modal.returnValue = '';
    });
  }

  const menuBtn = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => drawer.showModal());
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href') || '';
        drawer.close();
        if (href.startsWith('#')) {
          e.preventDefault();
          const target = document.querySelector(href);
          if (target) {
            requestAnimationFrame(() => {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
          }
        }
      });
    });
  }

  const briefModal = document.getElementById('briefModal');
  const briefForm = document.getElementById('quickBriefForm');
  if (briefModal) {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest?.('[data-open-brief]');
      if (!btn) return;
      e.preventDefault();
      briefModal.showModal();
    });
  }

  if (briefForm && briefModal) {
    briefForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!briefForm.reportValidity()) return;
      const fd = new FormData(briefForm);
      const text = [
        `*Cinesquad.in B2B Production Brief*`,
        `Agency / Brand: ${fd.get('agency')}`,
        `Vertical: ${fd.get('vertical')}`,
        `City / Scope: ${fd.get('scope')}`
      ].join('\n');
      if (typeof window.clarity === 'function') window.clarity('event', 'brief_submit');
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { page_path: location.pathname });
      const waUrl = `https://wa.me/919429225222?text=${encodeURIComponent(text)}`;
      briefModal.close();
      briefForm.reset();
      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.assign(waUrl);
      }
    });
  }
}

function initScrollFallbacks() {
  if (
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)') ||
    !matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    return;
  }

  const bar = document.querySelector('.scroll-progress');
  if (bar) {
    window.addEventListener(
      'scroll',
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${pct})`;
      },
      { passive: true }
    );
  }

  const targets = document.querySelectorAll(
    '.manifesto-text, .work-item, .cap-row, .faq-item, .case-row, .contact-headline'
  );
  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  targets.forEach((el) => {
    el.classList.add('reveal-pending');
    observer.observe(el);
  });
}

function initLinkPrefetch() {
  const prefetched = new Set();
  const prefetch = (href) => {
    if (!href || prefetched.has(href) || href.startsWith('#') || href.startsWith('http')) return;
    prefetched.add(href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    document.head.appendChild(link);
  };

  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest?.('a[href$=".html"]');
    if (a) prefetch(a.getAttribute('href'));
  });
}

async function initSmoothScroll() {
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  try {
    const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.13/+esm');
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      infinite: false
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    const modal = document.getElementById('cinemaModal');
    const drawer = document.getElementById('mobileDrawer');
    const brief = document.getElementById('briefModal');
    const syncDialogScroll = () => {
      if (modal?.open || drawer?.open || brief?.open) lenis.stop();
      else lenis.start();
    };
    document.addEventListener('click', () => setTimeout(syncDialogScroll, 0));
    modal?.addEventListener('close', syncDialogScroll);
    drawer?.addEventListener('close', syncDialogScroll);
    brief?.addEventListener('close', syncDialogScroll);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          drawer?.close();
          requestAnimationFrame(() => lenis.scrollTo(target, { offset: -64 }));
        }
      });
    });
  } catch {
    // Graceful fallback to native scroll
  }
}

function initAnalyticsEvents() {
  const track = (name, params = {}) => {
    if (typeof window.clarity === 'function') {
      window.clarity('event', name);
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, { ...params, page_path: location.pathname });
    }
  };

  document.addEventListener('click', (e) => {
    const videoTrigger = e.target.closest?.('[data-youtube-id]');
    if (videoTrigger) {
      track('video_play', { video_title: videoTrigger.dataset.title || '' });
      return;
    }
    const link = e.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.includes('wa.me') || href.includes('whatsapp.com')) {
      track('whatsapp_click', { link_url: href });
    } else if (href.startsWith('tel:')) {
      track('phone_click', { phone_number: href.replace('tel:', '') });
    } else if (href.startsWith('mailto:')) {
      track('email_click', { email: href.replace('mailto:', '') });
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((sw) => sw.unregister());
    });
  }
  initThemeToggle();
  renderWork('all');
  initFilters();
  initDialogs();
  initScrollFallbacks();
  initLinkPrefetch();
  initSmoothScroll();
  initAnalyticsEvents();
});

/* BuildCore — Shared JavaScript */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.BuildCore = {
    prefersReducedMotion,

    onReady(callback) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback);
      } else {
        callback();
      }
    },

    debounce(fn, delay) {
      let timer;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    },

    observeOnce(targets, onIntersect, options = {}) {
      const list = Array.from(targets).filter(Boolean);
      if (prefersReducedMotion || !list.length) return null;

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          onIntersect(entry.target, entry);
          observer.unobserve(entry.target);
        });
      }, options);

      list.forEach((target) => observer.observe(target));
      return observer;
    },

    guardUnsavedChanges(getDirty) {
      window.addEventListener('beforeunload', (e) => {
        if (getDirty()) e.preventDefault();
      });
    },

    initFilterGroup({ buttons, items, filterAttr = 'filter', itemAttr, emptyEl, onChange }) {
      const btnList = Array.from(buttons);
      const itemList = Array.from(items);
      if (!btnList.length || !itemList.length) return;

      btnList.forEach((btn) => {
        btn.addEventListener('click', () => {
          const filter = btn.dataset[filterAttr];

          btnList.forEach((b) => {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
          });

          const visible = [];
          itemList.forEach((item) => {
            const value = item.dataset[itemAttr];
            const show = filter === 'all' || value === filter;
            item.style.display = show ? '' : 'none';
            if (show) visible.push(item);
          });

          if (emptyEl) emptyEl.style.display = visible.length === 0 ? 'block' : 'none';
          onChange?.(visible, filter);
        });
      });
    }
  };

  /* Page transition */
  document.body.classList.add('page-enter');
  requestAnimationFrame(() => {
    document.body.classList.add('page-enter-active');
    setTimeout(() => {
      document.body.classList.remove('page-enter', 'page-enter-active');
    }, 400);
  });

  /* Header scroll */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Mobile nav */
  const navToggle = document.querySelector('.nav-toggle');
  const mainNav = document.querySelector('.main-nav');
  const MOBILE_NAV_MQ = window.matchMedia('(max-width: 768px)');

  function closeMobileNav() {
    if (!navToggle || !mainNav) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Abrir menú de navegación');
    mainNav.classList.remove('is-open');
    document.body.classList.remove('nav-open');
    document.body.style.overflow = '';
  }

  function openMobileNav() {
    if (!navToggle || !mainNav) return;
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Cerrar menú de navegación');
    mainNav.classList.add('is-open');
    document.body.classList.add('nav-open');
    document.body.style.overflow = 'hidden';
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
        closeMobileNav();
        navToggle.focus();
      }
    });

    MOBILE_NAV_MQ.addEventListener('change', (e) => {
      if (!e.matches) closeMobileNav();
    });
  }

  /* Dropdown navigation */
  document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
    const trigger = dropdown.querySelector('.nav-link');
    const menu = dropdown.querySelector('.nav-dropdown__menu');

    if (!trigger || !menu) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains('is-open');

      document.querySelectorAll('.nav-dropdown.is-open').forEach((d) => {
        if (d !== dropdown) {
          d.classList.remove('is-open');
          d.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
        }
      });

      dropdown.classList.toggle('is-open', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger.click();
      }
      if (e.key === 'Escape') {
        dropdown.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
      }
    });

    menu.querySelectorAll('a').forEach((link, i, links) => {
      link.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          links[(i + 1) % links.length].focus();
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          links[(i - 1 + links.length) % links.length].focus();
        }
        if (e.key === 'Escape') {
          dropdown.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus();
        }
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (mainNav?.classList.contains('is-open') &&
        !mainNav.contains(e.target) &&
        !navToggle?.contains(e.target)) {
      closeMobileNav();
    }

    if (!e.target.closest('.nav-dropdown')) {
      document.querySelectorAll('.nav-dropdown.is-open').forEach((d) => {
        d.classList.remove('is-open');
        d.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
      });
    }
  });

  /* Active nav link */
  const currentPath = window.location.pathname.replace(/\\/g, '/').replace(/\/$/, '') || '/';
  const currentFile = currentPath.split('/').pop() || 'index.html';

  document.querySelectorAll('.main-nav a, .footer-col a').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) return;
    try {
      const linkPath = new URL(href, window.location.href).pathname.replace(/\/$/, '');
      const linkFile = linkPath.split('/').pop() || 'index.html';
      const isHome = (currentFile === 'index.html' || currentFile === '') && (linkFile === 'index.html' || linkPath.endsWith('/'));
      const isMatch = isHome || linkPath === currentPath || linkFile === currentFile;
      if (isMatch) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
    } catch (_) { /* ignore invalid URLs */ }
  });

  /* Scroll reveal */
  if (prefersReducedMotion) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
  } else {
    BuildCore.observeOnce(
      document.querySelectorAll('.reveal'),
      (el) => el.classList.add('visible'),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
  }

  /* Form validation utility */
  window.BuildCoreForms = {
    validateField(field, rules) {
      const value = field.value.trim();
      let error = '';

      if (rules.required && !value) {
        error = rules.requiredMessage || 'Este campo es obligatorio.';
      } else if (rules.email && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        error = 'Ingresá un email válido (ej.: nombre@empresa.com).';
      } else if (rules.tel && value && !/^[\d\s+\-()]{8,}$/.test(value)) {
        error = 'Ingresá un teléfono válido (mín. 8 dígitos).';
      } else if (rules.minLength && value.length < rules.minLength) {
        error = `Mínimo ${rules.minLength} caracteres.`;
      } else if (rules.number && value && isNaN(Number(value))) {
        error = 'Ingresá un número válido.';
      } else if (rules.min && value && Number(value) < rules.min) {
        error = `El valor mínimo es ${rules.min}.`;
      }

      const errorEl = field.closest('.form-group')?.querySelector('.form-error');
      if (error) {
        field.classList.add('error');
        field.setAttribute('aria-invalid', 'true');
        if (errorEl) {
          errorEl.textContent = error;
          errorEl.id = errorEl.id || `error-${field.name}`;
          field.setAttribute('aria-describedby', errorEl.id);
        }
      } else {
        field.classList.remove('error');
        field.removeAttribute('aria-invalid');
        if (errorEl) {
          errorEl.textContent = '';
          field.removeAttribute('aria-describedby');
        }
      }

      return !error;
    },

    validateForm(form, fieldRules) {
      let valid = true;
      let firstError = null;

      Object.entries(fieldRules).forEach(([name, rules]) => {
        const field = form.querySelector(`[name="${name}"]`);
        if (!field) return;
        const fieldValid = this.validateField(field, rules);
        if (!fieldValid) {
          valid = false;
          if (!firstError) firstError = field;
        }
      });

      if (firstError) firstError.focus();
      return valid;
    },

    showStatus(container, message, type) {
      let status = container.querySelector('.form-status');
      if (!status) {
        status = document.createElement('div');
        status.className = 'form-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        container.prepend(status);
      }
      status.className = `form-status form-status--${type}`;
      status.textContent = message;
      status.hidden = false;
    },

    runAsyncAction(button, { loadingText, duration = 1200, onComplete }) {
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = loadingText;

      return new Promise((resolve) => {
        setTimeout(() => {
          onComplete?.();
          button.disabled = false;
          button.textContent = originalText;
          resolve();
        }, duration);
      });
    }
  };
})();

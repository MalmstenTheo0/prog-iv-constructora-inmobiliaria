/* BuildCore — Gallery & Lightbox */

(function () {
  'use strict';

  const gallery = document.querySelector('.gallery-grid');
  if (!gallery) return;

  const items = Array.from(gallery.querySelectorAll('.gallery-item'));
  let visibleItems = [...items];
  let currentIndex = 0;

  window.BuildCore?.initFilterGroup({
    buttons: document.querySelectorAll('.gallery-filters .filter-btn'),
    items,
    itemAttr: 'category',
    onChange: (visible) => {
      visibleItems = visible;
    }
  });

  /* Lightbox */
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Visor de imágenes');
  lightbox.innerHTML = `
    <button class="lightbox__close" aria-label="Cerrar visor">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
    <button class="lightbox__prev" aria-label="Imagen anterior">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
    </button>
    <button class="lightbox__next" aria-label="Imagen siguiente">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
    </button>
    <div class="lightbox__content">
      <img src="" alt="" width="1200" height="800">
      <p class="lightbox__caption"></p>
    </div>
  `;
  document.body.appendChild(lightbox);

  const lbImg = lightbox.querySelector('img');
  const lbCaption = lightbox.querySelector('.lightbox__caption');
  const btnClose = lightbox.querySelector('.lightbox__close');
  const btnPrev = lightbox.querySelector('.lightbox__prev');
  const btnNext = lightbox.querySelector('.lightbox__next');
  let lastFocused = null;

  function openLightbox(index) {
    currentIndex = index;
    lastFocused = document.activeElement;
    updateLightboxImage();
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    btnClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  function updateLightboxImage() {
    const item = visibleItems[currentIndex];
    if (!item) return;
    const img = item.querySelector('img');
    const fullSrc = window.BuildCoreImages?.lightboxSrc(img) || img.currentSrc || img.src;
    lbImg.src = fullSrc;
    lbImg.alt = img.alt;
    lbCaption.textContent = item.dataset.title || img.alt;
  }

  function navigate(dir) {
    currentIndex = (currentIndex + dir + visibleItems.length) % visibleItems.length;
    updateLightboxImage();
  }

  items.forEach((item, index) => {
    item.addEventListener('click', () => {
      const visIndex = visibleItems.indexOf(item);
      if (visIndex >= 0) openLightbox(visIndex);
    });

    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });
  });

  btnClose.addEventListener('click', closeLightbox);
  btnPrev.addEventListener('click', () => navigate(-1));
  btnNext.addEventListener('click', () => navigate(1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigate(-1);
    if (e.key === 'ArrowRight') navigate(1);
  });
})();

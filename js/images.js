/* BuildCore — Unsplash image optimization (runtime) */

(function () {
  'use strict';

  const PHOTO_RE = /images\.unsplash\.com\/(photo-[a-zA-Z0-9-]+)/;
  const QUALITY = 75;

  const PROFILES = {
    hero: {
      widths: [640, 960, 1280, 1920],
      sizes: '100vw',
      defaultW: 1280,
    },
    gallery: {
      widths: [400, 600, 800],
      sizes: '(max-width: 480px) 100vw, (max-width: 768px) 50vw, (max-width: 1200px) 33vw, 400px',
      defaultW: 600,
    },
    property: {
      widths: [400, 600, 800],
      sizes: '(max-width: 480px) 100vw, (max-width: 768px) 50vw, 320px',
      defaultW: 600,
    },
    service: {
      widths: [600, 800, 1200],
      sizes: '(max-width: 1024px) 100vw, 50vw',
      defaultW: 800,
    },
    team: {
      widths: [160, 320],
      sizes: '160px',
      defaultW: 320,
    },
  };

  function photoIdFromSrc(src) {
    const match = (src || '').match(PHOTO_RE);
    return match ? match[1] : null;
  }

  function buildUrl(photoId, width, quality) {
    return `https://images.unsplash.com/${photoId}?w=${width}&q=${quality}&auto=format&fit=crop`;
  }

  function buildSrcset(photoId, widths, quality) {
    return widths.map((w) => `${buildUrl(photoId, w, quality)} ${w}w`).join(', ');
  }

  function detectProfile(img) {
    if (img.closest('.hero__bg')) return PROFILES.hero;
    if (img.closest('.property-card__image')) return PROFILES.property;
    if (img.closest('.team-member__photo')) return PROFILES.team;
    if (img.closest('.service-block__image')) return PROFILES.service;
    return PROFILES.gallery;
  }

  function enhance(img) {
    if (img.dataset.bcOptimized === 'true') return;

    const photoId = img.dataset.photoId || photoIdFromSrc(img.getAttribute('src'));
    if (!photoId) return;

    const profile = detectProfile(img);
    img.src = buildUrl(photoId, profile.defaultW, QUALITY);
    img.srcset = buildSrcset(photoId, profile.widths, QUALITY);
    img.sizes = profile.sizes;
    img.decoding = 'async';
    img.dataset.photoId = photoId;
    img.dataset.bcOptimized = 'true';

    if (profile === PROFILES.hero) {
      img.fetchPriority = 'high';
      img.loading = 'eager';
    } else if (!img.hasAttribute('loading')) {
      img.loading = 'lazy';
    }
  }

  function injectHeroPreload() {
    const heroImg = document.querySelector('.hero__bg img');
    if (!heroImg || document.querySelector('link[data-bc-hero-preload]')) return;

    const photoId = photoIdFromSrc(heroImg.getAttribute('src')) || photoIdFromSrc(heroImg.dataset.photoId);
    if (!photoId) return;

    const profile = PROFILES.hero;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = buildUrl(photoId, profile.defaultW, QUALITY);
    link.setAttribute('imagesrcset', buildSrcset(photoId, profile.widths, QUALITY));
    link.setAttribute('imagesizes', profile.sizes);
    link.dataset.bcHeroPreload = '';
    document.head.appendChild(link);
  }

  function init() {
    document.querySelectorAll('img[src*="images.unsplash.com"]').forEach(enhance);
    injectHeroPreload();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.BuildCoreImages = {
    buildUrl,
    buildSrcset,
    photoIdFromSrc,
    enhance,
    lightboxSrc(img) {
      const photoId = img.dataset.photoId || photoIdFromSrc(img.currentSrc || img.src);
      if (!photoId) return img.currentSrc || img.src;
      return buildUrl(photoId, 1400, 80);
    },
  };
})();

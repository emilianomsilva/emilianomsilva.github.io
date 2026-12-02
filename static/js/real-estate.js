(() => {
  'use strict';

  /* ------------------------------------------------------------------------ */
  /* Mobile topbar height CSS var & language dropdown                         */
  /* ------------------------------------------------------------------------ */
  const mobileTopbar = document.getElementById('mobile-topbar');
  function syncTopbarHeight() {
    if (!mobileTopbar) return;
    const h = mobileTopbar.offsetHeight;
    document.documentElement.style.setProperty('--mobile-topbar-height', `${h}px`);
  }
  syncTopbarHeight();
  window.addEventListener('resize', syncTopbarHeight);

  const langDropdown = document.querySelector('.shell-mobile-language-dropdown');
  const langButton = document.querySelector('.shell-mobile-language-button');
  if (langDropdown && langButton) {
    langButton.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = langDropdown.classList.toggle('open');
      langButton.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', (event) => {
      if (!langDropdown.contains(event.target)) {
        langDropdown.classList.remove('open');
        langButton.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Back-to-top buttons                                                      */
  /* ------------------------------------------------------------------------ */
  document.querySelectorAll('.section-back-top-btn').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ------------------------------------------------------------------------ */
  /* Property gallery lightbox                                                */
  /* ------------------------------------------------------------------------ */
  let currentLightboxIndex = 0;
  let lightboxPhotos = [];

  function initLightbox() {
    lightboxPhotos = Array.from(document.querySelectorAll('.real-estate-gallery .gallery-item'))
      .map((item) => {
        const img = item.querySelector('img');
        const caption = item.querySelector('.gallery-caption');
        return img ? { src: img.src, caption: caption ? caption.textContent : '' } : null;
      })
      .filter(Boolean);
  }

  function updateLightbox() {
    const photo = lightboxPhotos[currentLightboxIndex];
    if (!photo) return;
    const imgEl = document.getElementById('lightboxImg');
    const captionEl = document.getElementById('lightboxCaption');
    const counterEl = document.getElementById('lightboxCounter');
    if (imgEl) imgEl.src = photo.src;
    if (captionEl) captionEl.textContent = photo.caption;
    if (counterEl) counterEl.textContent = `${currentLightboxIndex + 1} / ${lightboxPhotos.length}`;
  }

  window.openLightbox = function openLightbox(index) {
    initLightbox();
    if (!lightboxPhotos.length) return;
    currentLightboxIndex = index;
    updateLightbox();
    const modal = document.getElementById('lightboxModal');
    if (modal) modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  window.closeLightbox = function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (modal) modal.classList.remove('active');
    document.body.style.overflow = '';
  };

  window.changeLightboxSlide = function changeLightboxSlide(direction) {
    if (!lightboxPhotos.length) return;
    currentLightboxIndex = (currentLightboxIndex + direction + lightboxPhotos.length) % lightboxPhotos.length;
    updateLightbox();
  };

  window.handleLightboxBackdrop = function handleLightboxBackdrop(event) {
    if (event.target && event.target.id === 'lightboxModal') {
      window.closeLightbox();
    }
  };

  document.addEventListener('keydown', (event) => {
    const lightbox = document.getElementById('lightboxModal');
    if (!lightbox || !lightbox.classList.contains('active')) return;
    if (event.key === 'Escape') window.closeLightbox();
    if (event.key === 'ArrowLeft') window.changeLightboxSlide(-1);
    if (event.key === 'ArrowRight') window.changeLightboxSlide(1);
  });
})();

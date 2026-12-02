(() => {
  'use strict';

  const SIDEBAR_STORAGE_KEY = 'zola_sidebar_collapsed';
  const desktopMQ = window.matchMedia('(min-width: 992px)');
  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const scrollContainer = document.getElementById('scroll-container');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  const breadcrumbNum = document.getElementById('current-section-num');
  const breadcrumbName = document.getElementById('current-section-name');
  const mobileSectionLabel = document.getElementById('mobile-section-label');

  const sections = Array.from(document.querySelectorAll('.page-section[data-section-num]'));
  const navLinks = Array.from(document.querySelectorAll('.shell-menu-item[data-section], .mobile-nav-item[data-section]'));

  /* ------------------------------------------------------------------------ */
  /* Sidebar collapse / expand                                                */
  /* ------------------------------------------------------------------------ */
  if (sidebar && sidebarToggle) {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'false') {
        sidebar.classList.remove('collapsed');
      } else if (saved === 'true') {
        sidebar.classList.add('collapsed');
      }
    } catch (_) {
      /* ignore storage access errors */
    }

    sidebarToggle.addEventListener('click', () => {
      const isCollapsed = sidebar.classList.toggle('collapsed');
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
      } catch (_) {
        /* ignore */
      }
      window.setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 260);
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Mobile drawer                                                            */
  /* ------------------------------------------------------------------------ */
  function setMobileDrawer(open) {
    if (!mobileDrawer || !mobileMenuToggle) return;
    mobileDrawer.hidden = !open;
    mobileMenuToggle.setAttribute('aria-expanded', String(open));
  }

  if (mobileMenuToggle && mobileDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      setMobileDrawer(mobileDrawer.hidden);
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Smooth section navigation (used by sidebar, CTAs, and 3D globe/triggers) */
  /* ------------------------------------------------------------------------ */
  function getRelativeTop(el) {
    if (!scrollContainer || !el) return 0;
    return el.getBoundingClientRect().top - scrollContainer.getBoundingClientRect().top + scrollContainer.scrollTop;
  }

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;

    setMobileDrawer(false);

    if (desktopMQ.matches && scrollContainer) {
      const top = id === 'profile' ? 0 : Math.max(0, getRelativeTop(target) - 16);
      scrollContainer.scrollTo({
        top,
        behavior: reducedMotionMQ.matches ? 'auto' : 'smooth'
      });
    } else {
      const topbarHeight = 64;
      const y = target.getBoundingClientRect().top + window.scrollY - topbarHeight;
      window.scrollTo({
        top: Math.max(0, y),
        behavior: reducedMotionMQ.matches ? 'auto' : 'smooth'
      });
    }
  }

  window.zolaScrollToSection = scrollToSection;

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-scroll-target]');
    if (!trigger) return;
    const targetId = trigger.getAttribute('data-scroll-target');
    if (!targetId) return;
    event.preventDefault();
    scrollToSection(targetId);
  });

  /* ------------------------------------------------------------------------ */
  /* Scrollspy & active section indicator                                     */
  /* ------------------------------------------------------------------------ */
  let activeSectionId = sections[0] ? sections[0].id : 'profile';

  function applyActiveSection(section) {
    if (!section) return;
    const id = section.id;
    const num = section.dataset.sectionNum || '01';
    const title = section.dataset.sectionTitle || '';

    if (breadcrumbNum) breadcrumbNum.textContent = num;
    if (breadcrumbName) breadcrumbName.textContent = title.toUpperCase();
    if (mobileSectionLabel) mobileSectionLabel.textContent = title;

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-section') === id);
    });

    if (id !== activeSectionId) {
      activeSectionId = id;
      window.dispatchEvent(new CustomEvent('sectionchange', { detail: { id, num, title } }));
    }
  }

  function updateScrollState() {
    if (!sections.length) return;

    const isDesktop = desktopMQ.matches && scrollContainer;
    const viewportMid = isDesktop
      ? scrollContainer.scrollTop + scrollContainer.clientHeight * 0.35
      : window.scrollY + window.innerHeight * 0.35;

    let current = sections[0];
    for (const sec of sections) {
      const top = isDesktop ? getRelativeTop(sec) : (sec.getBoundingClientRect().top + window.scrollY);
      if (top <= viewportMid) {
        current = sec;
      }
    }

    if (isDesktop) {
      const maxScroll = scrollContainer.scrollHeight - scrollContainer.clientHeight;
      if (maxScroll > 0 && scrollContainer.scrollTop >= maxScroll - 24) {
        current = sections[sections.length - 1];
      }
    } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      current = sections[sections.length - 1];
    }

    applyActiveSection(current);
  }

  if (scrollContainer) {
    scrollContainer.addEventListener('scroll', updateScrollState, { passive: true });
  }
  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();

  /* ------------------------------------------------------------------------ */
  /* Unified Experience Filter Tabs                                           */
  /* ------------------------------------------------------------------------ */
  const expTabs = Array.from(document.querySelectorAll('[data-exp-filter]'));
  const expCards = Array.from(document.querySelectorAll('#experience-list .experience-card'));

  expTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.getAttribute('data-exp-filter');
      expTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      expCards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        card.hidden = !(filter === 'all' || cat === filter);
      });
    });
  });

  /* ------------------------------------------------------------------------ */
  /* Subtle CSS 3D Micro-Depth Tilt on Impact & Research Cards                */
  /* ------------------------------------------------------------------------ */
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !reducedMotionMQ.matches) {
    const tiltCards = document.querySelectorAll('.tilt-card');
    tiltCards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = (event.clientY - rect.top) / rect.height;
        const tiltY = (nx - 0.5) * 4.5;
        const tiltX = (0.5 - ny) * 4.5;
        card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
        card.style.setProperty('--glare-x', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${(ny * 100).toFixed(1)}%`);
      });

      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Google Forms Contact Submission                                          */
  /* ------------------------------------------------------------------------ */
  const contactForm = document.getElementById('gform-contact');
  if (contactForm) {
    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submitBtn = document.getElementById('btn-submit-gform');
      const statusBox = document.getElementById('form-status');
      const endpoint = contactForm.getAttribute('data-endpoint');
      const sendingTxt = contactForm.getAttribute('data-sending') || 'Sending...';
      const sendTxt = contactForm.getAttribute('data-send') || 'Send Message';
      const successTxt = contactForm.getAttribute('data-success') || 'Sent!';
      const errorTxt = contactForm.getAttribute('data-error') || 'Error';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = sendingTxt;
      }
      if (statusBox) {
        statusBox.hidden = true;
        statusBox.classList.remove('is-success', 'is-error');
      }

      const formData = new FormData();
      formData.append('entry.338736855', contactForm.elements.name.value);
      formData.append('entry.1543464077', contactForm.elements.email.value);
      formData.append('entry.1804263728', contactForm.elements.subject.value);
      formData.append('entry.1440739142', contactForm.elements.message.value);

      try {
        await fetch(endpoint, { method: 'POST', mode: 'no-cors', body: formData });
        contactForm.reset();
        if (statusBox) {
          statusBox.hidden = false;
          statusBox.classList.add('is-success');
          statusBox.textContent = successTxt;
        }
      } catch (_) {
        if (statusBox) {
          statusBox.hidden = false;
          statusBox.classList.add('is-error');
          statusBox.textContent = errorTxt;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = sendTxt;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Persist manual language selection                                        */
  /* ------------------------------------------------------------------------ */
  document.querySelectorAll('.shell-language-option, .mobile-lang-opt, .shell-mobile-language-option').forEach((link) => {
    link.addEventListener('click', () => {
      const chosen = (link.getAttribute('data-lang') || link.textContent || '').trim().toLowerCase();
      if (chosen === 'en' || chosen === 'pt' || chosen === 'es') {
        try {
          localStorage.setItem('user_lang', chosen);
        } catch (_) {
          /* ignore storage access errors */
        }
      }
    });
  });
})();

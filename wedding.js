(() => {
  const site = document.querySelector('#wedding-site');
  const pages = [...site.querySelectorAll('.wedding-page')];
  const navLinks = [...site.querySelectorAll('.wedding-nav a')];

  const partyCards = [...site.querySelectorAll('.party-grid li')];
  const partyRevealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      partyRevealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }) : null;

  function resetPartyReveals() {
    if (!partyRevealObserver) return;
    partyRevealObserver.disconnect();
    partyCards.forEach((card) => {
      card.classList.remove('is-revealed');
      card.classList.add('reveal-pending');
      partyRevealObserver.observe(card);
    });
  }

  function navigate(focus = true) {
    if (site.hidden) return;
    const pageId = location.hash.slice(1);
    // The skip link points to the shared main rather than a page.
    if (pageId === 'wedding-content') return;
    const current = pages.find((page) => page.id === pageId) || pages[0];
    const enteringParty = current.id === 'wedding-party' && !current.dataset.visited;
    const wasHidden = current.hidden;
    pages.forEach((page) => { page.hidden = page !== current; });
    navLinks.forEach((link) => {
      if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.title = `Neusha & Jacob | ${navLinks.find((link) => link.hash === `#${current.id}`).textContent}`;
    if (focus) {
      current.querySelector('h1').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    if (current.id === 'wedding-party' && (wasHidden || enteringParty)) {
      resetPartyReveals();
      current.dataset.visited = 'true';
    }
  }

  window.addEventListener('hashchange', () => navigate());
  // The entrance reveals this element after a valid code (including a saved session).
  new MutationObserver(() => navigate()).observe(site, { attributes: true, attributeFilter: ['hidden'] });
  navigate(false);

  site.querySelectorAll('.party-photo').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.getAttribute('aria-pressed') !== 'true';
      card.setAttribute('aria-pressed', String(flipped));
      card.setAttribute('aria-label', `${flipped ? 'Return to photo of' : 'Read about'} ${card.dataset.person}`);
      card.querySelector('.party-card-front').setAttribute('aria-hidden', String(flipped));
      card.querySelector('.party-card-back').setAttribute('aria-hidden', String(!flipped));
    });
  });

  site.querySelectorAll('.faq-question').forEach((question) => {
    question.addEventListener('click', () => {
      const expanded = question.getAttribute('aria-expanded') !== 'true';
      const answer = document.getElementById(question.getAttribute('aria-controls'));
      question.setAttribute('aria-expanded', String(expanded));
      answer.setAttribute('aria-hidden', String(!expanded));
      answer.inert = !expanded;
    });
  });

  // Count down to the start of the wedding date in Temecula (Pacific daylight time).
  // This is a date countdown; the ceremony time has not been announced.
  const weddingDate = Date.parse('2027-10-08T00:00:00-07:00');
  function updateCountdown() {
    const remaining = Math.max(0, Math.floor((weddingDate - Date.now()) / 1000));
    const values = {
      days: Math.floor(remaining / 86400),
      hours: Math.floor(remaining / 3600) % 24,
      minutes: Math.floor(remaining / 60) % 60,
      seconds: remaining % 60,
    };
    for (const [unit, value] of Object.entries(values)) {
      document.querySelector(`#countdown-${unit}`).textContent = String(value).padStart(2, '0');
    }
    const weddingDay = remaining === 0 && Date.now() < weddingDate + 86400000;
    document.querySelector('#wedding-day-message').hidden = !weddingDay;
    if (remaining === 0) document.querySelector('#countdown-heading').textContent = weddingDay ? 'Today is the day' : 'Forever starts here';
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);
})();

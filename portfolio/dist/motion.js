/* Motion preferences, one-time reveals, and a bounded cursor light. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const control = document.querySelector('.motion-toggle');
  const hero = document.querySelector('.hero');
  const light = document.querySelector('#spotlight');
  const sections = [...document.querySelectorAll('.reveal')];
  let userPaused = false;
  try { userPaused = localStorage.getItem('portfolio-motion-paused') === 'true'; } catch { /* Storage is optional. */ }
  let paused = false;
  let frame = null;
  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;
  let tracking = false;
  let heroVisible = true;

  function stopLight() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    tracking = false;
    hero.classList.remove('pointer-active');
  }

  function revealEverything() {
    sections.forEach(section => section.classList.add('visible'));
  }

  function syncPreference() {
    paused = userPaused || reducedMotion.matches;
    document.body.classList.toggle('motion-paused', paused);
    control.disabled = reducedMotion.matches;
    control.setAttribute('aria-pressed', String(paused));
    const label = reducedMotion.matches ? 'Reduced motion' : userPaused ? 'Resume motion' : 'Pause motion';
    control.setAttribute('aria-label', reducedMotion.matches ? 'Motion disabled by your device preference' : label);
    control.title = reducedMotion.matches ? 'Following your device’s reduced-motion setting' : 'Your preference is saved on this device';
    control.replaceChildren();
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = paused ? '▷' : 'Ⅱ';
    const text = document.createElement('span');
    text.textContent = label;
    control.append(icon, text);
    if (paused) { stopLight(); revealEverything(); }
  }

  control.addEventListener('click', () => {
    userPaused = !userPaused;
    try { localStorage.setItem('portfolio-motion-paused', String(userPaused)); } catch { /* Continue without persistence. */ }
    syncPreference();
  });
  reducedMotion.addEventListener('change', syncPreference);
  finePointer.addEventListener('change', stopLight);
  syncPreference();

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          reveal.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -35px 0px' });
    sections.forEach(section => { section.classList.add('ready'); reveal.observe(section); });
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      hero.classList.toggle('is-offscreen', !heroVisible);
      if (!heroVisible) stopLight();
    });
    heroObserver.observe(hero);
  } else {
    revealEverything();
  }

  const particles = document.querySelector('#particles');
  for (let i = 0; i < 96; i++) {
    const dot = document.createElement('i');
    dot.className = 'particle';
    dot.style.cssText = `left:${(i * 37.713) % 100}%;top:${(i * 23.317) % 100}%;--star-size:${i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1}px;--star-opacity:${.3 + (i % 5) * .12};animation-delay:-${i % 17}s;animation-duration:${4 + i % 7}s`;
    particles.appendChild(dot);
  }
  for (let i = 0; i < 2; i++) {
    const meteor = document.createElement('i');
    meteor.className = 'shooting-star';
    meteor.style.cssText = `top:${12 + i * 36}%;left:${45 + i * 22}%;animation-delay:${4 + i * 11}s`;
    particles.appendChild(meteor);
  }

  function moveLight() {
    currentX += (targetX - currentX) * .12;
    currentY += (targetY - currentY) * .12;
    light.style.transform = `translate3d(${currentX - 280}px, ${currentY - 280}px, 0)`;
    if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > .5) {
      frame = requestAnimationFrame(moveLight);
    } else {
      frame = null;
    }
  }

  hero.addEventListener('pointermove', event => {
    if (paused || !finePointer.matches || event.pointerType !== 'mouse' || document.hidden || !heroVisible) return;
    const bounds = hero.getBoundingClientRect();
    targetX = event.clientX - bounds.left;
    targetY = event.clientY - bounds.top;
    if (!tracking) { currentX = targetX; currentY = targetY; tracking = true; }
    hero.classList.add('pointer-active');
    if (frame === null) frame = requestAnimationFrame(moveLight);
  }, { passive: true });
  hero.addEventListener('pointerleave', stopLight);
  window.addEventListener('blur', stopLight);
  window.addEventListener('scroll', stopLight, { passive: true });
  function syncVisibility() {
    document.body.classList.toggle('page-hidden', document.hidden);
    if (document.hidden) stopLight();
  }
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();
})();

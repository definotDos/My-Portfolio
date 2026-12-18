(() => {
  const scene = document.querySelector('.student-id-scene');
  const tilt = scene.querySelector('.id-tilt');
  const rotator = scene.querySelector('.id-rotator');
  const button = scene.querySelector('.id-flip');
  const front = scene.querySelector('.id-front');
  const back = scene.querySelector('.id-back');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let x = 0;
  let y = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    tilt.style.removeProperty('--tilt-x');
    tilt.style.removeProperty('--tilt-y');
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    const flipped = rotator.classList.toggle('is-flipped');
    front.inert = flipped;
    back.inert = !flipped;
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    button.setAttribute('aria-pressed', String(flipped));
    button.replaceChildren(document.createTextNode(flipped ? 'Show front ' : 'Flip ID '));
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '\u21bb';
    button.append(icon);
    reset();
  });
  tilt.addEventListener('pointermove', event => {
    if (!pointer.matches || event.pointerType !== 'mouse' || reduced.matches || document.body.classList.contains('motion-paused')) return;
    const bounds = tilt.getBoundingClientRect();
    x = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1)) * -5;
    y = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1)) * 7;
    if (!frame) frame = requestAnimationFrame(() => {
      tilt.style.setProperty('--tilt-x', x + 'deg');
      tilt.style.setProperty('--tilt-y', y + 'deg');
      frame = 0;
    });
  }, { passive: true });
  tilt.addEventListener('pointerleave', reset);
  tilt.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  reduced.addEventListener('change', reset);
  pointer.addEventListener('change', reset);
  new MutationObserver(reset).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();

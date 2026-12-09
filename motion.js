const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const active = new WeakMap();
export function animateChange(element, distance = 5) {
  if (!element || reduced.matches || !element.animate) return;
  const previous = active.get(element);
  const style = getComputedStyle(element);
  const start = previous?.playState === 'running'
    ? {opacity: style.opacity, transform: style.transform}
    : {opacity: .6, transform: `translateY(${distance}px)`};
  previous?.cancel();
  const animation = element.animate([start, {opacity: 1, transform: 'none'}], {
    duration: 180, easing: 'cubic-bezier(.22,1,.36,1)'
  });
  active.set(element, animation);
}
reduced.addEventListener('change', () => {
  if (reduced.matches) document.getAnimations().forEach(a => a.cancel());
});
// The marker moves between choices; filtering itself never waits for motion.
for (const tabs of document.querySelectorAll('.filter-tabs,.view-switch')) {
  const marker = document.createElement('span'); marker.className = 'choice-marker'; marker.ariaHidden = 'true'; tabs.prepend(marker);
  const place = () => {
    const current = tabs.querySelector('[aria-pressed="true"]'); if (!current) return;
    marker.style.width = `${current.offsetWidth}px`;
    marker.style.height = `${current.offsetHeight}px`;
    marker.style.transform = `translate(${current.offsetLeft}px,${current.offsetTop}px)`;
  };
  new MutationObserver(place).observe(tabs, {attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  new ResizeObserver(place).observe(tabs); place();
}
// A small pointer-driven response on the illustration, with no idle animation.
const scene = document.querySelector('.journey-scene');
if (scene) {
  const art = scene.querySelector('img');
  scene.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    const box = scene.getBoundingClientRect();
    art.style.transform = `translate(${((e.clientX-box.left)/box.width-.5)*10}px,${((e.clientY-box.top)/box.height-.5)*6}px)`;
  });
  const reset = () => { art.style.transform = ''; };
  scene.addEventListener('pointerleave', reset); reduced.addEventListener('change', reset);
}

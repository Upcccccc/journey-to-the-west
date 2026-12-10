const portraits = document.querySelector('#portraits');
const cards = [...portraits.children];
const controls = document.querySelector('.row-controls');
const [previous, next] = controls.querySelectorAll('button');
const announcement = document.querySelector('#current-contributor');

// Copies on both ends keep a neighbor in view while crossing the wrap point.
function copies() {
  return cards.map(card => {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
    return copy;
  });
}
portraits.prepend(...copies());
portraits.append(...copies());
const slides = [...portraits.children];

function centerOffset(card) {
  return card.getBoundingClientRect().left - portraits.getBoundingClientRect().left
    + (card.offsetWidth - portraits.clientWidth) / 2;
}
function nearest() {
  return slides.reduce((best, card) =>
    Math.abs(centerOffset(card)) < Math.abs(centerOffset(best)) ? card : best
  );
}
function center(card, smooth = false) {
  portraits.scrollTo({
    left: portraits.scrollLeft + centerOffset(card),
    behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'
  });
}

let active = 0;
center(cards[active]);
controls.hidden = false;
function settle() {
  if (drag) return;
  const nearestCard = nearest();
  active = slides.indexOf(nearestCard) % cards.length;
  if (nearestCard !== cards[active]) center(cards[active]);
  announcement.textContent = cards[active].querySelector('h2').textContent;
}
portraits.addEventListener('scrollend', settle);
new ResizeObserver(() => center(cards[active])).observe(portraits);

function move(step) {
  const i = slides.indexOf(nearest());
  center(slides[i + step] || cards[(i + step + cards.length) % cards.length], true);
}
previous.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));
portraits.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  move(event.key === 'ArrowLeft' ? -1 : 1);
});

// Touch and trackpads scroll natively. Mouse dragging follows the pointer.
let drag;
portraits.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a, button')) return;
  drag = { x: event.clientX, left: portraits.scrollLeft };
  portraits.classList.add('dragging');
  portraits.setPointerCapture(event.pointerId);
});
portraits.addEventListener('pointermove', event => {
  if (drag && event.pointerType === 'mouse') portraits.scrollLeft = drag.left + drag.x - event.clientX;
});
portraits.addEventListener('lostpointercapture', () => {
  if (!drag) return;
  drag = undefined;
  const target = nearest();
  portraits.classList.remove('dragging');
  center(target, true);
});
portraits.addEventListener('dragstart', event => event.preventDefault());

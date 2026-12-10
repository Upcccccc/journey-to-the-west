for (const section of document.querySelectorAll('.collection')) {
  const row = section.querySelector('.project-row');
  const controls = section.querySelector('.row-controls');
  const [previous, next] = controls.querySelectorAll('button');

  function updateControls() {
    const end = row.scrollWidth - row.clientWidth;
    controls.hidden = end <= 1;
    previous.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft >= end - 1;
  }

  function slide(direction) {
    const origin = row.firstElementChild.getBoundingClientRect().left;
    const end = row.scrollWidth - row.clientWidth;
    const stops = Array.from(row.children, card =>
      Math.min(end, card.getBoundingClientRect().left - origin)
    );
    const target = direction > 0
      ? stops.find(stop => stop > row.scrollLeft + 1)
      : stops.reverse().find(stop => stop < row.scrollLeft - 1);
    if (target !== undefined) {
      row.scrollTo({
        left: target,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    }
  }

  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => slide(Number(button.dataset.step)));
  }
  row.addEventListener('keydown', event => {
    if (event.target !== row || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    slide(event.key === 'ArrowRight' ? 1 : -1);
  });
  row.addEventListener('scroll', updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(row);
  updateControls();
}

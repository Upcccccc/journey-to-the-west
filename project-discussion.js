(() => {
  const trigger = document.querySelector('[data-project-discussion]');
  const dialog = document.querySelector('#project-discussion');
  if (!trigger || !dialog || typeof dialog.showModal !== 'function') return;
  // The build writes working anchors. JavaScript only adds the explanatory dialog.
  trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => trigger.focus());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
})();

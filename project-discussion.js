(() => {
  const dialogs = new Map();
  document.querySelectorAll('[data-project-discussion]').forEach(trigger => {
    const dialog = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!dialog || typeof dialog.showModal !== 'function') return;
    if (!dialogs.has(dialog)) {
      const state = { trigger };
      dialogs.set(dialog, state);
      dialog.addEventListener('close', () => state.trigger.focus());
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      });
    }
    // Working anchors remain available without JavaScript or for modified clicks.
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialogs.get(dialog).trigger = trigger;
      dialog.showModal();
    });
  });
})();

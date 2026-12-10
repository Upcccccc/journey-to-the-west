const link = document.querySelector('.submit-project');
const feedback = document.querySelector('.copy-feedback');
const fallback = document.querySelector('.skill-url');

link.addEventListener('click', async event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  feedback.textContent = '';
  try {
    await navigator.clipboard.writeText(link.href);
    feedback.textContent = feedback.dataset.message;
    fallback.hidden = true;
  } catch {
    feedback.textContent = 'Copy this link and send it to your agent.';
    fallback.value = link.href;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
  }
});

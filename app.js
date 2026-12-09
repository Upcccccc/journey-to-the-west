import {animateChange} from './motion.js';
const $ = (selector) => document.querySelector(selector);
const modal = $('#modal');
let data, selected, lastFocus;
const fmt = new Intl.NumberFormat('en-US');
const text = (selector, value) => { $(selector).textContent = value; };
function notify(message) { text('#toast', message); clearTimeout(notify.timer); notify.timer = setTimeout(() => text('#toast', ''), 5000); }
function showDialog(title, content) {
  lastFocus = document.activeElement;
  text('#modal-title', title);
  $('#modal-body').replaceChildren();
  if (typeof content === 'string') { const p = document.createElement('p'); p.textContent = content; $('#modal-body').append(p); }
  else $('#modal-body').append(content);
  modal.showModal();
}
$('#close-modal').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => lastFocus?.focus());
modal.addEventListener('click', event => { if (event.target === modal) { const box = modal.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) modal.close(); } });
function syncURL() {
  const url = new URL(location.href); url.searchParams.set('experiment', selected.id);
  url.searchParams.set('view', $('#results-view').hidden ? 'map' : 'results'); history.replaceState(null, '', url);
}
function selectNode(id, sync = true) {
  selected = data.records.find(record => record.id === id) || data.records[1];
  text('#detail-status', selected.status); text('#detail-title', selected.title);
  text('#detail-summary', selected.summary); text('#detail-finding', selected.finding); text('#detail-limit', selected.limit);
  $('#detail-metrics').replaceChildren();
  [['Validation BPB ↓', selected.bpb == null ? 'Not run' : selected.bpb.toFixed(5)], ['Updates', selected.steps == null ? 'TBD' : fmt.format(selected.steps)]].forEach(([label, value]) => {
    const group = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = label; dd.textContent = value; group.append(dt, dd); $('#detail-metrics').append(group);
  });
  document.querySelectorAll('[data-node]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.node === selected.id)));
  document.querySelectorAll('#result-rows tr').forEach(row => row.classList.toggle('selected', row.dataset.record === selected.id));
  if (sync) {syncURL(); animateChange($('.inspector'));}
}
function setView(view, sync = true) {
  const results = view === 'results'; $('#map-view').hidden = results; $('#results-view').hidden = !results; if(sync) animateChange($(results ? '#results-view' : '#map-view'));
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === (results ? 'results' : 'map'))));
  if (sync && selected) syncURL();
}
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
document.querySelectorAll('.discord').forEach(button => button.addEventListener('click', () => {
  if (data?.discordInvite && /^https:\/\/(discord\.gg|discord\.com)\//.test(data.discordInvite)) location.assign(data.discordInvite);
  else showDialog('Discord is not connected yet', 'This is a design preview. Once the team provides its server invite, this button will open the community. No Discord account has been connected and no message has been sent.');
}));
$('#evidence-button').addEventListener('click', () => {
  if (!selected) return;
  const content = document.createElement('div');
  for (const [title, body] of [['Setup', selected.setup], ['Finding', selected.finding], ['Limit', selected.limit]]) { const h = document.createElement('h3'), p = document.createElement('p'); h.textContent = title; p.textContent = body; content.append(h, p); }
  const p = document.createElement('p'); p.textContent = 'Release checklist: add the immutable code commit, config, raw result artifact, reproduction command and Discord thread. These links are not connected in this prototype.'; content.append(p);
  showDialog(selected.title, content);
});
function proposal(kind = 'workstream') {
  showDialog(kind === 'evaluation' ? 'Shape the evaluation workstream' : 'Propose a workstream', 'Start with one question, the closest existing work, one experiment that could answer it, and what help you need. The first release will accept GitHub issues or a post in the research Discord forum. Maintainers will review submissions before they appear on the website.');
}
$('#propose')?.addEventListener('click', () => proposal()); $('#evaluation')?.addEventListener('click', () => proposal('evaluation'));
$('#offer')?.addEventListener('click', () => {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `<p>Describe what you can offer. This form prepares a note on your device; it does not submit or store it.</p><form id="offer-form"><label for="hardware">GPU model, count and memory</label><input id="hardware" name="hardware" autocomplete="off" required maxlength="180" placeholder="e.g. 2 GPUs, 80 GB each…"><label for="availability">Available time</label><input id="availability" name="availability" autocomplete="off" required maxlength="180" placeholder="e.g. one weekend, uninterrupted…"><label for="conditions">How you would like to help</label><textarea id="conditions" name="conditions" maxlength="500" placeholder="Run a reproduction yourself, offer a temporary account, or provide cloud credits…"></textarea><button class="button primary" type="submit">Prepare offer text</button></form><div id="offer-output" aria-live="polite"></div>`;
  showDialog('Offer compute for an experiment', wrapper);
  $('#offer-form').addEventListener('submit', event => {
    event.preventDefault(); const hardware = $('#hardware').value.trim(), availability = $('#availability').value.trim();
    if (!hardware || !availability) { notify('Please describe the hardware and available time.'); return; }
    const brief = `Compute offer\nHardware: ${hardware}\nAvailable time: ${availability}\nHow I can help: ${$('#conditions').value.trim() || 'Please discuss with me.'}\n\nPlease share the experiment ID, verified code commit, resource cap and expected outputs. No credentials are included in this note.`;
    const pre = document.createElement('pre'); pre.textContent = brief;
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'button outline'; copy.textContent = 'Copy offer text';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(brief); notify('Copied. You can paste it into the community when Discord is connected.'); } catch { notify('Clipboard access unavailable. Select and copy the text above.'); } });
    const note = document.createElement('p'); note.className = 'small'; note.textContent = 'Prepared locally. Not sent. Closing this dialog discards the note.';
    $('#offer-output').replaceChildren(pre, copy, note);
  });
});
try {
  const response = await fetch('./experiments.json'); if (!response.ok) throw new Error('Research data could not be loaded.'); data = await response.json();
  const rows = data.records.filter(row => row.bpb != null).map(row => ({...row, name: row.id === 'idea2' ? 'Idea 2 A' : row.id === 'full' ? 'Full looping' : row.id === 'idea1' ? 'Idea 1 · random' : 'Idea 3 · learned'}));
  rows.splice(3, 0, {id:'idea2', name:'Idea 2 B · balanced', steps:2049, bpb:0.782221});
  rows.forEach(row => { const tr = document.createElement('tr'); tr.dataset.record = row.id;
    const delta = row.bpb - data.records[0].bpb;
    [row.name, fmt.format(row.steps), row.bpb.toFixed(6), row.id === 'full' ? 'Reference' : `${delta > 0 ? '+' : '−'}${Math.abs(delta).toFixed(6)}`].forEach(value => { const td = document.createElement('td'); td.textContent = value; tr.append(td); }); $('#result-rows').append(tr);
  });
  const params = new URLSearchParams(location.search); setView(params.get('view') || 'map', false); selectNode(params.get('experiment') || 'idea1', false);
  document.querySelectorAll('[data-node]').forEach(button => button.addEventListener('click', () => selectNode(button.dataset.node)));
  addEventListener('popstate', () => { const params = new URLSearchParams(location.search); setView(params.get('view'), false); selectNode(params.get('experiment'), false); });
} catch (error) {
  text('#detail-title', 'Research data is unavailable'); text('#detail-summary', 'Refresh the page or serve the site over HTTP. Opening index.html directly cannot load the research data.');
  $('#evidence-button').disabled = true; console.error(error);
}

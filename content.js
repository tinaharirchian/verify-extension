let toolbar = null;

document.addEventListener('mouseup', () => {
  const selection = window.getSelection();
  const text = selection?.toString().trim();

  removeToolbar();
  if (!text || text.length < 10) return;

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  toolbar = document.createElement('div');
  toolbar.id = 'fc-toolbar';
  toolbar.innerHTML = `
    <button data-mode="factCheck">Fact Check</button>
    <button data-mode="biasCheck">Check Bias</button>
  `;

  Object.assign(toolbar.style, {
    position: 'fixed',
    top: `${rect.top + window.scrollY - 44}px`,
    left: `${rect.left + rect.width / 2}px`,
    transform: 'translateX(-50%)',
    zIndex: '2147483647',
    display: 'flex',
    gap: '6px',
    background: '#1a1a2e',
    border: '1px solid #444',
    borderRadius: '8px',
    padding: '5px 8px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '13px',
  });

  toolbar.querySelectorAll('button').forEach(btn => {
    Object.assign(btn.style, {
      background: btn.dataset.mode === 'factCheck' ? '#4f46e5' : '#0f766e',
      color: '#fff',
      border: 'none',
      borderRadius: '5px',
      padding: '4px 10px',
      cursor: 'pointer',
      fontWeight: '600',
      fontSize: '12px',
      whiteSpace: 'nowrap',
    });
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'analyze',
        claim: text,
        mode: btn.dataset.mode
      });
      // Signal the sidebar what's coming
      chrome.runtime.sendMessage({ type: 'analyzing', mode: btn.dataset.mode, claim: text });
      removeToolbar();
    });
  });

  document.body.appendChild(toolbar);
});

document.addEventListener('mousedown', (e) => {
  if (toolbar && !toolbar.contains(e.target)) removeToolbar();
});

document.addEventListener('scroll', removeToolbar, { passive: true });

function removeToolbar() {
  toolbar?.remove();
  toolbar = null;
}

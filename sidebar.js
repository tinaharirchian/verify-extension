const keyInput = document.getElementById('api-key-input');
const saveBtn = document.getElementById('save-key-btn');
const keyStatus = document.getElementById('key-status');
const main = document.getElementById('main');
const apiKeySection = document.getElementById('api-key-section');
const claimText = document.getElementById('claim-text');
const result = document.getElementById('result');

// Load saved key on open
chrome.storage.local.get('apiKey', ({ apiKey }) => {
  if (apiKey) {
    keyInput.value = apiKey;
    showKeysaved();
  }
});

saveBtn.addEventListener('click', () => {
  const key = keyInput.value.trim();
  if (!key.startsWith('sk-ant-')) {
    keyStatus.innerHTML = '<span style="color:#f87171">Key should start with sk-ant-</span>';
    return;
  }
  chrome.runtime.sendMessage({ type: 'saveKey', key }, () => showKeysaved());
});

function showKeysaved() {
  keyStatus.innerHTML = '<span class="key-saved">✓ Key saved</span>';
}

// Listen for analysis requests from content.js (relayed via background)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'analyzing') {
    claimText.textContent = `"${msg.claim}"`;
    result.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <span>${msg.mode === 'factCheck' ? 'Fact-checking' : 'Analyzing for bias'}…</span>
      </div>`;
    main.style.display = 'block';
  }

  if (msg.type === 'analyzeResult') {
    main.style.display = 'block';
    if (msg.error) {
      renderError(msg.error);
    } else {
      msg.mode === 'factCheck' ? renderFactCheck(msg.result) : renderBias(msg.result);
    }
  }
});

function renderFactCheck({ verdict, confidence, explanation, sources }) {
  const icons = { True: '✅', False: '❌', Misleading: '⚠️' };
  result.innerHTML = `
    <div class="verdict-row">
      <span class="verdict-badge verdict-${verdict}">${icons[verdict] ?? '🔍'} ${verdict}</span>
      <span class="confidence-chip">${confidence} confidence</span>
    </div>
    <p class="explanation">${explanation}</p>
    ${sources?.length ? `
      <div class="section-title">Sources</div>
      <ul class="sources">
        ${sources.map(s => `<li><a href="${s.url}" target="_blank" title="${s.url}">${s.title || s.url}</a></li>`).join('')}
      </ul>` : ''}
  `;
}

function renderBias({ biasTypes, severity, examples, missingContext, alternativeCoverage }) {
  const hasBias = severity !== 'None';
  result.innerHTML = `
    <div class="verdict-row">
      <span class="verdict-badge severity-${severity}">
        ${hasBias ? '⚡' : '✅'} ${hasBias ? 'Bias Detected' : 'No Bias Detected'}
      </span>
      <span class="confidence-chip">${severity} severity</span>
    </div>

    ${biasTypes?.length ? `
      <div class="bias-tags">
        ${biasTypes.map(t => `<span class="bias-tag">${t}</span>`).join('')}
      </div>` : ''}

    ${examples?.length ? `
      <div class="section-title">Flagged phrases</div>
      <ul class="examples">
        ${examples.map(e => `<li>"${e}"</li>`).join('')}
      </ul>` : ''}

    ${missingContext ? `
      <div class="section-title">Missing context</div>
      <div class="missing-context">${missingContext}</div>` : ''}

    ${alternativeCoverage?.length ? `
      <div class="section-title">How others cover it</div>
      <ul class="alt-coverage">
        ${alternativeCoverage.map(c => `
          <li>
            <a href="${c.url}" target="_blank">${c.outlet}</a>
            <div class="summary">${c.summary}</div>
          </li>`).join('')}
      </ul>` : ''}
  `;
}

function renderError(error) {
  if (error === 'NO_API_KEY') {
    result.innerHTML = `<div class="error-box">No API key saved. Enter your key above.</div>`;
    return;
  }
  result.innerHTML = `<div class="error-box">Error: ${error}</div>`;
}

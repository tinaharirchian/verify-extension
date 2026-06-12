const SYSTEM_PROMPTS = {
  factCheck: `You are a precise fact-checker. Use web search to verify the claim.
Return ONLY valid JSON (no markdown, no explanation outside JSON):
{
  "verdict": "True" | "False" | "Misleading",
  "confidence": "High" | "Medium" | "Low",
  "explanation": "<2 sentences max>",
  "sources": [{ "title": "<outlet name>", "url": "<url>" }]
}
Include 2-3 sources. Be concise.`,

  biasCheck: `You are a media bias analyst. Use web search to find how other outlets cover the same story.
Return ONLY valid JSON (no markdown, no explanation outside JSON):
{
  "biasTypes": ["<e.g. Emotional language | Political framing | Omission | False balance>"],
  "severity": "High" | "Medium" | "Low" | "None",
  "examples": ["<exact phrase from text that shows bias>"],
  "missingContext": "<1-2 sentences on what's left out, or null>",
  "alternativeCoverage": [{ "outlet": "<name>", "url": "<url>", "summary": "<1 sentence>" }]
}
If no bias is detected, return severity "None" and empty arrays.`
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'analyze') {
    runAnalysis(msg.claim, msg.mode)
      .then(data => {
        // Broadcast result to sidebar
        chrome.runtime.sendMessage({ type: 'analyzeResult', ...data });
        sendResponse(data);
      })
      .catch(err => {
        const payload = { type: 'analyzeResult', mode: msg.mode, error: err.message };
        chrome.runtime.sendMessage(payload);
        sendResponse({ error: err.message });
      });
    return true; // keep channel open for async
  }

  if (msg.type === 'saveKey') {
    chrome.storage.local.set({ apiKey: msg.key }, () => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === 'getKey') {
    chrome.storage.local.get('apiKey', ({ apiKey }) => sendResponse({ apiKey }));
    return true;
  }
});

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

async function runAnalysis(claim, mode) {
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (!apiKey) throw new Error('NO_API_KEY');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-beta': 'interleaved-thinking-2025-05-14'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: SYSTEM_PROMPTS[mode],
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{ role: 'user', content: `Analyze this: "${claim}"` }]
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();

  // Extract the last text block (Claude's final answer after tool use)
  const textBlock = [...data.content].reverse().find(b => b.type === 'text');
  if (!textBlock) throw new Error('No text response from Claude');

  // Strip markdown code fences if present
  const raw = textBlock.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();

  try {
    return { mode, result: JSON.parse(raw) };
  } catch {
    throw new Error('Could not parse Claude response as JSON: ' + raw.slice(0, 200));
  }
}

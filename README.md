# Verify — Browser Fact-Check & Bias Detection

A lightweight Chrome extension that lets you select any text on a webpage and instantly fact-check it or detect bias — powered by Claude and live web search.

No backend. No data collection. No account. Just highlight and ask.

---

## Why I built this

I kept reading articles and finding myself wondering: *is this actually true? Is this framing fair?* Opening a new tab, searching, cross-referencing — it breaks the reading flow entirely.

I wanted something that lived inside the browser and answered in place. Not a full research tool, not a dashboard — just a fast, honest second opinion while you read.

The goal was to keep it as minimal as possible: no server, no framework, no build step. Five files. Your API key stays in your browser and goes nowhere except Anthropic's API.

---

## What it does

**Fact Check** — verifies a specific claim against live web sources and returns:
- A verdict: True, False, or Misleading
- Confidence level
- A 2-sentence explanation
- 2–3 cited sources

**Check Bias** — analyzes how a piece of text is framed and returns:
- Bias types detected (emotional language, political framing, omission, etc.)
- Severity level
- Flagged phrases pulled directly from the text
- Missing context
- How other outlets cover the same story

---

## How it works

1. You select text on any webpage
2. Two buttons appear above your selection — **Fact Check** and **Check Bias**
3. Click either → Claude searches the web and returns a structured result in the sidebar panel

The extension calls the Anthropic API directly from the browser service worker. It uses Claude's built-in `web_search` tool, so no third-party search API is needed.

---

## Install

**Requirements**
- Chrome browser
- An [Anthropic API key](https://console.anthropic.com) (any paid plan)

**Steps**
1. Clone or download this repo
2. Go to `chrome://extensions` in Chrome
3. Enable **Developer mode** (top right toggle)
4. Click **Load unpacked** → select this folder
5. Click the Verify icon in your toolbar
6. Paste your Anthropic API key → Save

Your key is stored locally in Chrome's storage and is only ever sent to `api.anthropic.com`.

---

## Stack

| File | Role |
|---|---|
| `manifest.json` | Chrome extension config (Manifest V3) |
| `background.js` | Service worker — calls Claude API, routes results |
| `content.js` | Injects the floating buttons on text selection |
| `sidebar.html` | Side panel UI |
| `sidebar.js` | Renders fact-check and bias results |

Zero dependencies. Zero build step.

---

## What's next

- **Inline results** — show the verdict in a floating card on the page itself instead of the sidebar, so you never leave the article
- **Chrome Web Store listing** — one-click install for non-developers
- **Highlight history** — keep a log of everything you've checked in a session

---

## Cost

Each check makes one API call to Claude Sonnet. At current Anthropic pricing, a typical fact-check or bias analysis costs roughly $0.001–0.003. A hundred checks a day would run about $0.10–0.30.

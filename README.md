# lock-in-ledger

A personal habit tracker for a one-year "lock-in" commitment. Single
self-contained `lock-in-ledger.html` — no framework, no build step — that
reads and writes its data from a Google Sheet, so it's the same ledger on
your phone and your laptop.

## How it works

- `lock-in-ledger.html` — the whole app: markup, styles, and JS in one file.
- `Code.gs` — the Google Apps Script backend, deployed as a Web App, that
  turns a Google Sheet into a tiny JSON API (`?action=load`, `?action=save`).
- The habit model (boolean / numeric / derived), the points-weighted
  overall-streak scoring, the heatmap/analytics/streaks dashboard — see
  [PROJECT-BRIEF.md](PROJECT-BRIEF.md) for the full design rationale.

## Getting started

1. Follow [SETUP.md](SETUP.md) to create the Google Sheet + Apps Script
   backend and get your Web App URL + secret key.
2. Open `lock-in-ledger.html` (locally, or via GitHub Pages once deployed)
   and paste the URL + key into the connect screen.

## Deploying to GitHub Pages

Once this folder is a GitHub repo with Pages enabled on the `main` branch,
`lock-in-ledger.html` is reachable at a stable `https://<user>.github.io/<repo>/`
URL — open that on your iPhone and "Add to Home Screen" for an app-like icon.

## Status

- ✅ Cloud sync via Google Sheets (this migration)
- ⏳ Mobile-specific layout — not started
- ⏳ Gym tracker sub-module — deferred, see PROJECT-BRIEF.md §10

## Note on `lock-in-ledger.xlsx`

If present alongside these files, that's a local backup of real habit data
from before the Google Sheets migration — kept for reference only, git-
ignored, and never pushed to the repo since this project is public on
GitHub Pages.

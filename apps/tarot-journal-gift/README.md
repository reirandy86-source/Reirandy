# Tarot and Crystal Journal, the gift edition (private family project, not for sale)

A Christmas gift for Randy's daughter, like Label Lab. Opens with a present, then shows what is new, then her journal.
- `Tarot-Journal-Gift-single-file.html` works straight from a phone, offline, one file.
- `index.html` plus `manifest.webmanifest`, `sw.js` and the icons is the installable version for any static host (service worker cache `tarot-gift-v1`).
- Same saved data as her current app (localStorage key `tcj1`), so nothing she saved is lost. The present shows once.
- Built by `apps/tarot-journal/tools/inject.py`. The store bundle never gets the gift intro.
- Tests: `apps/tarot-journal/qa/qa-gift.js`, `qa-study.js`, `qa-fish.js`.

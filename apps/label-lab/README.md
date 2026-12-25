# Label Lab

Private family project, a fashion label design studio gift for Randy's youngest daughter. Not part of the Deal Desk.
- index.html is the installable app (manifest, icons, service worker, works offline). Host the folder on any static host, or open single/Label-Lab-single-file.html straight from a phone.
- Data lives only on the device (localStorage key labellab1). Backup and restore are in the gear menu. Older saves keep loading; new fields such as collections, lookbook, sizes, and the studio tour are added with defaults.
- Studio extras: spec sheets, tech packs, sizes and fit sheets, named drops, a lookbook cover, print / PNG export, Web Audio studio sounds with mute, and a skippable 3-step tour from the ? button.
- qa/qa-flows.js is the Playwright test (63 checks).

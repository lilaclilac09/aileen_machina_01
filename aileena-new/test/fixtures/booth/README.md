# Booth camera fixture (test only)

`fake-cam.y4m` is a 320x240 YUV420P loop seeded from `cat.jpg` for Playwright's chromium fake camera (`--use-file-for-fake-video-capture`). It feeds a synthetic `getUserMedia` stream so the Photobooth simulator path produces a real rasterized frame sequence — enough to print an actual image rather than synthetic canvas noise.

`cat.jpg` — tabby cat photo via https://placecats.com/ (free, no license fee, commercial use permitted). Attribution appreciated, not required. Not affiliated with this repo or its author.

Rules:
- Fixture is for automated tests only; it is never loaded in production.
- Keep under ~2 MB. Never replace with a real human/person likeness.

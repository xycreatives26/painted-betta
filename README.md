# Painted betta

A calm virtual pet for the browser: one betta fish, painted in the colours of a famous artwork, swimming in real time.

![Four painted bettas on different backgrounds](docs/preview.jpg)

Every fish is a random mix of three things:

- **Fins:** 12 betta forms, from Veiltail to Combtail
- **Painting:** the palette of one of 152 artworks, including Filipino and Southeast Asian masters
- **Behaviour:** 7 temperaments

A new fish arrives every 12 hours, at 6 am and 6 pm.

## What you can do

- Tap the water to feed the fish.
- Open the details with the faint **i** button at the lower right, then mix your own betta or ask for a surprise.
- Choose from seven backgrounds. The app suggests one to suit the hour and the fish's colours.
- Turn on the music with the speaker button. Piano pieces and quiet ambient tracks follow the time of day.

## Run it

There is nothing to build. The app needs a web server, because browsers block its music when the page is opened straight from a folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

To put it online with GitHub Pages, go to **Settings > Pages**, choose **Deploy from a branch**, and pick **main** and **/ (root)**.

## What is in here

| File | What it does |
|---|---|
| `index.html` | Page, styles and panels |
| `app.js` | Backgrounds, controls, and the drawing loop |
| `fish.js` | Draws the fish in WebGL: solid body, hinged jaw and gills, moving fins |
| `swim.js` | Swimming physics, temperaments, feeding |
| `motion.js` | Fin movement measured from footage of real bettas |
| `morphs.js` | The 12 fin forms |
| `paintings.js`, `asia.js` | The 152 painting palettes |
| `genes.js` | Mixes each fish and loads its art |
| `music.js`, `music/` | Music player and recordings |
| `art/` | The ten hand-painted fish designs, in normal and HD sizes |
| `tools/music/` | Scripts and scores that made the recordings; run `build.sh` to rebuild them |

The app uses plain JavaScript with no libraries. It loads two fonts from Google Fonts and falls back to system fonts offline.

## Credits and licence

Code and fish art © 2026 xycreatives26. All rights reserved, except for the items listed in [CREDITS.md](CREDITS.md).

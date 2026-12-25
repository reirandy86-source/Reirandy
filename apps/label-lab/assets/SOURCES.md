# Label Lab garment base photos — sources

Prepared 2026-12-24 (PT) by Grok Bot for Label Lab (real-clothing visuals request).

## Sourcing result

- Checked Openverse (CC0 / Public Domain Mark only) for blank white t-shirt, hoodie, crop top, skirt, pleated skirt, leggings, dress, and flat-lay shots. Wikimedia Commons API was rate-limited (HTTP 429) from the web tool; Openverse results that pointed at Commons were reviewed instead.
- Candidates inspected: Wikimedia "White T shirt" (CC0), Flickr "White T-shirt IMG_9672" (PDM), Flickr "Fruit of the Loom Boys' Cotton White T Shirt" (CC0), plus hoodie/skirt/dress hits. None were usable: they show people wearing clothing, unrelated scenes, or a stack of folded packaged shirts, and none had a matching straight-on blank white front + back pair.
- Therefore all 12 files are original studio product renders generated with Grok Bot GenerateImage (photorealistic ghost-mannequin / flat product photography prompts on a pure white background). Each back view was generated using its matching front view as the reference image so the pair keeps the same garment, scale, and framing.
- License status: original generated renders, no third-party photo used, no third-party copyright claims. Commercial use permitted.

## Processing

- Background removed with an outer-border flood fill (color distance tolerance 6 from the sampled white background) so white fabric inside the garment stays opaque; tiny specks removed; 1 px edge feather for anti-aliased cutout.
- Resized with premultiplied-alpha Lanczos; each front/back pair shares one scale factor and one canvas size, garment centered, ~28 px breathing room. Canvas height 900 px.
- Saved as WebP, quality 86, method 6, RGBA with transparency. Hidden RGB under transparent pixels is not meaningful; always composite using the alpha channel.

## Files

| File | Dimensions | Size | Source | License |
|---|---|---|---|---|
| `tee-front.webp` | 877x900 | 30.7 KB (31472 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `tee-back.webp` | 877x900 | 33.5 KB (34304 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `hoodie-front.webp` | 794x900 | 37.6 KB (38478 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `hoodie-back.webp` | 794x900 | 31.3 KB (32062 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `crop-front.webp` | 992x900 | 21.2 KB (21712 bytes) | Original studio product render generated via Grok Bot GenerateImage; replaced 2026-12-25 because the previous bottom hem was scalloped and chewed | Original render, commercial use permitted, no third-party copyright claims |
| `crop-back.webp` | 992x900 | 29.9 KB (30642 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `skirt-front.webp` | 825x900 | 34.6 KB (35398 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `skirt-back.webp` | 825x900 | 36.3 KB (37166 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `leggings-front.webp` | 370x900 | 16.3 KB (16676 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `leggings-back.webp` | 370x900 | 15.5 KB (15850 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dress-front.webp` | 619x900 | 26.3 KB (26904 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dress-back.webp` | 619x900 | 25.9 KB (26534 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `longsleeve-front.webp` | 714x900 | 24.7 KB (25248 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `longsleeve-back.webp` | 714x900 | 23.6 KB (24162 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `tank-front.webp` | 474x900 | 14.1 KB (14432 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `tank-back.webp` | 474x900 | 12.8 KB (13132 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `joggers-front.webp` | 361x900 | 13.5 KB (13820 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `joggers-back.webp` | 361x900 | 12.9 KB (13170 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `shorts-front.webp` | 789x900 | 27.0 KB (27610 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `shorts-back.webp` | 789x900 | 26.2 KB (26812 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `jacket-front.webp` | 717x900 | 27.6 KB (28250 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `jacket-back.webp` | 717x900 | 23.3 KB (23812 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `polo-front.webp` | 721x900 | 22.2 KB (22778 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `polo-back.webp` | 721x900 | 17.8 KB (18238 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |

Also included: `contact-sheet.jpg` (visual QA sheet, checkerboard + dark background). Working files are in `_src/` and are not deliverables.

## 2026-12-25 follow-up

- Added blank front/back pairs for long sleeve tee, tank top, joggers, shorts, zip bomber jacket, and polo shirt. Same white-studio ghost-mannequin look as the first 12 files. Each back view was generated from its matching front view so the pair keeps the same garment, scale, and framing.
- Replaced `crop-front.webp` with a new render on the same 992x900 canvas. The replacement keeps the short-sleeve crop-tee pose and a clean straight hem.
- Cutouts for this batch used the same outer-border flood fill, 1 px feather, premultiplied Lanczos resize, shared pair canvas, ~28 px breathing room, 900 px height, and WebP quality 86 / method 6. Flood-fill color distance tolerance was 8.

## 2026-12-25 On a model figures

- The girl and boy in the Outfits tab are our own 3D renders (Blender), built from the MakeHuman base mesh, body shapes, rig weights and eye texture, all released CC0. No real person. Hair, sneakers and base layer were made for this app. Stored in index.html as window.MDL (color render, skin/arm mask and shading map for each figure). Scripts: tools/figures.

## 2026-12-25 denim

| File | Dimensions | Size | Source | License |
|---|---|---|---|---|
| `jeans-front.webp` | 332x900 | 39.2 KB (40104 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `jeans-back.webp` | 332x900 | 34.8 KB (35678 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dshorts-front.webp` | 679x900 | 90.9 KB (93128 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dshorts-back.webp` | 679x900 | 86.4 KB (88446 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `gshorts-front.webp` | 947x900 | 129.4 KB (132532 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `gshorts-back.webp` | 947x900 | 122.6 KB (125500 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |

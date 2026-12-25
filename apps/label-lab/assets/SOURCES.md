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
| `crop-front.webp` | 992x900 | 35.9 KB (36770 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `crop-back.webp` | 992x900 | 29.9 KB (30642 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `skirt-front.webp` | 825x900 | 34.6 KB (35398 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `skirt-back.webp` | 825x900 | 36.3 KB (37166 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `leggings-front.webp` | 370x900 | 16.3 KB (16676 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `leggings-back.webp` | 370x900 | 15.5 KB (15850 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dress-front.webp` | 619x900 | 26.3 KB (26904 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |
| `dress-back.webp` | 619x900 | 25.9 KB (26534 bytes) | Original studio product render generated via Grok Bot GenerateImage | Original render, commercial use permitted, no third-party copyright claims |

Also included: `contact-sheet.jpg` (visual QA sheet, checkerboard + dark background). Working files are in `_src/` and are not deliverables.

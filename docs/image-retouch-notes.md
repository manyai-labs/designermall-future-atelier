# Image retouch decisions and exact prompts

Reviewed on 2026-09-05 using the **built-in GPT Image editing tool**. Every local original was viewed before editing. Candidates were compared with their source, and the final six accepted candidates were reviewed again side by side before delivery.

## Final publishing decisions

| SKU | Product | Delivered primary |
| --- | --- | --- |
| 6161 | Conquest watch | Visually accepted GPT retouch |
| 6143 | Helios watch | Visually accepted GPT retouch |
| 7134 | Emery watch | Visually accepted GPT retouch |
| 7638 | Flash sneakers | Visually accepted GPT retouch |
| 7726 | Swan heel | Visually accepted GPT retouch |
| 7274 | Chelsea boot | Visually accepted GPT retouch |
| 7129 | Emilia watch | Reframed original; AI altered dial texture |
| 7918 | Adina watch | Reframed original; AI altered bracelet geometry |
| 6411 | Avery loafer | Reframed original; exact monogram/stitching not sufficiently preserved |
| 7388 | Emma espadrille | Reframed original; AI altered heel/sole detail |

This table is the final integration decision. The verbatim working notes below preserve earlier candidate-stage wording such as “subject to main-agent review.” Accepted means **no material alteration observed at visual review size**, not pixel identity or a guarantee that tiny inscriptions are identical. Original gallery images remain the authority for fine detail. Retouched primary images are identified on their product pages.

## Saved files and reproduction

Paths are relative to the parent DesignerMall workspace, unless stated otherwise:

- Untouched originals: `product-images/originals/<sku>/01.<original extension>`.
- GPT candidates: `product-images/working/<sku>/retouched-primary-v1.png`.
- Accepted masters, six SKUs above only: `product-images/approved/<sku>/studio-retouched-v1.png`.
- Per-SKU generation notes: `product-images/working/<sku>/retouch-v1.md`.
- Delivered WebP images: `prototype/public/products/<sku>/optimized/`.
- Final methods/paths: [image manifest](../qa/reseller/image-manifest.json).
- Side-by-side reviews: `prototype/qa/reseller/retouch-<sku>.png`.

Generated candidates arrived at 1254 × 1254 even when the prompt requested 1024 × 1024. The delivery export creates 480, 800 and 1200 px WebP variants. The four original fallbacks use deterministic blank-canvas trimming, full-product containment and padding—not AI reconstruction. Original galleries are also exported as responsive WebP images.

The hero is the existing approved **styled campaign** asset, visibly labelled as such. It is not an additional product-detail photo. The redesign optimized its delivery sizes without claiming it is a factual unedited catalogue image.

## Prompt set and working inspection records

The following records preserve the exact prompts submitted, including any documented retry prompts. No paid external API or API key was required by this workflow.

## SKU 6161 — retouched primary v1

- Source: `product-images/originals/6161/01.jpg` (2083 x 2083 JPEG), preserved unchanged.
- Tool: built-in GPT Image (`image_gen`), local source supplied with `referenced_image_paths`; no CLI/API key.
- Output: `product-images/working/6161/retouched-primary-v1.png`.
- Generated size: 1254 x 1254, despite prompt requesting 1024 x 1024. Keep this non-destructive master; frontend asset pipeline can downsample to 1024 or below.
- Status: ACCEPTED for main-agent catalogue review. Visual comparison detected no material change to product identity. This is visual review, not a pixel-identity guarantee.
- Inspection: full watch silhouette visible; approximately 17% clear top margin and 20% bottom margin, more than 12% on left/right. Pearl background has subtle natural grain rather than perfect mathematical uniformity. Gunmetal bracelet/case and gold-tone accents retained; FERI wordmark and emblem legible; crown, bezel fasteners, case geometry, link structure, wave dial, open-heart position, and hand orientations visually consistent with source. No plinth, props, added type, glow, or watermark.
- Product truth: retain the untouched supplier source in the gallery as the reference for small mechanical details; do not represent this visual check as an independent authentication.
- Inspection caveat: local `view_image` unusually displayed only a tiny corner thumbnail for the generated PNG. Full generated raster was inspected via the built-in result's `image_url`, which displayed the complete image; native image metadata independently confirmed 1254 x 1254 dimensions.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: luxury ecommerce catalogue primary product photograph, 1024x1024 square.
Input image 1 is the EDIT TARGET, SKU 6161 Conquest Automatic Watch Black and Gunmetal; it is not a loose design reference.
Primary request: Replace ONLY the white background with a clean uniform warm pearl #eeeae2 studio backdrop. Reduce the existing product uniformly, without changing perspective, so the full existing watch silhouette is centered with at least 12 percent clear breathing room from every canvas edge. Mild dust cleanup and extremely subtle lighting balancing only.
Identity invariants: Preserve the exact photographed watch, including case outline and proportions, crown, fasteners and screw count and placement, bracelet link count and geometry, gunmetal finish, gold-tone elements, dial wave pattern, open-heart cutout and visible mechanism, all hour/minute indices and digits, and the exact positions, shapes and angles of all hands. Preserve the original FERI wordmark F-E-R-I and emblem exactly. Do not redraw or reinterpret any of these details.
Style: photorealistic catalogue retouch, quiet Future Atelier pearl/graphite/antique-gold art direction derived from existing product colours. The product is factual merchandise, not a new design.
Avoid: no cropping, no missing or invented strap links, no new reflections obscuring the dial, no plinth, no props, no added type, no watermark, no glow, no changed colours/materials, no beautification that changes geometry. Keep the original product pixels and details as unchanged as possible; background and framing are the edit.
```


---

## SKU 6143 — retouched primary v1

- Source: `product-images/originals/6143/01.jpg`, preserved unchanged.
- Tool: built-in GPT Image (`image_gen`), local source supplied with `referenced_image_paths`; no CLI/API key.
- Output: `product-images/working/6143/retouched-primary-v1.png`.
- Status: ACCEPTED for main-agent final visual review; no new or garbled face markings detected. This is a visual check, not a guarantee of exact pixel identity.
- Framing: complete watch and printed leather strap visible on warm pearl studio background, approximately 12% vertical breathing room and substantially more horizontally. Native generated size is 1254 x 1254 despite prompt targeting 1024 x 1024; downsample through the existing frontend asset pipeline.
- Invariants checked: FERI wordmark and emblem; date window; weekday labels and DAY; DUAL TIME; subdial scale digits and positions; three subdials; hour/minute hands and other hand orientations; gold case/crown/pusher, fastener count and placement, watch proportions, strap embossed/printed pattern, seams and red stitching. No material identity change detected at full generated raster viewing size.
- Lighting caveat: output is slightly richer in red/gold saturation than the source, with a subtle warm studio backdrop. Retain the unedited supplier original as a gallery reference for exact finish and tiny dial details. The retouch is not product authentication.
- Inspection method: source viewed with view_image; full generated result viewed directly through built-in image output. The earlier generated PNG in this task produced a corner-thumbnail anomaly with view_image, so the complete built-in raster was used for visual comparison.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: photorealistic ecommerce catalogue product photograph, target 1024x1024 square.
Input image 1 is the EDIT TARGET: existing SKU6143 Helios watch, gold-tone case, red dial and printed red leather strap. This is factual merchandise, not a new watch concept.
Edit only the background/framing: replace the white backdrop with uniform warm pearl #eeeae2. Center the complete existing silhouette at its current viewing angle, uniformly rescaled only if necessary to provide at least 12% empty margin at each canvas edge. Allow only mild dust cleanup and subtle exposure balancing.
Crucial invariants: keep the actual product unchanged. Preserve exact case shape and proportions; existing red leather texture and crocodile/printed pattern, seams, stitching, edges and folds; all gold-tone hardware, fasteners, crown and side pusher. Preserve the exact dial geometry, red layered textures, all three subdials, indices and scales, all hand shapes, positions and orientations, the date window displaying "2", and the "FERI" wordmark (F-E-R-I) and emblem. Preserve existing small labels verbatim including "DUAL TIME", "DAY", weekday abbreviations, digits and tick counts. Do not sharpen by hallucinating text; keep original lettering and tiny marks intact from source.
Style: clean studio retouch, warm pearl backdrop supporting graphite/antique-gold Future Atelier styling. Accurate existing red and gold colours; no recolouring.
Avoid: no invented markings or garbled text; no redesigned face; no cropping; no missing strap; no change to angle/proportions; no shadows obscuring details; no plinth, props, added typography, watermark or glow. Do not redesign, recreate, extend or repaint the merchandise. Change only background and framing.
```


---

## SKU 7134: Emery gold-tone watch retouch candidate v1

## Output

- Source: `product-images/originals/7134/01.jpg` (2083 x 2083).
- Candidate: `product-images/working/7134/retouched-primary-v1.png`.
- Method: built-in GPT Image editing after source inspection.
- Generated dimensions: 1254 x 1254 PNG; requested 1024 x 1024. Normalize during publishing export if required.
- Status: visually accepted candidate for main-agent final acceptance. Untouched source retained.

## Inspection

The first generated framing left roughly 11 percent vertical clearance, below the 12 percent requirement, and was not selected. A single targeted framing refinement was made using the original source again. The selected result keeps the full watch and crown visible, with approximately 15 percent or more top/bottom clearance and ample lateral clearance.

Source and selected output were visually compared. The paired-P POSH emblem appears intact; there is no literal POSH word in the source, so none was added. The small JAPAN and MOVT inscriptions remain present and readable. Gold index bars, circular gemstone markers, the three hand positions, blue textured dial, crown, case silhouette, straight-on orientation and multi-link bracelet arrangement appear preserved. No new numerals/date window, missing bracelet ends, additional markings, props or visible product redesign was observed. Warm-pearl framing and a faint shadow are the intended changes.

This is a visual preservation check, not a guarantee of identical pixels or product authentication. Keep the original gallery image as the fine-detail authority.

## Exact selected prompt

```text
Use case: precise-object-edit
Asset type: truthful ecommerce product photograph, SKU 7134 Emery gold-tone watch.
Input images: Image 1 is the EDIT TARGET and sole authority for the product appearance.
Primary request: Change ONLY the background and framing. Preserve the photographed watch itself. Uniformly rescale and position it centered in a 1024 x 1024 square, with at least 12% clear warm pearl #eeeae2 empty margin around all outer edges, including full bracelet ends and crown. Retain the existing straight-on vertical orientation. Add only a very faint natural contact shadow on the plain warm pearl background.
Product invariants: Keep the exact gold-tone color and metal reflection pattern; same blue textured dial and its exact tonal pattern; same paired-P POSH emblem below 12 o'clock; same gold hour index bars and positions; same circular gemstone markers and exact count; same three hands and their exact positions and lengths; same case/lug/crown geometry; same bracelet link count, link arrangement, ends, proportions, highlights and hardware. Do not redraw or reconstruct product details. Preserve every existing source feature except uniform resampling.
Text invariants: Retain the original small "JAPAN" and "MOVT" at the bottom of the dial exactly as photographed and the existing paired-P logo. Do NOT add the word POSH or any other text that is not visible in the source. If tiny lettering is unclear, keep its source pixels rather than rewrite it.
Avoid: new numerals, changed hands/time, altered logos or gemstones, invented date windows, duplicated links, new clasps, new markings, polished-away source texture, color change, object rotation, crop, missing bracelet segments, props, watermarks or typographic overlays. This is a conservative background/framing photo edit, not a watch redesign.
Framing refinement: The COMPLETE watch, from the topmost bracelet edge to the bottommost edge, must occupy no more than 70% of the square canvas height. Center it so top and bottom each have at least 15% untouched background. This is the only refinement; preserve the original source watch, including the exact dial text, logo, gemstone count, time shown, reflection pattern and links. Do not enlarge the watch to fill the canvas.
```



---

## SKU 7129 — GPT Image retouch candidates REJECTED

**Do not publish either candidate as a factual product image.** Use the untouched supplier source with complete-image framing instead.

- Source: `product-images/originals/7129/01.jpg`, preserved unchanged and inspected with view_image.
- Tool: built-in GPT Image (`image_gen`), no CLI/API key.
- Candidate v1: `product-images/working/7129/retouched-primary-v1.png` — REJECTED.
- Targeted correction v2: `product-images/working/7129/retouched-rejected-v2.png` — REJECTED.
- Both outputs are 1254 x 1254 (requested 1024 square).
- Successful elements: full silhouette; warm pearl background; over 12% breathing room; gemstone count, logo, Roman numeral positions/orientations and general case/strap geometry remain recognisable.
- Rejection reason: the source has a fine even glitter-textured blue dial. The first output invented coarse swirled/embossed squiggles across the dial, materially changing the apparent product finish. A targeted correction using both the generated target and original source failed to remove this invented texture. The second also makes tiny lower-edge lettering more assertive. Do not pass the altered surface off as actual merchandise.
- Recommended fallback: use source `01.jpg` directly with contain framing and space around it; original is complete and already usable. No non-AI pixel manipulation was performed in this task.

## Exact first prompt

```text
Use case: precise-object-edit.
Asset type: luxury ecommerce product photograph, target 1024x1024 square.
Input image 1 is the EDIT TARGET, actual SKU7129 Emilia Blue watch. It is factual merchandise, not a design reference for a replacement object.
Edit ONLY the background and framing. Replace white with a clean uniform warm pearl #eeeae2 studio background. Keep the existing viewpoint and orientation; center the complete watch silhouette with at least 12% clear margin from every canvas edge. Uniformly scale the source product only as needed. Mild dust/exposure cleanup is allowed, but do not redraw or restyle the product.
Preserve invariants exactly: existing gold-tone circular case, crown and lugs, dark blue leather strap geometry and grain, blue stitching and folds, blue glitter-textured dial colour and texture, eight gemstone markers with the same shapes and positions, Roman numerals XII/III/VI/IX including their exact existing orientations, gold hands in their exact existing positions and angles, the existing geometric POSH emblem below the central hands, all tiny existing lettering at the lower edge. The source has a geometric emblem, so DO NOT add a new POSH word label or any other text. Preserve existing marks; do not invent tiny text or sharpen through hallucination.
Lighting: soft accurate photographic studio balance only. Warm pearl background, original blue/gold/dark strap colours unchanged.
Avoid: no redesigned dial, no missing/added gemstone, no garbled or added markings, no reshaped case or strap, no changes to watch angle, hand positions or materials; no cropping; no extra glow, props, plinth, added typography, watermark, shadow covering details. Keep product pixels and details as unchanged as possible.
```

## Exact correction prompt

```text
Use case: precise-object-edit.
Image 1 is the EDIT TARGET: an Emilia Blue watch catalogue retouch on a warm pearl background.
Image 2 is the ORIGINAL SOURCE merchandise photo, the sole factual reference for the watch and its dial.
Single correction request: in Image 1 restore the exact fine glitter blue dial surface from Image 2, matched to the existing dial region. Image 1 incorrectly invented coarse swirls/embossed squiggles. The real dial in Image 2 has fine even glitter grains, not a fabric weave, squiggles, engraved pattern, brushed strokes, or whorls. Do not invent extra detail or oversharpen texture; use the real photographic dial surface from Image 2.
Preserve all other factual watch features exactly from Image 2: existing gold-tone circular case, crown and lugs; dark blue leather strap geometry and grain, blue stitching and folds; eight gemstone markers and their existing facets/positions; Roman numerals XII/III/VI/IX including their exact rotations; all gold hand shapes, angles and positions; existing geometric POSH emblem and tiny lower-edge lettering. Do not add POSH text, new marks or legibility by hallucination. Keep Image 1's warm pearl #eeeae2 background, whole-object centered framing, >=12% margins, and square composition. Target1024x1024.
This is a factual ecommerce photo and identity preservation takes precedence over beautification. Do not redesign or redraw the watch, change colours/materials, add props/text/shadows/glow, crop any portion, or alter perspective. Correct only the dial surface to match the source photograph, preserving everything else.
```


---

## SKU 7918 — GPT Image retouch v1

- Status: **REJECTED for factual product-primary use — lower bracelet links changed.**
- Created: 2026-09-05.
- Tool: built-in GPT Image, original supplied as the edit target.
- Original: `../../originals/7918/01.jpg` (2083 × 2083).
- Candidate: `retouched-primary-v1.png` (1254 × 1254).
- Intended consumer: ProductStage only after approval; **do not use this rejected candidate**.
- Original photographs and application code remain untouched.

## Inspection

The source was inspected before editing and compared visually with the generated result. The complete watch is centered on a warm pearl background; original overall upright orientation, right-hand crown, gold/pearl colour scheme, Roman XII/VI, eight gem hour markers, central monogram and hand positions remain recognizable. No extra unrelated object, external text or overlay was added.

The bracelet below the case has nevertheless been reconstructed: it is proportionally longer and appears to contain an additional visible chain-link turn compared with the source. The instruction required the original link arrangement and count to remain unchanged. This is a material product-geometry change, so **reject this output for production**. Some gemstone facets and fine metallic reflections are also re-rendered rather than pixel-preserved.

The 1254 square dimensions and slightly undersized top/bottom margins could be normalized and are not the rejection reason. The source is complete and should be retained as the factual product photograph, with non-generative containment/padding if needed.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: factual ecommerce primary photograph, SKU 7918 Adina mother-of-pearl and gold-tone watch.
Input images: Image 1 is the exact edit target. It is not a style reference and must not be reimagined as another watch.
Primary request: Change only the background and framing of the original photograph. Keep the exact existing watch, and center the complete watch and visible bracelet on a uniform warm pearl #eeeae2 square background, target 1024 x 1024. At least 12 percent clear background margin on all four sides, especially above/below the bracelet. Preserve the source viewing angle and orientation.
Critical product invariants: Preserve the exact gold tone, case profile, crown at right, all chain links and hardware with the same arrangement and count. Preserve the dial's existing pale iridescent mother-of-pearl texture and cloud pattern; no newly invented rainbow effect. Preserve the central gold monogram/logo exactly in shape and placement without reinterpreting it. Preserve the gold Roman XII and VI numerals, eight round gem hour markers, tapered gold markers at 3 and 9, the surrounding bezel stones with their exact arrangement, and every photographed hand including precise angle, length, thickness and overlap. Keep tiny JAPAN and MOVT lettering and all other original visible dial marks exactly. Do not change the time.
Allowed cleanup: Background replacement, centered placement, and extremely mild dust or lighting correction only if original colours and factual detail remain unchanged.
Avoid: No added links, gemstones, text, new numerals, substituted logo, relighting that changes material colour, redesigned hands, extra watch, props, pedestal, strong cast shadows, reflections, graphics, watermark or cropping. No reconstruction or invented product detail. Prefer retaining original product pixels over redrawing any part.
```



---

## SKU 6411 — GPT Image retouch v1

- Status: **REJECTED as a final product primary; retained as a working candidate.**
- Created: 2026-09-05.
- Mode: built-in GPT Image, edit target supplied via referenced_image_paths.
- Original: `../../originals/6411/01.webp` (2083 × 2083).
- Candidate: `retouched-primary-v1.png` (1254 × 1254; the tool did not honor requested 1024 × 1024).
- Intended consumer: ProductStage, only after main-agent acceptance.
- Source file is untouched. No application code or published assets were changed.

## Inspection

Inspected the original first and compared it visually with the generated result. The whole shoe is visible and no props, new labels or overlays were added. Its original heel-left/toe-right orientation and recognizable silhouette, brown/cream colour scheme, strap, monogram arrangement and dark sole teeth appear close to the source.

However, this is not a pixel-preserving reframe. Exact preservation of every small FERI letter, stitching and sole detail cannot be certified from the generated output. The right-side background margin is visibly below the requested 12%, and the output dimensions differ from the requested 1024 square. Consequently this version is **not approved for use as the factual primary photograph**. Prefer the original with deterministic containment/padding, or make a separately reviewed follow-up. Do not replace the archive source or label this version approved.

The original image already contains the complete product; it does not require invented reconstruction. Its principal issue is excess blank space above and low product placement.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: factual ecommerce primary photograph, SKU 6411 Avery loafer.
Input images: Image 1 is the exact edit target, not a style reference.
Primary request: Change ONLY background and framing. Cut out the exact existing brown monogram loafer photograph without redrawing the product. Reposition it in the center of a square 1024 x 1024 composition on uniform warm pearl #eeeae2. Keep at least 12 percent unobstructed background margin on all four sides; full loafer and sole visible. The original has excess blank space above and the shoe is too low; fix that placement.
Subject and composition: Same single loafer, same side angle with heel left and toe right, same orientation and perspective. Preserve the exact product pixels as far as possible; no restyling.
Constraints: Preserve EXACT all FERI text and circular monogram marks, their number, arrangement, orientation and letter shapes. Preserve original brown leather colour and grain, cream leather trim and strap, stitching placement, small dark sole teeth, heel hardware, proportions and silhouette. No reconstruction or invented product portions. Only very mild dust and lighting cleanup if it does not change factual details. Keep product colours accurate.
Avoid: No extra shoes, props, platform, reflections, text, graphics, watermark or dramatic lighting. Do not regenerate or simplify printed text. Do not change any product design detail.
```



---

## SKU 7388 — GPT Image retouch v1

- Status: **REJECTED for factual product-primary use because of product-detail drift.**
- Created: 2026-09-05.
- Tool: built-in GPT Image, using the original as edit target.
- Original: `../../originals/7388/01.jpg` (2083 × 2083).
- Candidate: `retouched-primary-v1.png` (1254 × 1254).
- Intended consumer: ProductStage, after main-agent approval.
- No source images, application code, or published assets were overwritten.

## Inspection

The original was viewed before editing, and the generated result was compared visually with it. The complete shoe is recentered on a warm pearl backdrop. Heel-left/toe-right orientation, overall black-and-raffia colour scheme, croc-pattern toe, side panel arrangement and overall silhouette remain recognizable. No extra product, prop, graphic, or external caption was added.

The output nevertheless appears to redraw fine product detail. The tan rubber heel edge shows a small repeating serration pattern not visible in the original, the woven-sole texture is sharpened/reconstructed, and the black leather grain and small gold heel hardware are not confidently identical. Those details should not be invented for a factual product primary. **Reject this candidate for production pending independent main-agent review.**

The returned 1254 square dimensions and margins below the requested 12% are normalizable presentation issues, not reasons for rejection on their own. This rejection is based on factual-detail fidelity.

Use the complete original photograph with deterministic containment/padding as the safe fallback. Do not reconstruct missing product portions: the entire shoe is already present in the source.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: factual ecommerce primary product photograph, SKU 7388 Emma black espadrille.
Input images: Image 1 is the exact edit target, not a style reference.
Primary request: Reframe the existing shoe photograph by changing only background and placement. Keep the exact photographed shoe without redrawing it. Place it centered both horizontally and vertically on a uniform warm pearl #eeeae2 square canvas, target 1024 x 1024. The current shoe sits too low with excessive empty space above. Keep the entire silhouette and sole, with at least 12 percent unobstructed background margin on each side.
Product invariants: Preserve the same one black espadrille, exact heel-left/toe-right side view, camera angle, perspective, proportions, black colour, smooth heel panel, croc-embossed toe and vamp pattern, side elastic, panel seams and every stitch. Preserve the exact small gold/brass FERI heel hardware in its original position and appearance; do not add lettering where none is visible. Preserve the exact woven raffia sole texture, chevron weave, edge stitch layout, tan rubber outsole and small heel rise. Do not invent any product portion.
Allowed cleanup: Background replacement and repositioning only; extremely mild dust or lighting cleanup that does not change colour or product details.
Avoid: No extra shoe, props, pedestal, reflection, added text, graphic overlays, new shadows across product, watermark, reconstruction, restyling, altered grain or altered hardware. Keep factual product identity unchanged.
```



---

## SKU 7638: Flash Sneakers White 4F retouch candidate v1

## Output

- Source: `product-images/originals/7638/01.jpg` (2083 x 2083).
- Candidate: `product-images/working/7638/retouched-primary-v1.png`.
- Method: built-in GPT Image editing after visual inspection of the local source.
- Actual dimensions: 1254 x 1254 PNG; the prompt requested 1024 x 1024. Normalize during deterministic publishing export if needed.
- Status: visually accepted candidate, subject to main-agent final acceptance. Source untouched.

## Inspection

Source and generated image were visually compared. Full sneaker remains complete and centered with over 12 percent empty margins at all four sides. Same left-heel/right-toe side view, sole/tread silhouette, white panels, metallic heel and eyestay, white lacing and gold/purple eyelets are visible. Brown repeated 4F motifs and their alignment, turquoise heel trim and fuchsia toe trim appear preserved. The large black serif sole lettering is still FERI, with all four letters intact; no changed or additional lettering was observed. Partial heel lettering stays partial. Only a warm-pearl backdrop, centered framing and faint contact shadow were added.

This visual inspection is not a pixel-identity assertion. Keep the original in the product gallery as the detailed source of truth. No material product alteration was observed at review size.

## Exact prompt

```text
Use case: precise-object-edit
Asset type: faithful ecommerce product photograph, SKU 7638 Flash Sneakers White 4F.
Input images: Image 1 is the EDIT TARGET and the only source of product truth.
Primary request: Change ONLY the plain background and framing of this original photograph. Reposition and uniformly scale the existing complete photographed sneaker into the center of a 1024 x 1024 square with at least 12% empty margin around every side. Replace the background with warm pearl #eeeae2 and a faint, realistic contact shadow. The shoe should remain a photographic cutout of the same exact original, not a newly generated interpretation.
Product invariants: Preserve the exact shoe silhouette and proportions, left heel/right toe side-view orientation, black tread geometry, white sole, white toe and heel panels, exact repeated brown 4F geometric pattern positions, turquoise heel piping and fuchsia toe piping, all stitches, metallic gold heel and eyestay panels, white laces and each eyelet including the upper purple eyelet, and all original lettering.
Text invariant: Preserve the original large black serif sole lettering "FERI" exactly as photographed, F-E-R-I, with no changes to typography, scale, baseline or placement relative to the shoe. Preserve any partial original heel lettering rather than completing it.
Change only framing/background. Keep original material, texture, lighting detail, colors, and product edges unchanged except uniform resampling. No reconstruction or invention, no extra product, no new pattern, no replaced logos, no added lettering, no labels, no props, no stylization, no cropping or missing tread.
```



---

## SKU 7726: red Swan heel retouch candidate v1

## Output

- Source: `product-images/originals/7726/01.jpg` (3125 x 3125).
- Candidate: `product-images/working/7726/retouched-primary-v1.png`.
- Method: built-in GPT Image editing, with the source file supplied as the edit target after visual inspection.
- Actual generated dimensions: 1254 x 1254 PNG. The prompt requested 1024 x 1024; export resizing remains a deterministic publishing step.
- Status: visually accepted as a candidate; the main agent retains final acceptance for storefront use. The original is unchanged and must remain available in the gallery.

## Inspection

The source and generated result were visually compared. The full pointed toe, heel tip and sole remain visible with more than 12 percent empty margin on every side. The new warm-pearl background and central placement solve the large top-heavy white space in the source. The same side view, tall sculpted heel, black heel cap, patent red finish, gold sole trim, small round gold side emblem, tan lining, seams, and faceted front jewel appear preserved. No extra shoes, props, added type, or visible invented hardware were found.

The fine inscription on the front jewel is too small for a reliable letter-for-letter verification from these renderings. This is not a claim of pixel identity or authentication; the untouched source remains the authority for fine detail. No material product alteration was observed at review size.

## Exact prompt

```text
Use case: precise-object-edit
Asset type: faithful ecommerce product photograph, SKU 7726 red Swan stiletto heel.
Input images: Image 1 is the EDIT TARGET and the sole source of product truth.
Primary request: Change ONLY the framing and plain background of the supplied photograph. Move and uniformly scale the existing photographed shoe into the center of a 1024 x 1024 square, with at least 12% clear empty margin around every outer edge of the complete shoe. Use a flat warm pearl backdrop, color #eeeae2. A very soft natural contact shadow is acceptable.
Subject invariants: Preserve the exact existing product pixels and product identity, viewing angle, shoe silhouette and proportions, patent red tone and reflective texture, sculpted tall heel, black heel tip, pointed toe, gold sole trim, small gold side logo, gemstone front hardware and its existing tiny inscription, tan lining, stitching and material. Do not redraw any product feature. Keep all existing details and edge geometry unchanged except uniform resampling from repositioning. If tiny text cannot be read, preserve it as photographed; do not rewrite or invent it.
Permitted finish: mild background cleanup and very subtle overall light balance only; no changes to product color or highlights.
Avoid: reconstruction, additional shoes, new logos, altered inscriptions, invented gemstones, changed heel shape, cropping, missing sole or tip, props, added type, watermark, stylization or beautification that changes what is sold.
```



---

## SKU 7274 — GPT Image retouch v1

- Status: **VISUAL PASS — candidate accepted for main-agent review and normalization.**
- Created: 2026-09-05.
- Tool: built-in GPT Image, using the original as edit target.
- Original: `../../originals/7274/01.jpg` (2083 × 2083).
- Candidate: `retouched-primary-v1.png` (1254 × 1254; normalize to 1024 square as needed).
- Intended consumer: ProductStage, following main-agent acceptance.
- Source photographs and application code are untouched.

## Inspection

Inspected the source before editing and compared it visually with the generated result. The full boot is centered on a warm pearl background with visibly sufficient margin around the pull loop, heel and toe. No crop, extra object, external text, overlay or invented missing portion was introduced.

The main identity checks pass visually: heel-left/toe-right orientation; black leather and its natural wrinkles; side panel/seam arrangement; long black elastic gusset; the repeated FERI marks in their original diagonal arrangement; three circular emblems; pull loop and small hardware; heel-block shape; toe silhouette; and black sole edge. The letter patterns remain legible and no obvious branding substitution or added tread is apparent. Contrast/leather highlights are mildly different, consistent with the requested lighting cleanup.

This is a visual production review, **not a claim of pixel-for-pixel preservation**. All originals remain authoritative for precise product detail, and final integration should retain the source gallery. The generated 1254 square dimensions are a normalizable presentation issue, not a rejection criterion.

## Exact prompt

```text
Use case: precise-object-edit.
Asset type: factual ecommerce primary product photograph, SKU 7274 Chelsea black boot.
Input images: Image 1 is the exact edit target, not merely a reference for drawing another boot.
Primary request: Change only the background and placement of the exact photographed boot. Use a uniform warm pearl #eeeae2 square background, target 1024 x 1024. Center the full existing boot horizontally and vertically with at least 12 percent empty margin all around, including above the pull loop and below the heel. The current source has excess blank space above. Keep the original boot pixels and details instead of regenerating them.
Composition: Same single black boot in the exact same side view, heel left and toe right, same perspective, orientation, proportions and scale relationship between every part.
Critical invariants: Keep smooth black leather, subtle original wrinkles, panel seams and stitching, elastic gusset shape and rib texture, three circular emblems on gusset and every repeated FERI wordmark exactly as photographed, including positions, rotation, spacing, lettering and any naturally clipped letters. Keep FERI spelled F-E-R-I; do not reinterpret or add text. Preserve the pull loop, its small hardware, boot opening, ankle curve, toe shape, heel block height and width, sole edge and visible sole tread exactly. Product silhouette and colour must remain unchanged.
Allowed cleanup: Uniform background replacement and repositioning only. A very mild lighting/dust correction is acceptable only if it preserves the actual black colour, leather detail and highlights.
Avoid: No reconstructed or invented parts, new seams, added hardware, altered branding, added embossing, polished plastic leather, redesigned tread, extra boot, props, platform, reflection, overlay, watermark, or external text. This is a factual product image, not a product redesign.
```

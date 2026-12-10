# Image Studio (imgshrink.netlify.app)

Image Studio is a free, browser-only image workbench for people who need a photo in an exact shape, size or format: exam and visa applicants fighting KB limits, sellers preparing product shots, office staff printing ID photos and anyone converting an iPhone HEIC file. All 33 tools are built and run on the visitor's device with no upload. This README is the build prompt: an AI agent given only this file must be able to take the site from its current state to a finished, multilingual, best-in-class product.

## 1. Project at a glance

| Item | Value |
|---|---|
| Folder | `.` (repo root) |
| Live URL | https://imgshrink.netlify.app |
| Category | A. Image |
| Sister projects | Photo Magic (`picfixer`, picfixer.netlify.app), Collage, GIF & Mockup Desk (`gifdesk`, gifdesk.netlify.app), Image Tools (`pixelkit`, toolvanta-pixelkit.netlify.app) |
| Local dev | http://localhost:4001 (`npm run dev`, which runs `next dev -p 4001`) |
| Tools ready | 33 of 33 (`ready: true` on every tool in `site.config.ts`) |
| Layout archetype | `studio` |
| Audience 1: form applicants | Students and job seekers in Pakistan and India filling exam, university, PPSC/FPSC style and job portals that demand a 20 to 50 KB JPG at a fixed pixel size, plus a signature under 20 KB. Often on a phone, often on the last day before the deadline |
| Audience 2: visa and passport applicants | People making a 35 x 45 mm or 2 x 2 in photo at home for Pakistan (NADRA), India, US, UK, Schengen, Gulf and other applications, then printing a 4 x 6 sheet at a local photo shop |
| Audience 3: sellers and social media users | Small shop owners on Daraz, Instagram and Facebook Marketplace who need square, padded, watermarked product photos and one photo resized for every platform |
| Audience 4: office and home users | People converting iPhone HEIC to JPG, WebP downloads to PNG, renaming camera folders by date, finding duplicates and printing grayscale handouts on a laser printer |
| One-line promise | Get any image to the exact format, size and file weight you need, in your browser, without uploading it |

## 2. Prompt for the AI agent

You are building Image Studio at imgshrink.netlify.app, a free image workbench that runs entirely in the browser. It already has 33 working tools in `.` (repo root): format converters (JPG, PNG, WebP, AVIF, HEIC, BMP, ICO, TIFF), compressors, an exact-KB solver, resize, crop, rotate, social and passport tools, print layouts and a set of canvas edits. Your job is to make every one of them the best tool of its kind, translate the site into 10 more languages, and give it search-ready pages and a distinct darkroom identity.

The people using it are trying to finish a task, not explore software. A student in Lahore has a 3.4 MB phone photo and a portal that rejects anything over 50 KB. A visa applicant in Karachi needs a 35 x 45 mm photo with a white background and a 4 x 6 print sheet. A seller needs 40 product photos made square on white with a corner logo. A teacher wants a worksheet scan printed in grayscale without wasting toner. Each of them should get a correct result with one click on the defaults, then be able to fine-tune.

The standard to beat is the ad-heavy online converter that uploads your file to a server, makes you wait in a queue, caps the batch at a handful of files and hides the download behind pop-ups. Image Studio must be faster, private, honest about limits (say clearly when 20 KB is impossible at 600 x 600 px), and better designed than those sites.

Hard constraints:

- Browser only. No server, no uploads, no database, no paid API. Heavy work (decoding, resampling, hashing, filters) runs in Web Workers loaded on demand.
- Next.js static export (`output: "export"`, `trailingSlash: true`). Content pages are server components rendered at build time; tool UIs are client islands.
- English at the root plus `es`, `pt`, `fr`, `de`, `ru`, `ar`, `ur`, `hi`, `id` and `zh`, with native-quality text, RTL for Arabic and Urdu, and the per-script fonts in section 6.
- The identity in section 5: Bricolage Grotesque and Onest only, the amber and teal darkroom palette, the `studio` layout and the film-frame corner marks.
- Technical SEO from section 7 and the on-page copy from section 8.
- The quality bar in section 9: no AI-sounding copy, no dashes, typed pure functions with tests, the 150 KB JS budget per route.

Order of work:

1. Fix the known gaps in section 3 (settings memory, background fill bugs, Worker claims, storage keys) so the copy matches the code.
2. Apply the identity and the home page structure from sections 4 and 5.
3. Ship the P1 upgrades for the form, passport and conversion tools, which carry the most search demand.
4. Finish the 10 locales in the rollout order of section 6.
5. Complete the SEO work, the two blog posts and the definition of done in section 10.

Read `docs/PROJECT_RULES.md` for owner details, sponsors, consent and legal pages. Do not copy those rules into this app; use the shared packages.

## 3. Tools and features

Every tool in `site.config.ts` is finished. The table gives the route and the upgrade priority (P1 first, highest demand and lowest effort).

| # | Tool | Route | Status | Priority |
|---|---|---|---|---|
| 1 | Image Converter | `/` | Finished | P1 |
| 2 | Image Compressor | `/image-compressor/` | Finished | P1 |
| 3 | Compress to Target Size | `/compress-to-target-size/` | Finished | P1 |
| 4 | Bulk Renamer | `/bulk-renamer/` | Finished | P3 |
| 5 | Duplicate Image Finder | `/duplicate-image-finder/` | Finished | P3 |
| 6 | Watermark Studio | `/watermark-studio/` | Finished | P2 |
| 7 | Add Text to Image | `/add-text-to-image/` | Finished | P2 |
| 8 | Filters & Adjustments | `/filters-and-adjustments/` | Finished | P3 |
| 9 | Borders & Rounded Corners | `/borders-and-rounded-corners/` | Finished | P3 |
| 10 | Grain & Vignette | `/grain-and-vignette/` | Finished | P3 |
| 11 | Image Resizer | `/image-resizer/` | Finished | P1 |
| 12 | Image Cropper | `/image-cropper/` | Finished | P1 |
| 13 | Rotate, Flip & Straighten | `/rotate-flip-and-straighten/` | Finished | P2 |
| 14 | Social Media Resizer | `/social-media-resizer/` | Finished | P2 |
| 15 | Passport & ID Photo Maker | `/passport-and-id-photo-maker/` | Finished | P1 |
| 16 | Photo Print Layout | `/photo-print-layout/` | Finished | P2 |
| 17 | HEIC to JPG Converter | `/heic-to-jpg/` | Finished | P1 |
| 18 | Exam & Form Photo KB Resizer | `/photo-kb-size-for-forms/` | Finished | P1 |
| 19 | Signature Resizer | `/signature-resizer/` | Finished | P1 |
| 20 | Photo & Signature Combiner | `/photo-and-signature-combiner/` | Finished | P1 |
| 21 | WebP to PNG & JPG Converter | `/webp-to-png-jpg/` | Finished | P1 |
| 22 | Add Background to PNG | `/add-background-to-png/` | Finished | P2 |
| 23 | Make Image Square | `/make-image-square/` | Finished | P2 |
| 24 | Transparent PNG Trimmer | `/trim-transparent-png/` | Finished | P2 |
| 25 | Batch Image Resizer | `/batch-image-resizer/` | Finished | P2 |
| 26 | Make Color Transparent | `/make-color-transparent/` | Finished | P2 |
| 27 | Visa & Passport Photo Checker | `/visa-photo-checker/` | Finished | P2 |
| 28 | AVIF Converter | `/avif-converter/` | Finished | P2 |
| 29 | Image Sharpener & Denoiser | `/sharpen-and-denoise/` | Finished | P3 |
| 30 | Grayscale for Printing | `/grayscale-for-printing/` | Finished | P3 |
| 31 | Extend Image Canvas | `/extend-image-canvas/` | Finished | P3 |
| 32 | BMP & ICO Icon Converter | `/bmp-ico-converter/` | Finished | P3 |
| 33 | Photo Composition Grid Overlay | `/photo-grid-overlay/` | Finished | P3 |

### Known gaps to fix first (checked against the code, December 2026)

1. **Settings memory is patchy.** `site.config.ts` lists `imgshrink:compressor:settings`, `imgshrink:target-size:settings` and `imgshrink:renamer:settings`, but those tools do not save settings. Only the Image Converter (`imgshrink:converter:settings`), the resizecrop tools (`rc.resize.v1`, `rc.crop.v1`, `rc.rotate.v1`, `rc.social.v1`, `rc.print.v1`, `rc.id.v1`) and the locale banner (`imgshrink:locale`) do. The config says `rc.idphoto.v1`; the code uses `rc.id.v1`. Make the code and the cookie policy agree, and migrate the `rc.*` keys to `imgshrink:` prefixed keys (read the old key once, write the new one) as the storage rule requires.
2. **Background fill bugs.** The AVIF Converter and the WebP to PNG & JPG Converter show a background colour picker, but their render functions never paint it, so a transparent image saved as JPG can come out with a black background. Fill the canvas with the chosen colour before `drawImage` when the output is JPG or BMP, and add a test.
3. **Worker claims.** The Batch Image Resizer copy says "Worker queue" and the Sharpener copy says "Worker thread", but both run on the main thread (`CanvasToolFrame` and the batch tool process files in sequence). Only the Duplicate Image Finder (`dhash.worker.ts`) and the resizecrop resampler (`resample.worker.ts`) use Workers. Move pixel work into a shared `pixelOps.worker.ts`, or change the copy.
4. **Copy that overpromises.** Add Text to Image says "multiple layers" and "drag positioning", but it has one multi-line text block placed with alignment and vertical presets. Watermark Studio says "saved templates" but saves nothing. Build the features (they are in the upgrades below) or change the copy until they ship.
5. **`CanvasToolFrame` basics.** The shared frame for 18 canvas tools has no paste (Ctrl+V), no Cancel for long batches, no settings memory and no "Reset to defaults". Add them once in the frame so every tool that uses it gets them.
6. **404 page.** `app/not-found.tsx` has no tool search. Add one (section 7).
7. **Bundle budget.** Earlier builds measured 185 to 210 KB gzip on some routes. Re-measure with `scripts/check-bundle.mjs` and load ZIP, HEIC (`heic-to`), TIFF and ICO code only when needed.

### 1. Image Converter (`/`)

Existing features:

- Batch conversion to JPG, PNG, WebP, AVIF (only when the browser can encode it), 24-bit BMP and multi-size ICO (16 to 256 px).
- Input: PNG, JPG, WebP, HEIC/HEIF (offline WASM decoder loaded only when a HEIC file is dropped), AVIF, BMP, ICO, SVG and TIFF.
- One "convert all to" format plus a per-file format override in the queue.
- Move up and move down buttons to reorder the queue.
- Encoding quality slider and a flat fill colour for JPG and BMP output.
- Option to keep EXIF camera metadata and the ICC colour profile when converting JPG to JPG, with orientation reset.
- Per-file download and "Download all" as a ZIP. Settings saved under `imgshrink:converter:settings`.

Upgrades:

- Drag to reorder (keep the buttons for keyboard users) and a thumbnail strip with format badges.
- Show before and after size per file, plus a running total, so the converter shows the saving the compressor would give.
- A "smart format" choice that picks PNG for images with transparency or flat colour and WebP or JPG for photos, explained in one line per file.
- Keep EXIF and ICC for JPG to WebP and JPG to AVIF where the encoder allows, with a GPS strip toggle.
- Folder drop (`webkitGetAsEntry`) that keeps sub-folder names inside the ZIP.
- A clear warning before converting more than 200 files or over 500 MB on a phone.

### 2. Image Compressor (`/image-compressor/`)

Existing features:

- Batch compression of PNG, JPG, WebP, HEIC, AVIF, BMP and TIFF input.
- Strength presets: Light touch (90%), Auto balanced (78%), Compact web (62%), and Custom quality.
- Output as JPG, PNG, WebP or AVIF (AVIF only when the browser supports encoding).
- Max width or height clamp (0 keeps the original size).
- Toggle to strip EXIF, GPS and other metadata.
- Total saved in bytes and percent, and a suggestion to try WebP when JPG saves less than 35%.
- A zoomable before and after comparison slider. Per-file and ZIP download.

Upgrades:

- Save settings in `imgshrink:compressor:settings` (already promised in the config).
- "Keep the same format" as the default output, with the WebP/AVIF suggestion only when it saves more than 30% on that file.
- An auto-quality mode that searches for the lowest quality whose visual difference (SSIM or butteraugli-style score computed in a Worker) stays under a threshold.
- PNG optimisation that actually shrinks PNGs: palette reduction (256 colours, with dithering on or off) for screenshots and logos.
- Per-file rows sorted by saving, with files that grew marked and the original kept automatically.
- A side-by-side 100% crop view of the face or text area, not just the full-frame slider.

### 3. Compress to Target Size (`/compress-to-target-size/`)

Existing features:

- Target maximum KB with quick presets for common limits (20, 50, 100, 200 KB and 1 MB).
- Optional minimum KB floor for portals that reject tiny files, with a validation error when the minimum is above the maximum.
- JPG or WebP output.
- Binary search for the highest quality that fits inside the target bytes.
- Signature mode that whitens scanned paper and sharpens ink before fitting the KB limit.
- A clear message when the pixel size is too large to reach the target, so the user knows to resize first.

Upgrades:

- Save settings in `imgshrink:target-size:settings`.
- When the target is impossible, offer a one-click "reduce pixels to fit" that shrinks the longest side in steps until it fits, and show the final pixel size.
- Show the result as "48.7 KB of 50 KB" with a bar, and the quality used.
- Batch mode: one target for many files, with a per-file pass or fail list.
- Use KB as 1,000 bytes or 1,024 bytes with a toggle, because portals differ, and say which one the result uses.

### 4. Bulk Renamer (`/bulk-renamer/`)

Existing features:

- Name pattern with tokens `{name}`, `{n}`, `{date}`, `{year}` and `{month}`.
- Start number and zero-pad width for the counter.
- Sort by upload order, file name A to Z or Z to A, EXIF date taken (oldest or newest first) or largest file first.
- Find and replace, with an option to treat "find" as a regular expression.
- Letter case: keep, lowercase, UPPERCASE or Title Case. Option to replace spaces with hyphens.
- Reads JPEG EXIF date taken offline. Live preview of original and new names with collision detection. Downloads one ZIP; the originals are untouched.

Upgrades:

- Save the pattern and options in `imgshrink:renamer:settings`, plus up to 5 named presets.
- More tokens: `{time}`, `{day}`, `{camera}`, `{w}x{h}` and `{ext}`.
- Read capture dates from HEIC and PNG metadata as well as JPEG, with file modified date as the stated fallback.
- Export a CSV of old name to new name for record keeping.
- Undo the last change to the pattern with Ctrl+Z.

### 5. Duplicate Image Finder (`/duplicate-image-finder/`)

Existing features:

- Drop a folder or many files and scan with a 64-bit dHash in a Web Worker (`dhash.worker.ts`).
- Similarity sensitivity in Hamming bits: 0 for identical copies, about 4 for re-compressed copies, 8 to 12 for burst shots.
- Results grouped by similarity, with "keep largest" (by pixels, then bytes) or "keep newest" auto-select and manual toggles.
- Download only the kept files as `unique-keepers.zip`.

Upgrades:

- A sharpness score (variance of the Laplacian) so "keep sharpest" works for burst shots.
- Side-by-side compare of two files in a group, with pixel size, KB and date.
- A progress bar with files per second and a Cancel button for folders of 1,000 or more photos.
- Export a CSV report of groups.
- Keep folder paths inside the ZIP.

### 6. Watermark Studio (`/watermark-studio/`)

Existing features:

- Text watermark with colour, size and opacity, and an optional contrast badge behind the text.
- Optional PNG or SVG logo overlay with a logo width control.
- Placement: four corners, centred stamp or tiled diagonal repeat, with tile angle and spacing.
- Text direction: auto, left to right, or right to left for Urdu and Arabic.
- Batch apply through the shared canvas frame, with `-watermarked` file names and ZIP download.

Upgrades:

- Saved templates (name, text, logo, placement), stored in `imgshrink:watermark:templates` with the logo as a data URL and a size cap.
- Margin control in percent of the shorter side, so a template looks the same on portrait and landscape photos.
- Drag to place on the preview, with snapping to the corners.
- Text and logo together in one stamp, side by side or stacked.
- Scale the watermark to each image in a batch instead of a fixed pixel size.

### 7. Add Text to Image (`/add-text-to-image/`)

Existing features:

- One multi-line text block with font size, text colour and a dark outline stroke.
- Font styles: Clean UI Sans, Display Grotesk, Editorial Serif and Monospace Stamp.
- Horizontal alignment (left, centre, right) and vertical placement (top, centre, lower third, bottom).
- Optional rounded backdrop plate with its own colour.
- Script direction: auto, left to right, or right to left for Urdu and Arabic.

Upgrades:

- Multiple text layers with a layer list, so the copy's "multiple layers" promise becomes true.
- Drag to position, arrow keys to nudge by 1 px (10 px with Shift), and a visible safe margin.
- Drop shadow with blur and offset, and letter spacing.
- Urdu Nastaliq and Devanagari font choices loaded only when picked.
- Saved text styles in `localStorage`.

### 8. Filters & Adjustments (`/filters-and-adjustments/`)

Existing features:

- Brightness, contrast, saturation, warmth (-80 to 80, saturation -100 to 100), sharpen (0 to 80) and soft blur (0 to 10 px).
- Quick looks: Original, Warm Sun, Cool Studio, Crisp Mono, Film Fade and Vivid Pop.
- Before and after compare slider, batch apply and ZIP download.

Upgrades:

- Exposure and highlights/shadows controls, which matter more for dim phone photos than brightness.
- Auto levels (stretch to the 0.5% and 99.5% histogram points) as a one-click fix.
- A small live histogram.
- Save a custom look and apply it to the next batch.
- Run the adjustments in a Worker for images over 12 megapixels.

### 9. Borders & Rounded Corners (`/borders-and-rounded-corners/`)

Existing features:

- Frame border width and colour.
- Corner radius up to 100%, which turns square photos into circles and wide ones into pills.
- Soft drop shadow.
- Transparent outer area for PNG and WebP output.
- Optional Polaroid-style bottom caption.

Upgrades:

- Gradient and blurred-photo borders, as the H1 and description promise.
- Separate radius per corner.
- Inner border (mat) plus outer border for a gallery frame look.
- Border sizes in percent of the image so a batch of mixed sizes looks consistent.

### 10. Grain & Vignette (`/grain-and-vignette/`)

Existing features:

- Film grain amount (0 to 90%) and texture size (1 to 4 px).
- Vignette darkening (0 to 95%) with a circular lens shape or a wide edge frame fade.
- Before and after compare, batch and ZIP.

Upgrades:

- Named film presets (for example a fine grain look and a heavy grain look) built from the existing controls.
- Colour grain versus monochrome grain.
- Vignette centre point and roundness.
- Seeded noise so a batch gets the same grain pattern settings but not identical noise.

### 11. Image Resizer (`/image-resizer/`)

Existing features:

- Modes: exact size, fit in box, longest side and percent.
- Units: pixels, centimetres, millimetres and inches, with DPI written into the file.
- Lock aspect ratio; when off, fit by contain (pad), cover (crop) or stretch, with a colour, blurred or transparent background.
- Resampling: Lanczos (best), bilinear (fast) and nearest neighbour (pixel art), in `resample.worker.ts`.
- Optional sharpen after resize (unsharp mask) and swap for portrait photos in mixed batches.
- Size presets, including A4 and passport 35 x 45 mm, and user presets saved in `rc.resize.v1`.
- Built-in explainers: print size cheat-sheet at 300 DPI, aspect ratio maths and resampling compared.

Upgrades:

- Show the output KB estimate before export and a link to Compress to Target Size when it is over a limit the user typed.
- "Never enlarge" toggle (the batch tool has it, this one should too).
- Per-file override of the fit mode in a batch.
- Paste from the clipboard and copy the result back to the clipboard.

### 12. Image Cropper (`/image-cropper/`)

Existing features:

- Aspect ratio presets by platform (Instagram post, stories and reels, YouTube thumbnail, link posts, paper A4 and A3, phone and camera ratios) and a custom ratio such as 5:4 or 2.35:1.
- Exact crop box in pixels, with optional resize to width or height.
- Shapes: rectangle, rounded (with corner radius) and circle or ellipse, with fill colour.
- Rule-of-thirds grid and a smart crop suggestion (`smartcrop.ts`) or centre crop for images not adjusted by hand.
- Trim borders: removes transparent or same-colour edges with a tolerance.
- Batch crop at full resolution, settings in `rc.crop.v1`.

Upgrades:

- Golden ratio and diagonal grids from the Grid Overlay tool.
- Passport and ID ratios as presets that link into the Passport Maker.
- Keyboard crop: arrows move, Shift plus arrows resize, with an `aria-live` readout of the box.
- A face-centred suggestion using the browser `FaceDetector` where available, falling back to smart crop.

### 13. Rotate, Flip & Straighten (`/rotate-flip-and-straighten/`)

Existing features:

- Quarter turns, 180 degrees and horizontal or vertical mirror, in batch.
- Lossless JPEG rotate by changing the EXIF orientation tag only, with a note that a few old apps ignore the tag; non-JPEG files are rotated by pixels.
- Free angle straightening with a typed angle (370 becomes 10) and a grid.
- Corners after straightening: auto-crop to the largest rectangle or expand the canvas, with transparent corners for PNG and WebP.
- Settings in `rc.rotate.v1`, and explainers on EXIF orientation and lossless versus pixel rotation.

Upgrades:

- Auto-detect sideways photos from EXIF in bulk and fix them with one button, listing which files changed.
- A horizon tool: draw a line along the horizon and the angle is set from it.
- Perspective correction for documents (four-corner drag) as an advanced option.

### 14. Social Media Resizer (`/social-media-resizer/`)

Existing features:

- One photo to many sizes at once for Instagram (post 4:5, square, story and reel, profile), Facebook (post, cover, event), X (post, header), LinkedIn (post, banner), YouTube (thumbnail, channel banner), TikTok and WhatsApp status, Pinterest (pin 2:3) and Threads.
- Cover (crop with a focal point per size) or contain (whole photo with solid colour or blurred photo fill).
- Custom sizes, JPG, PNG or WebP with quality, and an option to keep files under platform upload limits.
- Safe-zone and profile circle guides, a warning when a size is enlarged, and ZIP export. Settings in `rc.social.v1`.

Upgrades:

- Show the date each size was last checked and a source link per platform in `socialSizes.ts`, and review it every 6 months.
- Text-safe overlays for story UI (top and bottom bars).
- Named sets such as "Shop launch" (Instagram square, story, Facebook post, WhatsApp status).
- VK for `ru` and WeChat and Weibo for `zh`, only from verified official sources.

### 15. Passport & ID Photo Maker (`/passport-and-id-photo-maker/`)

Existing features:

- Country and document presets: United States passport and visa (2 x 2 in), United Kingdom, Schengen/EU, Pakistan passport and NADRA (35 x 45 mm), India passport (2 x 2 in) and visa (35 x 45 mm), Canada (50 x 70 mm), Australia, China (33 x 48 mm), Japan, Saudi Arabia (40 x 60 mm), UAE (43 x 55 mm) and a custom size in mm.
- Head size and eye line guides, a photo frame you drag, nudge with arrow keys, zoom with plus and minus and rotate with square brackets.
- Background replacement for plain walls with tolerance and edge softness, plus brightness and contrast.
- An automatic checklist (background uniform, even lighting, eyes level, face centred, head size, resolution) with a clear note on what the checks do not do.
- Digital JPG or PNG at 300 or 600 DPI, and a print sheet with paper size, direction, copies, margin, gap and cut guides (lines or corner marks). Settings in `rc.id.v1`.

Upgrades:

- KB-capped digital export ("under 240 KB" for US, portal limits for Pakistan and India) using the target-size solver.
- A source link and "last checked" date for every country spec in `idPhotoSpecs.ts`.
- Check that the head size and eye line in the final crop fall inside the spec and show the measured mm.
- Shoulders and clothing contrast warning when the background replacement eats into a white shirt.
- More presets on request, each with an official source.

### 16. Photo Print Layout (`/photo-print-layout/`)

Existing features:

- Paper sizes A4, Letter, 4 x 6 and custom mm, portrait or landscape.
- Mixed print sizes on one sheet (passport 35 x 45 mm, wallet 2.5 x 3.5 in, standard print sizes, custom), with copies per photo and automatic packing across pages.
- Crop adjust per photo, gap and margin, cut guides as lines or corner marks (corner marks need a gap of at least 2 mm).
- Optional caption with the file name and caption size.
- 300 DPI PDF export (`pdf.ts`) and printer settings advice for actual size. Settings in `rc.print.v1`.

Upgrades:

- A 1-inch and 25 mm calibration strip so the user can confirm the printer did not scale.
- PNG or JPG sheet export for photo shops that will not print a PDF.
- Save and reload a sheet layout.
- Show how many sheets the job uses before export.

### 17. HEIC to JPG Converter (`/heic-to-jpg/`)

Existing features:

- Drop iPhone and iPad HEIC or HEIF photos and convert them to JPG, PNG or WebP in batch.
- The `heic-to` WASM decoder loads only when the first HEIC file is dropped.
- Flat background (white or black) for transparency, default quality 92.
- ZIP download and per-file sizes through the shared frame.

Upgrades:

- Keep the EXIF date and orientation in the JPG output (the converter already has `exifCopy.ts`), with a GPS strip option.
- Decode in a Worker so a 40-photo batch does not freeze the tab, with a Cancel button.
- Handle multi-image HEIC (bursts and Live Photo stills) by taking the primary image and saying so.
- A one-line explainer for Windows users on why the file would not open.

### 18. Exam & Form Photo KB Resizer (`/photo-kb-size-for-forms/`)

Existing features:

- Portal presets: Govt and exam portrait 350 x 450 px (20 to 50 KB), standard form box 200 x 230 px (20 to 50 KB), university square 300 x 300 px (15 to 50 KB), 35 x 45 mm at 300 DPI (413 x 531 px, 20 to 100 KB), US visa 600 x 600 px (under 240 KB) and custom pixels and KB range.
- Framing: fill the frame with a centred crop, or keep the whole image inside a white frame.
- Resizes to the pixel size first, then compresses to the KB range, and outputs a portal-ready JPG.

Upgrades:

- A crop box the user can move before fitting, since centred crops cut foreheads.
- Presets named after real portals only when their published rules are verified and linked, with a "last checked" date.
- Show pixel size, KB and DPI of the result in a "portal check" card.
- Link straight into the Signature Resizer and Combiner with the same portal preset.

### 19. Signature Resizer (`/signature-resizer/`)

Existing features:

- Presets 140 x 60 px, 200 x 80 px and 300 x 120 px under 20 KB, 400 x 150 px under 30 KB, and custom pixels.
- Auto-trim blank paper margins.
- Whiten paper and sharpen ink with a paper cleanup threshold.
- Output as JPG on pure white (portal forms) or transparent PNG (for PDF and document overlay), with a max KB limit.

Upgrades:

- Rotate and deskew for phone photos taken at an angle.
- Ink colour options: keep, pure black or dark blue.
- A preview at 100% next to a sample form box so the user sees how it will look.
- Remove ruled lines from notebook paper with a line-detection option.

### 20. Photo & Signature Combiner (`/photo-and-signature-combiner/`)

Existing features:

- Two drop zones: portrait headshot and handwritten signature.
- Layout stacked vertically (photo above signature) or side by side.
- Whiten the paper background on the signature.
- Optional name and date footer stamp.
- Max file size in KB for the combined JPG.

Upgrades:

- Exact output size presets for portals that want one combined image, with sources.
- Independent crop for the photo and the signature.
- Show the split ratio (for example photo 75%, signature 25%) as a control.
- Remember the name for the footer in `localStorage` only if the user ticks "remember".

### 21. WebP to PNG & JPG Converter (`/webp-to-png-jpg/`)

Existing features:

- Batch convert WebP (and AVIF or HEIC) to PNG, which keeps transparency, or JPG.
- PNG is the default output; a colour picker is shown for the JPG background.

Upgrades:

- Fix the background fill bug (gap 2) so JPG output uses the chosen colour.
- Animated WebP: convert the first frame and link to gifdesk for animation.
- Show which files had transparency, so the user knows why PNG was picked.
- Copy a converted image to the clipboard for pasting into Word or WhatsApp Web.

### 22. Add Background to PNG (`/add-background-to-png/`)

Existing features:

- Backdrop type: solid colour, two-colour linear gradient with angle, or a custom backdrop image.
- Inner breathing margin around the cutout.
- Batch apply with `-bg` file names.

Upgrades:

- Marketplace presets: pure white #FFFFFF square at 1000, 1200 or 1600 px.
- A soft contact shadow under product cutouts.
- Fit the cutout to a set percentage of the canvas so a product batch lines up.

### 23. Make Image Square (`/make-image-square/`)

Existing features:

- Padding style: solid colour, blurred photo background or transparent PNG margins.
- Output size: match the longest side, 1080 x 1080 (Instagram), 1200 x 1200 (marketplace) or 1600 x 1600.
- Outer breathing margin and padding colour.

Upgrades:

- Auto colour: pick the padding colour from the image edges.
- Other ratios from the same engine (4:5 and 9:16) with a link to Extend Image Canvas.
- Batch preview grid so a seller checks 40 squares at a glance.

### 24. Transparent PNG Trimmer (`/trim-transparent-png/`)

Existing features:

- Trim transparent alpha borders, or white and near-white paper edges.
- Margin tolerance (2 to 60) and uniform outer padding (0 to 80 px).
- Batch with `-trimmed` file names and PNG output.

Upgrades:

- Show the trimmed box size and pixels removed per file.
- Ignore stray semi-transparent pixels under a set alpha.
- Pad to a fixed canvas size after trimming (useful for icon sets).

### 25. Batch Image Resizer (`/batch-image-resizer/`)

Existing features:

- Built for hundreds of photos or a folder, processed one at a time with a progress bar and a single ZIP (`resized-batch.zip`).
- Sizing rule: max longest side, exact box (crop to fill), exact box (pad to fit) or scale by percent.
- Never enlarge small photos and auto-swap width and height for portrait photos.
- JPG, PNG or WebP output with quality.

Upgrades:

- A real Worker pool (2 to 4 workers by `navigator.hardwareConcurrency`) with Cancel, as the copy promises.
- Stream files into the ZIP as they finish to keep memory flat.
- Run several outputs at once (for example 1600 px and 400 px thumbnails) in one pass.
- A summary of input and output totals.

### 26. Make Color Transparent (`/make-color-transparent/`)

Existing features:

- Click the preview to sample the colour to remove (eyedropper).
- Colour tolerance and edge feathering.
- PNG or WebP output with transparency.

Upgrades:

- Contiguous mode (flood fill from the click) versus global mode.
- Several sampled colours at once.
- A checkerboard and a dark background toggle to inspect the edges.
- Defringe to remove the white halo on dark backgrounds.

### 27. Visa & Passport Photo Checker (`/visa-photo-checker/`)

Existing features:

- Country and document standard picker (shared with the Passport Maker specs).
- Checks format compatibility, resolution and 300 DPI print readiness, and corner background brightness, each with pass or fail.
- Reads pixel size, aspect ratio and KB locally.

Upgrades:

- Add file size limits and aspect ratio checks per country with source links.
- Background uniformity across the whole edge band, not just corners.
- Face detection where the browser supports it, to check head height against the spec in mm.
- "Fix it" buttons that open the Passport Maker or KB Resizer with the same preset.

### 28. AVIF Converter (`/avif-converter/`)

Existing features:

- Decode AVIF to JPG, PNG or WebP, and accept JPG, PNG or WebP for AVIF output.
- Detects whether the browser can encode AVIF and says so on the page.
- Opaque background colour picker for JPG output (currently not applied, see gap 2).

Upgrades:

- Fix the fill bug.
- Show the size saving of AVIF against WebP and JPG for each file.
- A bundled AVIF encoder in a Worker for browsers without native encoding, loaded only on demand and counted against the budget.

### 29. Image Sharpener & Denoiser (`/sharpen-and-denoise/`)

Existing features:

- Edge sharpen strength (0 to 90) and radius (1 to 3 px) as an unsharp mask.
- Grain and ISO denoise (0 to 85) that smooths flat shadow noise before sharpening.
- Before and after compare slider.

Upgrades:

- Run it in a Worker as the copy says.
- A threshold so flat skin and sky are not sharpened.
- A 100% zoom loupe on the preview.
- A "document" preset for soft scans of printed text.

### 30. Grayscale for Printing (`/grayscale-for-printing/`)

Existing features:

- Ink-saver mode that brightens dark midtones and grey paper.
- Paper brightness (-40 to 60) and text and line contrast (-30 to 70).
- Before and after compare and `-print-bw` file names.

Upgrades:

- Pure black and white threshold mode for text-only pages.
- A4 PDF output at 300 DPI for direct printing.
- Batch multi-page worksheets into one PDF.

### 31. Extend Image Canvas (`/extend-image-canvas/`)

Existing features:

- Extra pixels on top, right, bottom and left.
- Fill with a solid colour, a soft blurred extension or a transparent canvas (PNG and WebP).

Upgrades:

- Target a ratio (16:9, 4:5, 1:1) or an exact canvas size with an anchor grid, as the description promises.
- Mirror-edge fill as another option.
- Sizes in percent as well as pixels.

### 32. BMP & ICO Icon Converter (`/bmp-ico-converter/`)

Existing features:

- Decode and extract ICO frames or BMP files to PNG.
- Build a multi-size Windows and favicon `.ico` (16, 32, 48, 64, 128 and 256 px) from PNG, SVG or JPG.
- Convert to 24-bit Windows BMP with a background fill for transparent pixels.
- Pure TypeScript binary codecs (`bmpIco.ts`) with tests.

Upgrades:

- Choose which ICO sizes to include, and preview each.
- Sharpen the 16 and 32 px frames, or let the user supply a separate small image.
- 32-bit BMP with alpha as an option.
- Link to pixelkit's favicon and PWA icon generator for full web manifests.

### 33. Photo Composition Grid Overlay (`/photo-grid-overlay/`)

Existing features:

- Guides: rule of thirds (3 x 3), golden ratio (phi grid), golden triangles, diagonal cross, square alignment grid (4 x 4) and centre crosshair.
- Line colour, opacity and thickness.
- Export the annotated image with `-grid` in the name.

Upgrades:

- Golden spiral with four orientations.
- Show two guides at once.
- "Crop to this" button that hands the image to the Cropper with the same grid on.

### Build order

1. Gaps 1, 2, 4 and 5 (copy matches code, settings memory, fill bug, frame basics).
2. P1 form and passport tools: Exam & Form Photo KB Resizer, Compress to Target Size, Signature Resizer, Photo & Signature Combiner, Passport & ID Photo Maker.
3. P1 converters and core: HEIC to JPG, WebP to PNG & JPG, Image Converter, Image Compressor, Image Resizer, Image Cropper.
4. P2: Worker pool for Batch Image Resizer and Sharpener (gap 3), Social Media Resizer sources, Photo Print Layout strip, Watermark templates, Add Text layers, seller tools (Square, Background, Trim, Make Color Transparent), Visa Checker, AVIF.
5. P3: Filters, Grain, Borders, Grayscale, Extend Canvas, BMP and ICO, Grid Overlay, Renamer and Duplicate Finder upgrades.

## 4. UI and UX

### Home page

The home page is a working tool first. Top to bottom:

1. **Darkroom hero drop zone** across the full width: "Drop any image" with the accepted formats and "Your files stay on this device". After a drop it reads the file locally and shows a contact-sheet card: thumbnail, format, pixel size, KB and EXIF date. Below it, four suggested next actions picked from the file: "Make it under 50 KB", "Convert to JPG" (shown for HEIC, WebP, AVIF), "Resize for Instagram", "Passport photo" (shown for portraits). Each opens that tool with the file already loaded (handed over in memory, not through the URL).
2. **Image Converter workspace** (the root tool), with its H1 and intro.
3. **Tool shelf in five named groups**, matching `navGroups`: Convert (5), Compress (3), Resize & Crop (8), Forms & ID (5), Edit & Effects (12). Each group is a labelled row of cards with a line icon, the tool name and its one-line job.
4. Sponsor list (5 slots, Tool Enhancer first).
5. "Latest from the blog" with the two posts.
6. Home FAQ and the footer with sister links.

### Tool page anatomy (`studio`)

- Breadcrumb, H1 and the 2 to 3 sentence intro, rendered at build time.
- Full-width drop zone with accepted formats, the size limit and the privacy line. Paste with Ctrl+V works anywhere on the page.
- Workspace: a settings panel on the inline-start side (320 px, collapsible into a drawer) and a large preview on the other side with zoom (fit, 100%, 200%), the compare slider where output is visual, and the film-frame corner marks.
- Result bar under the preview: before and after KB, pixel size, the settings used, per-file download and "Download all (ZIP)".
- Sponsor list in a sticky right rail at 1024 px and wider; below the workspace and above "How to use" on mobile.
- Below: How to use steps, the explainer (the resizecrop tools already have long explainers; keep that depth on every tool), FAQ, related tools and the blog link.

### States

- **Empty:** every tool has a "Try with a sample" button that loads a small bundled sample made for that tool (a 3 MB phone portrait for KB tools, a signature on lined paper, a transparent logo, a crooked horizon). Samples are AVIF/WebP under 200 KB each, loaded only on click.
- **Loading and progress:** per-file progress rows and an overall bar for batches, with Cancel. Heavy work (HEIC decode, resample, dHash, pixel filters) runs in Workers so the page stays responsive.
- **Errors in plain words:** "This file is HEIC. Your browser cannot show it directly; we will convert it first." "50 KB is not reachable at 600 x 600 px even at the lowest quality. Reduce to 400 x 400 px or raise the limit." "This file is 0 bytes and cannot be opened." Each error has a fix button where one exists. No stack traces.
- **Success:** the result card states what happened ("48.2 KB, 350 x 450 px, JPG quality 71") and offers the next action: download, "Make another size", or a related tool ("Now resize your signature").

### Mobile at 360 px

- Drop zone becomes a large "Choose photos" button with camera capture on phones (`accept="image/*"`).
- Settings collapse into a bottom sheet with the main action pinned at the bottom; the download button is never hidden behind the consent banner.
- Preview fills the width; the compare slider uses a 44 px handle.
- Tool menu groups become an accordion.

### Accessibility (WCAG 2.2 AA)

- Every control has a visible label; sliders show and accept typed values.
- The compare slider is a real `role="slider"` with arrow key steps and a value text ("Showing 40% after").
- Crop and passport frames move with arrow keys, zoom with plus and minus, rotate with square brackets (already in the Passport Maker; apply to the Cropper).
- `aria-live="polite"` for progress and results; focus moves to the result card when a job finishes.
- Visible focus ring in the teal accent, 2 px, with 2 px offset.
- Targets at least 44 x 44 px; `prefers-reduced-motion` turns off the fade.

### Memory, reset and undo

- Every tool remembers its settings in `localStorage` with an `imgshrink:` key and shows "Reset to defaults" and "Clear saved data" in the settings panel footer.
- Files are never stored.
- Undo and redo (Ctrl+Z, Ctrl+Shift+Z) for settings changes in the editing tools (crop box, text, watermark, filters), with a history of 30 steps.

### Sharable URLs

- Settings, never files, can be shared as query parameters on the form tools: `/photo-kb-size-for-forms/?w=350&h=450&max=50` and `/compress-to-target-size/?max=100`. A coaching centre can share one link with students that opens the right preset.

### Print styles

- Photo Print Layout and the Passport Maker print sheets at actual size with no headers or margins added by the site; a print stylesheet hides everything except the sheet.

### Performance budget

- Under 150 KB gzip JS per tool route, LCP under 2.5 s on 4G, CLS under 0.1, INP under 200 ms.
- ZIP, HEIC, TIFF, ICO and PDF code are dynamic imports; Workers start on the first file.

## 5. Visual identity

### Theme: "Darkroom amber"

The registry tone is "Darkroom amber with deep teal". The site should feel like a photo lab: warm safelight amber on a cream paper background, deep teal for links and the "after" side of every comparison, and film-frame details around the preview. Calm and precise, not playful.

### Fonts

| Role | Family | Weights | Use |
|---|---|---|---|
| Headings, tool names, logo lockup | **Bricolage Grotesque** | 700, 800 | H1 to H3, group labels, the hero line |
| Body, labels, numbers | **Onest** | 400, 600 | Paragraphs, controls, results. `font-variant-numeric: tabular-nums` for pixel and KB values |

Checked in `font-data.json`: Bricolage Grotesque has `latin`, `latin-ext` and `vietnamese` (no Cyrillic). Onest has `latin`, `latin-ext`, `cyrillic` and `cyrillic-ext`.

```ts
// apps/imgshrink/app/layout.tsx (already in place; keep it)
import { Bricolage_Grotesque, Onest } from "next/font/google";

const display = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
  variable: "--font-display",
  display: "swap",
  preload: true,
});
const body = Onest({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "600"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});
```

### Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--tk-brand` | `#FFB020` | `#FFB020` | Primary buttons, drop-zone highlight, active group. Fill only, never text on light backgrounds |
| `--tk-brand-ink` | `#1A1306` | `#1A1306` | Text and icons on amber |
| `--tk-accent-2` | `#1F6F78` | `#5FC2CC` | Links, secondary buttons, focus ring, "after" label |
| `--tk-bg` | `#FFFBF3` | `#15120D` | Page background |
| `--tk-surface` | `#FFFFFF` | `#1F1A13` | Cards, workspace, settings panel |
| `--tk-ink` | `#1E1B16` | `#F5EFE4` | Body text |
| `--tk-muted` | `#6B6257` | `#B5AA99` | Help text, captions |
| `--tk-border` | `#EADFCC` | `#3A3226` | Borders and dividers (decorative; controls use `--tk-muted` for their outline) |
| `--tk-success` | `#1E7A46` | `#5BD18B` | "Fits the limit", pass checks |
| `--tk-warning` | `#8A5A00` | `#F2C14E` | "Enlarged: may look soft", near the limit |
| `--tk-danger` | `#B3261E` | `#FF8A80` | Failed checks, errors |

Note: `app/theme.css` currently uses `--tk-text` for body text and `--tk-ink` for a dark ink band. Map them so `--tk-ink` means body text as above, and keep `site.theme.accent` at `#FFB020`.

Contrast measured with `node scripts/contrast.mjs`:

| Pair | Light | Dark |
|---|---|---|
| ink on bg | `#1E1B16` on `#FFFBF3`: 16.63:1 | `#F5EFE4` on `#15120D`: 16.32:1 |
| muted on bg | `#6B6257` on `#FFFBF3`: 5.80:1 | `#B5AA99` on `#15120D`: 8.16:1 |
| muted on surface | `#6B6257` on `#FFFFFF`: 5.98:1 | `#B5AA99` on `#1F1A13`: 7.55:1 |
| accent-2 on bg | `#1F6F78` on `#FFFBF3`: 5.65:1 | `#5FC2CC` on `#15120D`: 8.96:1 |
| accent-2 on surface | `#1F6F78` on `#FFFFFF`: 5.83:1 | `#5FC2CC` on `#1F1A13`: 8.29:1 |
| brand-ink on brand | `#1A1306` on `#FFB020`: 10.08:1 | same: 10.08:1 |
| success on bg | `#1E7A46`: 5.18:1 | `#5BD18B`: 9.73:1 |
| warning on bg | `#8A5A00`: 5.74:1 | `#F2C14E`: 11.13:1 |
| danger on bg | `#B3261E`: 6.33:1 | `#FF8A80`: 8.18:1 |

Amber on cream measures 1.77:1, so amber is never used as text or as the only outline of a control in light mode. In dark mode amber on `#15120D` is 10.21:1 and may be used for focus rings and small labels.

### Layout: `studio`

- **Header:** a slim 56 px top bar on cream. The aperture mark and "Image Studio" lockup sit at the inline start. In the centre, five group buttons (Convert, Compress, Resize & Crop, Forms & ID, Edit & Effects) each open a mega panel listing the group's tools with one-line descriptions and a small line icon. At the inline end: Blog, the language switcher (a globe icon plus the current language in its own name, opening a list of all 11) and a dark mode toggle.
- **Home:** hero drop zone with contact-sheet card, converter workspace, grouped tool shelf, sponsors, blog, FAQ.
- **Tool page grid:** at 1024 px and up, a three-column grid: settings 320 px, preview flexible, sponsor rail 240 px. At 768 to 1023 px the rail drops below. Below 768 px everything stacks.
- **Cards and panels:** 14 px radius (10 px for inner controls), 1 px `--tk-border` borders, no heavy shadows; the workspace has one soft shadow (`--tk-shadow`).
- **Icons:** line icons with a 1.75 px stroke and rounded joins, drawn on a 24 px grid. No filled icon sets, no emoji.
- **Signature detail: film-frame corner marks.** The preview area carries four L-shaped amber crop marks at its corners (already started in `theme.css` as `.tk-tool::before` and `::after`). When a crop or target is active, the marks move to the output bounds, so the user sees the frame that will be exported. Nothing else in the network uses crop marks.
- **Motion:** the result card fades in over 160 ms and the corner marks slide to the new bounds over 200 ms with an ease-out curve. Nothing else moves. All motion is off under `prefers-reduced-motion: reduce`.

### How this differs from its sisters

Photo Magic (picfixer) is violet and peach with a `split` input and output layout and a wand divider, built for effects and AI-style edits. Collage, GIF & Mockup Desk (gifdesk) is a playful pink and mint `canvas` desk with a film-strip tray for frames and tiles. Image Tools (pixelkit) is teal and graphite in a `dashboard` layout with summary tiles and a 3x3 pixel badge. Image Studio is the darkroom: warm amber on cream, a full-width drop zone and a settings-plus-preview workspace, crop marks instead of decoration, and the most precise numbers (pixels, mm, DPI, KB) of the four.

### Logo prompt

> Minimal flat vector logo mark for "Image Studio", a free browser image resizer, compressor and converter. Concept: a camera aperture made of six rounded blades whose central opening is a small square photo frame with four L-shaped crop-mark corners, suggesting an image being trimmed to size. Colours: warm amber #FFB020 blades, deep teal #1F6F78 inner frame and crop marks, on a transparent background. Style: flat geometric vector, even 2 px stroke at 64 px size, soft rounded corners, no gradients, no shadows, no text. Must stay readable at 16 px as a favicon. Centred, generous padding, 1:1.

**Negative prompt:** text, letters, realistic camera, lens glare, reflections, 3D, bevel, gradient, photo, mockup, busy detail, thin hairlines, drop shadow.

**Variants:**

- **Favicon:** blades only at 16 and 32 px, the inner frame simplified to a solid teal square.
- **Horizontal lockup:** the mark plus "Image Studio" in Bricolage Grotesque 800, "Image" in `#1E1B16` and "Studio" in `#1F6F78`.
- **Dark mode:** the same mark with the inner frame in `#5FC2CC` and the wordmark in `#F5EFE4`.

Deliverables in `public/brand/`: `mark.svg`, `lockup.svg`, `lockup-dark.svg`, `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180 x 180), `og-default.png` (1200 x 630, amber mark on cream with the tagline). Keep `app/icon.png` (512) and `app/apple-icon.png` in sync.

## 6. Languages

English stays at the root. Ten more locales use prefixes: `es` Spanish, `pt` Portuguese, `fr` French, `de` German, `ru` Russian, `ar` Arabic, `ur` Urdu, `hi` Hindi, `id` Indonesian, `zh` Chinese (Simplified).

Current state: `app/[locale]/` exists with `[tool]` and the shared pages, `messages/` has a JSON file for all 11 locales, `lib/i18nCatalog.ts` types them from `en.json` and has a test. Review every file for native quality before a locale goes in the switcher and the sitemap.

### Routing

- `app/[locale]/...` with `generateStaticParams` for the 10 locales; English slugs in every locale (`/ur/photo-kb-size-for-forms/`).
- No redirect by IP or browser language. `LocaleSuggestion.tsx` shows a dismissible "View this page in اردو?" bar and stores the choice in `imgshrink:locale`.
- Language switcher in the header and footer, each language in its own name.

### Messages

- Typed JSON per locale in `messages/<locale>.json`, typed from `en.json` (`LocaleMessages`).
- Missing keys fall back to English at build time and fail CI through the missing-key check, which must report 0 before a locale is published.
- Tool UI labels (today many are hard-coded English strings inside `Tool.tsx` files) move into the message files.

### Formatting

- `Intl.NumberFormat` for KB, MB, pixels and percentages; `Intl.DateTimeFormat` for EXIF dates in the renamer and "last checked" dates.
- `ar`: Arabic-Indic digits or Latin digits as a user setting (default Latin for pixel and KB values, because portals show Latin digits).
- `ur`: lakh and crore grouping is offered where it applies, but this site has no PKR amounts; use it only for large file counts if at all.
- `hi`: lakh grouping (`en-IN` style) for large numbers.
- Units stay as `px`, `KB`, `mm` and `DPI` in every locale, because portals use them.

### RTL for `ar` and `ur`

- `dir="rtl"` on `<html>` and CSS logical properties everywhere (`inset-inline-start`, `padding-inline-end`).
- Mirror chevrons, back and next arrows and the settings drawer. Never mirror image previews, the compare slider images, crop frames or the logo.
- Number inputs, pixel readouts, file names and charts stay LTR inside `<bdi>`.

### Fonts per script

| Locale | Heading | Body |
|---|---|---|
| `es`, `pt`, `fr`, `de`, `id` | Bricolage Grotesque | Onest |
| `ru` | Onest 600 (Bricolage Grotesque has no Cyrillic) | Onest |
| `ar` | Noto Naskh Arabic 700 | Noto Naskh Arabic 400 |
| `ur` | Noto Nastaliq Urdu 700, line height 1.9 | Noto Naskh Arabic 400 for long text and labels |
| `hi` | Bricolage Grotesque for the brand and Latin text | Noto Sans Devanagari 400, 600 |
| `zh` | System stack: "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif | Same |

Script fonts load only in `app/[locale]/layout.tsx` for their locale.

### Localised content beyond words

| Tool | `ur` | `hi` | `es` / `pt` / `fr` / `de` / `id` | `ar` | `ru` / `zh` |
|---|---|---|---|---|---|
| Exam & Form Photo KB Resizer, Compress to Target Size | Examples for Pakistani portals (job, university and board forms) with verified KB and pixel limits | Indian exam and job portal limits, verified | Local university and job portals only where documented | Gulf job portals | Local portals where documented |
| Signature Resizer, Combiner | Signature sizes from Pakistani forms | Indian exam signature sizes (for example 140 x 60 px style) | Rarely needed; keep generic | Generic | Generic |
| Passport & ID Photo Maker, Visa Checker | Pakistan passport and NADRA 35 x 45 mm first | India passport 2 x 2 in and visa 35 x 45 mm first | Local passport size first (EU 35 x 45 mm, Brazil and Indonesia specs only when verified) | Saudi 40 x 60 mm, UAE 43 x 55 mm first | China 33 x 48 mm first for `zh`; Russian passport spec only if verified |
| Photo Print Layout | A4 and 4 x 6 default | A4 and 4 x 6 | A4 default (Letter for none of these) | A4 | A4 |
| Social Media Resizer | WhatsApp status and Facebook first | Instagram and YouTube first | Instagram first | Snapchat only if verified | VK for `ru`, WeChat and Weibo for `zh`, verified only |

### Rollout order

| Order | Locale | Reason |
|---|---|---|
| 1 | `ur` | Home market; form, passport and signature searches in Pakistan |
| 2 | `hi` | Largest audience for exam photo and signature KB tools |
| 3 | `es` | Large audience for compress and convert searches |
| 4 | `pt` | Brazil, strong demand for free converters |
| 5 | `id` | Mobile-first audience, social resizing and compression |
| 6 | `ar` | Gulf visa photos and work applications |
| 7 | `fr` | France and West Africa, ID photo and compression |
| 8 | `de` | Privacy-first demand fits a no-upload tool |
| 9 | `ru` | Large audience; needs the Cyrillic heading fallback check |
| 10 | `zh` | Last: needs verified local platform sizes and system font QA |

### SEO per locale

- Translated title, meta description, H1, intro, steps and FAQ, written natively with local search phrasing (for example "comprimir imagen a 50 KB" for `es`, "photo ka size kam karein" style phrasing reviewed by an Urdu speaker for `ur`).
- hreflang for all 11 plus `x-default` (English) on every page.
- A sitemap per locale (`/sitemap-ur.xml` and so on) referenced from a sitemap index, each URL with its `xhtml:link` alternates.

## 7. Technical SEO

- **Rendering:** static export. Page shells, H1, intro, steps, explainers, FAQ and JSON-LD render at build time in server components; tool UIs (`Tool.tsx`, `Workspace.tsx`) are client islands loaded with a skeleton that has fixed height.
- **URLs:** `trailingSlash: true`, lowercase, English slugs, one canonical per page (`https://imgshrink.netlify.app/image-resizer/`, `https://imgshrink.netlify.app/ur/image-resizer/`). The root tool's canonical is `/`, never `/image-converter/`.
- **Robots and sitemap:** `app/robots.ts` allows all and points to the sitemap index. `app/sitemap.ts` lists all 33 tools, blog, about, contact, legal and sponsors with real `lastModified` dates from `site.config.ts` and hreflang alternates. Coming-soon tools would be noindex and left out; today there are none, so a future placeholder must default to `ready: false` and be excluded.
- **Metadata:** Open Graph and Twitter `summary_large_image` on every page. `scripts/fix-export.mjs` generates one 1200 x 630 OG image per tool: amber band, tool name in Bricolage Grotesque, a line icon and the crop marks. Per-locale OG for home and tool pages with translated text.
- **JSON-LD:**
  - Home: `WebSite` (with `inLanguage`), `Organization` (founder = Person from the shared owner file) and an `ItemList` of the 33 tools.
  - Each tool: `WebApplication` with `applicationCategory: "MultimediaApplication"`, `operatingSystem: "Any"`, `offers` price 0, `isAccessibleForFree: true`.
  - `BreadcrumbList` on every tool and post (Home > Group > Tool).
  - `FAQPage` only where the FAQ is visible on the page.
  - `HowTo` on the Passport Maker, KB Resizer, Signature Resizer and Photo Print Layout, where numbered steps are shown.
- **Error pages:** custom 404 with a search box that filters the 33 tool names and keywords client-side, plus links to the five groups.
- **Performance:** `display: "swap"` for both fonts; preload only Bricolage Grotesque 800 (the H1 weight); preview and sample images as AVIF/WebP with width and height set; Workers, ZIP, HEIC, TIFF and PDF loaded on demand.
- **Headers in `netlify.toml`:** keep the immutable cache for `/_next/static/*`; add `Cache-Control: public, max-age=0, must-revalidate` for HTML; security headers: `Content-Security-Policy` with `default-src 'self'; script-src 'self' https://www.googletagmanager.com; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com; img-src 'self' data: blob: https://www.google-analytics.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'` (check whether the HEIC WASM needs `'wasm-unsafe-eval'` and add only that), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), geolocation=()`.
- **Internal links:** 3 to 6 related tools per page from `related`, the group hub on the home page, the blog post that covers the tool, and sister sites from the shared catalog in the footer (picfixer for background removal, gifdesk for collages and GIFs, pixelkit for favicon packs and palettes).
- **Monitoring:** Google Search Console and Bing Webmaster verification files in `public/`, Lighthouse CI on the home page and 5 key tools with all four scores at 95 or more, and a link checker in CI that fails on broken internal links.

## 8. On-page SEO

Titles use the main phrase first and "Image Studio" last. Character counts are shown in brackets (titles 60 or fewer, descriptions 140 to 160).

### 1. Image Converter (`/`)

- **Intent:** change an image's format, often many files at once.
- **Keywords:** image converter, convert image to jpg, png to jpg, convert webp to png, heic to jpg converter.
- **Title (52):** Image Converter: JPG, PNG, WebP, AVIF - Image Studio
- **Description (142):** Convert JPG, PNG, WebP, AVIF, HEIC, BMP, ICO and TIFF in one batch. Pick the format, keep EXIF, download a ZIP. Free, and nothing is uploaded.
- **H1:** Image Converter: JPG, PNG, WebP, AVIF and HEIC Online
- **Intro:** Drop a mix of photos and get every one back in the format you need, in one ZIP. HEIC, TIFF and BMP open right here in your browser, and your files never leave this device.
- **How to use:** 1. Drop your images or paste one. 2. Pick a format for all, or change it for one file. 3. Set quality and the fill colour for JPG. 4. Press Convert and download each file or the ZIP.
- **FAQ:** Does converting PNG to JPG lose transparency? Can I convert iPhone HEIC photos on Windows? Which format makes the smallest file? Is AVIF supported in every browser? Do you keep my photo's EXIF date? Is there a limit on how many files I can convert?
- **Related:** Image Compressor, HEIC to JPG, WebP to PNG & JPG, AVIF Converter, BMP & ICO Converter.

### 2. Image Compressor (`/image-compressor/`)

- **Intent:** make image files smaller without visible loss.
- **Keywords:** compress image, reduce image size, jpg compressor, compress png online, batch image compressor.
- **Title (57):** Compress Images: Smaller JPG, PNG and WebP - Image Studio
- **Description (148):** Shrink JPG, PNG and WebP files in batch and see the saving per file. Compare before and after with a slider. Free, private and runs in your browser.
- **H1:** Compress Images Online: Smaller JPG, PNG and WebP Files
- **Intro:** Pick a strength, drop your photos and see how many kilobytes each one saves. A slider shows the before and after so you can check faces and text before you download.
- **How to use:** 1. Drop images. 2. Choose Light touch, Auto balanced, Compact web or a custom quality. 3. Optionally cap the longest side and strip metadata. 4. Check the slider and download.
- **FAQ:** How much can I compress a photo before it looks bad? Why did my PNG get bigger? Should I switch to WebP? Does compression remove GPS location? What does the max side cap do? Can I compress 100 photos at once?
- **Related:** Compress to Target Size, Image Converter, Image Resizer, Exam & Form Photo KB Resizer.

### 3. Compress to Target Size (`/compress-to-target-size/`)

- **Intent:** hit an exact KB limit for an upload.
- **Keywords:** compress image to 50kb, reduce image size to 100kb, compress photo to 20kb, image to exact kb, resize photo under 200kb.
- **Title (54):** Compress Image to 20, 50, 100 or 200 KB - Image Studio
- **Description (146):** Type a KB limit or pick 20, 50, 100 or 200 KB and get the best quality that fits. Tells you when pixels must shrink first. Free and fully private.
- **H1:** Compress an Image to an Exact KB Size
- **Intro:** Set the most your portal accepts and the tool finds the highest quality that stays under it. If the photo has too many pixels to ever fit, it says so and shows the fix.
- **How to use:** 1. Drop a photo. 2. Type a maximum KB or pick a preset, and a minimum if the portal has one. 3. Choose JPG or WebP. 4. Press Compress and check the final KB before you upload.
- **FAQ:** Why can't my photo reach 20 KB? Is 1 KB 1,000 or 1,024 bytes on upload forms? What is signature mode? Will the face stay sharp at 50 KB? Why does the portal say my file is too small?
- **Related:** Exam & Form Photo KB Resizer, Signature Resizer, Image Compressor, Passport & ID Photo Maker.

### 4. Bulk Renamer (`/bulk-renamer/`)

- **Intent:** rename many photos with a pattern or by date.
- **Keywords:** bulk rename photos, batch file renamer, rename photos by date taken, rename images online.
- **Title (52):** Bulk Rename Photos by Date or Pattern - Image Studio
- **Description (148):** Rename hundreds of photos with patterns, counters and EXIF date taken. Find and replace, change case, spot clashes, then save one ZIP. Runs offline.
- **H1:** Bulk Photo Renamer with Patterns and EXIF Dates
- **Intro:** Turn IMG_4821.JPG into wedding-2026-06-14-001.jpg for a whole folder in one go. Preview every new name before you download.
- **How to use:** 1. Drop the files. 2. Type a pattern such as `{date}-{n}`. 3. Choose the sort order and counter. 4. Check the preview for clashes and download the ZIP.
- **FAQ:** Does it change my original files? Which date does `{date}` use? Can I use regular expressions? What happens with two files that get the same name? Does it work for non-image files?
- **Related:** Duplicate Image Finder, Batch Image Resizer, Image Compressor.

### 5. Duplicate Image Finder (`/duplicate-image-finder/`)

- **Intent:** clean duplicate and near-duplicate photos from a folder.
- **Keywords:** duplicate photo finder, find similar images, remove duplicate photos, find duplicate pictures.
- **Title (48):** Find Duplicate and Similar Photos - Image Studio
- **Description (146):** Scan a folder for duplicate and look-alike photos, even resized copies. Keep the largest or newest in each group and save a ZIP. No upload needed.
- **H1:** Find Duplicate and Similar Photos Without Uploading
- **Intro:** Drop a folder and similar photos are grouped by how they look, not by name. Keep the best copy from each group and download only those.
- **How to use:** 1. Drop a folder or many photos. 2. Set the sensitivity (0 for exact copies, 8 to 12 for burst shots). 3. Review the groups and pick keepers. 4. Download the keepers ZIP.
- **FAQ:** How does it find resized copies? What sensitivity should I use for WhatsApp copies? Does it delete anything on my computer? How many photos can it handle? Why are two different photos in one group?
- **Related:** Bulk Renamer, Image Compressor, Batch Image Resizer.

### 6. Watermark Studio (`/watermark-studio/`)

- **Intent:** protect photos with a text or logo watermark in batch.
- **Keywords:** watermark photos online, add logo to photos, batch watermark, tiled watermark.
- **Title (49):** Watermark Photos with Text or Logo - Image Studio
- **Description (146):** Add a text or logo watermark to many photos at once. Corner, centre or tiled, with opacity and angle, plus Urdu and Arabic text. Free and private.
- **H1:** Watermark Photos Online: Text, Logo and Tiled Batch
- **Intro:** Stamp your shop name or logo on every product photo in one pass. Choose a corner mark or a diagonal tile that is hard to crop out.
- **How to use:** 1. Drop photos. 2. Type the text or add a PNG logo. 3. Pick placement, opacity and size. 4. Check one photo and download the batch.
- **FAQ:** Which watermark is hardest to remove? How transparent should a watermark be? Can I write it in Urdu? Will the logo keep its transparency? Can I watermark 50 photos at once?
- **Related:** Add Text to Image, Filters & Adjustments, Image Resizer.

### 7. Add Text to Image (`/add-text-to-image/`)

- **Intent:** put a caption or label on a picture.
- **Keywords:** add text to photo, write on image, urdu text on photo, caption maker.
- **Title (48):** Add Text to Image, Including Urdu - Image Studio
- **Description (154):** Write a caption, heading or label on a photo with outline, backdrop and four font styles. Works with Urdu and Arabic right to left text. Free and private.
- **H1:** Add Text to an Image Online, with Urdu and Arabic Support
- **Intro:** Type your words, pick a style and place them at the top, centre, lower third or bottom. Urdu and Arabic run right to left correctly.
- **How to use:** 1. Drop a photo. 2. Type the text, one or more lines. 3. Pick font style, size, colour and outline. 4. Choose placement and download.
- **FAQ:** How do I make text readable on a busy photo? Can I write Urdu on an image? Which font is best for a caption? Can I add text to many photos?
- **Related:** Watermark Studio, Photo & Signature Combiner, Borders & Rounded Corners.

### 8. Filters & Adjustments (`/filters-and-adjustments/`)

- **Intent:** fix dull, dark or off-colour photos.
- **Keywords:** photo brightness contrast online, photo filters, adjust photo colours, warm photo filter.
- **Title (51):** Photo Filters and Colour Adjustments - Image Studio
- **Description (155):** Adjust brightness, contrast, saturation and warmth, sharpen or blur, or use six quick looks. Compare before and after, then save a batch. Free and private.
- **H1:** Photo Filters and Colour Adjustments in Your Browser
- **Intro:** Brighten a dim indoor shot or give a set of product photos the same look. Slide between before and after to check the change.
- **How to use:** 1. Drop photos. 2. Try a quick look or move the sliders. 3. Compare with the slider. 4. Download one or all.
- **FAQ:** What is the difference between brightness and contrast? How do I fix a yellow indoor photo? Can I apply the same edit to many photos? Does it reduce quality?
- **Related:** Image Sharpener & Denoiser, Grain & Vignette, Grayscale for Printing.

### 9. Borders & Rounded Corners (`/borders-and-rounded-corners/`)

- **Intent:** frame a photo or round its corners.
- **Keywords:** round image corners, add border to photo, circle photo png, photo frame online.
- **Title (56):** Add Borders and Rounded Corners to Photos - Image Studio
- **Description (153):** Add a border, round the corners or make a circle photo with a transparent background. Optional shadow and Polaroid caption. Free, no upload, batch ready.
- **H1:** Add Borders and Rounded Corners to Images
- **Intro:** Give a photo a clean frame, soft corners or a full circle for a profile picture. Transparent corners are kept in PNG and WebP.
- **How to use:** 1. Drop images. 2. Set border width and colour. 3. Set the corner radius (100% makes a circle). 4. Pick PNG for transparent corners and download.
- **FAQ:** How do I make a circle profile picture? Why are my corners black in JPG? Can I add a Polaroid caption? Can I frame many photos at once?
- **Related:** Make Image Square, Image Cropper, Add Background to PNG.

### 10. Grain & Vignette (`/grain-and-vignette/`)

- **Intent:** give a digital photo a film look.
- **Keywords:** add film grain to photo, vignette effect online, film look photo, retro photo effect.
- **Title (45):** Film Grain and Vignette Effect - Image Studio
- **Description (153):** Add film grain and a soft vignette to photos with control over grain size and falloff. Compare before and after and save a batch. Free, private and fast.
- **H1:** Film Grain and Vignette Effect for Photos
- **Intro:** Add fine grain and darken the edges to pull the eye to the subject. Start subtle: 20% grain and 40% vignette suit most portraits.
- **How to use:** 1. Drop photos. 2. Set grain amount and size. 3. Set vignette strength and shape. 4. Compare and download.
- **FAQ:** How much grain looks natural? What is a vignette for? Does grain hide noise? Will it make my file bigger?
- **Related:** Filters & Adjustments, Borders & Rounded Corners, Grayscale for Printing.

### 11. Image Resizer (`/image-resizer/`)

- **Intent:** resize to exact pixels, cm or inches.
- **Keywords:** resize image, resize image to 1080x1080, resize image in cm, resize photo in inches, change image size.
- **Title (51):** Resize Image to Pixels, cm or Inches - Image Studio
- **Description (151):** Resize photos to exact pixels, percent, cm, mm or inches with DPI. Keep the ratio, crop or pad to fit, and batch resize. Free and runs in your browser.
- **H1:** Resize Image Online: Pixels, cm, Inches and Batch
- **Intro:** Type the size you need in pixels or print units and the photo is resized with high-quality Lanczos resampling. Save your own presets for sizes you use often.
- **How to use:** 1. Drop images. 2. Pick a mode and unit, then type the size. 3. Choose how to fit when the shape differs. 4. Download one file or the ZIP.
- **FAQ:** How many pixels is 4 x 6 inches at 300 DPI? What does DPI change? Should I crop or pad? Which resampling is best? Can I resize without losing quality?
- **Related:** Social Media Resizer, Image Cropper, Photo Print Layout, Batch Image Resizer.

### 12. Image Cropper (`/image-cropper/`)

- **Intent:** crop to a ratio, exact size or circle.
- **Keywords:** crop image, crop image to circle, crop photo 1:1, crop picture to exact pixels, trim image borders.
- **Title (48):** Crop Image to Any Ratio or Circle - Image Studio
- **Description (151):** Crop photos to 1:1, 4:5, 16:9 or exact pixels, make circle pictures and trim borders. Rule of thirds grid and full resolution output. Free and private.
- **H1:** Crop Image Online: Circle, 1:1, 16:9 and Passport Ratios
- **Intro:** Drag the box or type the size in pixels, with a thirds grid to place the subject. Crop a whole batch at the same ratio.
- **How to use:** 1. Drop images. 2. Pick a ratio or shape. 3. Move the box or use smart crop. 4. Download at full resolution.
- **FAQ:** How do I crop a photo into a circle? What ratio is an Instagram post? Does cropping reduce quality? How do I trim white borders? Can I crop many photos to the same ratio?
- **Related:** Image Resizer, Social Media Resizer, Rotate, Flip & Straighten, Photo Composition Grid Overlay.

### 13. Rotate, Flip & Straighten (`/rotate-flip-and-straighten/`)

- **Intent:** fix sideways or crooked photos.
- **Keywords:** rotate image, flip image, straighten photo, fix sideways photo, mirror image.
- **Title (49):** Rotate, Flip and Straighten Photos - Image Studio
- **Description (150):** Rotate 90 or 180 degrees, mirror, or straighten a crooked horizon with auto crop. JPEG rotation is lossless. Batch fix sideways phone photos for free.
- **H1:** Rotate and Flip Images, and Straighten Crooked Photos
- **Intro:** Turn sideways photos upright, mirror selfies or level a tilted horizon to the degree. JPEGs can be turned without re-saving.
- **How to use:** 1. Drop photos. 2. Use quarter turns or flip, or type an angle. 3. Choose auto-crop or expand for the corners. 4. Download.
- **FAQ:** Why does my photo show sideways on some sites? What is lossless rotation? How do I mirror a selfie? Will straightening crop my photo?
- **Related:** Image Cropper, Image Resizer, Photo Print Layout.

### 14. Social Media Resizer (`/social-media-resizer/`)

- **Intent:** one photo in the right size for every platform.
- **Keywords:** social media image resizer, instagram post size, youtube thumbnail size, facebook cover size, resize for whatsapp status.
- **Title (55):** Social Media Image Resizer for All Sizes - Image Studio
- **Description (154):** Resize one photo for Instagram, Facebook, X, LinkedIn, YouTube, TikTok and Pinterest at once, with safe zones and a focal point. Free, private, ZIP ready.
- **H1:** Social Media Image Resizer: Instagram, YouTube and More
- **Intro:** Tick the platforms you post to and get every size from one photo. Move the focal point for each crop so faces stay in frame.
- **How to use:** 1. Drop one photo. 2. Tick the sizes. 3. Adjust the focal point or switch to contain. 4. Download the ZIP.
- **FAQ:** What size is an Instagram post in 2026? What is a safe zone? Why does my cover photo get cut on mobile? Should I upload PNG or JPG to Facebook? How often do sizes change?
- **Related:** Image Resizer, Image Cropper, Make Image Square, Photo Print Layout.

### 15. Passport & ID Photo Maker (`/passport-and-id-photo-maker/`)

- **Intent:** make a compliant passport or visa photo at home.
- **Keywords:** passport size photo maker, passport photo online, 2x2 photo, passport photo 35x45, visa photo maker.
- **Title (55):** Passport Size Photo Maker: 35x45 mm, 2x2 - Image Studio
- **Description (147):** Make a passport or visa photo at home with head guides, white background, exact mm size and a 4x6 print sheet. Pakistan, India, US, UK, EU presets.
- **H1:** Passport Size Photo Maker for Pakistan, India, US, UK and EU
- **Intro:** Pick the country, line up the head with the guides and replace a plain wall with white. Download the digital photo or a sheet to print at any photo shop.
- **How to use:** 1. Take a photo against a plain wall in even light. 2. Choose country and document. 3. Drag and zoom to fit the head guides, and set the background. 4. Check the list, then download the photo or the print sheet.
- **FAQ:** What size is a Pakistani passport photo? Can I take a passport photo with my phone? Is a 2x2 photo the same as 51 x 51 mm? Can I wear glasses? How do I print it at the right size?
- **Related:** Photo Print Layout, Visa & Passport Photo Checker, Exam & Form Photo KB Resizer, Image Cropper.

### 16. Photo Print Layout (`/photo-print-layout/`)

- **Intent:** print several photos on one sheet.
- **Keywords:** print photos on a4, passport photos on a4, 4x6 photo print layout, wallet size photo print.
- **Title (49):** Print Multiple Photos on A4 or 4x6 - Image Studio
- **Description (152):** Arrange passport, wallet and standard photo sizes on A4, Letter or 4x6 paper with cut marks, then export a 300 DPI PDF ready to print. Free and private.
- **H1:** Photo Print Layout: Print Multiple Photos on A4 or 4x6
- **Intro:** Fill a page with copies of one photo, or mix sizes from several photos. The PDF prints at true size when you choose "Actual size".
- **How to use:** 1. Drop photos. 2. Choose the paper and each photo's size and copies. 3. Set gap, margin and cut guides. 4. Export the PDF and print at actual size.
- **FAQ:** How many passport photos fit on A4? Why did my prints come out smaller? What is the difference between A4 and Letter? Can a photo shop print a PDF?
- **Related:** Passport & ID Photo Maker, Image Resizer, Social Media Resizer.

### 17. HEIC to JPG Converter (`/heic-to-jpg/`)

- **Intent:** open iPhone photos on Windows or upload them.
- **Keywords:** heic to jpg, convert heic to jpg, iphone photo to jpg, heif to jpeg.
- **Title (54):** HEIC to JPG Converter for iPhone Photos - Image Studio
- **Description (151):** Convert iPhone HEIC and HEIF photos to JPG, PNG or WebP in your browser. Batch convert and download a ZIP. No upload, no app, no sign-up needed at all.
- **H1:** HEIC to JPG Converter: Open iPhone Photos in Your Browser
- **Intro:** Drop the HEIC files from your iPhone and get JPGs that open everywhere. The decoder runs on your device, so private photos stay private.
- **How to use:** 1. Drop HEIC files. 2. Pick JPG, PNG or WebP. 3. Set quality. 4. Download each file or the ZIP.
- **FAQ:** Why won't HEIC files open on Windows? Does converting lose quality? Can I convert 100 iPhone photos at once? How do I make my iPhone save JPG? Is the date kept?
- **Related:** Image Converter, WebP to PNG & JPG, Compress to Target Size, Image Compressor.

### 18. Exam & Form Photo KB Resizer (`/photo-kb-size-for-forms/`)

- **Intent:** meet a portal's photo pixel and KB rule.
- **Keywords:** photo size for online form, resize photo 20kb to 50kb, exam form photo resize, 350x450 photo.
- **Title (52):** Resize Photo to 20 to 50 KB for Forms - Image Studio
- **Description (145):** Make your photo fit exam, job and university forms: 350x450 px, 300x300 px or 35x45 mm, under 20, 50 or 100 KB. Pick a preset and download a JPG.
- **H1:** Resize Photo to 20 KB to 50 KB for Exam and Application Forms
- **Intro:** Choose the rule your form states and the photo is resized to those pixels first, then compressed into the KB range. No guessing with quality sliders.
- **How to use:** 1. Drop your photo. 2. Pick the preset that matches the form, or type width, height and KB. 3. Choose fill or fit framing. 4. Download and upload to the portal.
- **FAQ:** Why does the portal reject my photo? What is 35 x 45 mm in pixels? Should the background be white? Does this work for the signature too? Is my photo uploaded anywhere?
- **Related:** Compress to Target Size, Signature Resizer, Photo & Signature Combiner, Passport & ID Photo Maker.

### 19. Signature Resizer (`/signature-resizer/`)

- **Intent:** get a clean signature image at a form's size.
- **Keywords:** signature resizer, resize signature under 20kb, 140x60 signature, signature photo white background.
- **Title (55):** Signature Resizer: 140x60 px Under 20 KB - Image Studio
- **Description (149):** Turn a phone photo of your signature into clean black ink on white, trimmed and resized to 140x60 px or any form size, under 20 KB. Free and private.
- **H1:** Signature Image Resizer for Online Forms
- **Intro:** Sign on white paper, take a photo and drop it here. The tool trims the margins, whitens the paper and fits the size and KB limit.
- **How to use:** 1. Drop the signature photo. 2. Pick a size preset or type pixels. 3. Adjust paper cleanup if the background is grey. 4. Download JPG or transparent PNG.
- **FAQ:** What pen should I sign with? Why is my signature background grey? What size is a signature for exam forms? Can I get a transparent signature for a PDF?
- **Related:** Photo & Signature Combiner, Exam & Form Photo KB Resizer, Grayscale for Printing, Compress to Target Size.

### 20. Photo & Signature Combiner (`/photo-and-signature-combiner/`)

- **Intent:** join photo and signature into one image for a form.
- **Keywords:** combine photo and signature, photo and signature in one image, photo signature joiner.
- **Title (55):** Combine Photo and Signature in One Image - Image Studio
- **Description (154):** Put your photo and signature on one JPG, stacked or side by side, with an optional name and date line, under the KB limit your form sets. Free, no upload.
- **H1:** Combine Photo and Signature into One Image for Online Forms
- **Intro:** Some forms ask for a single image with the photo above the signature. Drop both, pick the layout and download one JPG that fits.
- **How to use:** 1. Drop your photo. 2. Drop your signature. 3. Pick stacked or side by side and add the name and date if asked. 4. Set the KB limit and download.
- **FAQ:** Which forms need a combined photo and signature? Should the date be on it? What size should the combined image be? Can I whiten the signature paper?
- **Related:** Signature Resizer, Exam & Form Photo KB Resizer, Passport & ID Photo Maker.

### 21. WebP to PNG & JPG Converter (`/webp-to-png-jpg/`)

- **Intent:** open or upload a WebP image where WebP is not accepted.
- **Keywords:** webp to png, webp to jpg, convert webp, save webp as jpg.
- **Title (44):** WebP to PNG and JPG Converter - Image Studio
- **Description (158):** Convert WebP images to PNG with transparency or to JPG with a background colour. Batch convert and download a ZIP, all on your device. Free, fast and private.
- **H1:** WebP to PNG and JPG Converter
- **Intro:** Saved an image from a website and it will not open in Word or upload to a form? Convert it to PNG or JPG here.
- **How to use:** 1. Drop WebP files. 2. Pick PNG (keeps transparency) or JPG. 3. Pick a background colour for JPG. 4. Download.
- **FAQ:** Why do websites use WebP? Why won't my form accept WebP? PNG or JPG: which should I choose? Does it work with animated WebP?
- **Related:** Image Converter, AVIF Converter, BMP & ICO Converter, Image Compressor.

### 22. Add Background to PNG (`/add-background-to-png/`)

- **Intent:** put a colour or image behind a transparent PNG.
- **Keywords:** add background to png, transparent png to white background, png background color.
- **Title (50):** Add a Background to Transparent PNG - Image Studio
- **Description (157):** Fill a transparent PNG with a solid colour, a two-colour gradient or your own backdrop image, with margin control. Batch ready, free and done on your device.
- **H1:** Add a Solid or Gradient Background to a Transparent PNG
- **Intro:** Marketplaces often want product photos on white, and dark themes hide black logos. Add the background you need in one step.
- **How to use:** 1. Drop transparent PNGs. 2. Choose solid, gradient or image. 3. Set the margin. 4. Download.
- **FAQ:** Why does my transparent PNG show black? What background do marketplaces want? Can I use my own photo as the background? Does it keep full resolution?
- **Related:** Make Color Transparent, Transparent PNG Trimmer, Borders & Rounded Corners, Make Image Square.

### 23. Make Image Square (`/make-image-square/`)

- **Intent:** square a photo without cropping.
- **Keywords:** make photo square without cropping, square image padding, instagram square no crop.
- **Title (49):** Make Image Square Without Cropping - Image Studio
- **Description (153):** Pad any photo to a 1:1 square with white, a matching colour, a blurred fill or transparency. 1080, 1200 or 1600 px presets for shops and Instagram. Free.
- **H1:** Make an Image Square Without Cropping
- **Intro:** Keep the whole product or the whole group photo in frame. The empty space is filled with colour, blur or transparency.
- **How to use:** 1. Drop photos. 2. Pick the padding style. 3. Pick the square size. 4. Download one or all.
- **FAQ:** How do I post a full photo on Instagram without cropping? What size should product photos be? Blur or white padding? Can I square 40 photos at once?
- **Related:** Extend Image Canvas, Social Media Resizer, Borders & Rounded Corners, Image Resizer.

### 24. Transparent PNG Trimmer (`/trim-transparent-png/`)

- **Intent:** remove empty space around a logo or cutout.
- **Keywords:** trim transparent png, crop transparent space, remove empty space around png.
- **Title (53):** Trim Transparent Space from PNG Images - Image Studio
- **Description (153):** Crop away empty transparent or white space around logos, icons and cutouts in batch, with an optional even margin. Free, private and runs on your device.
- **H1:** Trim Transparent Borders from PNG Images in Batch
- **Intro:** A logo with wide invisible margins sits too small everywhere it is placed. Trim it to the visible pixels and add back an even margin.
- **How to use:** 1. Drop PNGs. 2. Pick transparent or white edges. 3. Set tolerance and padding. 4. Download.
- **FAQ:** Why does my logo look small when I place it? Can it trim white edges on a JPG scan? Will it cut into soft shadows? Does it keep transparency?
- **Related:** Make Color Transparent, Add Background to PNG, Image Cropper, Extend Image Canvas.

### 25. Batch Image Resizer (`/batch-image-resizer/`)

- **Intent:** resize a large folder in one go.
- **Keywords:** batch image resizer, bulk resize images, resize multiple images at once, resize photos to zip.
- **Title (59):** Batch Image Resizer: Resize Hundreds at Once - Image Studio
- **Description (158):** Resize hundreds of photos at once by longest side, exact box or percent. Never enlarge small images. Watch the progress and get a single ZIP. Free, no upload.
- **H1:** Batch Resize Hundreds of Images to One ZIP
- **Intro:** Set the rule once and run a whole product catalogue or event folder through it. Small photos are never stretched.
- **How to use:** 1. Drop a folder. 2. Pick the sizing rule and size. 3. Pick the format and quality. 4. Start and download the ZIP.
- **FAQ:** How many photos can I resize at once? Will it stretch small images? Longest side or exact box? Can I keep the folder structure?
- **Related:** Image Resizer, Bulk Renamer, Image Compressor, Duplicate Image Finder.

### 26. Make Color Transparent (`/make-color-transparent/`)

- **Intent:** remove a plain background colour.
- **Keywords:** make background transparent, remove white background, remove color from image, transparent signature.
- **Title (53):** Make a Colour Transparent in Any Image - Image Studio
- **Description (160):** Click the background colour to remove it, tune tolerance and edge softness, and save a transparent PNG or WebP. Good for logos and signatures. Free and private.
- **H1:** Remove a Solid Colour Background: Eyedropper to PNG
- **Intro:** Click the white or flat colour you want gone and it turns transparent. Raise tolerance for scans with uneven paper.
- **How to use:** 1. Drop the image. 2. Click the colour to remove. 3. Adjust tolerance and feathering. 4. Download PNG or WebP.
- **FAQ:** How do I make a signature background transparent? Why are there white edges left? Does it work on photos with busy backgrounds? PNG or WebP?
- **Related:** Transparent PNG Trimmer, Add Background to PNG, Signature Resizer.

### 27. Visa & Passport Photo Checker (`/visa-photo-checker/`)

- **Intent:** check a photo before submitting an application.
- **Keywords:** visa photo checker, passport photo checker, check photo size for visa, photo requirements checker.
- **Title (46):** Visa and Passport Photo Checker - Image Studio
- **Description (154):** Check a digital ID photo's pixel size, ratio, print resolution, format and background brightness against country rules before you apply. Free and private.
- **H1:** Visa and Passport Photo Size and Compliance Checker
- **Intro:** Drop the photo you plan to submit and see which basic rules pass. Fix any failure with the Passport Maker before the embassy or portal rejects it.
- **How to use:** 1. Pick the country and document. 2. Drop the photo. 3. Read each pass or fail line. 4. Use the fix links if needed.
- **FAQ:** What does this checker not check? Why does the background fail? What resolution do I need for printing? Is this an official check?
- **Related:** Passport & ID Photo Maker, Exam & Form Photo KB Resizer, Photo Print Layout.

### 28. AVIF Converter (`/avif-converter/`)

- **Intent:** open AVIF files or create AVIF.
- **Keywords:** avif converter, avif to jpg, avif to png, convert to avif.
- **Title (53):** AVIF Converter: AVIF to JPG, PNG, WebP - Image Studio
- **Description (151):** Convert AVIF images to JPG, PNG or WebP, or create AVIF files when your browser supports it. Batch convert on your own device. Free, quick and private.
- **H1:** AVIF Image Converter: AVIF to JPG, PNG or WebP
- **Intro:** AVIF files are small but not every app opens them. Convert them here, or make AVIF from your own images if this browser can encode it.
- **How to use:** 1. Drop files. 2. Pick the output format. 3. Set quality and background. 4. Download.
- **FAQ:** What is AVIF? Which browsers can save AVIF? Is AVIF smaller than WebP? Why can't I open AVIF in my editor?
- **Related:** Image Converter, WebP to PNG & JPG, HEIC to JPG, Image Compressor.

### 29. Image Sharpener & Denoiser (`/sharpen-and-denoise/`)

- **Intent:** fix soft or noisy photos.
- **Keywords:** sharpen image online, unblur photo, reduce noise in photo, denoise image.
- **Title (53):** Sharpen Blurry Photos and Reduce Noise - Image Studio
- **Description (154):** Sharpen soft photos and scans and smooth grainy low-light noise with strength and radius controls. Compare before and after. Free and done on your device.
- **H1:** Sharpen Blurry Photos and Reduce Noise
- **Intro:** A little sharpening rescues a slightly soft scan or phone shot. Denoise first so the grain is not sharpened along with the edges.
- **How to use:** 1. Drop photos. 2. Set denoise. 3. Set sharpen strength and radius. 4. Compare and download.
- **FAQ:** Can it fix a very blurry photo? Why do edges look haloed? What radius should I use for text scans? Does denoise remove detail?
- **Related:** Filters & Adjustments, Grain & Vignette, Grayscale for Printing.

### 30. Grayscale for Printing (`/grayscale-for-printing/`)

- **Intent:** print in black and white with less toner.
- **Keywords:** convert to grayscale for printing, black and white photo converter, ink saving print, grayscale document.
- **Title (48):** Convert to Grayscale for Printing - Image Studio
- **Description (146):** Turn colour photos and scans into clean grayscale with brighter paper and darker text, and an ink-saver mode for laser printers. Free and private.
- **H1:** Convert Images to Ink-Saving Grayscale for Printing
- **Intro:** Grey scan backgrounds waste toner and make text hard to read. Brighten the paper and darken the text before you print.
- **How to use:** 1. Drop images. 2. Leave ink-saver on. 3. Adjust paper brightness and text contrast. 4. Download and print.
- **FAQ:** Why do my printed scans look grey? Does grayscale save ink? Can I print a photo in black and white nicely? Will text stay sharp?
- **Related:** Signature Resizer, Filters & Adjustments, Photo Print Layout.

### 31. Extend Image Canvas (`/extend-image-canvas/`)

- **Intent:** add space around an image.
- **Keywords:** extend image canvas, add padding to image, add space around photo, expand image background.
- **Title (57):** Extend Image Canvas: Add Space on Any Side - Image Studio
- **Description (152):** Add pixels to the top, right, bottom or left of an image and fill them with colour, a soft blur or transparency. No stretching or cropping at all. Free.
- **H1:** Extend Image Canvas: Add Padding on Selected Sides
- **Intro:** Need room for a headline above a photo, or a wider frame for a slide? Add exactly the space you want on the sides you choose.
- **How to use:** 1. Drop the image. 2. Type pixels for each side. 3. Pick the fill. 4. Download.
- **FAQ:** How is this different from resizing? Can I make the new space transparent? How do I add room for text? Can I extend to 16:9?
- **Related:** Make Image Square, Transparent PNG Trimmer, Borders & Rounded Corners.

### 32. BMP & ICO Icon Converter (`/bmp-ico-converter/`)

- **Intent:** make a favicon.ico or open old BMP and ICO files.
- **Keywords:** png to ico, favicon ico generator, ico to png, bmp converter.
- **Title (43):** PNG to ICO and BMP Converter - Image Studio
- **Description (154):** Build a multi-size favicon.ico from PNG, SVG or JPG, extract ICO frames to PNG, or save 24-bit BMP files. All in your browser with nothing uploaded. Free.
- **H1:** BMP and ICO Converter: Read Old Bitmaps and Build Multi-Size Favicons
- **Intro:** One `.ico` file can hold 16, 32, 48 and larger icons for browsers and Windows. Make one from a PNG, or pull the images out of an existing icon.
- **How to use:** 1. Pick the mode. 2. Drop the files. 3. Set the background fill for BMP. 4. Download.
- **FAQ:** Which sizes should a favicon.ico contain? Why does my favicon look blurry at 16 px? Can I convert ICO to PNG? What is a 24-bit BMP?
- **Related:** Image Converter, WebP to PNG & JPG, Image Resizer, Make Image Square.

### 33. Photo Composition Grid Overlay (`/photo-grid-overlay/`)

- **Intent:** check or teach photo composition.
- **Keywords:** rule of thirds grid, golden ratio photo, composition grid overlay, photo grid lines.
- **Title (51):** Rule of Thirds and Golden Ratio Grid - Image Studio
- **Description (151):** Overlay rule of thirds, golden ratio, golden triangles, diagonal and square grids on a photo and export the guide image. Free and runs in your browser.
- **H1:** Rule of Thirds and Golden Ratio Photo Grid Overlay
- **Intro:** See where your subject sits against classic composition lines. Export the photo with the grid for class notes or client review.
- **How to use:** 1. Drop a photo. 2. Pick a guide. 3. Set line colour, opacity and thickness. 4. Download the annotated image.
- **FAQ:** What is the rule of thirds? How is the golden ratio grid different? Should the subject sit on a line or a crossing? Can I crop using the grid?
- **Related:** Image Cropper, Rotate, Flip & Straighten, Borders & Rounded Corners.

### Shared pages

| Page | Title | Meta description |
|---|---|---|
| Home | Image Converter and Image Tools Online - Image Studio (53) | Convert, compress, resize and crop images in your browser, with 33 free tools for forms, passports and shops. Your photos never leave your device. (146) |
| About | About Image Studio: Who Builds It and Why (41) | Image Studio is built by Shoaib Arif. Read why every tool runs in your browser, what the site will never do with your files and how to reach the maker. (151) |
| Contact | Contact Image Studio (20) | Email Shoaib Arif about Image Studio with bug reports, tool ideas or sponsorship questions. There is no form: write directly by email or on LinkedIn. (149) |
| Privacy | Privacy Policy - Image Studio (29) | How Image Studio handles your data: images stay on your device, analytics run only with consent, and settings saved in your browser can be cleared. (147) |
| Cookies | Cookie Policy - Image Studio (28) | Every cookie and localStorage key Image Studio uses, what each one does, how long it lasts and how to change your consent choice at any time. (141) |
| Sponsors | Sponsor Image Studio (20) | Put your brand beside free image tools used for exam forms, passport photos, shops and printing. See current sponsors and how to take a slot. (141) |

### Blog post outlines

**Post 1: How to get your photo under 50 KB for an online form without ruining it** (already in `content/blog-meta.ts`)

- **Slug:** `photo-under-50kb-for-online-forms`
- **Angle:** a 3 to 4 MB phone photo has to fit a portal that wants 20 to 50 KB at a fixed pixel size, and the face must stay sharp. Explain why pixels come down first and why JPG at moderate quality usually fits. Cover the signature image too.
- **Sections:** what the portal is really asking for; pixels first, then KB; a walk-through with the KB Resizer; the signature in under 20 KB; common mistakes (compressing a 4000 px photo straight to 20 KB, saving as PNG, cropping the head too tight); FAQ.
- **Links:** Image Resizer, Compress to Target Size, Exam & Form Photo KB Resizer, Signature Resizer, Passport & ID Photo Maker; the other post; picfixer as a sister site.
- **Measure first:** the real before and after sizes and quality values from the tool with an original test photo. Any portal limit quoted must link to the portal's published instructions.

**Post 2: JPG, PNG or WebP: which one I pick for photos, screenshots and logos** (already in `content/blog-meta.ts`)

- **Slug:** `jpg-vs-png-vs-webp`
- **Angle:** three real test files (a portrait, a screenshot with text, a transparent logo), each saved in all three formats, with the measured sizes and a verdict per file. Explain transparency, sharp text and where WebP is still rejected.
- **Sections:** the three test files; results table; photos; screenshots; logos; when WebP is refused (some upload forms and older software); FAQ.
- **Links:** Image Converter, Image Compressor, WebP to PNG & JPG; the other post; pixelkit's WebP/AVIF converter as a sister site.
- **Measure first:** every file size in the table, produced with Image Studio itself. Do not invent numbers.

## 9. Quality bar: not vibe coded

### Writing

- No em dashes or en dashes anywhere, including `site.config.ts`, message files, alt text and OG text. Ranges are written "20 to 50 KB".
- None of the banned phrases from `docs/PROJECT_RULES.md` ("unlock", "seamless", "elevate", "delve", "robust", "in today's fast-paced world", "look no further" and the rest). Also drop filler adverbs: the current config uses "cleanly" a dozen times; rewrite those lines.
- No fake testimonials, user counts, "trusted by" claims or invented statistics. Portal limits and passport specs are quoted only with a source link and a "last checked" date.
- Plain, specific voice: "A 3.4 MB photo from a Samsung phone became 46 KB at 350 x 450 px", "the Lahore board form wants...", only where verified. Examples use real Pakistani and Indian situations: CNIC scans, NADRA photos, a photo shop in Saddar printing a 4 x 6 sheet.
- Copy must match the code. If a feature is not built, the page does not mention it (see gaps 3 and 4).

### Design

- No gradient hero, no stock photos, no emoji icons, no lorem ipsum.
- No default component-library look: buttons, sliders and the drop zone use the darkroom tokens and the 14 px radius; the compare slider handle has the teal "after" label.
- One 4 px spacing scale (4, 8, 12, 16, 24, 32, 48, 64).
- Real empty states with a tool-specific sample, not a grey box.
- Sample images are original, made by the owner, and credited as such.

### Code

- TypeScript strict; no `any` without a comment.
- Pure functions in `lib/` with unit tests that use real worked examples: `sizing.ts` (350 x 450 px into 50 KB), `bmpIco.ts` (a 16 + 32 px ICO round trip), `dhash.ts` (a resized copy within 4 bits), `exifCopy.ts`, `renamePro.ts` (`{date}-{n}` with padding), `resizecrop/idPhoto` (35 x 45 mm at 300 DPI is 413 x 531 px), `rotateOps`, edge cases such as a 1 x 1 px image, a 0 byte file, a 12000 px panorama and a CMYK JPEG.
- Shared logic stays shared: the 18 canvas tools use `CanvasToolFrame`; improvements go there, not into copies.
- No dead code or commented-out blocks; delete the `app/resizecrop/` leftovers if unused.
- `scripts/check-bundle.mjs` passes for every route.

### Accuracy

- Each formula (mm to pixels at DPI, KB binary search, dHash distance, unsharp mask) has a test, with its source noted in a code comment.
- Passport specs, portal presets and social sizes that change live in dated data files (`idPhotoSpecs.ts`, `socialSizes.ts`, a new `portalPresets.ts`), each entry with a source URL and `lastChecked`, and the date is shown on the page.

## 10. Definition of done

- [ ] Known gaps 1 to 7 in section 3 fixed, and every page's copy matches what the tool does.
- [ ] All 33 tools have their P1 and P2 upgrades shipped, and P3 upgrades are either shipped or listed in `docs/STATUS.md`.
- [ ] Every tool remembers settings under an `imgshrink:` key, has "Reset to defaults" and "Clear saved data", and the cookie policy lists every key.
- [ ] Paste, Cancel and progress work in `CanvasToolFrame`; heavy pixel work runs in Workers.
- [ ] 11 locales live: messages complete with the missing-key check at 0, native review done, RTL check passed for `ar` and `ur`, per-script fonts loaded only in their locale.
- [ ] hreflang for all 11 plus `x-default`, locale sitemaps, translated titles, descriptions and OG images.
- [ ] Titles and descriptions from section 8 in `site.config.ts` and message files, within length limits.
- [ ] JSON-LD (`WebSite`, `Organization`, `ItemList`, `WebApplication`, `BreadcrumbList`, `FAQPage`, `HowTo`) validates in the Rich Results Test.
- [ ] Custom 404 with tool search; robots, sitemap index and verification files in place.
- [ ] Security and cache headers in `netlify.toml`, with the CSP tested against GA4 and the HEIC decoder.
- [ ] Identity applied: Bricolage Grotesque and Onest only, tokens with dark mode in `app/theme.css`, `studio` layout, film-frame corner marks, motion respecting reduced motion.
- [ ] Logo files in `public/brand/` (mark, lockup, dark lockup, favicon.ico, apple-touch-icon 180, og 1200 x 630) and `app/icon.png` updated.
- [ ] Accessibility: keyboard-only run through every tool, screen reader check of the compare slider and crop frames, contrast pairs in section 5 re-measured after any change.
- [ ] `npm test`, typecheck, build and the bundle check pass; every route under 150 KB gzip JS.
- [ ] Lighthouse 95 or more in all four categories on home and five key tools, on mobile.
- [ ] Shared legal pages, about, contact and the sponsor list (5 slots, Tool Enhancer first) live; consent banner blocks GA4 until accepted.
- [ ] Both blog posts published with measured numbers, author box and internal links.
- [ ] Manually tested in Chrome, Edge, Firefox and Safari on desktop and a phone, and deployed to https://imgshrink.netlify.app.

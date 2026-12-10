import Link from "next/link";
import type { ReactNode } from "react";

export function PhotoUnder50KbArticle(): ReactNode {
  return (
    <>
      <p>
        Last month a student portal rejected my portrait upload three times in a row: first for exceeding the 50 KB file
        limit, then for dropping below 200 pixels wide after naive compression. Modern smartphone cameras export 12 MP
        frames around 3 MB (for example, even a clean studio frame at 1800 x 2400 pixels and 95% JPEG quality already
        weighs over 59 KB cleanly drawn and several megabytes with real wall texture and hair strands), yet official
        government, university and scholarship portals still enforce strict 20 KB to 50 KB caps.
      </p>
      <p>
        Fixing a large portrait cleanly requires shrinking pixel dimensions first, then binary-searching JPEG quality so
        eyes, skin tones and glasses stay sharp. Below is the exact workflow I use before submitting passport, CNIC,
        exam and job applications.
      </p>

      <h2>Why compressing a 4000 px photo directly ruins faces</h2>
      <p>
        Every JPEG splits an image into 8 x 8 pixel blocks and transforms brightness and colour patterns into quantized
        frequencies. When you ask an encoder to cram 4000 x 3000 pixels (12 million pixels total) under 35 KB, it has less
        than 0.02 bits per pixel to spend across 187,500 macroblocks. Quantization tables turn blurry around
        cheekbones, hairline edges show square ringing, and collar lines dissolve into grey noise.
      </p>
      <p>
        Reducing the canvas to portal dimensions first changes the math completely. Dropping the frame from 1800 x 2400
        pixels to 350 x 450 pixels shrinks total pixel count by 96%. In my Chrome test canvas measurement on a portrait
        figure, encoding that clean 350 x 450 frame at 68% JPEG quality produced a sharp 4.8 KB output with clear edges
        around shoulders and head, whereas real camera noise and patterned shirts at the same 350 x 450 pixel size
        typically settle comfortably between 18 KB and 38 KB.
      </p>

      <figure>
        <svg
          width="680"
          height="190"
          viewBox="0 0 680 190"
          role="img"
          aria-label="Diagram showing step 1 crop head margins, step 2 resize pixel dimensions to 350x450 or 600x600, and step 3 target KB compression to 30 to 45 KB"
          style={{ width: "100%", height: "auto", maxWidth: "680px", border: "1px solid var(--tk-border)", borderRadius: "10px", background: "var(--tk-surface)" }}
        >
          <rect x="20" y="28" width="185" height="128" rx="10" fill="#FAF4E6" stroke="#EADFCC" />
          <text x="112" y="64" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E1B16">1. Crop &amp; Frame</text>
          <text x="112" y="90" textAnchor="middle" fontSize="12" fill="#6B6257">Original 3000 x 4000 px</text>
          <text x="112" y="112" textAnchor="middle" fontSize="12" fill="#1F6F78">Keep 50-65% head height</text>

          <path d="M215 92 L242 92" stroke="#FFB020" strokeWidth="4" strokeLinecap="round" />

          <rect x="250" y="28" width="185" height="128" rx="10" fill="#FAF4E6" stroke="#EADFCC" />
          <text x="342" y="64" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E1B16">2. Set Pixel Size</text>
          <text x="342" y="90" textAnchor="middle" fontSize="12" fill="#6B6257">350 x 450 or 600 x 600 px</text>
          <text x="342" y="112" textAnchor="middle" fontSize="12" fill="#1F6F78">Save 90%+ pixel area first</text>

          <path d="M445 92 L472 92" stroke="#FFB020" strokeWidth="4" strokeLinecap="round" />

          <rect x="480" y="28" width="180" height="128" rx="10" fill="#FAF4E6" stroke="#EADFCC" />
          <text x="570" y="64" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E1B16">3. Target KB Fit</text>
          <text x="570" y="90" textAnchor="middle" fontSize="12" fill="#6B6257">Search quality 60-75%</text>
          <text x="570" y="112" textAnchor="middle" fontSize="12" fill="#1F6F78">Final JPG: 22-45 KB</text>
        </svg>
        <figcaption>Three-step browser flow: frame the head first, match pixel rules, then hit exact kilobytes.</figcaption>
      </figure>

      <h2>Common portal rules at a glance</h2>
      <p>
        Before opening any editor, write down three numbers from your application instructions: width x height in pixels
        (or millimetres), minimum KB floor, and maximum KB cap. These examples reflect common official specs:
      </p>
      <table>
        <thead>
          <tr>
            <th>Application type</th>
            <th>Typical pixel or print size</th>
            <th>Typical file limit</th>
            <th>Background</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>US Passport &amp; DS-160 visa digital upload</td>
            <td>600 x 600 px minimum (square)</td>
            <td>Under 240 KB JPG</td>
            <td>Plain white or off-white</td>
          </tr>
          <tr>
            <td>Pakistan NADRA e-Passport / portal photo</td>
            <td>35 x 45 mm (413 x 531 px at 300 DPI)</td>
            <td>20 KB to 50 KB JPG</td>
            <td>Plain white wall</td>
          </tr>
          <tr>
            <td>India exam &amp; scholarship forms</td>
            <td>35 x 45 mm or 200 x 230 px</td>
            <td>20 KB to 50 KB JPG</td>
            <td>Plain light background</td>
          </tr>
          <tr>
            <td>Scanned handwritten signature</td>
            <td>140 x 60 px or 300 x 120 px</td>
            <td>10 KB to 20 KB JPG</td>
            <td>Clean white paper, dark ink</td>
          </tr>
        </tbody>
      </table>

      <h2>Step-by-step walk-through inside Image Studio</h2>
      <ol>
        <li>
          <strong>Shoot cleanly before touching pixels:</strong> Stand roughly one metre away from an uncluttered white or
          off-white wall facing natural window light so harsh neck shadows vanish. Ask a friend to stand 1.5 metres back
          at eye level rather than snapping an arm-length selfie, which exaggerates the nose and narrows ears.
        </li>
        <li>
          <strong>Frame head proportions first:</strong> Open the{" "}
          <Link href="/passport-and-id-photo-maker/">Passport &amp; ID Photo Maker</Link> when you need verified head-to-chin
          framing (for example, 35 x 45 mm for UK, Schengen, Pakistan or India submissions, or 2 x 2 inches at 600 x 600
          pixels for US digital uploads as documented in the{" "}
          <a href="https://travel.state.gov/content/travel/en/passports/how-apply/photos.html" target="_blank" rel="noopener noreferrer">
            U.S. Department of State photo guidelines
          </a>
          ). Keep generous space above your hair and down to your shoulders so automated detectors do not reject clipped
          ears or hairlines.
        </li>
        <li>
          <strong>Lock portal pixel dimensions:</strong> Switch to <Link href="/image-resizer/">Image Resizer</Link>{" "}
          whenever the portal asks for exact pixels such as 300 x 400 px, 350 x 450 px or 200 x 230 px rather than
          millimetres. Export as JPG (because almost all exam boards refuse PNG or WebP) with high-quality Lanczos
          resampling enabled.
        </li>
        <li>
          <strong>Hit the exact KB limit without guessing sliders:</strong> Drop that resized JPEG into{" "}
          <Link href="/compress-to-target-size/">Compress to Target Size</Link>. Type a ceiling such as <code>45 KB</code>{" "}
          or enable Range Mode (for instance <code>20 KB</code> min to <code>50 KB</code> max) so the binary solver finds
          the highest JPEG quality setting that lands cleanly under your ceiling.
        </li>
        <li>
          <strong>Clean and shrink your handwritten signature separately:</strong> Signature files fail uploads almost as
          often as portraits because grey paper shadows waste compression budget. Sign with dark black or blue ballpoint
          pen on bright white paper, photograph straight above, crop tight in{" "}
          <Link href="/image-cropper/">Image Cropper</Link> or prepare a crisp 140 x 60 px file in{" "}
          <Link href="/compress-to-target-size/">Compress to Target Size (Signature Mode)</Link> so paper noise turns pure
          white and ink strokes stay razor-sharp under 15 KB.
        </li>
      </ol>

      <h2>Four common mistakes that trigger portal rejections</h2>
      <h3>Compressing a huge canvas straight to 20 KB</h3>
      <p>
        Never ask any tool to crush a full camera resolution file down to 20 KB without shrinking pixel width and height
        first. Downscaling to display dimensions lets your remaining kilobytes describe eyes and eyebrows rather than
        wasting bytes on mega-resolution wall grain. Whenever an encoder drops quality below 30% on a huge canvas, text on
        shirt collars, eyebrows and glasses rims develop noisy checkerboard artefacts that human reviewers fail
        immediately.
      </p>
      <h3>Uploading PNG when the form asks for JPG</h3>
      <p>
        Lossless PNG keeps every camera sensor fluctuation intact, inflating a modest 400 x 500 px headshot beyond 250 KB.
        Many validation scripts also reject <code>.png</code> and <code>.webp</code> extensions immediately on file
        selection. Convert safely in <Link href="/">Image Converter</Link> first if your phone saved another format, and
        always fill transparent corners with solid white rather than black.
      </p>
      <h3>Cropping the head too tight inside the frame</h3>
      <p>
        Biometric portal validators compute the eye-line height and vertical distance from chin to top of hair. Shots
        where cheeks or ears brush edge margins get flagged automatically. Leave clear wall margin above the crown and
        both shoulders visible near the bottom edge. Keep eyes open cleanly, avoid tinted glasses, and check framing
        using <Link href="/passport-and-id-photo-maker/">Passport &amp; ID Photo Maker</Link> before saving.
      </p>
      <h3>Stretching portrait and landscape ratios</h3>
      <p>
        Forcing a wide 4:3 snapshot straight into a narrow 35 x 45 mm box without cover cropping distorts facial width.
        Always keep aspect lock on or let Cover Crop center your face cleanly. When background lighting still leaves
        distracting creases behind you, clean up colours first on sister site{" "}
        <a href="https://picfixer.netlify.app/">Photo Magic</a> before packaging final kilobytes here.
      </p>

      <h2>Handling strict minimum KB floors (20 KB to 50 KB)</h2>
      <p>
        Many application forms fail uploads for the opposite reason: the JPEG lands below a 15 KB or 20 KB floor when
        the backdrop is bright white and uniform. Rather than artificially padding bytes with dummy blocks that some
        scanners strip, fix the size cleanly with real image detail. Raise JPEG quality back toward 90% to 94% first,
        or increase canvas dimensions modestly (for instance from 300 x 385 px up to 413 x 531 px) so your hair, jacket
        texture, and skin tones retain more authentic high-frequency encoding bits inside the required 20 KB to 50 KB
        band. Range Mode automates this exact check for you locally without trial-and-error downloads.
      </p>

      <h2>Pre-upload checklist before pressing submit</h2>
      <p>
        Running through four quick visual checks inside the preview saves frustrating portal timeouts right before a
        submission deadline:
      </p>
      <ul>
        <li>
          <strong>Confirm file extension and MIME header:</strong> Verify the downloaded filename ends in <code>.jpg</code>{" "}
          and opens crisply in your phone gallery or computer viewer without odd colour inversions.
        </li>
        <li>
          <strong>Inspect eyes and jaw at 100% zoom:</strong> View the compressed 350 x 450 px or 600 x 600 px image at
          actual pixel size to verify eyes and glasses frames stay sharp without blocky JPEG halos.
        </li>
        <li>
          <strong>Verify kilobytes strictly inside range:</strong> Confirm file size sits comfortably inside portal bounds
          (for example 38 KB when the limit is 50 KB, leaving a safe buffer against base-1000 vs base-1024 byte math).
        </li>
        <li>
          <strong>Match background lightness across portrait and signature:</strong> Keep your portrait backdrop bright
          and your scanned signature background pure white so automated contrast checks pass smoothly.
        </li>
      </ul>

      <h2>Frequently asked questions for exam and visa uploads</h2>
      <p>
        <strong>What JPEG quality fits 50 KB with crisp detail?</strong> Once scaled cleanly to around 350 x 450 or
        413 x 531 pixels, quality settings between 65% and 80% routinely keep eyes and collars sharp inside 25 to 45 KB.
      </p>
      <p>
        <strong>My compressed photo hit 14 KB and the portal rejected it as too small. Why?</strong> Many forms require a
        minimum threshold (often 15 KB or 20 KB) to filter out tiny thumbnails. Turn on Range Mode in{" "}
        <Link href="/compress-to-target-size/">Compress to Target Size</Link> or slightly raise width and height back
        from 300 px toward 500 px at 85% quality.
      </p>
      <p>
        <strong>Does stripping camera EXIF metadata cause issues?</strong> No. Upload servers either ignore or wipe GPS
        and device tags anyway; keeping pixels, aspect ratio and kilobytes within spec is what passes validation. Want
        clear measured numbers on choosing formats for web publishing outside forms? Read my comparison next:{" "}
        <Link href="/blog/jpg-vs-png-vs-webp/">JPG, PNG or WebP: which one I pick for photos, screenshots and logos</Link>.
      </p>
    </>
  );
}

export function JpgPngWebpArticle(): ReactNode {
  return (
    <>
      <p>
        Picking the wrong image format either inflates a web page by megabytes or smears readable interface text with
        compression blocks. Rather than repeating vague rules of thumb, I generated concrete test assets inside Chrome and
        encoded each one with{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob" target="_blank" rel="noopener noreferrer">
          HTMLCanvasElement.toBlob
        </a>{" "}
        into JPG, PNG and WebP directly inside the browser.
      </p>
      <p>
        Below are the exact measured byte counts for a textured landscape scene, a sharp UI screenshot with 16 px text,
        and a 512 x 512 transparent logo mark, followed by when older portals and office software reject WebP.
      </p>

      <h2>Measured file sizes across all three formats</h2>
      <p>
        Every test asset ran on an HTML5 canvas at its native dimensions and exported at quality 80% for JPG and WebP
        (lossy settings documented in Google&apos;s{" "}
        <a href="https://developers.google.com/speed/webp/docs/compression" target="_blank" rel="noopener noreferrer">
          WebP compression overview
        </a>
        ) alongside standard lossless PNG encoding:
      </p>

      <table>
        <thead>
          <tr>
            <th>Test image</th>
            <th>PNG (lossless)</th>
            <th>JPG (80% quality)</th>
            <th>WebP (80% quality)</th>
            <th>Best choice &amp; reason</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Scenic photo (1600 x 1067 px, textured sky &amp; film grain)</td>
            <td>2,574 KB (2,636,046 B)</td>
            <td>369 KB (377,918 B)</td>
            <td>404 KB (413,508 B)</td>
            <td>JPG / WebP (PNG is nearly 7x heavier)</td>
          </tr>
          <tr>
            <td>UI screenshot (1280 x 800 px, dashboard cards &amp; text)</td>
            <td>83.4 KB (85,446 B)</td>
            <td>125.3 KB (128,302 B)</td>
            <td>68.4 KB (70,062 B)</td>
            <td>WebP / PNG (JPG inflates weight &amp; blurs type)</td>
          </tr>
          <tr>
            <td>Transparent logo (512 x 512 px aperture mark)</td>
            <td>22.6 KB (23,125 B)</td>
            <td>20.2 KB (20,646 B, loses alpha)</td>
            <td>11.9 KB (12,194 B, keeps alpha)</td>
            <td>WebP (47% lighter than PNG with crisp alpha)</td>
          </tr>
        </tbody>
      </table>

      <h2>Test 1: Photographs and textured scenes (JPG or WebP win)</h2>
      <p>
        Continuous camera gradients, dappled clouds and fine grain texture defeat PNG&apos;s lossless Deflate dictionary.
        Because nearly zero adjacent pixels share identical 24-bit values, our 1600 x 1067 landscape canvas balloons to
        2,636,046 bytes (2.51 MB) in PNG. Exporting the identical visual frame at 80% quality drops it to 377,918 bytes
        in JPG and 413,508 bytes in WebP with virtually invisible perceptual change at normal viewing distances.
      </p>
      <p>
        Actual browser measurement highlighted a subtle detail: when fine film grain covers large areas at 80% quality,
        Chromium&apos;s JPG encoder occasionally compacts random noise slightly smaller than lossy WebP (369 KB vs 404 KB).
        On cleaner studio product photography or soft bokeh backgrounds without grain, WebP typically edges ahead by
        15-30%. Either format saves roughly 85% compared to accidentally shipping camera photos as PNG inside{" "}
        <Link href="/image-compressor/">Image Compressor</Link>.
      </p>

      <h2>Test 2: Screenshots, code blocks and UI diagrams (PNG or WebP win)</h2>
      <p>
        Ranking reverses dramatically on crisp software screens with dark headers, card outlines and 16 px labels. PNG
        compresses solid spans and flat runs losslessly, bringing the full 1280 x 800 dashboard screenshot down to just
        85,446 bytes (83.4 KB) with razor-sharp character anti-aliasing.
      </p>
      <p>
        Saving that same UI screen as an 80% JPG failed on both counts: size grew 50% larger than lossless PNG (128,302
        bytes vs 85,446 bytes), and 4:2:0 chroma subsampling left dusty mosquito ringing around sharp contrast text on
        bright card surfaces. WebP trimmed weight slightly further to 70,062 bytes (68.4 KB) while preserving crisp
        borders cleanly.
      </p>

      <h2>Test 3: Logos, stickers and transparent cutouts (PNG or WebP win)</h2>
      <p>
        JPEG cannot represent partial opacity or alpha channels. Saving the 512 x 512 transparent aperture mark into JPG
        replaced empty transparent corners with opaque background fill, making overlay placement impossible. Both PNG
        (23,125 bytes) and WebP (12,194 bytes) maintained clean semi-transparent edges around curved strokes, with WebP
        cutting byte count by 47%.
      </p>
      <p>
        For tiny brand marks destined inside legacy Word documents, PDF brochures or email footers where older viewers
        fail to decode <code>.webp</code>, keeping a 22 KB transparent PNG guarantees universal display without bloating
        load time. For hero UI badges served directly on web pages, transparent WebP delivers the cleanest byte budget.
      </p>

      <h2>When WebP still causes trouble in real software</h2>
      <p>
        Although Chrome, Firefox, Edge and modern Safari render WebP smoothly on the open web, many upload forms and
        desktop tools lag behind web standards:
      </p>
      <ul>
        <li>
          <strong>Government, exam and university upload forms:</strong> Portals built around older backend validators
          frequently enforce strict filename checks allowing only <code>.jpg</code> or <code>.jpeg</code>. Read our full{" "}
          <Link href="/blog/photo-under-50kb-for-online-forms/">50 KB online form photo guide</Link> before converting
          portraits for official portals.
        </li>
        <li>
          <strong>Desktop office suites and local printers:</strong> Older Microsoft Office versions, shop print kiosks and
          PDF printers sometimes skip <code>.webp</code> files dragged straight from browser downloads. Converting a saved
          WebP back to JPG or PNG in <Link href="/">Image Converter</Link> or our dedicated{" "}
          <Link href="/webp-to-png-jpg/">WebP to PNG &amp; JPG tool</Link> resolves incompatibilities offline in two
          clicks.
        </li>
        <li>
          <strong>Never rename the extension manually:</strong> Changing <code>banner.webp</code> to{" "}
          <code>banner.jpg</code> inside Explorer leaves RIFF WEBP headers inside the file, causing strict parsers to
          throw corrupt-file errors. Real canvas decoding and re-encoding fixes headers cleanly.
        </li>
      </ul>

      <h2>Simple decision rule for everyday work</h2>
      <ol>
        <li>
          <strong>Pick WebP</strong> for websites, blogs, landing illustrations and modern CMS galleries whenever small
          bytes count. Across landing hero sections, product cards and multi-frame photo grids, keeping images in WebP at
          75-85% quality routinely cuts total page download size by more than half with faster mobile rendering.
        </li>
        <li>
          <strong>Pick PNG</strong> for software screenshots, text slides, transparent logos heading into desktop apps,
          and archival masters you plan to crop or colour-grade later without generational loss.
        </li>
        <li>
          <strong>Pick JPG</strong> for digital photos heading into email, social sharing, offline printing or online
          portal uploads. Whenever a form specifies strict kilobyte caps instead of percentage sliders, switch straight to{" "}
          <Link href="/compress-to-target-size/">Compress to Target Size</Link>, and if you want creative colour grades
          or quick cleanup before export, try sister app <a href="https://picfixer.netlify.app/">Photo Magic</a>.
        </li>
      </ol>

      <h2>Quick format FAQ</h2>
      <p>
        <strong>Does converting JPG to WebP shrink an already-compressed file?</strong> Often yes by 10-25% on cleaner
        surfaces, though heavily compressed noisy JPEGs sometimes show negligible gains or grow slightly, so{" "}
        <Link href="/image-compressor/">Image Compressor</Link> compares bytes automatically and keeps whichever stays
        smaller.
      </p>
      <p>
        <strong>What about AVIF for modern websites?</strong> AVIF compresses even tighter on flat gradients and cinema
        tones, though older mobile Safari builds and desktop viewers still catch up; converting to WebP gives broad
        compatibility today while AVIF adoption grows.
      </p>
    </>
  );
}

import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "image-resizer";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Add your images", text: "Drop one photo or a whole batch, click to choose, or paste from the clipboard. Nothing is uploaded; the files are read inside your browser." },
  { title: "Pick a size", text: "Choose exact pixels, centimetres, millimetres or inches with a DPI, a percentage, the longest side, or fit inside a box. Presets cover the common social and screen sizes." },
  { title: "Decide how it fits", text: "When the new shape differs from the photo, crop to fill (choose which part to keep), pad with a colour or blurred background, or stretch." },
  { title: "Resize and download", text: "Choose JPG, PNG or WebP and a quality, press Resize, then download each file or the whole batch as a ZIP." },
];

const FAQS: Faq[] = [
  {
    q: "How do I resize an image without losing quality?",
    a: "Shrinking an image always discards some detail, but a good resampling method keeps it looking sharp. Use Lanczos resampling (the default here), keep the aspect ratio locked, and save as PNG or a high-quality JPG or WebP. Never resize a small image up and back down, and start from the original file rather than an already-resized copy.",
  },
  {
    q: "How do I resize a photo to 1080×1080 for Instagram?",
    a: "Tap the 1080 × 1080 preset, set Fit to Cover to crop the photo to a square (and pick which part to keep with the 3 by 3 grid), or choose Contain to keep the whole photo and add a colour or blurred background. Then press Resize and download. For portrait posts use 1080 × 1350.",
  },
  {
    q: "What DPI should I use for printing?",
    a: "300 DPI is the standard for sharp photo prints; 150 DPI is acceptable for large posters viewed from a distance. Choose a unit such as inches or centimetres, enter the print size and 300 as the DPI, and the tool works out the pixels. DPI only matters for print: on screens, only the pixel size counts.",
  },
  {
    q: "Can I resize many images at once?",
    a: "Yes. Add as many images as your device's memory allows; the same settings are applied to each one, with a progress bar and a Cancel button, and you can download everything as a single ZIP. In mixed batches, the swap-for-portrait option turns the target upright for portrait photos so they are not cropped sideways.",
  },
  {
    q: "Why does my enlarged image look blurry?",
    a: "A photo only holds the pixels it was captured with. Enlarging it makes the software invent new pixels by averaging neighbours, which looks soft. The tool warns you when the target is larger than the original. For best results enlarge as little as possible, or use an AI upscaler designed to add plausible detail.",
  },
  {
    q: "Does my photo get uploaded anywhere?",
    a: "No. The image is decoded and resized by your browser on your own device, and the result is created locally. You can check the Network tab of your browser's developer tools: no image data is sent anywhere.",
  },
];

const ABOUT = (
  <>
    <h2>Resizing images: pixels, DPI and print size</h2>
    <p>
      An image is a grid of pixels. Its <strong>pixel size</strong> (for example 4000 × 3000) decides how much detail it holds and how heavy the file is.{" "}
      <strong>DPI</strong> (dots per inch) is only a label that says how large those pixels should be when printed: the same 3000 × 2000 pixel photo is
      10 × 6.7 inches at 300 DPI and 20 × 13.3 inches at 150 DPI. This is why this tool lets you type centimetres, millimetres or inches together with a DPI and
      converts them into pixels for you, and then writes the DPI into the JPG or PNG file so print software reads it correctly.
    </p>
    <h3>Print size cheat-sheet at 300 DPI</h3>
    <div className="tk-table-wrap">
      <table className="tk-table">
        <thead>
          <tr>
            <th>Print size</th>
            <th>Pixels at 300 DPI</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>4 × 6 in (10 × 15 cm)</td><td>1200 × 1800</td></tr>
          <tr><td>5 × 7 in (13 × 18 cm)</td><td>1500 × 2100</td></tr>
          <tr><td>A4 (21 × 29.7 cm)</td><td>2480 × 3508</td></tr>
          <tr><td>Passport 35 × 45 mm</td><td>413 × 531</td></tr>
          <tr><td>2 × 2 in</td><td>600 × 600</td></tr>
        </tbody>
      </table>
    </div>
    <h3>Aspect ratio maths</h3>
    <p>
      The aspect ratio is width divided by height. To keep it when you change one side, multiply by the ratio: a 4000 × 3000 photo resized to 800 wide must be
      800 × 3000 ÷ 4000 = 600 tall. When you need a different shape, such as a square from a landscape photo, something has to give. <strong>Cover</strong> crops
      the edges so the picture fills the target, <strong>Contain</strong> keeps everything and fills the leftover space with a colour or a blurred copy of the
      photo, and <strong>Stretch</strong> distorts the picture, which is rarely what you want except for textures and icons.
    </p>
    <h3>Resampling algorithms compared</h3>
    <p>
      When pixels are added or removed the software must calculate new values. <strong>Nearest neighbour</strong> copies the closest pixel: it is instant and keeps
      hard edges, ideal for pixel art and screenshots of text you scale by whole numbers, but it looks jagged on photos. <strong>Bilinear</strong> blends the four
      closest pixels and is fast and smooth, a good choice for previews. <strong>Lanczos</strong> looks at a wider neighbourhood with a sharper kernel, so it
      keeps fine detail best when shrinking photos; it is slower, which is why this tool runs it in a background worker. A light unsharp mask after a big
      reduction restores the crispness that any resize softens.
    </p>
    <h3>Common size cheat-sheet</h3>
    <p>
      Square social posts are 1080 × 1080, portrait posts 1080 × 1350 and stories 1080 × 1920. Full HD video is 1920 × 1080, HD 1280 × 720 and 4K 3840 × 2160.
      Many web forms ask for 600 × 600 or 800 × 600. The limits of this tool are 16,384 pixels per side and 100 megapixels in total, which keeps the work inside
      what browsers can handle; if your device runs out of memory you will see a message instead of a frozen tab.
    </p>
  </>
);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG} steps={STEPS} faqs={FAQS} about={ABOUT}>
      <Tool />
    </ToolPage>
  );
}

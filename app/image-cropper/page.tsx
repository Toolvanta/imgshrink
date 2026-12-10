import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "image-cropper";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Add your photo", text: "Drop one or several images, click to choose, or paste from the clipboard. They are opened on your device and never uploaded." },
  { title: "Frame the crop", text: "Pick a ratio such as 1:1, 4:5 or 16:9, or leave it free. Drag the box and its handles, type exact X, Y, width and height in pixels, or use the arrow keys." },
  { title: "Choose the shape and size", text: "Keep a rectangle, or choose a circle or rounded corners. Save at the original resolution, or type a size such as 400 × 400 for an avatar." },
  { title: "Crop and download", text: "Press Crop, then save the file or copy it. With several photos, apply one crop to all or adjust each one and download a ZIP." },
];

const FAQS: Faq[] = [
  {
    q: "How do I crop a picture into a circle?",
    a: "Choose the Circle / ellipse shape. The ratio switches to 1:1 so the result is a true circle; pick Free again for an oval. The tool saves a PNG (or WebP) with transparent corners. If you pick JPG, the corners are filled with the colour you choose, because JPG has no transparency.",
  },
  {
    q: "How do I crop to an exact pixel size?",
    a: "Type the X, Y, width and height of the box in the Exact box section; values outside the image are limited with a notice. For an exact output size, such as 400 × 400, set the box to the shape you want and then fill in Resize to width and height. The crop is scaled to exactly that size.",
  },
  {
    q: "What aspect ratio should I use for Instagram and YouTube?",
    a: "Instagram feed posts work well at 4:5 (1080 × 1350) or 1:1 (1080 × 1080); Stories and Reels use 9:16 (1080 × 1920). YouTube thumbnails and video are 16:9 (1280 × 720 or 1920 × 1080). For several platforms at once, the Social Media Resizer on this site makes every size in one go.",
  },
  {
    q: "Can I crop several photos the same way?",
    a: "Yes. Add all the photos, frame one, and press Use this crop for all: every other photo gets the same relative position and size. You can still click a thumbnail to adjust one by hand. For photos you do not touch, you can also choose Centre or Smart crop, which looks for the most detailed area.",
  },
  {
    q: "Does cropping reduce image quality?",
    a: "Cropping itself removes pixels outside the box but does not change the ones inside, and this tool saves at the original resolution unless you ask for a size. The only loss comes from re-encoding: saving as JPG or WebP at 92% by default is visually lossless for most photos. Choose PNG to avoid any re-compression loss.",
  },
  {
    q: "Is my photo uploaded anywhere?",
    a: "No. The image is decoded and cropped by your browser, on your device. Nothing is sent to a server, so it is safe to use with private photos and ID documents.",
  },
];

const ABOUT = (
  <>
    <h2>Cropping well: ratio, composition and circles</h2>
    <p>
      Cropping removes the parts of a picture you do not want and changes its shape. A good crop does two jobs at once: it fits the place the image will be
      used, and it makes the subject the clear centre of attention. This cropper works at the full resolution of your photo, so nothing is shrunk unless you
      choose an output size.
    </p>
    <h3>Aspect ratios by platform</h3>
    <div className="tk-table-wrap">
      <table className="tk-table">
        <thead>
          <tr>
            <th>Use</th>
            <th>Ratio</th>
            <th>Typical size</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Instagram post</td><td>4:5 or 1:1</td><td>1080 × 1350 / 1080 × 1080</td></tr>
          <tr><td>Stories, Reels, TikTok</td><td>9:16</td><td>1080 × 1920</td></tr>
          <tr><td>YouTube thumbnail, video</td><td>16:9</td><td>1280 × 720</td></tr>
          <tr><td>Facebook / LinkedIn link post</td><td>1.91:1</td><td>1200 × 630</td></tr>
          <tr><td>Phone and camera photos</td><td>4:3 or 3:2</td><td>4032 × 3024</td></tr>
          <tr><td>Paper (A4, A3)</td><td>1:√2 (about 0.707)</td><td>2480 × 3508 at 300 DPI</td></tr>
        </tbody>
      </table>
    </div>
    <h3>Composition: the rule of thirds</h3>
    <p>
      Turn on the grid and imagine the picture split into nine equal parts. Placing the subject, or the horizon, on one of the lines or where two lines cross
      usually looks more natural than putting it dead centre. For portraits, put the eyes about a third of the way down from the top. Crop a little tighter
      than feels necessary: cutting distracting edges is the quickest way to improve a snapshot.
    </p>
    <h3>Circle avatars and rounded corners</h3>
    <p>
      Profile pictures are often shown inside a circle, but platforms crop them themselves. Cropping to a circle here gives you control over exactly which part
      of the face stays visible and produces a PNG with transparent corners that you can place on any background. Rounded rectangles suit app icons and
      cards. Remember that JPG cannot be transparent, so use PNG or WebP when you need the corners to stay clear.
    </p>
    <h3>Trimming whitespace and borders</h3>
    <p>
      Scanned documents, screenshots and product shots often come with an empty margin. The trim tool finds the content by looking for pixels that differ from the
      corner colour (or that are not transparent) and moves the box to hug them. Raise the tolerance a little if the border is a noisy white from a scan, and
      lower it if the tool cuts into soft shadows. You can then fine-tune the box by hand.
    </p>
    <h3>Tips for a clean result</h3>
    <p>
      Crop from the original photo, not from a copy that has already been compressed. Keep the ratio locked while you drag so you never accidentally distort the
      shape. Use the arrow keys for one-pixel nudges when precision matters, and the zoom control to see the edges clearly on a small screen. If the photo looks
      sideways, it is the camera orientation tag; the tool reads it, so you crop the picture exactly as you see it.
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

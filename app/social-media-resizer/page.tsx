import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "social-media-resizer";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Add one photo", text: "Drop a photo, choose a file, or paste from the clipboard. It stays on your device." },
  { title: "Tick the sizes you need", text: "Choose Instagram, Facebook, X, LinkedIn, YouTube, TikTok, Pinterest, WhatsApp or Threads formats, or add your own custom size." },
  { title: "Set the focal point", text: "For each size, drag the picture to choose what stays in view. Safe-zone outlines show where apps may cover the image with buttons and captions." },
  { title: "Download everything", text: "Press Make sizes and download each file, or all of them in one ZIP with names such as photo-instagram-post.jpg." },
];

const FAQS: Faq[] = [
  {
    q: "What size should an Instagram post be?",
    a: "Portrait 4:5 (1080 × 1350 px) takes the most room in the feed and is the best choice for photos. Square posts are 1080 × 1080, and Stories and Reels are 9:16 (1080 × 1920). Profile pictures are shown as a circle from a 320 × 320 image. The tool makes each of these from a single photo.",
  },
  {
    q: "What are safe zones?",
    a: "Apps draw buttons, names and captions on top of your image. In Stories and vertical video about the top 250 px and bottom 340 px of a 1080 × 1920 image can be covered, and a YouTube channel banner shows only a central 1546 × 423 px area on every device. Keep faces and text inside the dashed outline and nothing important gets hidden.",
  },
  {
    q: "Cover or Contain: which should I choose?",
    a: "Cover fills the whole size by cropping the edges, and you decide what stays in view by dragging the picture. Contain keeps the entire photo and fills the leftover space with a blurred copy or a plain colour. Use Cover for photos with a clear subject and Contain for logos, posters, screenshots and anything you cannot afford to crop.",
  },
  {
    q: "Why does the tool warn that an image is enlarged?",
    a: "If your photo has fewer pixels than the size you picked, it must be stretched, which softens it. The preview marks every size that needs enlarging. Use a higher-resolution original for those formats, or skip them: a sharp 1080 px image looks better than a blurry 2560 px one.",
  },
  {
    q: "Are the sizes up to date?",
    a: "The table was last checked in December 2026. Platforms change their recommendations now and then, and they also compress images after upload. If a size looks wrong, add a custom size with the numbers from the platform's help page; custom sizes are saved on your device.",
  },
  {
    q: "Are my photos uploaded?",
    a: "No. Every size is created in your browser, and nothing leaves your device.",
  },
];

const ABOUT = (
  <>
    <h2>Social media image sizes made simple</h2>
    <p>
      Every platform shows pictures in a different shape, and uploading the wrong one means automatic cropping, black bars or a blurry result. Making a separate
      version for each place by hand is slow. This tool takes one photo and creates all the formats you tick at the same time, letting you choose the focal point
      for each, so the subject is never cut off.
    </p>
    <h3>Common sizes in this tool</h3>
    <div className="tk-table-wrap">
      <table className="tk-table">
        <thead>
          <tr>
            <th>Platform</th>
            <th>Format</th>
            <th>Pixels</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Instagram</td><td>Post 4:5, square, story/reel, profile</td><td>1080 × 1350, 1080 × 1080, 1080 × 1920, 320 × 320</td></tr>
          <tr><td>Facebook</td><td>Post, cover, event</td><td>1200 × 630, 851 × 315, 1920 × 1005</td></tr>
          <tr><td>X</td><td>Post image, header</td><td>1600 × 900, 1500 × 500</td></tr>
          <tr><td>LinkedIn</td><td>Post, banner</td><td>1200 × 627, 1584 × 396</td></tr>
          <tr><td>YouTube</td><td>Thumbnail, channel banner</td><td>1280 × 720, 2560 × 1440</td></tr>
          <tr><td>TikTok, WhatsApp status</td><td>Vertical 9:16</td><td>1080 × 1920</td></tr>
          <tr><td>Pinterest</td><td>Pin 2:3</td><td>1000 × 1500</td></tr>
          <tr><td>Threads</td><td>Post</td><td>1080 × 1350</td></tr>
        </tbody>
      </table>
    </div>
    <h3>Picking the focal point</h3>
    <p>
      When a landscape photo becomes a vertical Story, more than half of the picture is cut away. Which half you keep matters: faces, products and text should
      stay in view. Drag the picture inside each preview until the subject sits where you want it, and use plus and minus for a closer crop. Because every size has
      its own focal point, a wide banner can show the whole scene while the Story frames just the person.
    </p>
    <h3>Safe zones and profile circles</h3>
    <p>
      Platforms overlay their own interface. Story and Reel viewers cover the top and bottom of the screen with the account name, a reply bar and share buttons.
      YouTube crops the channel banner differently on phones, tablets, desktops and TVs, leaving only a central strip that is always visible. Profile pictures are shown in a
      circle, so the corners of a square image are lost. The dashed outlines and the circle mask in the preview show those areas so you can place the important
      content inside them.
    </p>
    <h3>File size limits and quality</h3>
    <p>
      Some platforms reject very large files: X allows 5 MB for images, and YouTube thumbnails must be under 2 MB. JPG at 90% quality is a good balance for photos and
      the tool automatically lowers the quality in small steps when a file would go over such a limit, telling you when it did. PNG is best for logos with flat colours
      or transparency but gets large on photos. WebP is smaller than JPG at the same quality and is accepted by most newer platforms.
    </p>
    <h3>Start from a large original</h3>
    <p>
      Platforms recompress what you upload, so a sharp original gives the best result. Starting with at least 2000 px on the long side avoids enlarged,
      soft-looking sizes. If your photo is smaller than a target, the preview shows a warning for that size.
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

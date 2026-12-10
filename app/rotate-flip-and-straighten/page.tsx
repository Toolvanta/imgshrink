import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "rotate-flip-and-straighten";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Add your photos", text: "Drop one photo or a whole folder's worth of sideways shots. Files are opened on your device and never uploaded." },
  { title: "Rotate or flip", text: "Use the 90° and 180° buttons or the flip buttons. The After picture updates instantly, and the same edits apply to every photo in the batch." },
  { title: "Straighten a crooked horizon", text: "Drag the angle slider in 0.1° steps, press Suggest angle, or draw a line along the horizon and let the tool work out the angle. Auto-crop removes the empty corners." },
  { title: "Save the result", text: "Choose lossless JPEG rotation (changes only the orientation tag) or pixel rotation, then download the file or all of them as a ZIP." },
];

const FAQS: Faq[] = [
  {
    q: "How do I rotate a photo without losing quality?",
    a: "Turn on Lossless JPEG rotate. For a JPEG, the tool then rewrites only the small EXIF orientation tag and leaves the compressed pixels untouched, so it is instant and there is no quality loss. The catch is that a few old programs ignore the tag. Pixel rotation redraws the picture and re-saves it, which is safe everywhere but re-compresses JPEGs slightly (at 92% quality by default).",
  },
  {
    q: "Why does my photo show sideways on some sites?",
    a: "Phones store pictures in the sensor's orientation and add an EXIF tag saying how to turn them. Apps that read the tag show the photo upright; apps that ignore it show it sideways. Applying the edit with no changes (just press Fix orientation) draws the photo upright and resets the tag, so it looks right everywhere.",
  },
  {
    q: "How do I straighten a crooked horizon?",
    a: "Press Draw a level line and drag along the horizon on the After picture, or use Suggest angle for an automatic estimate, or move the slider by hand. Straightening rotates the picture, so the corners would be empty: Auto-crop trims to the largest rectangle that is completely filled, and Expand canvas keeps everything and fills the corners with a colour or transparency.",
  },
  {
    q: "How do I mirror an image?",
    a: "Press Flip horizontal to swap left and right (a mirror image), or Flip vertical to turn it upside down like a reflection in water. You can combine flips with rotations, and the order is handled for you, including in the lossless JPEG mode.",
  },
  {
    q: "Can I rotate many photos at once?",
    a: "Yes. Add all the photos, choose the edits, and press Apply. Every photo gets the same edits, with a progress bar, and you can download them all as a ZIP. To fix a folder of sideways photos, add them and apply the right turn. Click a thumbnail to check how a particular photo will look.",
  },
  {
    q: "Is my photo uploaded anywhere?",
    a: "No. All of the rotating, straightening and saving happens inside your browser on your own device, so private photos stay private.",
  },
];

const ABOUT = (
  <>
    <h2>Rotating, flipping and straightening photos</h2>
    <p>
      Photos go wrong in three ways: they are turned the wrong way, mirrored, or only slightly crooked. Each has a different fix, and choosing the right one
      keeps the picture sharp. This tool does all three in the browser and shows the result before you save.
    </p>
    <h3>EXIF orientation explained</h3>
    <p>
      Cameras record the picture exactly as the sensor saw it and add a number from 1 to 8 in the EXIF data saying how to display it: 1 is normal, 6 means turn
      90° clockwise, 3 means 180°, 8 means 90° counter-clockwise, and 2, 4, 5 and 7 add a mirror. Browsers, phones and most editors obey the tag, but some
      older software, email clients, printers and upload forms ignore it, which is why a photo can look right on your phone and sideways elsewhere. This tool
      reads the tag, shows you the picture the way people see it, and can either rewrite the tag or bake the rotation into the pixels.
    </p>
    <h3>Lossless versus pixel rotation</h3>
    <p>
      A JPEG is stored as compressed blocks. Changing the orientation tag does not touch them, so the result is bit-for-bit the same image and the file size
      does not change. Pixel rotation decodes the picture, turns it, and compresses it again; with a high quality setting the difference is invisible, but
      each re-save can lose a little detail. Use lossless when you only need to turn a JPEG by a multiple of 90°. Use pixel rotation for PNG and WebP files,
      for any free angle, and when the photo must look right in software that ignores the tag.
    </p>
    <h3>Straightening and the crop that follows</h3>
    <p>
      Rotating a rectangle by a small angle leaves it tilted inside a larger frame, so the corners of the new frame are empty. You have two choices. Auto-crop
      keeps the largest upright rectangle that fits completely inside the rotated picture. For a 4000 × 3000 photo rotated by 3° that is about 3,860 × 2,800,
      losing about 3.5% of the width and 7% of the height. The bigger the angle, the more you lose, which is why straightening is limited to ±45°; for anything more, use the
      90° buttons first. Expand canvas keeps every pixel and fills the corners with a colour or leaves them transparent in PNG and WebP.
    </p>
    <h3>Finding the angle</h3>
    <p>
      The horizon, a door frame or a building edge usually tells you the angle. Draw a line along it and the tool measures the tilt for you. Suggest angle
      looks at the strongest edges in the picture and estimates how far they are from level or upright; it works best on architecture and seascapes and may
      find nothing in a portrait or a forest. Always check the result against the grid lines.
    </p>
    <h3>Perspective and documents</h3>
    <p>
      Rotation cannot fix a photo of a page taken at an angle, because the shape is skewed rather than turned. Retake it from straight above in good light, or
      use a document scanner app to correct the perspective. Rotating and cropping here is still useful afterwards for the final trim.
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

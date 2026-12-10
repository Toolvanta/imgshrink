import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "passport-and-id-photo-maker";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Choose the document", text: "Pick your country and document, such as US 2 × 2 in, UK 35 × 45 mm or Pakistan 35 × 45 mm. The size, head height and background rule are shown for you." },
  { title: "Add a photo and mark the head", text: "Drop a plain, front-facing photo. Press Mark head, click the top of the head and then the chin, and the tool zooms and centres it to the right size. You can also drag, zoom and rotate by hand." },
  { title: "Fix the background and light", text: "Replace a plain wall with white, off-white or light blue, and use the brightness and contrast sliders. The checklist shows head size, centring, background and lighting." },
  { title: "Download the photo and a print sheet", text: "Save the exact-size digital photo as JPG or PNG, and a 4 × 6 in or A4 sheet with as many copies as fit, as a 300 DPI JPG or PDF with cut guides." },
];

const FAQS: Faq[] = [
  {
    q: "What is the passport photo size in Pakistan?",
    a: "Pakistani passport and NADRA photos are normally 35 × 45 mm (3.5 × 4.5 cm) with a plain white background, which is 413 × 531 pixels at 300 DPI. Choose Pakistan in the list, frame the head between the guide lines and download. Because requirements can change, check the latest instructions from the passport office before you submit.",
  },
  {
    q: "How do I make a 2×2 inch photo for a US passport?",
    a: "Choose United States passport / visa. The frame is 2 × 2 inches (51 × 51 mm) and the digital file is exactly 600 × 600 pixels, kept under 240 KB for online submissions. The head must measure 1 to 1⅜ inches (25 to 35 mm) from the top of the head to the chin, on a plain white or off-white background.",
  },
  {
    q: "Can I take a passport photo with my phone?",
    a: "Yes, if you follow the rules. Stand a metre or two from a plain wall in even daylight from a window in front of you, have someone hold the phone at eye level and shoot straight on, with a neutral expression, mouth closed and no glasses glare or heavy shadows. Use the rear camera and the original file, then crop and fit it here. Avoid filters, beauty modes and selfie-wide lenses that distort the face.",
  },
  {
    q: "How do I make the background white?",
    a: "Turn on Replace the background and pick white, off-white or light blue. The tool starts from the colour at the edge of the photo and replaces everything of a similar colour that is connected to the edges, so it works best on a plain wall. Raise the tolerance if some wall is left, lower it if the hair or shoulders are being eaten, and use edge softness to hide the cut line. Always zoom in and check the edges.",
  },
  {
    q: "How do I print passport photos on 4×6 paper?",
    a: "Pick 4 × 6 in under Paper. The tool places as many copies as fit, with a gap and optional cut guides, and you download the sheet as a 300 DPI JPG or a PDF. Take it to a photo kiosk or lab, or print it at home on photo paper with the scale set to Actual size (100%), never Fit to page. Then cut along the guides.",
  },
  {
    q: "Is my photo uploaded or stored?",
    a: "No. The photo is edited and the files are made inside your browser, on your device. Nothing is sent to a server, which matters for ID photos.",
  },
];

const ABOUT = (
  <>
    <h2>Making a passport photo at home</h2>
    <p>
      A passport or visa photo has to meet exact rules: the overall size, how large the head must be, the background colour and the quality of the picture. Photo
      booths charge for this, but with a plain wall, decent light and a phone you can make an acceptable photo yourself and print it at a lab for a fraction of
      the cost. This tool does the measuring: it sizes the frame in millimetres and pixels, shows where the head should sit and builds the print sheet.
    </p>
    <h3>Common requirements</h3>
    <div className="tk-table-wrap">
      <table className="tk-table">
        <thead>
          <tr>
            <th>Document</th>
            <th>Photo size</th>
            <th>Head (crown to chin)</th>
            <th>Background</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>United States passport / visa</td><td>2 x 2 in (51 x 51 mm)</td><td>25-35 mm</td><td>White or off-white</td></tr>
          <tr><td>United Kingdom passport</td><td>35 x 45 mm</td><td>29-34 mm</td><td>Plain cream or light grey</td></tr>
          <tr><td>Schengen / EU</td><td>35 x 45 mm</td><td>32-36 mm</td><td>Light grey or white</td></tr>
          <tr><td>Pakistan passport / NADRA</td><td>35 x 45 mm</td><td>about 31-36 mm</td><td>White</td></tr>
          <tr><td>India passport / visa</td><td>51 x 51 mm / 35 x 45 mm</td><td>25-35 mm / 32-36 mm</td><td>White</td></tr>
          <tr><td>Canada passport</td><td>50 x 70 mm</td><td>31-36 mm</td><td>White or light colour</td></tr>
        </tbody>
      </table>
    </div>
    <p>
      These are typical published values, and the tool keeps them in one table with a link to the official source for each country. Authorities update their
      rules, so confirm the current ones before you pay for printing or upload a photo. The checklist is a helper, not a guarantee of acceptance.
    </p>
    <h3>How to shoot the photo</h3>
    <p>
      Use soft light from the front, such as a window with the sun not shining directly on the face, to avoid shadows under the nose and on the wall. Stand in front of a
      plain wall (white or light) about a metre from it so that your shadow does not fall on it. Hold the camera at eye height from about 1.5 metres and zoom a little
      rather than going close, which distorts the face. Look straight at the lens with a neutral expression and both eyes open, remove glasses if the authority requires, and keep hair off the eyes. Shoot at
      the highest resolution, because the frame is later cropped tight.
    </p>
    <h3>Digital versus printed submissions</h3>
    <p>
      Online applications ask for a file with an exact pixel size and a maximum file size; the US, for example, wants a square 600 × 600 pixel JPEG under 240 KB.
      The tool creates the file at those pixels and lowers the JPEG quality just enough to fit the limit. Paper applications need a print of the stated size on
      photo-quality paper. Use the sheet maker to put several copies on a 4 × 6 inch or A4 page, print at 100% scale, and cut along the guides. Most photo
      kiosks accept the JPG and print it without changes.
    </p>
    <h3>What the automatic checks do and do not do</h3>
    <p>
      Head size and centring are measured from the crown and chin points you mark, so they are only as accurate as your clicks: zoom in and place them
      carefully. The background check looks at how uniform the edges of the picture are, and the lighting check compares the brightness of the left and right
      sides of the face area. Face detection and automatic background removal use heavy machine learning models; here the face finder is used only where your
      browser has one built in, and the background tool uses colour matching, so check the result by eye.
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

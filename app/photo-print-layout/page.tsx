import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "photo-print-layout";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Choose the paper", text: "Pick A4, A5, Letter, Legal, 4 × 6 in or 5 × 7 in, portrait or landscape, and set the margin and the gap between photos." },
  { title: "Add your photos", text: "Drop one photo to print several copies, or many photos for one sheet. Give each a print size such as wallet, 4 × 6, 5 × 7, passport or a custom size in mm." },
  { title: "Fill the sheet", text: "Set the number of copies or press Fill the page. Photos are packed automatically, mixed sizes are allowed, and extra pages are added when needed. Drag inside Adjust the crop to choose what shows." },
  { title: "Export or print", text: "Download a 300 DPI PDF or JPG with exact sizes and optional cut guides, or press Print. Print at Actual size (100%)." },
];

const FAQS: Faq[] = [
  {
    q: "How many 4×6 photos fit on an A4 sheet?",
    a: "Two 4 × 6 inch photos fit on an A4 page with small margins, side by side or one above the other, because A4 is 210 × 297 mm and a photo is 102 × 152 mm. Press Fill the page to see the exact count for your margin and gap. For more copies per sheet, choose a smaller size such as 3.5 × 5 in or wallet.",
  },
  {
    q: "How do I print passport photos on A4 paper?",
    a: "Add your passport photo, choose the 35 × 45 mm Passport size (or 2 × 2 in), set a gap of 2 to 3 mm and press Fill the page. A4 holds about 24 to 30 photos of 35 × 45 mm. Turn on cut guides, download the PDF and print it at Actual size on photo paper. For a ready-sized passport photo, use the Passport & ID Photo Maker first.",
  },
  {
    q: "Why are my prints the wrong size?",
    a: "Almost always the print dialog scaled the page. Choose Actual size or 100% instead of Fit to page, set the paper size to match the sheet, and set margins to None. Printing a PDF from a browser or PDF reader with those settings gives exact sizes. Check with a ruler against the cut guides.",
  },
  {
    q: "What DPI do I need for photo prints?",
    a: "300 DPI gives sharp prints at normal viewing distance, and this tool exports at 300 DPI. Each photo card shows its effective DPI at the chosen size and warns below 150, where prints start to look soft. A 12 megapixel photo (4000 × 3000 px) is still about 300 DPI at 13 × 10 inches.",
  },
  {
    q: "Can I put different photo sizes on one page?",
    a: "Yes. Every photo has its own size, and Add another size puts the same photo on the sheet again at a different size, for example one 5 × 7 and four wallet prints. The packer places the largest first, shows the unused area and adds pages when needed.",
  },
  {
    q: "Are my photos uploaded?",
    a: "No. The layout, PDF and JPG files are created in your browser, and your photos never leave your device.",
  },
];

const ABOUT = (
  <>
    <h2>Printing several photos on one sheet</h2>
    <p>
      Printing one small photo per sheet wastes paper, and ordering many sizes from a lab adds up. This layout tool puts photos on a page at exact physical
      sizes so you can print them at home or take a single PDF to a print shop. Everything is measured in millimetres and exported at 300 DPI, and the PDF page is
      exactly the paper size.
    </p>
    <h3>Standard print sizes</h3>
    <div className="tk-table-wrap">
      <table className="tk-table">
        <thead>
          <tr>
            <th>Size</th>
            <th>Millimetres</th>
            <th>Pixels at 300 DPI</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Wallet 2.5 × 3.5 in</td><td>63.5 × 88.9</td><td>750 × 1050</td></tr>
          <tr><td>4 × 6 in</td><td>101.6 × 152.4</td><td>1200 × 1800</td></tr>
          <tr><td>5 × 7 in</td><td>127 × 177.8</td><td>1500 × 2100</td></tr>
          <tr><td>6 × 8 in</td><td>152.4 × 203.2</td><td>1800 × 2400</td></tr>
          <tr><td>Passport 35 × 45 mm</td><td>35 × 45</td><td>413 × 531</td></tr>
          <tr><td>A4 sheet</td><td>210 × 297</td><td>2480 × 3508</td></tr>
        </tbody>
      </table>
    </div>
    <h3>DPI and quality</h3>
    <p>
      DPI is how many pixels land in each inch of paper. At 300 DPI a 4 × 6 inch print needs 1200 × 1800 pixels, which nearly every phone photo has. Enlarging a
      small photo lowers its effective DPI, so a 1000 × 1500 pixel image printed at 8 × 10 inches is only about 125 DPI and looks soft. The cards show this number
      so you can reduce the size or pick a sharper photo. Cropping to fill also removes pixels, which the calculation takes into account.
    </p>
    <h3>How the packing works</h3>
    <p>
      Photos are sorted from biggest to smallest and placed along rows, starting a new row when one is full and a new page when the page is full. The packer can
      turn a photo a quarter turn to fit, then centres the block on the paper. The unused-area percentage tells you how well the page is filled: choosing sizes that
      divide the paper evenly, such as two 4 × 6 prints on A4 or eight wallets on Letter, wastes the least.
    </p>
    <h3>Printer settings for exact size</h3>
    <p>
      Open the PDF in a viewer rather than printing from a photo app, choose the paper size that matches the page, set scaling to Actual size or 100%, and turn
      off borderless or fit-to-page options. Most home printers cannot print to the very edge, so keep a margin of at least 4 to 5 mm. Print a test on plain
      paper and compare with a ruler before using photo paper.
    </p>
    <h3>Choosing paper</h3>
    <p>
      Glossy photo paper gives the most vivid colour, matt paper hides fingerprints and glare, and plain paper is fine for ID photos that will be cut and stuck
      onto forms. Use the cut guides to trim cleanly with a ruler and a craft knife or a paper trimmer.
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

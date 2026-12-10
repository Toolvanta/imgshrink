import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { BmpIcoTool } from "./Tool";

const SLUG = "bmp-ico-converter";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      steps={[
        {
          title: "Pick build .ico, build .bmp, or extract icons",
          text: "Create crisp multi-resolution Windows/favicon `.ico` bundles from any logo, export 24-bit `.bmp` files, or inspect and unpack legacy icons.",
        },
        {
          title: "Choose embedded icon resolutions",
          text: "Toggle standard favicon sizes (16, 32, 48, 64, 128, 256 px) inside a single binary `.ico` file.",
        },
        {
          title: "Download converted binary assets",
          text: "Generated strictly in pure TypeScript inside your browser with zero uploads.",
        },
      ]}
      faqs={[
        {
          q: "Does the generated favicon.ico bundle multiple pixel resolutions in one file?",
          a: "Yes. Every checked icon size is packed as an authentic PNG-inside-ICO directory entry readable by Windows Explorer and every web browser.",
        },
        {
          q: "Can I extract individual PNG icons out of an existing .ico file?",
          a: "Yes. Choose Decode / extract .ico frames and drop any `.ico` file to list and save every embedded resolution separately.",
        },
      ]}
      about={
        <p>
          BMP &amp; ICO Icon Converter implements binary Windows bitmap headers and ICO directory containers directly in
          TypeScript without external native tools or cloud uploads.
        </p>
      }
    >
      <BmpIcoTool />
    </ToolPage>
  );
}

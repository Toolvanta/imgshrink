import Link from "next/link";
import { liveTools, pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { BLOG_POSTS } from "../content/blog-meta";
import { site } from "../site.config";
import { ImageConverter } from "./ImageConverter";
import { LocaleSuggestion } from "./_components/LocaleSuggestion";

export const metadata = pageMetadata(site);

export default function Home() {
  const readyMap = new Map(liveTools(site).map((t) => [t.slug, t]));

  const belowTool = (
    <>
      <section className="tk-section tk-wrap" aria-labelledby="home-all-tools">
        <header className="tk-section-head">
          <p className="tk-eyebrow">All tools in Image Studio</p>
          <h2 id="home-all-tools">Browse every browser image tool</h2>
        </header>
        <div className="is-cat-grid">
          {(site.navGroups ?? []).map((group) => {
            const items = group.slugs
              .map((s) => readyMap.get(s))
              .filter((t): t is NonNullable<typeof t> => Boolean(t));
            if (!items.length) return null;
            return (
              <section key={group.label} className="is-cat-card" aria-label={group.label}>
                <h3>{group.label}</h3>
                <ul className="is-cat-tools">
                  {items.map((tool) => (
                    <li key={tool.slug}>
                      <Link href={tool.slug ? `/${tool.slug}/` : "/"}>
                        <strong>{tool.name}</strong>
                        <span>{tool.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </section>

      <section className="tk-section tk-wrap" aria-labelledby="home-latest-blog">
        <header className="tk-section-head">
          <p className="tk-eyebrow">Practical notes</p>
          <h2 id="home-latest-blog">Latest from the blog</h2>
        </header>
        <div className="tk-related-grid">
          {BLOG_POSTS.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}/`} className="tk-related-card">
              <small>{post.readingMinutes} min read</small>
              <strong>{post.title}</strong>
              <span>{post.description}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );

  return (
    <ToolPage
      site={site}
      belowTool={belowTool}
      relatedPosts={BLOG_POSTS}
      steps={[
        { title: "Drop or paste images", text: "Add one photo or dozens at once by drag and drop, file picker or Ctrl+V. HEIC, BMP, ICO, SVG, AVIF, JPG, PNG and WebP inputs work." },
        { title: "Choose target format & EXIF rule", text: "Pick JPG, PNG, WebP or AVIF, tune lossy quality, choose whether to keep or strip EXIF metadata and pick a transparency fill colour." },
        { title: "Reorder or override per file", text: "Leave every image on the global output format or override individual files before running the batch." },
        { title: "Save individually or as ZIP", text: "Download each converted file separately or fetch the complete batch in one clean ZIP archive." },
      ]}
      about={
        <>
          <h2>Why convert image formats inside your browser</h2>
          <p>
            Cameras, smartphones and design apps save photos in formats that websites, office suites or upload portals do
            not always accept. Newer Apple phones default to HEIC, web stores frequently deliver WebP or AVIF, and
            legacy desktop workflows still expect plain JPG or lossless PNG. Image Converter handles format switching
            strictly inside browser memory using Canvas, OffscreenCanvas and an on-demand offline HEIC decoder so nothing
            is ever uploaded.
          </p>
          <h3>How this tool differs from Image Compressor</h3>
          <p>
            Use Image Converter when you specifically need a different file extension or transparency behaviour: turning
            transparent PNG icons into crisp white-backed JPGs, switching phone HEIC captures to compatible JPEGs, or
            creating modern WebP and AVIF assets. When you want smaller file sizes while staying in the same format, open{" "}
            <Link href="/image-compressor/">Image Compressor</Link> or{" "}
            <Link href="/compress-to-target-size/">Compress to Target Size</Link>.
          </p>
          <h3>Transparency, colour profiles and EXIF privacy</h3>
          <p>
            Converting transparent PNG or WebP graphics into JPG requires filling transparent pixels with a solid shade;
            choosing pure white (#ffffff) avoids black boxes in PDF forms and email clients. Canvas re-encoding removes
            camera GPS and device tags by default, protecting your privacy before sharing online, while an optional EXIF
            retention toggle lets you preserve metadata for supported JPEG outputs when needed.
          </p>
          <h3>Supported formats and practical limits</h3>
          <p>
            Desktop Chrome, Edge, Firefox and Safari decode JPG, PNG, WebP, GIF, BMP, SVG and ICO natively; AVIF output
            depends on your browser&apos;s codec support and the converter warns clearly before encoding if AVIF write is
            unavailable. Very large batches above 100 files are processed safely in sequence without stalling the interface.
          </p>
        </>
      }
      faqs={[
        {
          q: "Are my images uploaded to a server?",
          a: "No. Conversion runs inside your browser on your device, and no files or file names ever leave your computer or phone.",
        },
        {
          q: "Which format should I pick for websites, forms or graphics?",
          a: "WebP gives small files with optional transparency for modern websites. JPG works everywhere for photographs, and PNG preserves razor-sharp lines and transparency for logos and screenshots.",
        },
        {
          q: "What does the quality slider change?",
          a: "Lossy formats like JPG, WebP and AVIF trade minor high-frequency detail for dramatically smaller bytes. Keeping quality around 80-85% usually looks identical while cutting size in half.",
        },
        {
          q: "Why does transparency turn solid after saving as JPG?",
          a: "The JPEG standard does not support an alpha channel, so transparent pixels are filled with your chosen background colour. Choose PNG or WebP if you want a clear background.",
        },
        {
          q: "Can I convert iPhone HEIC files on Windows or Android?",
          a: "Yes. When you add a .heic or .heif photo, Image Studio loads a lightweight offline WebAssembly decoder inside your browser tab and converts it straight to JPG, PNG or WebP.",
        },
      ]}
    >
      <LocaleSuggestion currentPath="/" />
      <ImageConverter />
    </ToolPage>
  );
}

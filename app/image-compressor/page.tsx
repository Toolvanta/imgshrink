import Link from "next/link";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { BLOG_POSTS } from "../../content/blog-meta";
import { site } from "../../site.config";
import { Compressor } from "./Compressor";

const SLUG = "image-compressor";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage
      site={site}
      slug={SLUG}
      relatedPosts={[BLOG_POSTS[1]]}
      steps={[
        { title: "Drop your images", text: "Add JPG, PNG, WebP or AVIF photos in bulk. Drag and drop, pick files or paste directly." },
        { title: "Pick auto quality or manual level", text: "Start with Same Format or switch PNG photos to WebP for huge savings, with an optional pixel width/height cap." },
        { title: "Compare before and after", text: "Slide the preview divider between original and compressed pixels and check exact KB savings across the batch." },
        { title: "Save files or ZIP", text: "Download individual optimized files or grab all compressed outputs in one ZIP archive." },
      ]}
      about={
        <>
          <h2>Smaller image files without guesswork</h2>
          <p>
            Image Compressor reduces byte weight while preserving sharpness on screens and product pages. Unlike{" "}
            <Link href="/">Image Converter</Link>, which focuses on switching extensions and formats across containers,
            Image Compressor keeps each file in its current format by default and automatically skips outputs that would
            actually grow larger than the source file.
          </p>
          <h3>Auto quality and smart format hints</h3>
          <p>
            Most photographic JPEGs exported straight from phones sit at 92-98% quality and compress cleanly by 50-80% at
            a visually balanced level. Turning on Auto Quality tests candidate compression levels against pixel variance so
            detailed textures retain crisp edges while flat backgrounds tighten up. When a lossless PNG photograph could
            drop more than 30% in WebP or AVIF, the tool flags that option directly beside the result.
          </p>
          <h3>When resizing dimensions matters too</h3>
          <p>
            Compressing a 4000x3000 px DSLR image without scaling leaves millions of unneeded pixels if the image will
            only display in an 800 px card or email. Setting a sensible Max Width/Height cap alongside quality compression
            cuts file weight dramatically without visible blurring at display scale.
          </p>
          <h3>Local privacy guarantee</h3>
          <p>
            All canvas resampling and encoding execute locally in your browser tab, making it safe for private scans,
            unpublished client campaigns and internal product photography.
          </p>
        </>
      }
      faqs={[
        {
          q: "How much smaller will my images get?",
          a: "Photographs typically shrink 50-80% around 75% quality or under Auto Quality. Switching heavy PNG photos to WebP saves even more.",
        },
        {
          q: "Why did one file keep its original size?",
          a: "If re-encoding an already compressed image produces an equal or larger file, Image Compressor keeps your original bytes instead of degrading quality for zero gain.",
        },
        {
          q: "How is Image Compressor different from Image Converter?",
          a: "Image Compressor focuses on minimizing size within the same format with auto-quality and before/after visual checks; Image Converter is built to switch formats cleanly.",
        },
        {
          q: "Need an exact 50 KB or 100 KB limit for an online portal?",
          a: "Use Compress to Target Size when a job or exam portal enforces a strict maximum KB threshold.",
        },
      ]}
    >
      <Compressor />
    </ToolPage>
  );
}

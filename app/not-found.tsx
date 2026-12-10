import { staticPageMetadata } from "#shared/seo";
import { NotFoundView } from "#shared/ui";
import { site } from "../site.config";

export const metadata = staticPageMetadata(site, "404", {
  title: `Page Not Found - ${site.name}`,
  description: `The page you asked for is not on ${site.name}. Browse free browser image tools instead.`,
  noindex: true,
});

export default function NotFound() {
  return <NotFoundView site={site} />;
}

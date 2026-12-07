import type { MetadataRoute } from "next";
import { SITE_URL, landings } from "./seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...landings.map((l) => ({
      url: `${SITE_URL}/${l.slug}/`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: l.kind === "destination" ? 0.8 : 0.7,
    })),
  ];
}

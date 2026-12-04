import type {MetadataRoute} from "next";

import {SITE_URL} from "@/lib/site";

/** Halaman publik (tanpa login): landing page dan kebijakan privasi. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {url: SITE_URL, changeFrequency: "weekly", priority: 1},
    {url: `${SITE_URL}/privasi`, changeFrequency: "yearly", priority: 0.3},
  ];
}

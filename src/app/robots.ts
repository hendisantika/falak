import type {MetadataRoute} from "next";

import {SITE_URL} from "@/lib/site";

/** Fitur wajib login, jadi yang perlu diindeks hanya landing page, tentang aplikasi, dan kebijakan privasi. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/tentang", "/privasi"],
      disallow: ["/api/", "/admin", "/setting"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

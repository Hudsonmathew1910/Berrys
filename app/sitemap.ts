import type { MetadataRoute } from "next";
import { getDb, schema } from "@/db";
import { inShop } from "@/lib/store-data";
import { helpPages } from "@/lib/help-pages";
import { serverEnv } from "@/lib/env";

export const revalidate = 3600; // revalidate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = serverEnv.siteUrl();

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/cart`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.5,
    },
  ];

  // Help & policy routes
  const helpRoutes: MetadataRoute.Sitemap = Object.keys(helpPages).map((slug) => ({
    url: `${baseUrl}/help/${slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // Dynamic product routes from DB
  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const db = getDb();
    const activeProducts = await db
      .select({
        id: schema.products.id,
        updatedAt: schema.products.updatedAt,
      })
      .from(schema.products)
      .where(inShop());

    productRoutes = activeProducts.map((p) => ({
      url: `${baseUrl}/products/${p.id}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    }));
  } catch (error) {
    console.error("Failed to fetch products for sitemap:", error);
  }

  return [...staticRoutes, ...productRoutes, ...helpRoutes];
}

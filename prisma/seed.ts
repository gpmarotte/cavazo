import { loadEnvConfig } from "@next/env";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

// Load env vars the same way Next.js does, so a directly-run seed
// (`tsx prisma/seed.ts`) reads `.env.development` / `.env.production` correctly.
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

/**
 * M10 keeps the app single-tenant, so every seeded row belongs to one default
 * store. The slug must match `DEFAULT_STORE_SLUG` in `src/lib/store.ts`.
 */
async function seedStore() {
  const slug = process.env.DEFAULT_STORE_SLUG?.trim() || "cavazo";
  const name = process.env.DEFAULT_STORE_NAME?.trim() || "Cavazo";

  const store = await prisma.store.upsert({
    where: { slug },
    update: { name },
    create: { name, slug, status: "ACTIVE", plan: "FREE" },
  });

  console.log(`Seeded store: ${store.name} (${store.slug})`);
  return store;
}

async function seedAdmin(storeId: string) {
  const email = process.env.ADMIN_EMAIL ?? "admin@cavazo.app";
  const password = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
  const passwordHash = await hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { storeId_email: { storeId, email } },
    update: { role: "STORE_ADMIN" },
    create: {
      email,
      name: "Administrator",
      passwordHash,
      role: "STORE_ADMIN",
      storeId,
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`Seeded store admin user: ${admin.email} (${admin.role})`);
}

/**
 * The SaaS operator. Lives outside any tenant (`storeId: null`) and signs in on
 * the platform host to manage stores.
 */
async function seedPlatformAdmin() {
  const email = process.env.PLATFORM_ADMIN_EMAIL ?? "owner@cavazo.app";
  const password = process.env.PLATFORM_ADMIN_PASSWORD ?? "platformGalo0014";
  const passwordHash = await hash(password, 12);

  const existing = await prisma.user.findFirst({
    where: { email, storeId: null },
    select: { id: true },
  });

  const admin = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { role: "PLATFORM_ADMIN", passwordHash },
      })
    : await prisma.user.create({
        data: {
          email,
          name: "Platform Owner",
          passwordHash,
          role: "PLATFORM_ADMIN",
          storeId: null,
          emailVerifiedAt: new Date(),
        },
      });

  console.log(`Seeded platform admin user: ${admin.email} (${admin.role})`);
}

async function seedCustomer(storeId: string) {
  const email = process.env.CUSTOMER_EMAIL ?? "customer@cavazo.app";
  const password = process.env.CUSTOMER_PASSWORD ?? "customerGalo0014";
  const passwordHash = await hash(password, 12);

  const customer = await prisma.user.upsert({
    where: { storeId_email: { storeId, email } },
    update: { role: "CUSTOMER" },
    create: {
      email,
      name: "Demo Customer",
      passwordHash,
      role: "CUSTOMER",
      storeId,
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`Seeded customer user: ${customer.email} (${customer.role})`);
}

async function seedCategories(storeId: string) {
  const upsertCategory = (name: string, slug: string, parentId?: string) =>
    prisma.category.upsert({
      where: { storeId_slug: { storeId, slug } },
      update: { name, parentId },
      create: { name, slug, parentId, storeId },
    });

  // Top-level categories.
  const vinos = await upsertCategory("Vinos", "vinos");
  await upsertCategory("Espumantes", "espumantes");
  await upsertCategory("Gins", "gins");

  // Sub-categories of Vinos.
  const subcategories = [
    { name: "Tinto", slug: "tinto" },
    { name: "Blanco", slug: "blanco" },
    { name: "Rosado", slug: "rosado" },
  ];
  for (const sub of subcategories) {
    await upsertCategory(sub.name, sub.slug, vinos.id);
  }

  console.log("Seeded categories: Vinos, Espumantes, Gins (+ Tinto, Blanco, Rosado)");
}

async function seedCategoryAttributes(storeId: string) {
  const bySlug = async (slug: string) => {
    const category = await prisma.category.findUnique({
      where: { storeId_slug: { storeId, slug } },
    });
    if (!category) {
      throw new Error(`Missing category: ${slug}`);
    }
    return category;
  };

  const schemas: Record<
    string,
    Array<{
      name: string;
      type: "TEXT" | "SELECT";
      options?: string[];
      placeholder?: string;
    }>
  > = {
    vinos: [
      { name: "vintage", type: "TEXT", placeholder: "e.g. 2021" },
      {
        name: "varietal",
        type: "TEXT",
        placeholder: "e.g. Malbec, Tempranillo",
      },
      { name: "aging", type: "TEXT", placeholder: "e.g. 12 months in oak" },
    ],
    espumantes: [
      {
        name: "method",
        type: "SELECT",
        options: ["Traditional method", "Charmat method"],
      },
      {
        name: "dosage",
        type: "SELECT",
        options: ["Brut Nature", "Extra Brut", "Brut", "Demi-Sec"],
      },
      { name: "varietal", type: "TEXT" },
    ],
    gins: [
      {
        name: "botanicals",
        type: "TEXT",
        placeholder: "e.g. juniper, coriander, citrus",
      },
      {
        name: "distillation",
        type: "TEXT",
        placeholder: "e.g. London dry",
      },
    ],
  };

  let count = 0;
  for (const [slug, fields] of Object.entries(schemas)) {
    const category = await bySlug(slug);
    for (const [position, field] of fields.entries()) {
      await prisma.categoryAttribute.upsert({
        where: {
          categoryId_name: { categoryId: category.id, name: field.name },
        },
        update: {
          type: field.type,
          options: field.options ?? [],
          placeholder: field.placeholder ?? null,
          position,
        },
        create: {
          categoryId: category.id,
          storeId,
          name: field.name,
          type: field.type,
          options: field.options ?? [],
          placeholder: field.placeholder ?? null,
          position,
        },
      });
      count += 1;
    }
  }

  console.log(`Seeded ${count} category attributes`);
}

async function seedProducts(storeId: string) {
  // Resolve categories by slug.
  const bySlug = async (slug: string) => {
    const category = await prisma.category.findUnique({
      where: { storeId_slug: { storeId, slug } },
    });
    if (!category) {
      throw new Error(`Missing category: ${slug}`);
    }
    return category;
  };

  const tinto = await bySlug("tinto");
  const blanco = await bySlug("blanco");
  const espumantes = await bySlug("espumantes");
  const gins = await bySlug("gins");

  const products = [
    {
      name: "Malbec Reserva",
      producer: "Bodega Los Andes",
      region: "Mendoza",
      alcohol: 14.0,
      bottleSize: "750ml",
      price: 18.5,
      stock: 60,
      description: "Full-bodied red with dark fruit and soft tannins.",
      tastingNotes: "Blackberry, plum, cocoa.",
      attributes: { vintage: 2021, varietal: "Malbec" },
      categoryId: tinto.id,
    },
    {
      name: "Sauvignon Blanc",
      producer: "Viñedos del Sur",
      region: "Casablanca",
      alcohol: 12.5,
      bottleSize: "750ml",
      price: 14.0,
      stock: 40,
      description: "Crisp and aromatic white.",
      tastingNotes: "Citrus, green apple, herbs.",
      attributes: { vintage: 2022, varietal: "Sauvignon Blanc" },
      categoryId: blanco.id,
    },
    {
      name: "Extra Brut Nature",
      producer: "Bodega Espumantes del Este",
      region: "Valle de Uco",
      alcohol: 12.0,
      bottleSize: "750ml",
      price: 22.0,
      stock: 25,
      description: "Dry sparkling wine, fine and persistent bubbles.",
      tastingNotes: "Green pear, brioche, chalk.",
      attributes: { style: "Extra Brut" },
      categoryId: espumantes.id,
    },
    {
      name: "London Dry Gin",
      producer: "Destilería del Puerto",
      region: "Buenos Aires",
      alcohol: 42.0,
      bottleSize: "700ml",
      price: 25.0,
      stock: 30,
      description: "Classic juniper-forward dry gin.",
      tastingNotes: "Juniper, coriander, citrus peel.",
      attributes: { botanicals: ["juniper", "coriander", "citrus"] },
      categoryId: gins.id,
    },
  ];

  let created = 0;
  for (const product of products) {
    const existing = await prisma.product.findFirst({
      where: { name: product.name, storeId },
    });
    if (!existing) {
      await prisma.product.create({
        data: { ...product, isPublished: true, storeId },
      });
      created += 1;
    } else if (!existing.isPublished) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { isPublished: true },
      });
    }
  }

  console.log(`Seeded ${created} sample products (${products.length - created} already present)`);
}

async function main() {
  const store = await seedStore();
  await seedPlatformAdmin();
  await seedAdmin(store.id);
  await seedCustomer(store.id);
  await seedCategories(store.id);
  await seedCategoryAttributes(store.id);
  await seedProducts(store.id);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { EpcProfileView } from "@/components/epcs/EpcProfileView";
import { db } from "@/db";
import { epcInstallers, epcOffices, epcProjects, users } from "@/db/schema";
import { eq, or, ilike } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getEpcCompleteness } from "@/lib/utils/completeness";
import { getProfileRating } from "@/lib/actions/reviews";
import { isUUID, slugify } from "@/lib/utils/slug";
import { auth } from "@clerk/nextjs/server";
import { getUserRole } from "@/lib/roles";

async function getInstallerByParam(param: string) {
  const decoded = decodeURIComponent(param).trim();
  const normalized = decoded.toLowerCase();

  if (isUUID(decoded)) {
    const installer = await db.query.epcInstallers.findFirst({
      where: eq(epcInstallers.id, decoded),
      with: { user: true }
    });
    if (installer) return installer;
  }

  // Try exact slug match first
  const installerBySlug = await db.query.epcInstallers.findFirst({
    where: eq(epcInstallers.slug, normalized),
    with: { user: true }
  });
  if (installerBySlug) return installerBySlug;

  // Fallback: match against slugified companyName (handles dots, apostrophes, spaces, etc.)
  const allInstallers = await db.query.epcInstallers.findMany({
    with: { user: true }
  });
  const matched = allInstallers.find(
    (i) => slugify(i.companyName) === normalized || i.companyName.toLowerCase() === normalized
  );
  return matched || null;
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string; locale?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const installer = await getInstallerByParam(id);

  if (!installer) return {};

  const isLive = installer.status === "live" && ((installer as any).user?.isActive ?? false);
  if (!isLive) {
    return {
      title: `${installer.companyName} (Preview) | EnergyGurus`,
      robots: { index: false, follow: false }
    };
  }

  const baseUrl = "https://www.energygurus.online";
  const slug = installer.slug || slugify(installer.companyName);
  const title = `${installer.companyName} | Verified Solar EPC | EnergyGurus`;
  const description = installer.about?.slice(0, 160) || `Learn more about ${installer.companyName}, a certified solar installer providing high-quality energy solutions.`;
  const url = `${baseUrl}/installers/${slug}`;

  return {
    title,
    description,
    keywords: [
      installer.companyName,
      `${installer.companyName} solar Pakistan`,
      `${installer.companyName} reviews`,
      `${installer.companyName} solar projects`,
      "verified solar EPC installer Pakistan",
      "best solar installers in Pakistan",
      "top solar companies in Pakistan",
      "net metering certified installer",
      "solar installation near me"
    ],
    alternates: {
      canonical: url
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "EnergyGurus",
      type: "website",
      images: installer.logoUrl ? [{ url: installer.logoUrl, width: 800, height: 800, alt: installer.companyName }] : [{ url: `${baseUrl}/new_hero_banner.jpg`, width: 1200, height: 630, alt: installer.companyName }]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: installer.logoUrl ? [installer.logoUrl] : [`${baseUrl}/new_hero_banner.jpg`]
    }
  };
}

export default async function EpcProfilePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const installer = await getInstallerByParam(id);

  if (!installer) return notFound();

  // Check live status
  const user = (installer as any).user;
  const isLive = installer.status === "live" && (user?.isActive ?? false);

  let isPreview = false;
  if (!isLive) {
    const { userId: clerkId } = await auth();
    if (!clerkId) return notFound();
    const role = await getUserRole();
    const [dbUser] = await db.select().from(users).where(eq(users.clerkId, clerkId));
    const isOwner = dbUser && dbUser.id === installer.userId;
    const isAdmin = role === "admin" || role === "super-admin";
    if (!isOwner && !isAdmin) return notFound();
    isPreview = true;
  }

  const realId = installer.id;
  const offices = await db.select().from(epcOffices).where(eq(epcOffices.epcId, realId));
  const projects = await db.select().from(epcProjects).where(eq(epcProjects.epcId, realId));
  const { rating, count } = await getProfileRating(realId);

  const { score } = getEpcCompleteness(installer, offices.length, projects.length);
  if (score < 50 && !isPreview) return notFound();

  return (
    <EpcProfileView
      installer={installer}
      offices={offices}
      projects={projects}
      rating={rating}
      count={count}
      isActive={user?.isActive ?? true}
      isPreview={isPreview}
    />
  );
}

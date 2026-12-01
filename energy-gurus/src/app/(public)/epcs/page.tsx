import { db } from "@/db";
import { epcInstallers, reviews, users, epcOffices, epcProjects } from "@/db/schema";
import { desc, asc, eq, sql, ilike, and, or } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { getEpcCompleteness } from "@/lib/utils/completeness";
import { AdBanner } from "@/components/shared/AdBanner";
import { TrackedLink } from "@/components/shared/AnalyticsTracker";
import { InstallerFilters } from "@/components/shared/installer-filters";
import type { Metadata } from "next";

import { slugify } from "@/lib/utils/slug";

export async function generateMetadata({ params }: { params: Promise<Record<string, never>> }): Promise<Metadata> {
  const baseUrl = "https://www.energygurus.online";
  const title = "Best & Top Solar Installers in Pakistan | Verified Directory";
  const description = "Find the best and top solar installers in Pakistan. Our verified directory lets you compare ratings, completed projects, and consult with the top gurus of solar.";
  return {
    title,
    description,
    keywords: [
      "best solar installers in Pakistan",
      "top solar companies in Pakistan",
      "verified solar EPC installers",
      "solar company in Lahore",
      "solar companies in Karachi",
      "solar installers Islamabad",
      "A-grade solar EPC Pakistan",
      "net metering installation Pakistan",
      "industrial solar EPC Pakistan",
      "commercial solar companies Pakistan",
      "residential solar installers Pakistan",
      "solar installation near me",
      "solar directory Pakistan"
    ],
    alternates: { canonical: `${baseUrl}/installers` },
    openGraph: {
      title, description,
      url: `${baseUrl}/installers`,
      siteName: "EnergyGurus",
      locale: "en_US",
      type: "website",
      images: [{ url: `${baseUrl}/new_hero_banner.jpg`, width: 1200, height: 630, alt: "Best Solar Installers Pakistan" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`${baseUrl}/new_hero_banner.jpg`] },
  };
}

const getInstallers = unstable_cache(
  async (sort: string, q?: string, minRating?: number, maxRating?: number, certs?: string) => {
    const conditions = [
      eq(users.isActive, true),
      eq(users.role, "epc"),
      eq(epcInstallers.status, "live"),
    ] as any[];

    if (q && q.trim()) {
      const searchPattern = `%${q.trim()}%`;
      const searchCondition = sql`(
        ${epcInstallers.companyName} ILIKE ${searchPattern}
        OR ${epcInstallers.serviceAreas}::text ILIKE ${searchPattern}
        OR ${epcInstallers.serviceAreas}::text ILIKE '%All Over Pakistan%'
        OR EXISTS (
          SELECT 1 FROM ${epcOffices}
          WHERE ${epcOffices.epcId} = ${epcInstallers.id}
          AND ${epcOffices.city} ILIKE ${searchPattern}
        )
        OR EXISTS (
          SELECT 1 FROM ${epcProjects}
          WHERE ${epcProjects.epcId} = ${epcInstallers.id}
          AND ${epcProjects.city} ILIKE ${searchPattern}
        )
      )`;
      conditions.push(searchCondition);
    }

    if (certs) {
      const certArray = certs.split(",");
      for (const c of certArray) {
        conditions.push(sql`${epcInstallers.certifications} ? ${c}`);
      }
    }

    const rawInstallers = await db
      .select({
        id: epcInstallers.id,
        slug: epcInstallers.slug,
        companyName: epcInstallers.companyName,
        ceoName: epcInstallers.ceoName,
        sectors: epcInstallers.sectors,
        certifications: epcInstallers.certifications,
        logoUrl: epcInstallers.logoUrl,
        about: epcInstallers.about,
        website: epcInstallers.website,
        socialLinks: epcInstallers.socialLinks,
        isVerified: epcInstallers.isVerified,
        tier: epcInstallers.tier,
        yearsInBusiness: epcInstallers.yearsInBusiness,
        serviceAreas: epcInstallers.serviceAreas,
        createdAt: epcInstallers.createdAt,
        avgRating: sql<number>`COALESCE(CAST(AVG(${reviews.rating}) AS FLOAT), 0)`.as("avg_rating"),
        reviewCount: sql<number>`COUNT(DISTINCT ${reviews.id})`.as("review_count"),
        officesCount: sql<number>`(SELECT COUNT(*) FROM ${epcOffices} WHERE ${epcOffices.epcId} = ${epcInstallers.id})`.mapWith(Number),
        projectsCount: sql<number>`(SELECT COUNT(*) FROM ${epcProjects} WHERE ${epcProjects.epcId} = ${epcInstallers.id})`.mapWith(Number),
        primaryCity: sql<string>`(SELECT city FROM ${epcOffices} WHERE ${epcOffices.epcId} = ${epcInstallers.id} LIMIT 1)`.as("primary_city"),
      })
      .from(epcInstallers)
      .innerJoin(users, eq(users.id, epcInstallers.userId))
      .leftJoin(reviews, eq(reviews.targetId, epcInstallers.id))
      .where(and(...conditions))
      .groupBy(epcInstallers.id)
      .orderBy((t) => {
        if (sort === "top-rated")    return [desc(t.avgRating), desc(t.reviewCount)];
        if (sort === "lowest-rated") return [asc(t.avgRating), asc(t.reviewCount)];
        if (sort === "oldest")       return asc(t.createdAt);
        return desc(t.createdAt);
      });

    const mapped = rawInstallers.map((inst) => {
      const { score } = getEpcCompleteness(inst, inst.officesCount || 0, inst.projectsCount || 0);
      return { ...inst, score };
    });

    let filtered = mapped.filter((inst) => inst.score >= 40);

    if (minRating !== undefined && minRating > 0) {
      filtered = filtered.filter((i) => (i.avgRating || 0) >= minRating);
    }

    if (maxRating !== undefined && maxRating > 0) {
      filtered = filtered.filter((i) => (i.avgRating || 0) <= maxRating);
    }

    return filtered;
  },
  ['epcs-list'],
  { revalidate: 3600, tags: ['epcs'] }
);

function renderStars(rating: number) {
  const full = Math.floor(Math.min(5, rating));
  return "★".repeat(full) + "☆".repeat(Math.max(0, 5 - full));
}

export default async function EpcListingPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; q?: string; minRating?: string; maxRating?: string; certs?: string }>;
}) {
  const params = await searchParams;
  const sort = params.sort || "newest";
  const q = params.q || "";
  const minRating = params.minRating ? parseFloat(params.minRating) : undefined;
  const maxRating = params.maxRating ? parseFloat(params.maxRating) : undefined;
  const certs = params.certs || "";

  const installers = await getInstallers(sort, q, minRating, maxRating, certs);

  return (
    <div className="min-h-screen bg-[#f5f4ef] text-ink relative">
      <AdBanner placement="skyscraper_left" targetPage="epcs" />
      <AdBanner placement="skyscraper_right" targetPage="epcs" />

      {/* Header */}
      <header className="bg-ink text-white pt-[64px] pb-[44px]">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-ibm-plex-mono text-[0.76rem] tracking-[0.14em] uppercase text-amber flex items-center gap-2.5 mb-[18px]">
              <span className="w-5 h-[1px] bg-amber" />
              Installer Directory
            </p>
            <h1 className="font-space-grotesk font-semibold text-[clamp(2rem,4vw,2.8rem)] tracking-[-0.01em]">
              Find a certified installer near you.
            </h1>
            <p className="text-paper/70 max-w-[560px] mt-[14px] text-[1.02rem]">
              Every installer in our network is vetted for certification, licensing, and track record — so you can request a quote with confidence.
            </p>
          </div>
          <Link
            href="/installers/onboard"
            className="inline-flex items-center justify-center bg-amber text-ink px-6 py-3.5 rounded-[3px] font-semibold text-sm hover:bg-[#f2b458] transition-colors shrink-0"
          >
            + Get Listed as an Installer
          </Link>
        </div>
      </header>

      {/* Leaderboard ad */}
      <div className="max-w-[1180px] mx-auto px-5 md:px-8 mt-7">
        <AdBanner placement="leaderboard_top" targetPage="epcs" />
      </div>

      {/* Filters + List Wrapper */}
      <InstallerFilters totalCount={installers.length}>
        {installers.map((installer) => {
          const rawYears = installer.yearsInBusiness;
          const currentYear = new Date().getFullYear();
          let yearsInBusiness = 1;
          if (rawYears && rawYears > 0) {
            yearsInBusiness = rawYears > 1900 ? Math.max(1, currentYear - rawYears) : rawYears;
          } else if (installer.createdAt) {
            yearsInBusiness = Math.max(1, currentYear - new Date(installer.createdAt).getFullYear());
          }

          const rawAreas = Array.isArray((installer as any).serviceAreas) ? (installer as any).serviceAreas : [];
          const isNationwide = rawAreas.includes("All Over Pakistan");
          let locationText = "Serving Pakistan";
          if (isNationwide) {
            locationText = "Serving All Over Pakistan";
          } else if (rawAreas.length > 0) {
            locationText = `Serving ${rawAreas.join(", ")}`;
          } else if (installer.primaryCity) {
            locationText = `Serving ${installer.primaryCity}`;
          }
          const slug = installer.slug || slugify(installer.companyName) || installer.id;

          return (
            <TrackedLink
              key={installer.id}
              href={`/installers/${slug}` as any}
              className="bg-white border border-[#e5e5dc] hover:border-amber rounded-[6px] p-5 md:p-6 shadow-xs hover:shadow-sm transition-all duration-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 group block"
              eventName="epc_profile_view"
              eventProperties={{ epcId: installer.id, companyName: installer.companyName }}
            >
              {/* Left: Avatar + Info */}
              <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
                {/* Avatar */}
                <div className="w-14 h-14 rounded-[6px] bg-slate-100 border border-line flex items-center justify-center shrink-0 overflow-hidden shadow-xs font-bold text-lg text-slate-700">
                  {installer.logoUrl ? (
                    <Image
                      src={installer.logoUrl}
                      width={56}
                      height={56}
                      className="object-contain w-full h-full p-1 bg-white"
                      alt={installer.companyName}
                    />
                  ) : (
                    installer.companyName.substring(0, 2).toUpperCase()
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-space-grotesk font-semibold text-base md:text-lg text-ink group-hover:text-amber transition-colors truncate">
                      {installer.companyName}
                    </h3>
                    {installer.tier && installer.tier !== "unverified" ? (
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                        installer.tier === "platinum" ? "bg-purple-100 text-purple-800 border border-purple-300" :
                        installer.tier === "diamond" ? "bg-cyan-100 text-cyan-800 border border-cyan-300" :
                        installer.tier === "gold" ? "bg-amber/20 text-amber-deep border border-amber/40" :
                        installer.tier === "silver" ? "bg-slate-200 text-slate-800 border border-slate-300" :
                        "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}>
                        ★ {installer.tier.charAt(0).toUpperCase() + installer.tier.slice(1)} Installer
                      </span>
                    ) : installer.isVerified ? (
                      <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        ★ Verified
                      </span>
                    ) : null}
                  </div>

                  <div className="text-xs text-slate-custom flex items-center gap-1.5 flex-wrap mt-1">
                    <span>📍 {locationText}</span>
                    <span>·</span>
                    <span>{yearsInBusiness} {yearsInBusiness === 1 ? "yr" : "yrs"} in business</span>
                    {installer.projectsCount > 0 && (
                      <>
                        <span>·</span>
                        <span>{installer.projectsCount} project{installer.projectsCount !== 1 ? "s" : ""}</span>
                      </>
                    )}
                  </div>

                  {/* Sector & Certification Badges */}
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {Array.isArray(installer.sectors) && installer.sectors.map((sector: string, i: number) => (
                      <span
                        key={`sector-${i}`}
                        className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full"
                      >
                        {sector}
                      </span>
                    ))}
                    {Array.isArray(installer.certifications) && installer.certifications.map((cert: string, i: number) => (
                      <span
                        key={`cert-${i}`}
                        className="text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full"
                      >
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Rating + View Profile Button */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center w-full md:w-auto gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-line">
                <div className="flex items-center gap-1 text-sm font-semibold text-ink">
                  <span className="text-amber">★</span>
                  <span>{installer.avgRating ? installer.avgRating.toFixed(1) : "5.0"}</span>
                  <span className="text-xs font-normal text-slate-custom">
                    ({installer.reviewCount || 0})
                  </span>
                </div>

                <span className="bg-ink group-hover:bg-amber text-paper group-hover:text-ink px-4 py-2 rounded-[3px] font-semibold text-xs transition-colors shrink-0">
                  View Profile
                </span>
              </div>
            </TrackedLink>
          );
        })}

        {installers.length === 0 && (
          <div className="py-20 text-center bg-white border border-line rounded-[6px] p-8 shadow-xs">
            <h3 className="font-space-grotesk font-semibold text-xl text-ink mb-2">No Installers Found</h3>
            <p className="text-slate-custom text-sm max-w-md mx-auto">
              No installers match your active location or filter criteria. Try clearing search filters or entering a different city.
            </p>
          </div>
        )}

        {installers.length >= 3 && (
          <div className="mt-8 w-full flex justify-center">
            <AdBanner placement="in_list" targetPage="epcs" />
          </div>
        )}
      </InstallerFilters>

      <AdBanner placement="leaderboard_bottom" targetPage="epcs" />
    </div>
  );
}

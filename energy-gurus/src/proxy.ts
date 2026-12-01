import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
]);

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const isClerkConfigured =
  clerkKey &&
  clerkKey.startsWith("pk_") &&
  !clerkKey.includes("your_") &&
  clerkKey !== "pk_test_...";

const clerkHandler = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    const { userId, redirectToSignIn } = await auth();
    if (!userId) {
      return redirectToSignIn({ returnBackUrl: request.url });
    }
  }
  return NextResponse.next();
});

export function proxy(req: NextRequest, event: NextFetchEvent) {
  const pathname = req.nextUrl.pathname;

  // Skip Clerk proxy for static root files like sitemap.xml and robots.txt
  const isPublicRootFile =
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname.endsWith(".xml") ||
    pathname.endsWith(".txt");
  if (isPublicRootFile) {
    return NextResponse.next();
  }

  const userAgent = req.headers.get("user-agent") || "";
  const isBot =
    /googlebot|bingbot|yandexbot|duckduckbot|slurp|baiduspider|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora\ link\ preview|showyoubot|outbrain|pinterest\/0\.|pinterestbot|slackbot|vkShare|W3C_Validator|whatsapp/i.test(
      userAgent
    );

  // Never allow User-Agent spoofing to bypass Clerk on protected dashboard or API routes.
  const isPrivatePath = isProtectedRoute(req) || pathname.startsWith("/api");
  if (isBot && !isPrivatePath) {
    return NextResponse.next();
  }

  if (!isClerkConfigured) {
    return NextResponse.next();
  }

  return clerkHandler(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|xml|txt)).*)",
    "/(api|trpc)(.*)",
  ],
};

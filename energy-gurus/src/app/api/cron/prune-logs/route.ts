import { NextResponse } from "next/server";
import { pruneOldDeveloperLogs } from "@/lib/developer-logger";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    await pruneOldDeveloperLogs();
    return NextResponse.json({
      success: true,
      message: "Pruned developer logs older than 7 days.",
      ranAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Cron Prune Logs Error]:", error);
    return NextResponse.json(
      { success: false, message: "Failed to prune developer logs." },
      { status: 500 }
    );
  }
}

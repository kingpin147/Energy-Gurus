import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, monitoringStats, inquiries } from "@/db/schema";
import { NextResponse } from "next/server";
import { getUserRole } from "@/lib/roles";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { escapeCsvCell } from "@/lib/utils/csv";

const MAX_EXPORT_ROWS = 5000;

const reportQuerySchema = z.object({
  type: z.enum(["users", "monitoring", "inquiries"]).default("users"),
});

export async function GET(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const role = await getUserRole();
        if (role !== "super-admin" && role !== "admin") {
            return new NextResponse("Forbidden", { status: 403 });
        }

        const { searchParams } = new URL(req.url);
        const parsedQuery = reportQuerySchema.safeParse({
            type: searchParams.get("type") ?? undefined,
        });
        if (!parsedQuery.success) {
            return new NextResponse("Invalid report type", { status: 400 });
        }
        const { type } = parsedQuery.data;

        let csvContent = "";
        let filename = `report_${type}_${Date.now()}.csv`;

        if (type === "users") {
            const data = await db
                .select({
                    id: users.id,
                    name: users.name,
                    email: users.email,
                    role: users.role,
                    isActive: users.isActive,
                    createdAt: users.createdAt,
                })
                .from(users)
                .orderBy(desc(users.createdAt))
                .limit(MAX_EXPORT_ROWS);
            const headers = ["ID", "Name", "Email", "Role", "Is Active", "Created At"].join(",");
            const rows = data.map(u => [
                escapeCsvCell(u.id),
                escapeCsvCell(u.name),
                escapeCsvCell(u.email),
                escapeCsvCell(u.role),
                u.isActive ? "Yes" : "No",
                u.createdAt ? u.createdAt.toISOString() : ""
            ].join(","));
            csvContent = [headers, ...rows].join("\n");
        }
        else if (type === "monitoring") {
            const data = await db
                .select({
                    id: monitoringStats.id,
                    totalPowerFlow: monitoringStats.totalPowerFlow,
                    gridExport: monitoringStats.gridExport,
                    selfConsumption: monitoringStats.selfConsumption,
                    updatedAt: monitoringStats.updatedAt,
                })
                .from(monitoringStats)
                .orderBy(desc(monitoringStats.updatedAt))
                .limit(50);
            const headers = ["ID", "Power Flow (kW)", "Grid Export (kW)", "Self Consumption (%)", "Updated At"].join(",");
            const rows = data.map(s => [
                escapeCsvCell(s.id),
                s.totalPowerFlow,
                s.gridExport,
                s.selfConsumption,
                s.updatedAt.toISOString()
            ].join(","));
            csvContent = [headers, ...rows].join("\n");
        }
        else if (type === "inquiries") {
            const data = await db
                .select({
                    id: inquiries.id,
                    guestEmail: inquiries.guestEmail,
                    subject: inquiries.subject,
                    status: inquiries.status,
                    inquiryType: inquiries.inquiryType,
                    createdAt: inquiries.createdAt,
                })
                .from(inquiries)
                .orderBy(desc(inquiries.createdAt))
                .limit(MAX_EXPORT_ROWS);
            const headers = ["ID", "Sender Email", "Subject", "Status", "Type", "Created At"].join(",");
            const rows = data.map(i => [
                escapeCsvCell(i.id),
                escapeCsvCell(i.guestEmail || "N/A"),
                escapeCsvCell(i.subject),
                escapeCsvCell(i.status),
                escapeCsvCell(i.inquiryType),
                i.createdAt.toISOString()
            ].join(","));
            csvContent = [headers, ...rows].join("\n");
        }
        else {
            return new NextResponse("Invalid report type", { status: 400 });
        }

        return new NextResponse(csvContent, {
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": `attachment; filename="${filename}"`
            }
        });
    } catch (error: any) {
        console.error("Export CSV Error:", error);
        return new NextResponse("Failed to generate report.", { status: 500 });
    }
}

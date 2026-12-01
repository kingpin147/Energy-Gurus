"use server";

import { db } from "@/db";
import { inquiries, users, notifications, brands, epcInstallers } from "@/db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq, and, desc, inArray, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sendAdminNotificationEmail } from "@/lib/mail";

import { inquirySubmissionSchema, supportMessageSchema } from "@/lib/validations/schemas";

export async function sendInquiry(formData: FormData) {
    try {
        const { userId: clerkId } = await auth();

        let senderId = null;
        if (clerkId) {
            const [user] = await db.select().from(users).where(eq(users.clerkId, clerkId));
            if (user) senderId = user.id;
        }

        const rawData = {
            receiverId: formData.get("receiverId") as string,
            message: formData.get("message") as string,
            guestName: (formData.get("guestName") as string)?.trim() || null,
            guestEmail: (formData.get("guestEmail") as string)?.trim() || null,
            guestPhone: (formData.get("guestPhone") as string)?.trim() || null,
            inquiryType: ((formData.get("inquiryType") as string) ?? "client") as "client" | "support",
        };

        const validated = inquirySubmissionSchema.safeParse(rawData);
        if (!validated.success) {
            const firstError = validated.error.issues[0]?.message || "Validation failed";
            return { success: false, message: firstError };
        }

        const { receiverId, message, guestName, guestEmail, guestPhone, inquiryType } = validated.data;

        // Idempotency guard: ignore identical retry/double-click submissions within 60s
        const dedupWindowStart = new Date(Date.now() - 60_000);
        const senderMatch = senderId
            ? eq(inquiries.senderId, senderId)
            : guestEmail
            ? eq(inquiries.guestEmail, guestEmail)
            : undefined;
        if (senderMatch) {
            const [recentDuplicate] = await db
                .select({ id: inquiries.id })
                .from(inquiries)
                .where(
                    and(
                        eq(inquiries.receiverId, receiverId),
                        eq(inquiries.message, message),
                        senderMatch,
                        gte(inquiries.createdAt, dedupWindowStart)
                    )
                )
                .limit(1);
            if (recentDuplicate) {
                return { success: true, deduplicated: true, message: "Inquiry already received." };
            }
        }

        let metadata: any = null;
        const metadataString = formData.get("metadata") as string;
        if (metadataString) {
            try {
                metadata = JSON.parse(metadataString);
            } catch {
                metadata = null;
            }
        }

        await db.insert(inquiries).values({
            senderId,
            receiverId,
            guestName: guestName || null,
            guestEmail: guestEmail || null,
            guestPhone: guestPhone || null,
            message,
            inquiryType,
            status: "new",
            isRead: false,
            metadata
        });

        // Fetch sender logo if registered
        let senderLogoUrl = null;
        if (senderId) {
            const [brand] = await db.select({ logo: brands.logoUrl }).from(brands).where(eq(brands.userId, senderId));
            const [epc] = await db.select({ logo: epcInstallers.logoUrl }).from(epcInstallers).where(eq(epcInstallers.userId, senderId));
            senderLogoUrl = brand?.logo || epc?.logo || null;
        }

        // Create notification
        await db.insert(notifications).values({
            userId: receiverId,
            title: "New Inquiry Received",
            message: `You have received a new inquiry from ${guestName || "Anonymous"}.`,
            type: "inquiry",
            link: "/dashboard/inquiries",
            senderLogoUrl
        });

        // Send email alert to admin
        const emailHtml = `
            <h3>New Lead Generated (Platform)</h3>
            <p><strong>From:</strong> ${guestName || "Anonymous"} (${guestEmail || "N/A"})</p>
            <p><strong>Phone:</strong> ${guestPhone || "N/A"}</p>
            <p><strong>Inquiry Type:</strong> ${inquiryType}</p>
            <p><strong>Message:</strong></p>
            <blockquote style="border-left: 4px solid #eee; padding-left: 10px;">${message.replace(/\n/g, '<br/>')}</blockquote>
            <br/>
            <p><a href="https://energygurus.online/dashboard/inbox">View in Admin Inbox</a></p>
        `;
        sendAdminNotificationEmail(`New Platform Lead: ${guestName || "Anonymous"}`, emailHtml).catch(console.error);

        revalidatePath("/dashboard/inquiries", "layout");
        return { success: true, message: "Inquiry sent successfully" };
    } catch (error) {
        console.error("sendInquiry error:", error);
        return { success: false, message: "Failed to send inquiry. Please try again." };
    }
}

export async function sendSupportMessage(formData: FormData) {
    try {
        const { userId: clerkId } = await auth();

        let senderId = null;
        let senderName = (formData.get("guestName") as string)?.trim() || "Platform User";
        let senderEmail = (formData.get("guestEmail") as string)?.trim() || "";

        if (clerkId) {
            const [user] = await db.select().from(users).where(eq(users.clerkId, clerkId));
            if (user) {
                senderId = user.id;
                senderName = user.name || senderName;
                senderEmail = user.email || senderEmail;
            }
        }

        const rawData = {
            senderEmail,
            senderName,
            senderPhone: (formData.get("guestPhone") as string)?.trim() || null,
            subject: (formData.get("subject") as string)?.trim() || "",
            message: (formData.get("message") as string)?.trim() || "",
            category: (formData.get("category") as string)?.trim() || null,
        };

        const validated = supportMessageSchema.safeParse(rawData);
        if (!validated.success) {
            const firstError = validated.error.issues[0]?.message || "Validation failed";
            return { success: false, message: firstError };
        }

        const { subject, message, senderPhone, category } = validated.data;

        // Find any admin/super-admin to send to
        const [admin] = await db.select().from(users)
            .where(eq(users.role, "admin"))
            .limit(1);

        const [superAdmin] = await db.select().from(users)
            .where(eq(users.role, "super-admin"))
            .limit(1);

        const adminReceiver = superAdmin ?? admin;
        if (!adminReceiver) return { success: false, message: "Support service temporarily unavailable. Please try again later." };

        await db.insert(inquiries).values({
            senderId: senderId,
            receiverId: adminReceiver.id,
            guestName: senderName,
            guestEmail: senderEmail,
            guestPhone: senderPhone || null,
            subject,
            message,
            inquiryType: "support",
            status: "new",
            isRead: false
        });

        // Create notification for admin
        await db.insert(notifications).values({
            userId: adminReceiver.id,
            title: subject || "New Support Request",
            message: `New support message from ${senderName}`,
            type: "system",
            link: "/dashboard/inbox",
            senderLogoUrl: null,
        });

        // Send email alert to admin
        const emailHtml = `
            <h3>New Support Request (Internal)</h3>
            <p><strong>From:</strong> ${senderName} (${senderEmail})</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <p><strong>Message:</strong></p>
            <blockquote style="border-left: 4px solid #eee; padding-left: 10px;">${message.replace(/\n/g, '<br/>')}</blockquote>
            <br/>
            <p><a href="https://energygurus.online/dashboard/inbox">View in Inbox</a></p>
        `;
        sendAdminNotificationEmail(`Support Request: ${subject || "No Subject"}`, emailHtml).catch(console.error);

        revalidatePath("/dashboard/support", "layout");
        return { success: true, message: "Support message sent successfully" };
    } catch (error) {
        console.error("sendSupportMessage error:", error);
        return { success: false, message: "Failed to send support message. Please try again." };
    }
}

export async function getMyInquiries(userId: string, filter: "all" | "read" | "unread" = "all") {
    const conditions = [eq(inquiries.receiverId, userId), eq(inquiries.inquiryType, "client")];
    if (filter === "read") conditions.push(eq(inquiries.isRead, true));
    if (filter === "unread") conditions.push(eq(inquiries.isRead, false));

    return db.select().from(inquiries)
        .where(and(...conditions))
        .orderBy(desc(inquiries.createdAt));
}

export async function getAdminInquiries(userId: string) {
    return db.select().from(inquiries)
        .where(and(eq(inquiries.receiverId, userId), eq(inquiries.inquiryType, "support")))
        .orderBy(desc(inquiries.createdAt));
}

export async function markInquiryAsRead(id: string) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        await db.update(inquiries)
            .set({ isRead: true, updatedAt: new Date() })
            .where(eq(inquiries.id, id));

        revalidatePath("/dashboard/inquiries", "layout");
        revalidatePath("/dashboard/inbox", "layout");
        return { success: true, message: "Marked as read" };
    } catch (error) {
        console.error("markInquiryAsRead error:", error);
        return { success: false, message: "Failed to update inquiry" };
    }
}

export async function deleteInquiry(id: string) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        await db.delete(inquiries).where(eq(inquiries.id, id));

        revalidatePath("/dashboard/inquiries", "layout");
        revalidatePath("/dashboard/inbox", "layout");
        return { success: true, message: "Inquiry deleted" };
    } catch (error) {
        console.error("deleteInquiry error:", error);
        return { success: false, message: "Failed to delete inquiry" };
    }
}

export async function updateInquiryStatus(id: string, status: "pending" | "replied" | "closed") {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        await db.update(inquiries)
            .set({ status, updatedAt: new Date() })
            .where(eq(inquiries.id, id));

        revalidatePath("/dashboard", "layout");
        return { success: true, message: "Status updated" };
    } catch (error) {
        console.error("updateInquiryStatus error:", error);
        return { success: false, message: "Failed to update status" };
    }
}

export async function replyToInquiry(id: string, replyText: string) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id));

        await db.update(inquiries)
            .set({
                reply: replyText,
                status: "replied",
                updatedAt: new Date()
            })
            .where(eq(inquiries.id, id));

        // Create notification for inquiry sender if they are a registered user
        if (inquiry && inquiry.senderId) {
            // Fetch the logo of the user who is replying (the current user)
            const [replier] = await db.select().from(users).where(eq(users.clerkId, clerkId));
            let replierLogoUrl = null;
            if (replier) {
                const [brand] = await db.select({ logo: brands.logoUrl }).from(brands).where(eq(brands.userId, replier.id));
                const [epc] = await db.select({ logo: epcInstallers.logoUrl }).from(epcInstallers).where(eq(epcInstallers.userId, replier.id));
                replierLogoUrl = brand?.logo || epc?.logo || null;
            }

            await db.insert(notifications).values({
                userId: inquiry.senderId,
                title: "Reply to your inquiry",
                message: `You have received a reply to your inquiry: "${inquiry.subject || "No Subject"}"`,
                type: "reply",
                link: "/dashboard/inbox",
                senderLogoUrl: replierLogoUrl
    });
        }

        revalidatePath("/dashboard/support", "layout");
        return { success: true, message: "Reply sent" };
    } catch (error) {
        console.error("replyToInquiry error:", error);
        return { success: false, message: "Failed to send reply" };
    }
}

export async function bulkDeleteInquiries(ids: string[]) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        if (!ids.length) return { success: false, message: "No inquiries selected" };

        await db.delete(inquiries).where(inArray(inquiries.id, ids));

        revalidatePath("/dashboard/inquiries", "layout");
        revalidatePath("/dashboard/inbox", "layout");
        return { success: true, message: `${ids.length} inquiries deleted` };
    } catch (error) {
        console.error("bulkDeleteInquiries error:", error);
        return { success: false, message: "Failed to delete inquiries" };
    }
}

export async function bulkMarkInquiriesAsRead(ids: string[]) {
    try {
        const { userId: clerkId } = await auth();
        if (!clerkId) return { success: false, message: "Unauthorized" };

        if (!ids.length) return { success: false, message: "No inquiries selected" };

        await db.update(inquiries)
            .set({ isRead: true, updatedAt: new Date() })
            .where(inArray(inquiries.id, ids));

        revalidatePath("/dashboard/inquiries", "layout");
        revalidatePath("/dashboard/inbox", "layout");
        return { success: true, message: `Marked ${ids.length} as read` };
    } catch (error) {
        console.error("bulkMarkInquiriesAsRead error:", error);
        return { success: false, message: "Failed to update inquiries" };
    }
}

export async function submitPublicContact(formData: FormData) {
    const guestName = formData.get("name") as string;
    const guestEmail = formData.get("email") as string;
    const guestPhone = formData.get("phone") as string;
    const subject = formData.get("subject") as string;
    const message = formData.get("message") as string;

    if (!guestName || !guestEmail || !message) {
        return { success: false, error: "Missing required fields." };
    }

    try {
        const [admin] = await db.select().from(users).where(eq(users.role, "super-admin")).limit(1);
        if (!admin) {
            return { success: false, error: "System configuration error: No admin found." };
        }

        await db.insert(inquiries).values({
            receiverId: admin.id,
            guestName,
            guestEmail,
            guestPhone,
            subject,
            message,
            inquiryType: "public"
    });

        // Send email alert to admin
        const emailHtml = `
            <h3>New Contact Form Submission (Public)</h3>
            <p><strong>From:</strong> ${guestName} (${guestEmail})</p>
            <p><strong>Phone:</strong> ${guestPhone || 'Not provided'}</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <p><strong>Message:</strong></p>
            <blockquote style="border-left: 4px solid #eee; padding-left: 10px;">${message.replace(/\n/g, '<br/>')}</blockquote>
            <br/>
            <p><a href="https://energygurus.net/dashboard/inbox">View in Inbox</a></p>
        `;
        sendAdminNotificationEmail(`Public Contact: ${subject || "No Subject"}`, emailHtml).catch(console.error);

        revalidatePath("/", "layout");
        return { success: true };
    } catch (error) {
        console.error("Failed to submit contact form:", error);
        return { success: false, error: "Failed to submit message. Please try again." };
    }
}

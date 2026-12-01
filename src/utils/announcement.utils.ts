import prisma from "../../prisma/client.ts";
import { HttpError } from "./httpError.ts";

export async function getOwnedAnnouncement(id: number, userId: number) {
    const announcement = await prisma.announcement.findUnique({
        where: { id },
        select: { id: true, userId: true },
    });

    if (!announcement) {
        throw new HttpError(404, "Announcement not found");
    }

    if (announcement.userId !== userId) {
        throw new HttpError(403, "Access denied");
    }

    return announcement;
}
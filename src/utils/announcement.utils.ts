import prisma from "../../prisma/client.ts";
import { HttpError } from "./httpError.ts";
import cloudinary from "./cloudinary.ts";
import * as fsp from "node:fs/promises";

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

export async function uploadImageToCloudinary(filePath: string)     {
    try {
        const result = await cloudinary.uploader.upload(filePath, {
            folder: "photos",
            resource_type: "image",
        });

        return result.secure_url;
    } finally {
        await fsp.unlink(filePath).catch(() => undefined);
    }
}
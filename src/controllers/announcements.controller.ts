import {asyncHandler} from "../utils/asyncHandler.ts";
import type {Request, Response} from "express";
import prisma from "../../prisma/client.ts";
import {HttpError} from "../utils/httpError.ts";
import {CreateAnnouncementBody, UpdateAnnouncementBody} from "../validators/announcments.validator.ts";
import {QueryParams} from "../middleware/validateQuery.ts";
import {getOwnedAnnouncement, uploadImageToCloudinary} from "../utils/announcement.utils.ts";
import {logger} from "../logger.ts";

const announcementSelect = {
    id: true,
    title: true,
    description: true,
    price: true,
    category: true,
    imageUrl: true,
    createdAt: true,
    updatedAt: true,
    user: {
        select: {
            id: true,
            username: true,
            email: true,
            name: true,
        },
    },
} as const;
export const getAnnouncements = asyncHandler(async (_req: Request, res: Response) => {
    const query = res.locals.query as QueryParams;
    const search = query.search?.trim();
    const sort = query.sort === "oldest" ? "asc" : "desc";
    const page = query.page ?? 1;
    const perPage = 10;
    const skip = (page - 1) * perPage;

    const where = search
        ? {title: {contains: search, mode: "insensitive" as const}}
        : {};

    const [data, total] = await Promise.all([
        prisma.announcement.findMany({
            where,
            orderBy: {createdAt: sort},
            skip,
            take: perPage,
            select: announcementSelect,
        }),
        prisma.announcement.count({where}),
    ]);

    const totalPages = Math.ceil(total / perPage);

    res.status(200).json({
        data,
        pagination: {
            total,
            page,
            totalPages,
            perPage,
        },
    });

});

export const getAnnouncementById = asyncHandler(async (req, res) => {
    const {id} = res.locals.params as { id: number };

    const announcement = await prisma.announcement.findUnique({
        where: {id},
        select: announcementSelect,
    });

    if (!announcement) {
        throw new HttpError(404, "Announcement not found");
    }

    res.status(200).json(announcement);
});

export const createAnnouncement = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
        throw new HttpError(401, "Unauthorized");
    }

    const {title, description, price, category} = req.body as CreateAnnouncementBody;

    const imageUrl = req.file ? await uploadImageToCloudinary(req.file.path) : undefined;

    const announcement = await prisma.announcement.create({
        data: {
            title,
            description,
            price,
            category,
            userId: Number(req.user.userId),
            ...(imageUrl ? {imageUrl} : {}),
        },
        select: announcementSelect,
    });

    logger.info(
        {announcementId: announcement.id, userId: Number(req.user!.userId), category},
        "Announcement created",
    );
    if (imageUrl) {
        logger.info({announcementId: announcement.id, userId: Number(req.user!.userId)}, "Announcement photo uploaded");
    }

    res.status(201).json(announcement);
});

export const deleteAnnouncement = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
        throw new HttpError(401, "Unauthorized: !req.params.userId");
    }
    const {id} = res.locals.params as { id: number };

    await getOwnedAnnouncement(id, Number(req.user.userId));

    await prisma.announcement.delete({where: {id}});

    res.status(204).end();
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
    if (!req.user?.userId) {
        throw new HttpError(401, "Unauthorized");
    }

    const {id} = res.locals.params as { id: number };
    const body = req.body as UpdateAnnouncementBody;

    await getOwnedAnnouncement(id, Number(req.user.userId));

    if (Object.keys(body).length === 0 && !req.file) {
        throw new HttpError(400, "At least one field or image must be provided");
    }

    const imageUrl = req.file ? await uploadImageToCloudinary(req.file.path) : undefined;

    const updatedAnnouncement = await prisma.announcement.update({
        where: {id},
        data: {...body, ...(imageUrl ? {imageUrl} : {})},
        select: announcementSelect,
    });

    if (imageUrl) {
        logger.info({announcementId: id, userId: Number(req.user!.userId)}, "Announcement photo uploaded");
    }
    res.status(200).json(updatedAnnouncement);
});
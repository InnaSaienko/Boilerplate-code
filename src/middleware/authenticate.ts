import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/httpError.ts";
import { verifyAccessToken } from "../utils/token.service.ts";
import prisma from "../../prisma/client.ts";

export async function authenticate(req: Request, res: Response, next: NextFunction) {
    const { authorization } = req.headers;

    if (!authorization) {
        return next(new HttpError(401, "Missing authorization header"));
    }

    const [bearer, token] = authorization.split(" ");

    if (bearer !== "Bearer" || !token) {
        return next(new HttpError(401, "Expected authorization header: Bearer <token>"));
    }

    try {
        const payload = verifyAccessToken(token);

        const user = await prisma.user.findUnique({
            where: { id: Number(payload.userId) },
            omit: { password: true },
        });

        if (!user) {
            return next(new HttpError(401, "User not found"));
        }

        req.user = payload;
        res.locals.user = user;

        next();
    } catch {
        next(new HttpError(401, "Invalid or expired token"));
    }
}
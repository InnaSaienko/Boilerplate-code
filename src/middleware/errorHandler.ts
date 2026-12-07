import type {Request, Response, NextFunction} from "express";
import {HttpError} from "../utils/httpError.ts";
import {logger} from "../logger.ts";
import multer from "multer";
import * as fsp from "node:fs/promises";
import {MAX_FILE_SIZE} from "./uploadImage.ts";

export function errorHandler(
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction) {

    if (req.file?.path) {
        void fsp.unlink(req.file.path).catch(() => undefined);
    }

    if (err instanceof multer.MulterError) {
        const message = err.code === "LIMIT_FILE_SIZE"
            ? `File too large (max ${MAX_FILE_SIZE}B)`
            : err.message;
        return res.status(400).json({ error: message });
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: "Invalid JSON",
            details: {
                body: ["Invalid JSON format in request body"],
            },
        });
    }

    if (err instanceof HttpError) {
        return res.status(err.status).json({error: err.message});
    }
    if (err.code === "P2025") {
        return res.status(404).json({error: "Resource not found"});
    }

    if (err.code === "P2002") {
        return res.status(409).json({error: "Unique constraint violation"});
    }
    logger.error({ err }, "Unhandled error");
    res.status(500).json({error: "Internal server error"});
}
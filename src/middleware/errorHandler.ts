import type {Request, Response, NextFunction} from "express";
import {HttpError} from "../utils/httpError.ts";
import {logger} from "../logger.ts";

export function errorHandler(
    err: any,
    _req: Request,
    res: Response,
    _next: NextFunction) {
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
import {z} from "zod";
import {NextFunction, Request, Response} from "express";

export function validateParams(schema: z.ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.params);

        if (!result.success) {
            return res.status(400).json({
                error: "Validation failed",
                details: result.error.issues,
            });
        }

        res.locals.params = result.data;
        next();
    };
}
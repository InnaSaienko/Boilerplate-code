import express from "express";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import {errorHandler} from "./src/middleware/errorHandler.ts"
import authRoutes from "./src/routes/auth.routes.ts";
import {generateOpenApiDocument} from "./src/openapi.ts";
import swaggerUi from "swagger-ui-express";
import announceRouter from "./src/routes/announcments.routes.ts";
import helmet from "helmet";
import cors from "cors";
import {HttpError} from "./src/utils/httpError.ts";
import {authLimiter} from "./src/middleware/rateLimiter.ts";
import {pinoHttp} from "pino-http";
import {logger} from "./src/logger.ts";
import {randomUUID} from "node:crypto";

const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

// 1. Helmet — безпечні HTTP-заголовки
app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"], // потрібно для Swagger UI
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          fontSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
);
// 2. CORS — лише дозволені джерела
app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }

        callback(new HttpError(403, "Not allowed by CORS"));
      },
      credentials: true,
    }),
);

app.use(cookieParser());
app.use(express.json());

app.use(
    pinoHttp({
        logger,
        genReqId: (req) => {
            const header = req.headers["x-request-id"];
            return typeof header === "string" ? header : randomUUID();
        },
        customLogLevel: (_req, res, err) => {
            if (err || res.statusCode >= 500) return "error";
            if (res.statusCode >= 400) return "warn";
            return "info";
        },
    }),
);

app.use("/auth", authLimiter, authRoutes);
app.use("/announcements", announceRouter);

const openApiDocument = generateOpenApiDocument();
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  logger.info({ port: PORT }, "Server started");
});

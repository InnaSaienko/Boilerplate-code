import "dotenv/config";
import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

export const logger = pino({
    level: isTest? "silent" : (process.env.LOG_LEVEL ?? "info"),

    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            "password",
            "*.password",
        ],
        censor: "[REDACTED]",
    },

    ...(!isProduction && !isTest && {
            transport: {
                target: "pino-pretty",
                options: {
                    colorize: true,
                    translateTime: "SYS:standard",
                    ignore: "pid,hostname",
                },
            },
        }),
});
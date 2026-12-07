import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "./validators/auth.validator.ts";

import {
  announcementIdSchema,
  createAnnouncementSchema,
  querySchema,
  updateAnnouncementSchema,
} from "./validators/announcments.validator.ts";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

// ---------- Auth ----------

registry.registerPath({
  method: "post",
  path: "/auth/register",
  tags: ["Auth"],
  request: {
    body: {
      content: {
        "application/json": { schema: registerSchema },
      },
    },
  },
  responses: {
    201: { description: "Created" },
    409: { description: "Username or email already taken" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["Auth"],
  request: {
    body: {
      content: {
        "application/json": { schema: loginSchema },
      },
    },
  },
  responses: {
    200: { description: "OK" },
    401: { description: "Invalid credentials" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  tags: ["Auth"],
  request: {
    body: {
      content: {
        "application/json": { schema: refreshSchema },
      },
    },
  },
  responses: {
    200: { description: "OK" },
    401: { description: "Invalid or expired refresh token" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: "No Content" },
    401: { description: "Unauthorized" },
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["Auth"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: "Current user" },
    401: { description: "Unauthorized" },
  },
});

// ---------- Announcements ----------

registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcements"],
  request: {
    query: querySchema,
  },
  responses: {
    200: { description: "List of announcements" },
    400: { description: "Validation failed" },
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  request: {
    params: announcementIdSchema,
  },
  responses: {
    200: { description: "Announcement details" },
    404: { description: "Announcement not found" },
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcements"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "multipart/form-data": {
          schema: createAnnouncementSchema.extend({
            image: z.any().optional().openapi({ type: "string", format: "binary" }),
          }),
        },
      },
    },
  },
  responses: {
    201: { description: "Created" },
    401: { description: "Unauthorized" },
    400: { description: "Validation failed" },
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  security: [{ bearerAuth: [] }],
  request: {
    params: announcementIdSchema,
    body: {
      content: {
        "multipart/form-data": {
          schema: updateAnnouncementSchema.extend({
            image: z.any().optional().openapi({ type: "string", format: "binary" }),
          }),
        },
      },
    },
  },
  responses: {
    200: { description: "Updated" },
    401: { description: "Unauthorized" },
    403: { description: "Forbidden" },
    404: { description: "Announcement not found" },
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  security: [{ bearerAuth: [] }],
  request: {
    params: announcementIdSchema,
  },
  responses: {
    204: { description: "No Content" },
    401: { description: "Unauthorized" },
    403: { description: "Forbidden" },
    404: { description: "Announcement not found" },
  },
});

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Rest API",
      version: "1.0.0",
      description: "REST API for your project",
    },
    servers: [{ url: "http://localhost:3000" }],
  });
}
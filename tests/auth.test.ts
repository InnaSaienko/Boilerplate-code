import {vi, describe, it, expect, beforeEach, afterAll, beforeAll} from "vitest";
import express from "express";
import request from "supertest";
import bcrypt from "bcrypt";

const {prismaMock} = vi.hoisted(() => ({
    prismaMock: {
        user: {
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
        },
        refreshToken: {
            upsert: vi.fn(),
        },
    },
}));


vi.mock("../prisma/client.ts", () => ({
    default: prismaMock,
}));

let app: express.Express;

beforeAll(async () => {
    process.env.JWT_SECRET = "test-jwt-secret";

    const {default: authRoutes} = await import("../src/routes/auth.routes.ts");
    const {errorHandler} = await import("../src/middleware/errorHandler.ts");


    app = express();
    app.use(express.json());
    app.use("/auth", authRoutes);
    app.use(errorHandler);
});

beforeEach(() => {
    vi.clearAllMocks();
});

function newUser() {
    return {
        username: "taras_petrenko",
        email: "taras@example.com",
        name: "Taras",
        password: "password123",
    }
}

afterAll(() => {
    vi.restoreAllMocks();
});

describe("test API /api/auth/register", () => {
    it("returns 201 for valid data", async () => {
        const body = newUser()
        prismaMock.user.findFirst.mockResolvedValue(null);
        prismaMock.user.create.mockResolvedValue({
            id: 1,
            ...body,
            password: "hashed-password123",
        });
        prismaMock.refreshToken.upsert.mockResolvedValue({});

        const response = await request(app).post("/auth/register").send(body);

        expect(response.status).toBe(201);
        expect(response.body.user).toMatchObject({
            id: 1,
            username: body.username,
            email: body.email,
            name: body.name,
        })
        expect(response.body.user).not.toHaveProperty("password");
        expect(typeof response.body.accessToken).toBe("string");
        expect(typeof response.body.refreshToken).toBe("string");
    });
    it("returns 409 when the email is already taken", async () => {
        const body = newUser();
        prismaMock.user.findFirst.mockResolvedValue({
            id: 2,
            username: "other_user",
            email: body.email,
            name: "Other",
            password: "hashed-password",
        })

        const response = await request(app).post("/auth/register").send(body);

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ error: "Username or email already taken" });
        expect(prismaMock.user.create).not.toHaveBeenCalled();
    })
});

describe("test API /api/auth/login", () => {
    it("returns 401 for invalid password", async () => {
        const hashedPassword = await bcrypt.hash("password123", 10);

        prismaMock.user.findUnique.mockResolvedValue({
            id: 1,
            username: "taras_petrenko",
            email: "taras@example.com",
            name: "Taras",
            password: hashedPassword,
        });

        const response = await request(app).post("/auth/login").send({
            username: "taras_petrenko",
            password: "wrong-password",
        });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: "Invalid credentials" });
    })
})

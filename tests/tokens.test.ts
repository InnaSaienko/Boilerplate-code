import {vi, beforeAll, describe, expect, it} from "vitest";

// Mock it so unit tests don't need a real database.
vi.mock("../prisma/client.ts", () => ({
    default: {},
}));

type TokenPayload = { userId: string; type?: string; iat?: number; exp?: number };
type TokenType = "access" | "refresh";

const userId = 5;

let generateAccessToken: (userId: number) => string;
let generateRefreshToken: (userId: number) => string;
let verifyToken: (token: string, expectedType: TokenType) => TokenPayload;

beforeAll(async () => {
    process.env.JWT_SECRET = "test=jwt-secret";

    const mod = await import("../src/utils/token.service.ts");
    generateAccessToken = mod.generateAccessToken;
    generateRefreshToken = mod.generateRefreshToken;
    verifyToken = mod.verifyToken;
});


describe("generateAccessToken", () => {
    it("creates a signed JWT with userId and access type", () => {
            const accessToken = generateAccessToken(userId);

            expect(typeof accessToken).toBe("string");
            expect(accessToken.split(".")).toHaveLength(3);

            const payload = verifyToken(accessToken, "access");

            expect(payload.userId).toBe("5");
            expect(payload).toHaveProperty("type", "access");
        }
    )
});

describe("generateRefreshToken", () => {
    it("creates a signed JWT with userId and refresh type", () => {
        const refreshToken = generateRefreshToken(userId);

        expect(typeof refreshToken).toBe("string");
        expect(refreshToken.split(".")).toHaveLength(3);

        const payload = verifyToken(refreshToken, "refresh");

        expect(payload.userId).toBe("5");
        expect(payload).toHaveProperty("type", "refresh");
    })
})

describe("verifyToken", () => {
    it("accepts a valid access token when access is expected", () => {
        const token = generateAccessToken(userId);

        const payload = verifyToken(token, "access");

        expect(payload.userId).toBe("5");
        expect(payload.type).toBe("access");
    });

    it("accepts a valid refresh token when refresh is expected", () => {
        const token = generateRefreshToken(userId);

        const payload = verifyToken(token, "refresh");

        expect(payload.userId).toBe("5");
        expect(payload.type).toBe("refresh");
    });

    it("rejects an access token when refresh is expected", () => {
        const accessToken = generateAccessToken(userId);

        expect(() => verifyToken(accessToken, "refresh")).toThrow(
            "Invalid refresh token",
        );
    });

    it("rejects a refresh token when access is expected", () => {
        const refreshToken = generateRefreshToken(userId);

        expect(() => verifyToken(refreshToken, "access")).toThrow(
            "Invalid access token",
        );
    });

    it("rejects a malformed token", () => {
        expect(() => verifyToken("not-a-jwt", "access")).toThrow();
    });
})


import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("MediFlow API Tests", () => {

  it("should reject unauthenticated access to protected route", async () => {
    const response = await request(app)
      .get("/api/protected");

    expect(response.status).toBe(401);
  });

  it("should return 404 for an unknown route", async () => {
    const response = await request(app)
      .get("/api/this-route-does-not-exist");

    expect(response.status).toBe(404);
  });


it("should reject an invalid JWT token", async () => {
  const response = await request(app)
    .get("/api/protected")
    .set("Authorization", "Bearer invalid.token.here");

  expect(response.status).toBe(401);
  expect(response.body.message).toBe("Invalid or expired token");
});

it("should allow access with a valid JWT token", async () => {
  const jwt = await import("jsonwebtoken");

  const token = jwt.default.sign(
    { userId: "test-user-id", role: "PATIENT" },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );

  const response = await request(app)
    .get("/api/protected")
    .set("Authorization", `Bearer ${token}`);

  expect(response.status).toBe(200);
});


});


import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Login API", () => {
  it("should successfully login a registered patient", async () => {
    const email = `login_${Date.now()}@example.com`;
    const password = "Password123";

    // First register the patient
    await request(app)
      .post("/api/register")
      .send({
        name: "Login Test Patient",
        email,
        password
      });

    // Then login
    const response = await request(app)
      .post("/api/login")
      .send({ email, password });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(email);
    expect(response.body.user.role).toBe("PATIENT");
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/login")
      .send({
        email: "nonexistent@test.com",
        password: "WrongPassword123"
      });

    expect(response.status).toBe(401);
  });

  it("should reject login when email or password is missing", async () => {
    const response = await request(app)
      .post("/api/login")
      .send({ email: "test@example.com" });

    expect(response.status).toBe(400);
  });
});

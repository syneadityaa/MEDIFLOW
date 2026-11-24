
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Registration API", () => {
  it("should reject registration when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/register")
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject an invalid email", async () => {
    const response = await request(app)
      .post("/api/register")
      .send({
        name: "Test Patient",
        email: "invalid-email",
        password: "Password123"
      });

    expect(response.status).toBe(400);
  });

  it("should reject a password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/register")
      .send({
        name: "Test Patient",
        email: "shortpass@test.com",
        password: "123"
      });

    expect(response.status).toBe(400);
  });
});


it("should successfully register a new patient", async () => {
  const email = `test_${Date.now()}@example.com`;

  const response = await request(app)
    .post("/api/register")
    .send({
      name: "Test Patient",
      email,
      password: "Password123"
    });

  expect(response.status).toBe(201);
  expect(response.body.user.email).toBe(email);
  expect(response.body.user.role).toBe("PATIENT");
  expect(response.body.user.passwordHash).toBeUndefined();
});

it("should reject registration with an already registered email", async () => {
  const email = `duplicate_${Date.now()}@example.com`;

  await request(app)
    .post("/api/register")
    .send({
      name: "Test Patient",
      email,
      password: "Password123"
    });

  const response = await request(app)
    .post("/api/register")
    .send({
      name: "Another Patient",
      email,
      password: "Password123"
    });

  expect(response.status).toBe(409);
});


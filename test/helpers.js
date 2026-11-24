
import request from "supertest";
import app from "../src/app.js";

export async function createPatient() {
  const email = `patient_${Date.now()}_${Math.random()}@example.com`;
  const password = "Password123";

  await request(app)
    .post("/api/register")
    .send({
      name: "Appointment Test Patient",
      email,
      password,
    });

  const loginResponse = await request(app)
    .post("/api/login")
    .send({ email, password });

  return {
    token: loginResponse.body.token,
    email,
  };
}

export async function createDoctor(email = "asha.doctor@test.com") {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error("SEED_PASSWORD is missing from .env.test");
  }

  const response = await request(app)
    .post("/api/login")
    .send({ email, password });

  if (response.status !== 200 || !response.body.token) {
    throw new Error(
      `Doctor login failed for ${email}. Check test database seed and credentials.`
    );
  }

  return {
    token: response.body.token,
    email,
  };
}

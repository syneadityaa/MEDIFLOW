

import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Doctor Search API", () => {
  it("should return the list of doctors", async () => {
    const response = await request(app).get("/api/doctors");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body.pagination).toBeDefined();
  });

  it("should filter doctors by specialty", async () => {
    const response = await request(app)
      .get("/api/doctors")
      .query({ specialty: "Cardiology" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    response.body.data.forEach((doctor) => {
      expect(doctor.specialty.name.toLowerCase()).toBe("cardiology");
    });
  });

  it("should reject an invalid page number", async () => {
    const response = await request(app)
      .get("/api/doctors")
      .query({ page: 0 });

    expect(response.status).toBe(400);
  });

  it("should reject an invalid limit", async () => {
    const response = await request(app)
      .get("/api/doctors")
      .query({ limit: 100 });

    expect(response.status).toBe(400);
  });

  it("should reject invalid sorting parameters", async () => {
    const response = await request(app)
      .get("/api/doctors")
      .query({ sortBy: "password" });

    expect(response.status).toBe(400);
  });
});

describe("Doctor Slots API", () => {
  it("should reject an invalid doctor ID", async () => {
    const response = await request(app)
      .get("/api/doctors/abc/slots");

    expect(response.status).toBe(400);
  });

  it("should return 404 for a doctor that does not exist", async () => {
    const response = await request(app)
      .get("/api/doctors/999999/slots");

    expect(response.status).toBe(404);
  });
});

describe("Doctor Queue API", () => {
  it("should reject an invalid doctor ID", async () => {
    const response = await request(app)
      .get("/api/doctors/abc/queue");

    expect(response.status).toBe(400);
  });

  it("should return 404 for a doctor that does not exist", async () => {
    const response = await request(app)
      .get("/api/doctors/999999/queue");

    expect(response.status).toBe(404);
  });
});

describe("Doctor Slots - Integration Tests", () => {
  it("should return available future slots for a doctor", async () => {
    const doctorsResponse = await request(app)
      .get("/api/doctors");

    const doctorId = doctorsResponse.body.data[0].id;

    const response = await request(app)
      .get(`/api/doctors/${doctorId}/slots`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeInstanceOf(Array);

    response.body.data.forEach((slot) => {
      expect(new Date(slot.startsAt).getTime())
        .toBeGreaterThan(Date.now());
    });
  });

  it("should return slots in ascending time order", async () => {
    const doctorsResponse = await request(app)
      .get("/api/doctors");

    const doctorId = doctorsResponse.body.data[0].id;

    const response = await request(app)
      .get(`/api/doctors/${doctorId}/slots`);

    const slots = response.body.data;

    for (let i = 1; i < slots.length; i++) {
      expect(new Date(slots[i].startsAt).getTime())
        .toBeGreaterThanOrEqual(
          new Date(slots[i - 1].startsAt).getTime()
        );
    }
  });
});

describe("Doctor Queue API - Integration Tests", () => {
  it("should return a valid queue response", async () => {
    const doctorsResponse = await request(app)
      .get("/api/doctors");

    const doctorId = doctorsResponse.body.data[0].id;

    const response = await request(app)
      .get(`/api/doctors/${doctorId}/queue`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.doctorId).toBe(doctorId);
    expect(response.body.waitingCount).toBeGreaterThanOrEqual(0);
    expect(response.body.queue).toBeInstanceOf(Array);
  });

  it("should return queue information with the expected structure", async () => {
    const doctorsResponse = await request(app)
      .get("/api/doctors");

    const doctorId = doctorsResponse.body.data[0].id;

    const response = await request(app)
      .get(`/api/doctors/${doctorId}/queue`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("generatedAt");
    expect(response.body).toHaveProperty("averageConsultationMins");
    expect(response.body).toHaveProperty("activeConsultation");
    expect(response.body).toHaveProperty("estimateNote");
  });
});

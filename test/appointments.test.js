
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { createPatient } from "./helpers.js";

// Find an available slot across all doctors
async function getAvailableSlot() {
  const doctorsResponse = await request(app).get("/api/doctors");

  expect(doctorsResponse.status).toBe(200);

  for (const doctor of doctorsResponse.body.data) {
    const slotsResponse = await request(app)
      .get(`/api/doctors/${doctor.id}/slots`);

    const slot = slotsResponse.body.data?.[0];

    if (slot) return slot;
  }

  throw new Error("No available appointment slots found");
}

// Book an appointment and return its ID
async function bookTestAppointment(token) {
  const slot = await getAvailableSlot();

  const booking = await request(app)
    .post("/api/appointments")
    .set("Authorization", `Bearer ${token}`)
    .send({ slotId: slot.id });

  expect(booking.status).toBe(201);

  return booking.body.data.id;
}

describe("Appointment Booking API", () => {

  // 1. Successful booking
  it("should successfully book an available slot", async () => {
    const { token } = await createPatient();

    const slot = await getAvailableSlot();

    const response = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${token}`)
      .send({ slotId: slot.id });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  // 2. Prevent duplicate slot booking
  it("should prevent two patients from booking the same slot", async () => {
    const patient1 = await createPatient();
    const patient2 = await createPatient();

    const slot = await getAvailableSlot();

    const firstBooking = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patient1.token}`)
      .send({ slotId: slot.id });

    expect(firstBooking.status).toBe(201);

    const secondBooking = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patient2.token}`)
      .send({ slotId: slot.id });

    expect(secondBooking.status).toBe(409);
  });

  // 3. Reject unauthenticated booking
  it("should reject booking without authentication", async () => {
    const response = await request(app)
      .post("/api/appointments")
      .send({ slotId: 1 });

    expect(response.status).toBe(401);
  });

  // 4. Reject invalid slot ID
  it("should reject booking with an invalid slot ID", async () => {
    const { token } = await createPatient();

    const response = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${token}`)
      .send({ slotId: 999999 });

    expect(response.status).toBe(404);
  });

  // 5. Successful check-in
  it("should successfully check in for an appointment", async () => {
    const patient = await createPatient();
    const appointmentId = await bookTestAppointment(patient.token);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/check-in`)
      .set("Authorization", `Bearer ${patient.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("CHECKED_IN");
  });

  // 6. Prevent another patient from checking in
  it("should prevent another patient from checking in", async () => {
    const patient1 = await createPatient();
    const patient2 = await createPatient();

    const appointmentId = await bookTestAppointment(patient1.token);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/check-in`)
      .set("Authorization", `Bearer ${patient2.token}`);

    expect(response.status).toBe(403);
  });

  // 7. Prevent duplicate check-in
  it("should prevent duplicate check-in", async () => {
    const patient = await createPatient();
    const appointmentId = await bookTestAppointment(patient.token);

    await request(app)
      .patch(`/api/appointments/${appointmentId}/check-in`)
      .set("Authorization", `Bearer ${patient.token}`);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/check-in`)
      .set("Authorization", `Bearer ${patient.token}`);

    expect(response.status).toBe(409);
  });

  // 8. Successful cancellation
  it("should successfully cancel a booked appointment", async () => {
    const patient = await createPatient();
    const appointmentId = await bookTestAppointment(patient.token);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/cancel`)
      .set("Authorization", `Bearer ${patient.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  // 9. Prevent another patient from cancelling
  it("should prevent another patient from cancelling an appointment", async () => {
    const patient1 = await createPatient();
    const patient2 = await createPatient();

    const appointmentId = await bookTestAppointment(patient1.token);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/cancel`)
      .set("Authorization", `Bearer ${patient2.token}`);

    expect(response.status).toBe(404);
  });

  // 10. Prevent cancellation after check-in
  it("should prevent cancellation after check-in", async () => {
    const patient = await createPatient();
    const appointmentId = await bookTestAppointment(patient.token);

    await request(app)
      .patch(`/api/appointments/${appointmentId}/check-in`)
      .set("Authorization", `Bearer ${patient.token}`);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/cancel`)
      .set("Authorization", `Bearer ${patient.token}`);

    expect(response.status).toBe(400);
  });

});

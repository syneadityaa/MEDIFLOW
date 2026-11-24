
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/config/prisma.js";
import { createPatient, createDoctor } from "./helpers.js";

async function bookAppointmentForDoctor(patientToken, doctorEmail) {
  const user = await prisma.user.findUnique({
    where: { email: doctorEmail },
    select: { id: true },
  });

  expect(user).toBeTruthy();

  const doctor = await prisma.doctor.findUnique({
    where: { userId: user.id },
  });

  expect(doctor).toBeTruthy();

  // Clean up stale active consultations from earlier test runs.
  await prisma.appointment.updateMany({
    where: {
      status: "IN_CONSULTATION",
      slot: {
        doctorId: doctor.id,
      },
    },
    data: {
      status: "DONE",
      endedAt: new Date(),
    },
  });

  // Create a fresh future slot for this test.
  const startsAt = new Date(
    Date.now() + 60 * 60 * 1000 + Math.floor(Math.random() * 60000)
  );

  const slot = await prisma.slot.create({
    data: {
      doctorId: doctor.id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 15 * 60000),
    },
  });

  const booking = await request(app)
    .post("/api/appointments")
    .set("Authorization", `Bearer ${patientToken}`)
    .send({ slotId: slot.id });

  expect(booking.status).toBe(201);

  return booking.body.data.id;
}

async function checkInAppointment(patientToken, appointmentId) {
  const response = await request(app)
    .patch(`/api/appointments/${appointmentId}/check-in`)
    .set("Authorization", `Bearer ${patientToken}`);

  expect(response.status).toBe(200);
}

async function completeConsultation(doctorToken, appointmentId) {
  const response = await request(app)
    .patch(`/api/appointments/${appointmentId}/complete`)
    .set("Authorization", `Bearer ${doctorToken}`);

  expect(response.status).toBe(200);
}

describe("Doctor Appointment API", () => {
  it("should return today's appointments for a doctor", async () => {
    const doctor = await createDoctor();

    const response = await request(app)
      .get("/api/appointments/doctor/today")
      .set("Authorization", `Bearer ${doctor.token}`);

    expect(response.status).toBe(200);
    expect(typeof response.body.count).toBe("number");
    expect(Array.isArray(response.body.appointments)).toBe(true);
  });

  it("should successfully start a checked-in appointment", async () => {
    const patient = await createPatient();
    const doctor = await createDoctor();

    const appointmentId = await bookAppointmentForDoctor(
      patient.token,
      doctor.email
    );

    await checkInAppointment(patient.token, appointmentId);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/start`)
      .set("Authorization", `Bearer ${doctor.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("IN_CONSULTATION");

    await completeConsultation(doctor.token, appointmentId);
  });

  it("should prevent another doctor from starting the appointment", async () => {
    const patient = await createPatient();

    const doctor1 = await createDoctor("asha.doctor@test.com");
    const doctor2 = await createDoctor("rahul.doctor@test.com");

    const appointmentId = await bookAppointmentForDoctor(
      patient.token,
      doctor1.email
    );

    await checkInAppointment(patient.token, appointmentId);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/start`)
      .set("Authorization", `Bearer ${doctor2.token}`);

    expect(response.status).toBe(403);
  });

  it("should successfully complete an active consultation", async () => {
    const patient = await createPatient();
    const doctor = await createDoctor();

    const appointmentId = await bookAppointmentForDoctor(
      patient.token,
      doctor.email
    );

    await checkInAppointment(patient.token, appointmentId);

    const startResponse = await request(app)
      .patch(`/api/appointments/${appointmentId}/start`)
      .set("Authorization", `Bearer ${doctor.token}`);

    expect(startResponse.status).toBe(200);

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/complete`)
      .set("Authorization", `Bearer ${doctor.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("DONE");
  });

  it("should prevent completing an appointment that has not started", async () => {
    const patient = await createPatient();
    const doctor = await createDoctor();

    const appointmentId = await bookAppointmentForDoctor(
      patient.token,
      doctor.email
    );

    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/complete`)
      .set("Authorization", `Bearer ${doctor.token}`);

    expect(response.status).toBe(409);
  });
});

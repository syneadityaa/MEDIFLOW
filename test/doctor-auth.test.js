
import { describe, it, expect } from "vitest";
import { createDoctor } from "./helpers.js";

describe("Doctor Authentication", () => {
  it("should successfully authenticate a seeded doctor", async () => {
    const doctor = await createDoctor();

    expect(doctor.token).toBeTruthy();
    expect(doctor.email).toBe("asha.doctor@test.com");
  });
});

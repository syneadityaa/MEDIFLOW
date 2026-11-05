
const prisma = require("./config/prisma");
const bcrypt = require("bcryptjs");

// Never ship a shared, public password. Set SEED_PASSWORD in your env.
// A demo fallback is used only outside production.
const TEST_PASSWORD =
  process.env.SEED_PASSWORD ||
  (process.env.NODE_ENV === "production" ? null : "TestDoctor123!");

if (!TEST_PASSWORD) {
  console.error("SEED_PASSWORD must be set to seed doctors in production.");
  process.exit(1);
}

async function seedDoctors() {
  try {
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

    // Create or reuse specialties.
    const specialtyNames = [
      "Cardiology",
      "Dermatology",
      "Neurology",
      "Orthopedics",
      "Pediatrics",
      "Gynecology",
      "Ophthalmology",
      "ENT",
      "Dentistry",
      "General Medicine",
    ];

    const specialties = {};

    for (const name of specialtyNames) {
      specialties[name] = await prisma.specialty.upsert({
        where: { name },
        update: {},
        create: { name },
      });
    }

    // Demo doctors. Names intentionally do not contain "Dr."
    // because the frontend adds that prefix.
    const testDoctors = [
      {
        name: "Asha Sharma",
        email: "asha.doctor@test.com",
        specialty: "Cardiology",
        rating: 4.8,
        avgConsultMins: 15,
      },
      {
        name: "Rahul Mehta",
        email: "rahul.doctor@test.com",
        specialty: "Cardiology",
        rating: 4.5,
        avgConsultMins: 20,
      },
      {
        name: "Neha Verma",
        email: "neha.doctor@test.com",
        specialty: "Dermatology",
        rating: 4.7,
        avgConsultMins: 15,
      },
      {
        name: "Arjun Kapoor",
        email: "arjun.doctor@test.com",
        specialty: "Neurology",
        rating: 4.9,
        avgConsultMins: 25,
      },
      {
        name: "Priya Singh",
        email: "priya.doctor@test.com",
        specialty: "Orthopedics",
        rating: 4.6,
        avgConsultMins: 20,
      },
      {
        name: "Rohan Gupta",
        email: "rohan.doctor@test.com",
        specialty: "Pediatrics",
        rating: 4.8,
        avgConsultMins: 15,
      },
      {
        name: "Ananya Rao",
        email: "ananya.doctor@test.com",
        specialty: "Gynecology",
        rating: 4.9,
        avgConsultMins: 20,
      },
      {
        name: "Vikram Joshi",
        email: "vikram.doctor@test.com",
        specialty: "Ophthalmology",
        rating: 4.4,
        avgConsultMins: 15,
      },
      {
        name: "Kavita Mishra",
        email: "kavita.doctor@test.com",
        specialty: "ENT",
        rating: 4.7,
        avgConsultMins: 15,
      },
      {
        name: "Sahil Malhotra",
        email: "sahil.doctor@test.com",
        specialty: "Dentistry",
        rating: 4.5,
        avgConsultMins: 20,
      },
      {
        name: "Meera Nair",
        email: "meera.doctor@test.com",
        specialty: "General Medicine",
        rating: 4.8,
        avgConsultMins: 15,
      },
      {
        name: "Karan Patel",
        email: "karan.doctor@test.com",
        specialty: "Neurology",
        rating: 4.6,
        avgConsultMins: 25,
      },
      {
        name: "Ishita Das",
        email: "ishita.doctor@test.com",
        specialty: "Dermatology",
        rating: 4.9,
        avgConsultMins: 15,
      },
      {
        name: "Manish Yadav",
        email: "manish.doctor@test.com",
        specialty: "Orthopedics",
        rating: 4.3,
        avgConsultMins: 20,
      },
      {
        name: "Pooja Sinha",
        email: "pooja.doctor@test.com",
        specialty: "Pediatrics",
        rating: 4.7,
        avgConsultMins: 15,
      },
    ];

    for (const doctorData of testDoctors) {
      const user = await prisma.user.upsert({
        where: { email: doctorData.email },
        update: {
          name: doctorData.name,
          role: "DOCTOR",
        },
        create: {
          name: doctorData.name,
          email: doctorData.email,
          passwordHash,
          role: "DOCTOR",
        },
      });

      await prisma.doctor.upsert({
        where: { userId: user.id },
        update: {
          specialtyId: specialties[doctorData.specialty].id,
          rating: doctorData.rating,
          avgConsultMins: doctorData.avgConsultMins,
        },
        create: {
          userId: user.id,
          specialtyId: specialties[doctorData.specialty].id,
          rating: doctorData.rating,
          avgConsultMins: doctorData.avgConsultMins,
        },
      });

      console.log(
        `Seeded: ${doctorData.name} - ${doctorData.specialty}`
      );
    }

    console.log("\nDoctor seed completed successfully!");
    console.log(`Total demo doctors: ${testDoctors.length}`);
    if (!process.env.SEED_PASSWORD) {
      console.log(`Demo password for all doctors: ${TEST_PASSWORD}`);
    } else {
      console.log("Doctors seeded with the password from SEED_PASSWORD.");
    }
  } catch (error) {
    console.error("Error seeding doctors:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedDoctors();

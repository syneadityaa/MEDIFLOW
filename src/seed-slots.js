
const prisma = require("./config/prisma");

// Convert an IST calendar date and time into a JavaScript Date.
// IST is UTC+05:30.
function createISTDate(year, month, day, hour, minute) {
  return new Date(
    Date.UTC(year, month - 1, day, hour - 5, minute - 30)
  );
}

function getNextDayISTDates() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value);
  const day = Number(parts.find((p) => p.type === "day").value);

  const todayUTC = new Date(Date.UTC(year, month - 1, day));

  return [1, 2].map((offset) => {
    const nextDate = new Date(todayUTC);
    nextDate.setUTCDate(nextDate.getUTCDate() + offset);

    return {
      year: nextDate.getUTCFullYear(),
      month: nextDate.getUTCMonth() + 1,
      day: nextDate.getUTCDate(),
    };
  });
}

async function main() {
  const doctors = await prisma.doctor.findMany({
    select: {
      id: true,
      user: {
        select: {
          name: true,
        },
      },
    },
  });

  if (doctors.length === 0) {
    throw new Error(
      "No doctors found. Run seed-doctors.js before seed-slots.js."
    );
  }

  const dates = getNextDayISTDates();

  const dailyTimes = [
    { hour: 9, minute: 0 },
    { hour: 11, minute: 0 },
    { hour: 14, minute: 0 },
  ];

  let createdOrUpdated = 0;

  for (const doctor of doctors) {
    for (const date of dates) {
      for (const time of dailyTimes) {
        const startsAt = createISTDate(
          date.year,
          date.month,
          date.day,
          time.hour,
          time.minute
        );

        const endsAt = new Date(
          startsAt.getTime() + 30 * 60 * 1000
        );

        await prisma.slot.upsert({
          where: {
            doctorId_startsAt: {
              doctorId: doctor.id,
              startsAt,
            },
          },
          // Do not reset isBooked when rerunning the seed.
          update: {},
          create: {
            doctorId: doctor.id,
            startsAt,
            endsAt,
          },
        });

        createdOrUpdated++;
      }
    }

    console.log(`Created 6 slots for ${doctor.user.name}`);
  }

  console.log("\nSlot seed completed successfully!");
  console.log(`Doctors found: ${doctors.length}`);
  console.log(`Slots processed: ${createdOrUpdated}`);
  console.log("Each doctor has 6 seeded future slots.");
}

main()
  .catch((error) => {
    console.error("Error seeding slots:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

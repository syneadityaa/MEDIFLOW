
const prisma = require("../config/prisma");

const getDoctors = async (req, res) => {
  try {
    const { specialty } = req.query;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be positive and limit must be between 1 and 50",
      });
    }

    if (
      specialty !== undefined &&
      (typeof specialty !== "string" || !specialty.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Specialty must be a non-empty string",
      });
    }

    const sortBy = req.query.sortBy ?? "id";
    const order = req.query.order ?? "asc";

    const allowedSortFields = ["id", "rating"];

    if (
      typeof sortBy !== "string" ||
      !allowedSortFields.includes(sortBy) ||
      typeof order !== "string" ||
      !["asc", "desc"].includes(order)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting parameters",
      });
    }

    const where = specialty
      ? {
          specialty: {
            name: {
              equals: specialty.trim(),
              mode: "insensitive",
            },
          },
        }
      : {};

    const skip = (page - 1) * limit;

    const orderBy = [
      { [sortBy]: order },
      { id: "asc" },
    ];

    const [doctors, totalDoctors] = await Promise.all([
      prisma.doctor.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          avgConsultMins: true,
          rating: true,
          user: {
            select: {
              name: true,
            },
          },
          specialty: {
            select: {
              name: true,
            },
          },
        },
      }),

      prisma.doctor.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      count: doctors.length,
      pagination: {
        page,
        limit,
        totalDoctors,
        totalPages: Math.ceil(totalDoctors / limit),
      },
      data: doctors,
    });
  } catch (error) {
    console.error("Error fetching doctors:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctors",
    });
  }
};

const getDoctorSlots = async (req, res) => {
  try {
    const doctorId = Number(req.params.doctorId);

    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { id: true },
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    const slots = await prisma.slot.findMany({
      where: {
        doctorId,
        isBooked: false,
        startsAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        startsAt: "asc",
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      count: slots.length,
      data: slots,
    });
  } catch (error) {
    console.error("Error fetching doctor slots:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor slots",
    });
  }
};

const getDoctorQueue = async (req, res) => {
  try {
    const doctorId = Number(req.params.doctorId);

    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      select: {
        id: true,
        avgConsultMins: true,
      },
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    // Include booked and checked-in appointments in the projected queue.
    // The active consultation is handled separately.
    // Ignore stale BOOKED/CHECKED_IN rows from earlier days so they do not
    // inflate today's estimates. IST midnight = 18:30 UTC the day before.
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const startOfTodayIST = new Date(
      Math.floor((nowMs + IST_OFFSET_MS) / 86400000) * 86400000 - IST_OFFSET_MS
    );

    const appointments = await prisma.appointment.findMany({
      where: {
        slot: { doctorId },
        OR: [
          { status: "IN_CONSULTATION" },
          {
            status: { in: ["BOOKED", "CHECKED_IN"] },
            slot: { doctorId, startsAt: { gte: startOfTodayIST } },
          },
        ],
      },
      select: {
        id: true,
        status: true,
        checkedInAt: true,
        startedAt: true,
        slot: {
          select: {
            startsAt: true,
          },
        },
      },
    });

    const active = appointments.find(
      (appointment) =>
        appointment.status === "IN_CONSULTATION"
    );

    const waiting = appointments
      .filter(
        (appointment) =>
          appointment.status === "BOOKED" ||
          appointment.status === "CHECKED_IN"
      )
      .sort((a, b) => {
        // Late check-ins rejoin behind patients already waiting.
        const aLate =
          a.status === "CHECKED_IN" &&
          a.checkedInAt &&
          new Date(a.checkedInAt) > new Date(a.slot.startsAt);

        const bLate =
          b.status === "CHECKED_IN" &&
          b.checkedInAt &&
          new Date(b.checkedInAt) > new Date(b.slot.startsAt);

        if (Boolean(aLate) !== Boolean(bLate)) {
          return aLate ? 1 : -1;
        }

        if (aLate && bLate) {
          return (
            new Date(a.checkedInAt) - new Date(b.checkedInAt) ||
            a.id - b.id
          );
        }

        return (
          new Date(a.slot.startsAt) - new Date(b.slot.startsAt) ||
          a.id - b.id
        );
      });

    const now = Date.now();

    const activeElapsedMins = active?.startedAt
      ? Math.max(
          0,
          (now - new Date(active.startedAt).getTime()) / 60000
        )
      : 0;

    // If the consultation has run past the average, assume a few more
    // minutes instead of 0 so waiting estimates do not collapse.
    const OVERRUN_FLOOR_MINS = 5;
    const isOverrunning = Boolean(
      active && activeElapsedMins >= doctor.avgConsultMins
    );

    const remainingMins = active
      ? isOverrunning
        ? OVERRUN_FLOOR_MINS
        : doctor.avgConsultMins - activeElapsedMins
      : 0;

    // The projected queue starts after the active consultation's
    // estimated remaining time.
    let projectedStartTime = now + remainingMins * 60000;

    const queue = waiting.map((appointment, index) => {
      // A future booked slot should not be estimated before its
      // scheduled appointment time.
      const slotStartTime = new Date(
        appointment.slot.startsAt
      ).getTime();

      const estimatedStartTime = Math.max(
        projectedStartTime,
        slotStartTime
      );

      const estimatedWaitMins = Math.max(
        0,
        Math.ceil((estimatedStartTime - now) / 60000)
      );

      const result = {
        appointmentId: appointment.id,
        status: appointment.status,
        position: index + 1,
        estimatedWaitMins,
        estimatedStartAt: new Date(
          estimatedStartTime
        ).toISOString(),
      };

      // The next projected appointment follows this consultation.
      projectedStartTime =
        estimatedStartTime + doctor.avgConsultMins * 60000;

      return result;
    });

    return res.status(200).json({
      success: true,
      generatedAt: new Date(now).toISOString(),
      doctorId: doctor.id,
      averageConsultationMins: doctor.avgConsultMins,

      activeConsultation: active
        ? {
            appointmentId: active.id,
            startedAt: active.startedAt,
            elapsedMins: Math.floor(activeElapsedMins),
            estimatedRemainingMins: Math.ceil(remainingMins),
            isOverrunning,
          }
        : null,

      waitingCount: queue.length,
      queue,

      estimateNote:
        "Waiting times are estimates based on appointment slots and average consultation duration. They may change as consultations progress or appointments are cancelled or marked as no-show.",
    });
  } catch (error) {
    console.error("Error fetching doctor queue:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch doctor queue",
    });
  }
};

module.exports = {
  getDoctors,
  getDoctorSlots,
  getDoctorQueue,
};

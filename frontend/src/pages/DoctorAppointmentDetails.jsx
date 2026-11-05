
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../services/api";

const statusStyles = {
  BOOKED: "bg-blue-50 text-blue-700 border-blue-200",
  CHECKED_IN: "bg-amber-50 text-amber-700 border-amber-200",
  IN_CONSULTATION: "bg-purple-50 text-purple-700 border-purple-200",
  DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  NO_SHOW: "bg-slate-100 text-slate-600 border-slate-200",
};

const statusLabels = {
  BOOKED: "Booked",
  CHECKED_IN: "Checked in",
  IN_CONSULTATION: "In consultation",
  DONE: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
};

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatTime(value) {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function formatDateTime(value) {
  if (!value) return "Not recorded";

  return `${formatDate(value)} · ${formatTime(value)}`;
}

function TimelineItem({ title, time, description, completed, last }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
            completed
              ? "border-teal-600 bg-teal-600 text-white"
              : "border-slate-200 bg-white text-slate-300"
          }`}
        >
          {completed ? "✓" : "○"}
        </div>

        {!last && (
          <div
            className={`my-1 min-h-10 w-0.5 ${
              completed ? "bg-teal-200" : "bg-slate-200"
            }`}
          />
        )}
      </div>

      <div className="pb-5">
        <p className="font-semibold text-slate-800">{title}</p>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
        <p className="mt-1 text-xs font-medium text-slate-400">{time}</p>
      </div>
    </div>
  );
}

export default function DoctorAppointmentDetails() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("mediflow_token");
  const storedUser = JSON.parse(
    localStorage.getItem("mediflow_user") || "{}"
  );

  const fetchAppointment = useCallback(async () => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (storedUser.role !== "DOCTOR") {
      navigate("/", { replace: true });
      return;
    }

    try {
      setError("");

      const data = await apiRequest(
        `/appointments/doctor/${appointmentId}`,
        { token }
      );

      setAppointment(data.appointment);
    } catch (err) {
      setError(err.message || "Unable to load appointment details.");
    } finally {
      setLoading(false);
    }
  }, [appointmentId, navigate, token, storedUser.role]);

  useEffect(() => {
    fetchAppointment();
  }, [fetchAppointment]);

  // Keep the page current without a manual refresh (every 15 seconds).
  useEffect(() => {
    if (actionLoading) return undefined;
    const timer = setInterval(fetchAppointment, 15000);
    return () => clearInterval(timer);
  }, [fetchAppointment, actionLoading]);

  async function handleAction(action) {
    if (!appointment || actionLoading) return;

    const actionConfig = {
      start: {
        path: `/appointments/${appointment.id}/start`,
        successMessage: "Consultation started successfully.",
      },
      complete: {
        path: `/appointments/${appointment.id}/complete`,
        successMessage: "Consultation completed successfully.",
      },
      noShow: {
        path: `/appointments/${appointment.id}/no-show`,
        successMessage: "Appointment marked as no-show.",
        confirm: "Mark this patient as a no-show? This cannot be undone.",
      },
    };

    const config = actionConfig[action];
    if (!config) return;
    if (config.confirm && !window.confirm(config.confirm)) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await apiRequest(config.path, {
        method: "PATCH",
        token,
      });

      setSuccess(config.successMessage);
      await fetchAppointment();
    } catch (err) {
      setError(err.message || "The action could not be completed.");
    } finally {
      setActionLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("mediflow_token");
    localStorage.removeItem("mediflow_user");
    navigate("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading appointment details...
          </p>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
            !
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Appointment unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {error || "We couldn't find this appointment."}
          </p>
          <Link
            to="/doctor/appointments"
            className="mt-6 inline-flex rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Back to appointments
          </Link>
        </div>
      </div>
    );
  }

  const patient = appointment.patient;
  const slot = appointment.slot;
  const doctor = slot?.doctor;
  const status = appointment.status;

  const canStart = status === "CHECKED_IN";
  const canComplete = status === "IN_CONSULTATION";
  const canNoShow = status === "BOOKED" || status === "CHECKED_IN";
  const isFinished = ["DONE", "CANCELLED", "NO_SHOW"].includes(status);

  const timeline = [
    {
      title: "Appointment booked",
      time: appointment.createdAt,
      description: "The appointment was successfully created.",
      completed: Boolean(appointment.createdAt),
    },
    {
      title: "Patient checked in",
      time: appointment.checkedInAt,
      description: "The patient checked in at the clinic.",
      completed: Boolean(appointment.checkedInAt),
    },
    {
      title: "Consultation started",
      time: appointment.startedAt,
      description: "The doctor started the consultation.",
      completed: Boolean(appointment.startedAt),
    },
    {
      title: "Consultation completed",
      time: appointment.endedAt,
      description: "The consultation was marked as completed.",
      completed: Boolean(appointment.endedAt),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F7F8] text-slate-800">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-5 py-7 lg:flex">
          <Link to="/doctor/dashboard" className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-xl font-bold text-white">
              M
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Medi<span className="text-teal-700">Flow</span>
            </span>
          </Link>

          <p className="mb-3 mt-12 px-3 text-xs font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              to="/doctor/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <span>▦</span>
              Dashboard
            </Link>

            <Link
              to="/doctor/appointments"
              className="flex items-center gap-3 rounded-xl bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800"
            >
              <span>▤</span>
              My Appointments
            </Link>
          </nav>

          <div className="mt-auto rounded-2xl bg-[#063F3B] p-5 text-white">
            <p className="text-sm font-bold">Your clinic workflow</p>
            <p className="mt-2 text-xs leading-5 text-teal-100">
              Manage appointments and keep your patient queue moving.
            </p>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
            <div>
              <p className="text-sm font-bold text-slate-900">MediFlow</p>
              <p className="text-xs text-slate-500">Doctor workspace</p>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-sm font-medium text-slate-600 sm:inline">
                {storedUser.name || "Doctor"}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8 sm:py-9">
            <Link
              to="/doctor/appointments"
              className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              ← Back to appointments
            </Link>

            {/* Hero */}
            <section className="relative mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#063F3B] via-[#075B54] to-[#0D9488] p-6 text-white shadow-lg sm:p-8">
              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
              <div className="absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-teal-300/10" />

              <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-100">
                    Appointment details
                  </p>
                  <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                    Patient overview
                  </h1>
                  <p className="mt-2 text-sm text-teal-100">
                    Review appointment information and manage the consultation.
                  </p>
                  <p className="mt-5 text-sm font-medium text-teal-100">
                    Appointment ID: #{appointment.id}
                  </p>
                </div>

                <div className="w-fit rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-100">
                    Current status
                  </p>
                  <span
                    className={`mt-3 inline-flex rounded-full border px-4 py-2 text-sm font-bold ${
                      statusStyles[status] || "bg-white/20 text-white border-white/30"
                    }`}
                  >
                    {statusLabels[status] || status}
                  </span>
                </div>
              </div>
            </section>

            {error && (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {success}
              </div>
            )}

            <div className="mt-7 grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
              {/* Patient information */}
              <div className="space-y-6">
                <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Patient information
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                        Patient profile
                      </h2>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-xl font-extrabold text-teal-800">
                      {patient?.name?.charAt(0)?.toUpperCase() || "P"}
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-400">
                        Patient name
                      </p>
                      <p className="mt-1 font-bold text-slate-800">
                        {patient?.name || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-400">
                        Email address
                      </p>
                      <p className="mt-1 break-all font-semibold text-slate-700">
                        {patient?.email || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-400">
                        Patient ID
                      </p>
                      <p className="mt-1 font-semibold text-slate-700">
                        #{patient?.id ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-400">
                        Appointment ID
                      </p>
                      <p className="mt-1 font-semibold text-slate-700">
                        #{appointment.id}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Appointment information */}
                <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Booking information
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    Appointment schedule
                  </h2>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl bg-blue-50 p-5">
                      <p className="text-xs font-semibold text-blue-600">
                        Appointment date
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-blue-950">
                        {formatDate(slot?.startsAt)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-violet-50 p-5">
                      <p className="text-xs font-semibold text-violet-600">
                        Scheduled time
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-violet-950">
                        {formatTime(slot?.startsAt)}
                      </p>
                      <p className="mt-1 text-xs text-violet-700">
                        Ends at {formatTime(slot?.endsAt)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-teal-50 p-5">
                      <p className="text-xs font-semibold text-teal-700">
                        Specialty
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-teal-950">
                        {doctor?.specialty?.name || "Not available"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-amber-50 p-5">
                      <p className="text-xs font-semibold text-amber-700">
                        Average consultation
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-amber-950">
                        {doctor?.avgConsultMins
                          ? `${doctor.avgConsultMins} minutes`
                          : "Not available"}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Timeline */}
                <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Appointment journey
                  </p>
                  <h2 className="mb-7 mt-1 text-xl font-extrabold text-slate-900">
                    Status timeline
                  </h2>

                  {timeline.map((item, index) => (
                    <TimelineItem
                      key={item.title}
                      {...item}
                      last={index === timeline.length - 1}
                    />
                  ))}
                </section>
              </div>

              {/* Actions panel */}
              <div className="space-y-6">
                <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Workflow actions
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    Manage consultation
                  </h2>

                  {canStart && (
                    <div className="mt-6 rounded-2xl bg-amber-50 p-5">
                      <p className="font-bold text-amber-950">
                        Patient is checked in
                      </p>
                      <p className="mt-2 text-sm leading-6 text-amber-800">
                        The patient is waiting. Start the consultation when you are ready.
                      </p>
                      <button
                        onClick={() => handleAction("start")}
                        disabled={actionLoading}
                        className="mt-5 w-full rounded-xl bg-teal-700 px-4 py-3 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {actionLoading ? "Please wait..." : "Start consultation"}
                      </button>
                    </div>
                  )}

                  {canComplete && (
                    <div className="mt-6 rounded-2xl bg-purple-50 p-5">
                      <p className="font-bold text-purple-950">
                        Consultation in progress
                      </p>
                      <p className="mt-2 text-sm leading-6 text-purple-800">
                        Mark this consultation as completed when the appointment is finished.
                      </p>
                      <button
                        onClick={() => handleAction("complete")}
                        disabled={actionLoading}
                        className="mt-5 w-full rounded-xl bg-purple-700 px-4 py-3 font-bold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {actionLoading ? "Please wait..." : "Complete consultation"}
                      </button>
                    </div>
                  )}

                  {status === "BOOKED" && (
                    <div className="mt-6 rounded-2xl bg-blue-50 p-5">
                      <p className="font-bold text-blue-950">
                        Waiting for patient check-in
                      </p>
                      <p className="mt-2 text-sm leading-6 text-blue-800">
                        The patient has booked this appointment but has not checked in yet.
                      </p>
                    </div>
                  )}

                  {isFinished && (
                    <div className="mt-6 rounded-2xl bg-slate-50 p-5">
                      <p className="font-bold text-slate-800">
                        This appointment is closed
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        No further consultation actions are available for this appointment.
                      </p>
                    </div>
                  )}

                  {canNoShow && (
                    <button
                      onClick={() => handleAction("noShow")}
                      disabled={actionLoading}
                      className="mt-5 w-full rounded-xl border border-rose-200 px-4 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                    >
                      Mark as no-show
                    </button>
                  )}

                  <button
                    onClick={fetchAppointment}
                    disabled={actionLoading}
                    className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Refresh appointment
                  </button>
                </section>

                <section className="rounded-3xl bg-[#063F3B] p-6 text-white shadow-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-xl">
                    ◉
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold">
                    Live clinic queue
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-teal-100">
                    Open the live queue view to monitor the current clinic waiting status.
                  </p>

                  {doctor?.id && (
                    <Link
                      to={`/queue/${doctor.id}?appointmentId=${appointment.id}`}
                      className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-bold text-teal-900 hover:bg-teal-50"
                    >
                      Open live queue →
                    </Link>
                  )}
                </section>

                <Link
                  to="/doctor/appointments"
                  className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  View all appointments
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

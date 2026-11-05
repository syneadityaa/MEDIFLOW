
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

function getDoctorName(name = "Doctor") {
  return name.replace(/^Dr\.?\s*/i, "").trim() || "Doctor";
}

function getInitials(name = "Doctor") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function formatTime(value) {
  if (!value || Number.isNaN(Date.parse(value))) {
    return "Time unavailable";
  }

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function formatDate(value) {
  if (!value || Number.isNaN(Date.parse(value))) {
    return "Date unavailable";
  }

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function getStatusStyle(status) {
  const styles = {
    BOOKED: "bg-blue-50 text-blue-700 border-blue-100",
    CHECKED_IN: "bg-amber-50 text-amber-700 border-amber-100",
    IN_CONSULTATION: "bg-violet-50 text-violet-700 border-violet-100",
    DONE: "bg-emerald-50 text-emerald-700 border-emerald-100",
    CANCELLED: "bg-rose-50 text-rose-700 border-rose-100",
    NO_SHOW: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return styles[status] || "bg-slate-100 text-slate-600 border-slate-200";
}

function StatCard({ icon, label, value, description, color }) {
  const colors = {
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className={`grid h-12 w-12 place-items-center rounded-2xl text-xl ${colors[color]}`}>
        {icon}
      </div>
      <p className="mt-5 text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </article>
  );
}

function ActiveConsultationCard({ appointment }) {
  const patient = appointment.patient;
  const start = appointment.slot?.startsAt;
  const end = appointment.slot?.endsAt;

  return (
    <Link
      to={`/doctor/appointments/${appointment.id}`}
      className="group block rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-white p-5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-100/70 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-violet-100 text-lg font-black text-violet-800">
            {getInitials(patient?.name || "Patient")}
          </div>

          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.15em] text-violet-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-violet-500" />
              Currently in consultation
            </span>
            <h3 className="mt-2 truncate text-lg font-black text-slate-900">
              {patient?.name || "Patient"}
            </h3>
            <p className="mt-1 truncate text-sm text-slate-500">
              {patient?.email || "Email unavailable"}
            </p>
            <p className="mt-2 text-xs font-semibold text-slate-500">
              Scheduled: {formatTime(start)} – {formatTime(end)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
          <span className="rounded-full border border-violet-200 bg-violet-100 px-3 py-1.5 text-[10px] font-black text-violet-800">
            IN CONSULTATION
          </span>
          <span className="text-sm font-black text-violet-700 transition group-hover:translate-x-1">
            View details →
          </span>
        </div>
      </div>
    </Link>
  );
}

function NextPatientCard({ appointment }) {
  const patient = appointment.patient;

  return (
    <Link
      to={`/doctor/appointments/${appointment.id}`}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 transition hover:border-amber-200 hover:bg-amber-50/40"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-sm font-black text-amber-800">
          {getInitials(patient?.name || "Patient")}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-black text-slate-800">
            {patient?.name || "Patient"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatTime(appointment.slot?.startsAt)}
          </p>
        </div>
      </div>

      <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-black ${getStatusStyle(appointment.status)}`}>
        {appointment.status.replaceAll("_", " ")}
      </span>
    </Link>
  );
}

export default function DoctorDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("mediflow_token");
    const savedUser = localStorage.getItem("mediflow_user");

    if (!token || !savedUser) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const parsedUser = JSON.parse(savedUser);

      if (parsedUser.role !== "DOCTOR") {
        navigate(
          parsedUser.role === "PATIENT"
            ? "/patient/dashboard"
            : "/login",
          { replace: true }
        );
        return;
      }

      setUser(parsedUser);
    } catch {
      localStorage.removeItem("mediflow_token");
      localStorage.removeItem("mediflow_user");
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const loadAppointments = useCallback(async (showLoading = true) => {
    const token = localStorage.getItem("mediflow_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (showLoading) setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/appointments/doctor/today", {
        token,
      });

      setAppointments(response.appointments ?? []);
    } catch (err) {
      setError(err.message || "Could not load today's appointments.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!user) return undefined;
    loadAppointments();
    const timer = setInterval(() => loadAppointments(false), 15000);
    return () => clearInterval(timer);
  }, [user, loadAppointments]);

  function handleLogout() {
    localStorage.removeItem("mediflow_token");
    localStorage.removeItem("mediflow_user");
    navigate("/login", { replace: true });
  }

  const counts = useMemo(() => ({
    total: appointments.length,
    booked: appointments.filter((item) => item.status === "BOOKED").length,
    checkedIn: appointments.filter((item) => item.status === "CHECKED_IN").length,
    active: appointments.filter((item) => item.status === "IN_CONSULTATION").length,
    completed: appointments.filter((item) => item.status === "DONE").length,
  }), [appointments]);

  const activeAppointment = appointments.find(
    (item) => item.status === "IN_CONSULTATION"
  );

  const waitingAppointments = appointments.filter(
    (item) => item.status === "CHECKED_IN"
  );

  const nextAppointments = appointments.filter(
    (item) => item.status === "BOOKED"
  ).slice(0, 3);

  const doctorName = getDoctorName(user?.name);
  const firstName = doctorName.split(/\s+/)[0];

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F7F8]">
        <p className="font-semibold text-slate-500">Loading doctor dashboard...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F7F8] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/70 bg-white px-5 py-7 lg:flex">
        <Link to="/" className="flex items-center gap-3 px-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-400 text-2xl font-black text-white shadow-lg shadow-teal-700/20">
            M
          </span>
          <span className="text-xl font-black tracking-tight text-slate-900">
            Medi<span className="text-teal-600">Flow</span>
          </span>
        </Link>

        <div className="mt-11 px-3 text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">
          Doctor workspace
        </div>

        <nav className="mt-4 space-y-2">
          <Link
            to="/doctor/dashboard"
            className="flex items-center gap-3 rounded-2xl bg-teal-50 px-4 py-3.5 text-sm font-bold text-teal-700"
          >
            <span className="w-5 text-center text-lg">▦</span>
            Dashboard
          </Link>

          <Link
            to="/doctor/appointments"
            className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
          >
            <span className="w-5 text-center text-lg">▣</span>
            My Appointments
            <span className="ml-auto rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-black text-teal-800">
              {loading ? "…" : counts.total}
            </span>
          </Link>
        </nav>

        <div className="mt-auto rounded-3xl bg-gradient-to-br from-[#063E3A] to-[#0D9488] p-5 text-white">
          <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-white/15 text-xl">✚</div>
          <p className="font-black">Your clinic, organized.</p>
          <p className="mt-2 text-xs leading-5 text-teal-50/80">
            Manage your daily schedule, patient appointments and consultations.
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs font-semibold text-slate-400">Doctor workspace</p>
            <p className="text-sm font-black text-slate-800">Dashboard overview</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold text-slate-800">
                Dr. {doctorName}
              </p>
              <p className="text-[11px] text-slate-400">Doctor account</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-100 font-black text-teal-800">
              {getInitials(doctorName)}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1450px] px-5 py-7 sm:px-8 sm:py-9">
          <section className="relative overflow-hidden rounded-[32px] bg-[#063F3B] shadow-xl shadow-teal-950/10">
            <div className="pointer-events-none absolute -right-20 -top-36 h-96 w-96 rounded-full border-[55px] border-white/[0.05]" />
            <div className="pointer-events-none absolute -bottom-36 right-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 p-7 sm:p-10 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-[10px] font-black tracking-[0.16em] text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  DOCTOR PORTAL
                </span>

                <h1 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl">
                  Welcome, Dr. {firstName}.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/75 sm:text-base">
                  Your clinic at a glance. Monitor today's schedule and continue
                  managing patient consultations from one workspace.
                </p>

                <p className="mt-5 text-xs font-semibold text-teal-100/60">
                  {formatDate(new Date().toISOString())} · Today's schedule
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
                <Link
                  to="/doctor/appointments"
                  className="rounded-2xl bg-white px-6 py-3.5 text-center text-sm font-black text-teal-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-50"
                >
                  Open My Appointments →
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setMessage("");
                    loadAppointments();
                  }}
                  disabled={loading}
                  className="rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Refreshing..." : "↻ Refresh overview"}
                </button>
              </div>
            </div>
          </section>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon="▣" label="Today's appointments" value={loading ? "—" : counts.total} description="Total appointments today" color="teal" />
            <StatCard icon="◷" label="Waiting patients" value={loading ? "—" : counts.checkedIn} description="Checked in and awaiting consultation" color="amber" />
            <StatCard icon="✚" label="In consultation" value={loading ? "—" : counts.active} description="Currently active consultations" color="violet" />
            <StatCard icon="✓" label="Completed" value={loading ? "—" : counts.completed} description="Consultations completed today" color="emerald" />
          </section>

          {message && (
            <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              ✓ {message}
            </div>
          )}

          {error && (
            <div role="alert" className="mt-6 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-800 sm:flex-row sm:items-center sm:justify-between">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => loadAppointments()}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
              >
                Try again
              </button>
            </div>
          )}

          <section className="mt-9 grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-700">
                    Live workflow
                  </p>
                  <h2 className="mt-2 text-xl font-black text-slate-900">
                    Active consultation
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your currently ongoing patient consultation.
                  </p>
                </div>
                <span className="rounded-xl bg-violet-50 px-3 py-2 text-xs font-black text-violet-700">
                  {loading ? "—" : counts.active} active
                </span>
              </div>

              {loading ? (
                <div className="mt-5 h-32 animate-pulse rounded-2xl bg-slate-100" />
              ) : activeAppointment ? (
                <div className="mt-5">
                  <ActiveConsultationCard appointment={activeAppointment} />
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-9 text-center">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-xl text-violet-700">✚</div>
                  <p className="mt-3 font-black text-slate-800">No active consultation</p>
                  <p className="mt-1 text-sm text-slate-500">
                    When you start a consultation, it will appear here.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-700">
                    Patient queue
                  </p>
                  <h2 className="mt-2 text-xl font-black text-slate-900">
                    Waiting patients
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Patients who have checked in.
                  </p>
                </div>
                <span className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-black text-amber-700">
                  {loading ? "—" : waitingAppointments.length}
                </span>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : waitingAppointments.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {waitingAppointments.slice(0, 3).map((appointment) => (
                    <NextPatientCard key={appointment.id} appointment={appointment} />
                  ))}
                  {waitingAppointments.length > 3 && (
                    <Link
                      to="/doctor/appointments"
                      className="block pt-2 text-center text-xs font-black text-teal-700 hover:text-teal-900"
                    >
                      View all {waitingAppointments.length} waiting patients →
                    </Link>
                  )}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-9 text-center">
                  <p className="font-black text-slate-800">Queue is clear</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Checked-in patients will appear here.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-700">
                  Upcoming schedule
                </p>
                <h2 className="mt-2 text-xl font-black text-slate-900">
                  Booked appointments
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Patients whose appointments are booked but not yet checked in.
                </p>
              </div>
              <Link
                to="/doctor/appointments"
                className="text-sm font-black text-teal-700 hover:text-teal-900"
              >
                View all appointments →
              </Link>
            </div>

            {loading ? (
              <div className="mt-5 h-20 animate-pulse rounded-2xl bg-slate-100" />
            ) : nextAppointments.length > 0 ? (
              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {nextAppointments.map((appointment) => (
                  <NextPatientCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            ) : (
              <p className="mt-5 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">
                No booked appointments are waiting for check-in.
              </p>
            )}
          </section>

          <section className="mt-6 grid gap-4 md:grid-cols-2">
            <Link
              to="/doctor/appointments"
              className="group rounded-3xl bg-gradient-to-br from-[#063F3B] to-[#0D9488] p-6 text-white shadow-lg shadow-teal-900/10 transition hover:-translate-y-1"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-2xl">▣</span>
              <h3 className="mt-5 text-xl font-black">My Appointments</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-teal-50/80">
                Search patients, filter appointments and open detailed appointment records.
              </p>
              <p className="mt-5 text-sm font-black">Manage appointments →</p>
            </Link>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">✓</span>
              <h3 className="mt-5 text-xl font-black text-slate-900">Consultation workflow</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Open a patient appointment to review its status and continue the consultation workflow.
              </p>
              <p className="mt-5 text-sm font-bold text-emerald-700">
                Booked → Checked In → In Consultation → Completed
              </p>
            </div>
          </section>

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
            <p className="text-xs text-slate-400">MediFlow · Doctor workspace</p>
            <Link to="/" className="text-sm font-bold text-teal-700 transition hover:text-teal-900">
              Back to home →
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}

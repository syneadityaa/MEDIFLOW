
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

const navigation = [
  { label: "Dashboard", to: "/doctor/dashboard", icon: "▦" },
  { label: "My Appointments", to: "/doctor/appointments", icon: "▣" },
];

const filters = [
  { label: "All", value: "ALL" },
  { label: "Booked", value: "BOOKED" },
  { label: "Checked In", value: "CHECKED_IN" },
  { label: "In Consultation", value: "IN_CONSULTATION" },
  { label: "Completed", value: "DONE" },
];

function cleanDoctorName(name = "Doctor") {
  return name.trim().replace(/^(dr\.?\s*)+/i, "").trim() || "Doctor";
}

function getInitials(name = "Patient") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function formatTime(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "Time unavailable";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function formatDate(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "Date unavailable";

  return new Date(value).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function getStatusStyle(status) {
  const styles = {
    BOOKED: {
      badge: "bg-sky-50 text-sky-700 border-sky-100",
      card: "border-l-sky-400 bg-gradient-to-r from-sky-50/50 to-white",
      label: "Booked",
      dot: "bg-sky-500",
    },
    CHECKED_IN: {
      badge: "bg-amber-50 text-amber-700 border-amber-100",
      card: "border-l-amber-400 bg-gradient-to-r from-amber-50/50 to-white",
      label: "Checked In",
      dot: "bg-amber-500",
    },
    IN_CONSULTATION: {
      badge: "bg-violet-50 text-violet-700 border-violet-100",
      card: "border-l-violet-400 bg-gradient-to-r from-violet-50/50 to-white",
      label: "In Consultation",
      dot: "bg-violet-500",
    },
    DONE: {
      badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
      card: "border-l-emerald-400 bg-gradient-to-r from-emerald-50/50 to-white",
      label: "Completed",
      dot: "bg-emerald-500",
    },
    CANCELLED: {
      badge: "bg-rose-50 text-rose-700 border-rose-100",
      card: "border-l-rose-400 bg-gradient-to-r from-rose-50/50 to-white",
      label: "Cancelled",
      dot: "bg-rose-500",
    },
    NO_SHOW: {
      badge: "bg-slate-100 text-slate-600 border-slate-200",
      card: "border-l-slate-400 bg-gradient-to-r from-slate-50 to-white",
      label: "No Show",
      dot: "bg-slate-400",
    },
  };

  return styles[status] || {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    card: "border-l-slate-400 bg-white",
    label: status || "Unknown",
    dot: "bg-slate-400",
  };
}

function AppointmentCard({ appointment }) {
  const patientName = appointment.patient?.name || "Patient";
  const status = getStatusStyle(appointment.status);
  const slot = appointment.slot;

  return (
    <Link
      to={`/doctor/appointments/${appointment.id}`}
      className={`group block overflow-hidden rounded-2xl border border-slate-100 border-l-[3px] ${status.card} shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2`}
      aria-label={`View appointment ${appointment.id} for ${patientName}`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-sm font-bold text-teal-800">
              {getInitials(patientName)}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-800 transition group-hover:text-teal-700">
                {patientName}
              </h3>

              <p className="mt-1 truncate text-sm text-slate-500">
                {appointment.patient?.email || "Email unavailable"}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <span className="text-teal-600">◷</span>
                  {formatTime(slot?.startsAt)}
                  {slot?.endsAt && ` – ${formatTime(slot.endsAt)}`}
                </span>

                <span className="inline-flex items-center gap-2 text-slate-500">
                  <span className="text-teal-600">▣</span>
                  {formatDate(slot?.startsAt)}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-400">
                Appointment ID: #{appointment.id}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold ${status.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>

            <span className="text-xs font-semibold text-teal-700 transition group-hover:translate-x-1">
              View details →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function StatCard({ label, value, icon, color }) {
  const colors = {
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className={`grid h-10 w-10 place-items-center rounded-xl text-lg ${colors[color]}`}>
        {icon}
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
    </article>
  );
}

export default function DoctorAppointments() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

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

  const loadAppointments = useCallback(async (isRefresh = false) => {
    const token = localStorage.getItem("mediflow_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await apiRequest("/appointments/doctor/today", {
        token,
      });

      setAppointments(response.appointments ?? []);
    } catch (err) {
      setError(err.message || "Could not load appointments.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!user) return undefined;
    loadAppointments();
    const timer = setInterval(() => loadAppointments(true), 15000);
    return () => clearInterval(timer);
  }, [user, loadAppointments]);

  function handleLogout() {
    localStorage.removeItem("mediflow_token");
    localStorage.removeItem("mediflow_user");
    navigate("/login", { replace: true });
  }

  const counts = useMemo(() => ({
    total: appointments.length,
    waiting: appointments.filter((item) => item.status === "CHECKED_IN").length,
    active: appointments.filter((item) => item.status === "IN_CONSULTATION").length,
    completed: appointments.filter((item) => item.status === "DONE").length,
  }), [appointments]);

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return appointments.filter((appointment) => {
      const matchesStatus =
        activeFilter === "ALL" || appointment.status === activeFilter;

      const patientName = appointment.patient?.name || "";
      const patientEmail = appointment.patient?.email || "";
      const appointmentId = String(appointment.id);

      const matchesSearch =
        !query ||
        patientName.toLowerCase().includes(query) ||
        patientEmail.toLowerCase().includes(query) ||
        appointmentId.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [appointments, activeFilter, search]);

  const doctorName = cleanDoctorName(user?.name);

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F7F8]">
        <p className="font-medium text-slate-500">Loading appointments...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8F8] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/70 bg-white px-5 py-7 lg:flex">
        <Link to="/" className="flex items-center gap-3 px-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-400 text-2xl font-bold text-white shadow-md shadow-teal-700/15">
            M
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            Medi<span className="text-teal-600">Flow</span>
          </span>
        </Link>

        <div className="mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
          Doctor workspace
        </div>

        <nav className="mt-4 space-y-2">
          {navigation.map((item) => {
            const active = item.to === "/doctor/appointments";

            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                  active
                    ? "bg-teal-50 text-teal-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-teal-700"
                }`}
              >
                <span className="w-5 text-center text-lg">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#07534C] to-[#0D9488] p-5 text-white">
          <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-lg">
            ✚
          </div>
          <p className="font-semibold">Your clinic, organized.</p>
          <p className="mt-2 text-xs leading-5 text-teal-50/85">
            Keep track of your patients and consultations throughout the day.
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200/70 bg-white/95 px-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">Doctor workspace</p>
            <p className="text-sm font-semibold text-slate-800">My Appointments</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                Dr. {doctorName}
              </p>
              <p className="text-[11px] text-slate-400">Doctor account</p>
            </div>

            <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 font-semibold text-teal-800">
              {getInitials(doctorName)}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1450px] px-5 py-7 sm:px-8 sm:py-9">
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#07534C] to-[#0D766D] shadow-lg shadow-teal-900/10">
            <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border-[45px] border-white/[0.06]" />

            <div className="relative flex flex-col justify-between gap-6 p-7 sm:p-9 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-[10px] font-bold tracking-[0.15em] text-teal-50">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  PATIENT MANAGEMENT
                </span>

                <h1 className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Your appointments, Dr. {doctorName}.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/85">
                  Review today's patient schedule, check appointment status,
                  and open a patient's appointment details.
                </p>

                <p className="mt-5 text-xs font-medium text-teal-100/70">
                  {formatDate(new Date().toISOString())} · Today's clinic schedule
                </p>
              </div>

              <button
                type="button"
                onClick={() => loadAppointments(true)}
                disabled={loading || refreshing}
                className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-teal-900 shadow-sm transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {refreshing ? "Refreshing..." : "↻ Refresh appointments"}
              </button>
            </div>
          </section>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon="▣" label="Total appointments" value={loading ? "—" : counts.total} color="teal" />
            <StatCard icon="◷" label="Waiting" value={loading ? "—" : counts.waiting} color="amber" />
            <StatCard icon="✚" label="In consultation" value={loading ? "—" : counts.active} color="violet" />
            <StatCard icon="✓" label="Completed" value={loading ? "—" : counts.completed} color="emerald" />
          </section>

          {error && (
            <div
              role="alert"
              className="mt-6 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => loadAppointments()}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Try again
              </button>
            </div>
          )}

          <section className="mt-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">
                  Appointment directory
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Today's patients
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Select an appointment to view its details and manage the consultation.
                </p>
              </div>

              {!loading && (
                <span className="rounded-xl border border-slate-100 bg-white px-4 py-2 text-xs font-medium text-slate-500 shadow-sm">
                  {filteredAppointments.length} of {appointments.length} appointments
                </span>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                  {filters.map((filter) => {
                    const selected = activeFilter === filter.value;

                    return (
                      <button
                        key={filter.value}
                        type="button"
                        onClick={() => setActiveFilter(filter.value)}
                        className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                          selected
                            ? "bg-teal-700 text-white"
                            : "bg-slate-50 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full lg:max-w-xs">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search patient or ID..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
                  />
                </div>
              </div>
            </div>

            {loading && (
              <div className="mt-6 grid gap-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-32 animate-pulse rounded-2xl bg-white"
                  />
                ))}
              </div>
            )}

            {!loading && !error && filteredAppointments.length === 0 && (
              <div className="mt-6 rounded-2xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
                  ▣
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">
                  {appointments.length === 0
                    ? "No appointments today"
                    : "No matching appointments"}
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  {appointments.length === 0
                    ? "Appointments scheduled for today will appear here."
                    : "Try another status filter or search using a different patient name or appointment ID."}
                </p>

                {appointments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter("ALL");
                      setSearch("");
                    }}
                    className="mt-5 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {!loading && !error && filteredAppointments.length > 0 && (
              <div className="mt-6 grid gap-4">
                {filteredAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                  />
                ))}
              </div>
            )}
          </section>

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
            <p className="text-xs text-slate-400">MediFlow · Doctor workspace</p>
            <Link
              to="/doctor/dashboard"
              className="text-sm font-semibold text-teal-700 transition hover:text-teal-900"
            >
              ← Back to dashboard
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}

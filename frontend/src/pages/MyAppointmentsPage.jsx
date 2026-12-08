import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import AppointmentCard from '../components/AppointmentCard';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import { STATUS_OPTIONS, VISIT_TYPE_OPTIONS, titleCase } from '../utils/appointments';

const LOAD_ERROR = 'Unable to load your appointments. Please try again.';

function MyAppointmentsPage() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  // The three required states
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Client-side filters (combine on the already-fetched array)
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Cancel flow
  const [pendingCancelNo, setPendingCancelNo] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isPatient = role === 'patient';

  // Fetch the logged-in patient's appointments on mount (and on retry).
  useEffect(() => {
    if (!isPatient) return undefined;
    let ignore = false;

    apiRequest('/appointments/my', { token })
      .then((res) => {
        if (!ignore) setAppointments(res.data);
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(LOAD_ERROR);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token, isPatient, reloadKey, logout, navigate]);

  const retry = () => {
    setError(null);
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  // Both filters combine; no new API request is made.
  const visibleAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  const stats = {
    total: appointments.length,
    upcoming: appointments.filter((a) => ['booked', 'checked-in', 'in-consultation'].includes(a.status)).length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
  };

  // AppointmentCard calls onCancel(appointmentNo); we ask for confirmation first.
  const handleCancelRequest = (appointmentNo) => {
    setNotice(null);
    setPendingCancelNo(appointmentNo);
  };

  const confirmCancel = async () => {
    const target = appointments.find((a) => a.appointmentNo === pendingCancelNo);
    if (!target) return;
    setCancelling(true);
    try {
      const res = await apiRequest(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      // Update just this appointment from the server response (no full re-fetch).
      setAppointments((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
      setNotice({ type: 'success', text: `Appointment ${target.appointmentNo} has been cancelled.` });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setNotice({ type: 'error', text: err.message });
    } finally {
      setCancelling(false);
      setPendingCancelNo(null);
    }
  };

  if (!isPatient) {
    return (
      <>
        <PageHeader
          eyebrow="My appointments"
          title="Appointments are for patients"
          subtitle="This page lists a patient's own bookings."
          image="/images/banner-appointments.jpg"
        />
        <main className="container page-body">
          <div className="empty-state card">
            <h2>You are logged in as {role}</h2>
            <p>Doctors manage the clinic queue from the Doctor Panel.</p>
            {role === 'doctor' && (
              <Link to="/doctor" className="btn btn-primary">
                Open Doctor Panel
              </Link>
            )}
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={`Hello, ${user?.name?.split(' ')[0] || 'there'}`}
        title="My appointments"
        subtitle="Track every visit, from booking to consultation, in one place."
        image="/images/banner-appointments.jpg"
      >
        <Link to="/book" className="btn btn-light">
          + Book new appointment
        </Link>
      </PageHeader>

      <main className="container page-body">
        {loading ? (
          <Loader text="Loading your appointments…" />
        ) : error ? (
          <div className="card error-state">
            <p className="error-state__icon">!</p>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <span>Total</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="stat-card stat-card--blue">
                <span>Upcoming</span>
                <strong>{stats.upcoming}</strong>
              </div>
              <div className="stat-card stat-card--green">
                <span>Completed</span>
                <strong>{stats.completed}</strong>
              </div>
              <div className="stat-card stat-card--grey">
                <span>Cancelled</span>
                <strong>{stats.cancelled}</strong>
              </div>
            </section>

            <section className="filter-bar card">
              <label className="field field--inline">
                <span>Status</span>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="All">All</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field--inline">
                <span>Visit type</span>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="All">All</option>
                  {VISIT_TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <p className="filter-bar__count">
                Showing <strong>{visibleAppointments.length}</strong> of {appointments.length}
                {statusFilter !== 'All' && ` · ${titleCase(statusFilter)}`}
                {typeFilter !== 'All' && ` · ${titleCase(typeFilter)}`}
              </p>
            </section>

            {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

            {appointments.length === 0 ? (
              <div className="empty-state card">
                <h2>No appointments yet</h2>
                <p>Book your first visit with one of our specialists.</p>
                <Link to="/book" className="btn btn-primary">
                  Book an appointment
                </Link>
              </div>
            ) : visibleAppointments.length === 0 ? (
              <div className="empty-state card">
                <h2>No appointments match these filters</h2>
                <p>Try a different status or visit type.</p>
              </div>
            ) : (
              <section className="appointment-grid">
                {visibleAppointments.map((a) => (
                  <AppointmentCard
                    key={a._id}
                    appointmentNo={a.appointmentNo}
                    doctorName={a.doctorId?.name || 'Doctor'}
                    date={a.date}
                    timeSlot={a.timeSlot}
                    visitType={a.visitType}
                    status={a.status}
                    fee={a.fee}
                    onCancel={handleCancelRequest}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(pendingCancelNo)}
        title="Cancel this appointment?"
        message={`Appointment ${pendingCancelNo} will be cancelled and the slot released for other patients.`}
        confirmLabel="Yes, cancel it"
        busy={cancelling}
        onConfirm={confirmCancel}
        onClose={() => setPendingCancelNo(null)}
      />
    </>
  );
}

export default MyAppointmentsPage;

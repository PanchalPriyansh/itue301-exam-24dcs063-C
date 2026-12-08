import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import { NEXT_STATUS, formatDate, formatRupees, titleCase } from '../utils/appointments';
import './DoctorPanel.css';

/**
 * Doctor Panel: loaded lazily (React.lazy + Suspense) and only for role "doctor".
 * Doctors move patients through the visit and manage doctor availability.
 */
function DoctorPanel() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [cacheStatus, setCacheStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [showClosed, setShowClosed] = useState(false);

  const handleAuthError = useCallback(
    (err) => {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate]
  );

  useEffect(() => {
    let ignore = false;
    Promise.all([
      apiRequest('/appointments', { token }),
      apiRequest('/doctors', { includeHeaders: true }),
    ])
      .then(([appointmentRes, doctorRes]) => {
        if (ignore) return;
        setAppointments(appointmentRes.data);
        setDoctors(doctorRes.data.data);
        setCacheStatus(doctorRes.headers.get('X-Cache') || '');
      })
      .catch((err) => {
        if (!ignore && !handleAuthError(err)) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [token, handleAuthError]);

  // PATCH /appointments/:id/status → move to the next status only
  const advanceStatus = async (appointment) => {
    const next = NEXT_STATUS[appointment.status];
    if (!next) return;
    setBusyId(appointment._id);
    setNotice(null);
    try {
      const res = await apiRequest(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: next },
      });
      setAppointments((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
      setNotice({ type: 'success', text: `${appointment.appointmentNo}: ${res.message}` });
    } catch (err) {
      if (!handleAuthError(err)) setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  // PATCH /doctors/:id → toggle availability (invalidates the doctor cache)
  const toggleAvailability = async (doctor) => {
    setBusyId(doctor._id);
    setNotice(null);
    try {
      const res = await apiRequest(`/doctors/${doctor._id}`, { method: 'PATCH', token });
      setDoctors((prev) => prev.map((d) => (d._id === res.data._id ? res.data : d)));
      setNotice({ type: 'success', text: `${res.message}. Doctor list cache cleared (next load is a MISS).` });
      setCacheStatus('');
    } catch (err) {
      if (!handleAuthError(err)) setNotice({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const activeStatuses = ['booked', 'checked-in', 'in-consultation'];
  const queue = appointments.filter((a) => showClosed || activeStatuses.includes(a.status));
  const counts = activeStatuses.reduce(
    (acc, status) => ({ ...acc, [status]: appointments.filter((a) => a.status === status).length }),
    {}
  );

  return (
    <>
      <PageHeader
        eyebrow="Doctor tools"
        title="Doctor Panel"
        subtitle={`Welcome, ${user?.name || 'Doctor'}. Move patients through their visit and manage availability.`}
        image="/images/banner-doctor.jpg"
      />

      <main className="container page-body doctor-panel">
        {loading ? (
          <Loader text="Loading clinic queue…" />
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : (
          <>
            <section className="stats-grid">
              <div className="stat-card stat-card--blue">
                <span>Booked</span>
                <strong>{counts.booked}</strong>
              </div>
              <div className="stat-card stat-card--teal">
                <span>Checked-in</span>
                <strong>{counts['checked-in']}</strong>
              </div>
              <div className="stat-card stat-card--orange">
                <span>In consultation</span>
                <strong>{counts['in-consultation']}</strong>
              </div>
              <div className="stat-card">
                <span>All appointments</span>
                <strong>{appointments.length}</strong>
              </div>
            </section>

            {notice && <div className={`alert alert-${notice.type}`}>{notice.text}</div>}

            <div className="doctor-layout">
              <section className="card">
                <div className="card-heading">
                  <div>
                    <h2 className="card-title">Patient queue</h2>
                    <p className="muted">Status moves forward only: booked → checked-in → in-consultation → completed.</p>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
                    <span>Show completed &amp; cancelled</span>
                  </label>
                </div>

                {queue.length === 0 ? (
                  <p className="muted queue-empty">No active appointments right now.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="queue-table">
                      <thead>
                        <tr>
                          <th>Appointment</th>
                          <th>Patient</th>
                          <th>Doctor</th>
                          <th>Date &amp; slot</th>
                          <th>Fee</th>
                          <th>Status</th>
                          <th aria-label="Action" />
                        </tr>
                      </thead>
                      <tbody>
                        {queue.map((a) => {
                          const next = NEXT_STATUS[a.status];
                          return (
                            <tr key={a._id}>
                              <td>
                                <span className="mono">{a.appointmentNo}</span>
                                {a.visitType === 'video' && <span className="tag-video">VIDEO</span>}
                              </td>
                              <td>
                                <strong>{a.patientId?.name || '—'}</strong>
                                <small>{a.patientId?.phone}</small>
                              </td>
                              <td>
                                <strong>{a.doctorId?.name}</strong>
                                <small>{a.doctorId?.specialization}</small>
                              </td>
                              <td>
                                <strong>{formatDate(a.date)}</strong>
                                <small>{a.timeSlot}</small>
                              </td>
                              <td>{formatRupees(a.fee)}</td>
                              <td>
                                <span className={`status-chip status-chip--${a.status}`}>{titleCase(a.status)}</span>
                              </td>
                              <td>
                                {next ? (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busyId === a._id}
                                    onClick={() => advanceStatus(a)}
                                  >
                                    {busyId === a._id ? 'Saving…' : `Mark ${titleCase(next)}`}
                                  </button>
                                ) : (
                                  <span className="muted">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <aside className="card">
                <h2 className="card-title">Doctor availability</h2>
                <p className="muted">
                  Doctor list source:{' '}
                  <span className={`cache-badge cache-badge--${(cacheStatus || 'none').toLowerCase()}`}>
                    {cacheStatus ? `X-Cache: ${cacheStatus}` : 'cache cleared'}
                  </span>
                </p>
                <ul className="availability-list">
                  {doctors.map((doctor) => (
                    <li key={doctor._id}>
                      <div>
                        <strong>{doctor.name}</strong>
                        <small>
                          {doctor.specialization} · {formatRupees(doctor.consultationFee)}
                        </small>
                      </div>
                      <button
                        type="button"
                        className={`switch ${doctor.isAvailable ? 'is-on' : ''}`}
                        role="switch"
                        aria-checked={doctor.isAvailable}
                        aria-label={`Toggle availability for ${doctor.name}`}
                        disabled={busyId === doctor._id}
                        onClick={() => toggleAvailability(doctor)}
                      >
                        <span className="switch__thumb" />
                        <span className="switch__label">{doctor.isAvailable ? 'Available' : 'Away'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  );
}

export default DoctorPanel;

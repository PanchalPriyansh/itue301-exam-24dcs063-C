import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import {
  TIME_SLOTS,
  calculateFee,
  formatDate,
  formatRupees,
  todayIso,
} from '../utils/appointments';

function BookAppointmentPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  // Doctor list (with fees) from GET /api/v1/doctors
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let ignore = false;
    apiRequest('/doctors')
      .then((res) => {
        if (!ignore) setDoctors(res.data);
      })
      .catch((err) => {
        if (!ignore) setDoctorsError(err.message);
      })
      .finally(() => {
        if (!ignore) setDoctorsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // DERIVED during render (not stored in state): the selected doctor and the
  // payable fee update automatically whenever doctorId or visitType changes.
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, visitType) : null;
  const videoSaving =
    selectedDoctor && visitType === 'video' ? selectedDoctor.consultationFee - payableFee : 0;

  const formComplete = doctorId && date && timeSlot && visitType;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setBooked(null);
    setSubmitting(true);
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setBooked(res.data);
      setTimeSlot('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      // e.g. 409 "already booked" message from the server
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="New appointment"
        title="Book an appointment"
        subtitle="Choose your doctor, pick a date and an open slot. Your slot is confirmed instantly."
        image="/images/banner-book.jpg"
      />

      <main className="container page-body">
        {role !== 'patient' && (
          <div className="alert alert-info">
            Booking is available for patient accounts. You are logged in as <strong>{role}</strong>.
          </div>
        )}

        <div className="book-layout">
          <form className="card book-form" onSubmit={handleSubmit}>
            <h2 className="card-title">Appointment details</h2>

            {doctorsLoading ? (
              <Loader text="Loading doctors…" />
            ) : doctorsError ? (
              <div className="alert alert-error">{doctorsError}</div>
            ) : (
              <>
                <label className="field">
                  <span>Doctor</span>
                  <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                    <option value="">Select a doctor…</option>
                    {doctors.map((doctor) => (
                      <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                        {doctor.name} · {doctor.specialization} · {formatRupees(doctor.consultationFee)}
                        {doctor.isAvailable ? '' : ' (unavailable)'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Date</span>
                  <input
                    type="date"
                    min={todayIso()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </label>

                <fieldset className="field">
                  <legend>Time slot</legend>
                  <div className="slot-grid">
                    {TIME_SLOTS.map((slot) => (
                      <label key={slot} className={`slot ${timeSlot === slot ? 'is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="timeSlot"
                          value={slot}
                          checked={timeSlot === slot}
                          onChange={(e) => setTimeSlot(e.target.value)}
                        />
                        {slot}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="field">
                  <legend>Visit type</legend>
                  <div className="visit-options">
                    <label className={`visit-option ${visitType === 'in-person' ? 'is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="visitType"
                        value="in-person"
                        checked={visitType === 'in-person'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      <span className="visit-option__icon">🏥</span>
                      <span>
                        <strong>In-person</strong>
                        <small>Visit the clinic</small>
                      </span>
                    </label>
                    <label className={`visit-option ${visitType === 'video' ? 'is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="visitType"
                        value="video"
                        checked={visitType === 'video'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      <span className="visit-option__icon">🎥</span>
                      <span>
                        <strong>Video</strong>
                        <small>Consult online · 20% off</small>
                      </span>
                    </label>
                  </div>
                </fieldset>

                {submitError && <div className="alert alert-error">{submitError}</div>}

                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg"
                  disabled={!formComplete || submitting || role !== 'patient'}
                >
                  {submitting ? 'Booking…' : 'Confirm booking'}
                </button>
              </>
            )}
          </form>

          <aside className="book-summary">
            <div className="card summary-card">
              <h2 className="card-title">Booking summary</h2>
              {selectedDoctor ? (
                <div className="summary-doctor">
                  <span className="summary-doctor__avatar">
                    {selectedDoctor.name.replace('Dr. ', '').charAt(0)}
                  </span>
                  <div>
                    <strong>{selectedDoctor.name}</strong>
                    <small>{selectedDoctor.specialization}</small>
                  </div>
                </div>
              ) : (
                <p className="muted">Select a doctor to see the fee.</p>
              )}

              <dl className="summary-list">
                <div>
                  <dt>Date</dt>
                  <dd>{date ? formatDate(date) : '—'}</dd>
                </div>
                <div>
                  <dt>Time slot</dt>
                  <dd>{timeSlot || '—'}</dd>
                </div>
                <div>
                  <dt>Visit type</dt>
                  <dd>{visitType === 'video' ? 'Video' : 'In-person'}</dd>
                </div>
                <div>
                  <dt>Consultation fee</dt>
                  <dd>{selectedDoctor ? formatRupees(selectedDoctor.consultationFee) : '—'}</dd>
                </div>
                {videoSaving > 0 && (
                  <div className="summary-list__saving">
                    <dt>Video discount (20%)</dt>
                    <dd>−{formatRupees(videoSaving)}</dd>
                  </div>
                )}
              </dl>

              <div className="payable-fee">
                <span>Payable fee: </span>
                <strong>{payableFee !== null ? formatRupees(payableFee) : '₹___'}</strong>
              </div>
            </div>

            {booked && (
              <div className="card success-card">
                <span className="success-card__icon">✓</span>
                <h3>Appointment confirmed!</h3>
                <p>Your appointment number is</p>
                <p className="success-card__number">{booked.appointmentNo}</p>
                <p className="muted">
                  {booked.doctorId?.name} · {formatDate(booked.date)} · {booked.timeSlot} ·{' '}
                  {formatRupees(booked.fee)}
                </p>
                <Link to="/my-appointments" className="btn btn-primary btn-sm">
                  View my appointments
                </Link>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}

export default BookAppointmentPage;

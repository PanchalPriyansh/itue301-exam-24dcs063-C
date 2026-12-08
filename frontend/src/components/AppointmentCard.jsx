import { formatDate, formatRupees, titleCase } from '../utils/appointments';

// Colour-map object: appointment status → pill badge colours.
const STATUS_COLORS = {
  booked: { background: '#dbeafe', color: '#1d4ed8', dot: '#2563eb' }, // blue
  'checked-in': { background: '#ccfbf1', color: '#0f766e', dot: '#14b8a6' }, // teal
  'in-consultation': { background: '#ffedd5', color: '#c2410c', dot: '#f97316' }, // orange
  completed: { background: '#dcfce7', color: '#15803d', dot: '#22c55e' }, // green
  cancelled: { background: '#e2e8f0', color: '#475569', dot: '#94a3b8' }, // grey
};

/**
 * Presentational card: receives appointment data + an onCancel callback via
 * props and never calls the API itself.
 */
function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <article className={`appointment-card ${status === 'cancelled' ? 'is-cancelled' : ''}`}>
      <header className="appointment-card__header">
        <span className="appointment-card__number">#{appointmentNo}</span>
        <div className="appointment-card__tags">
          {/* (b) "VIDEO" tag only for video visits */}
          {visitType === 'video' && <span className="tag-video">VIDEO</span>}
          {/* (a) status pill coloured from the colour-map object */}
          <span
            className="status-pill"
            style={{ background: statusStyle.background, color: statusStyle.color }}
          >
            <span className="status-pill__dot" style={{ background: statusStyle.dot }} />
            {titleCase(status)}
          </span>
        </div>
      </header>

      <h3 className="appointment-card__doctor">{doctorName}</h3>

      <dl className="appointment-card__details">
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd>{titleCase(visitType)}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd className="appointment-card__fee">{formatRupees(fee)}</dd>
        </div>
      </dl>

      {/* (c) Cancel button only while the appointment is still "booked" */}
      {status === 'booked' && (
        <footer className="appointment-card__footer">
          <button type="button" className="btn btn-danger-outline" onClick={() => onCancel(appointmentNo)}>
            Cancel appointment
          </button>
        </footer>
      )}
    </article>
  );
}

export default AppointmentCard;

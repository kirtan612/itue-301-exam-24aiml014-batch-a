const STATUS_COLOUR_MAP = {
  booked: {
    color: '#1d4ed8',
    backgroundColor: '#dbeafe',
    border: '1px solid #bfdbfe',
  },
  'checked-in': {
    color: '#0f766e',
    backgroundColor: '#ccfbf1',
    border: '1px solid #99f6e4',
  },
  'in-consultation': {
    color: '#c2410c',
    backgroundColor: '#ffedd5',
    border: '1px solid #fed7aa',
  },
  completed: {
    color: '#15803d',
    backgroundColor: '#dcfce7',
    border: '1px solid #bbf7d0',
  },
  cancelled: {
    color: '#475569',
    backgroundColor: '#e2e8f0',
    border: '1px solid #cbd5e1',
  },
};

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const AppointmentCard = ({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) => {
  const badgeStyle = STATUS_COLOUR_MAP[status] || STATUS_COLOUR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-badge" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="appointment-details">
        <div>
          <span className="detail-item-label">Date</span>
          <span className="detail-item-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-item-label">Time Slot</span>
          <span className="detail-item-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-item-label">Visit Type</span>
          <span className="detail-item-value">{visitType}</span>
        </div>
        <div>
          <span className="detail-item-label">Fee</span>
          <span className="detail-item-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-card-actions">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
};

export default AppointmentCard;

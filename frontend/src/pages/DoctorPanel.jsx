import { useEffect, useState } from 'react';
import { appointmentApi, doctorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';

const NEXT_STATUS_ACTION = {
  booked: { nextStatus: 'checked-in', label: 'Mark Checked-In' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Mark Completed' },
};

const STATUS_BADGE_STYLE = {
  booked: { color: '#1d4ed8', backgroundColor: '#dbeafe', border: '1px solid #bfdbfe' },
  'checked-in': { color: '#0f766e', backgroundColor: '#ccfbf1', border: '1px solid #99f6e4' },
  'in-consultation': { color: '#c2410c', backgroundColor: '#ffedd5', border: '1px solid #fed7aa' },
  completed: { color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0' },
  cancelled: { color: '#475569', backgroundColor: '#e2e8f0', border: '1px solid #cbd5e1' },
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

const DoctorPanel = () => {
  const { user } = useAuth();
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const loadDoctorDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [doctorsRes, appointmentsRes] = await Promise.all([
        doctorApi.getAll(),
        appointmentApi.getAll(),
      ]);

      const doctorsList = doctorsRes.data.doctors || [];
      const matchedDoctor =
        doctorsList.find((doc) => user?.doctorId && doc._id === user.doctorId) ||
        doctorsList.find((doc) => doc.name === user?.name) ||
        null;

      setDoctorProfile(matchedDoctor);
      setAppointments(appointmentsRes.data.appointments || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Doctor Panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctorDashboard();
  }, []);

  const handleToggleAvailability = async () => {
    if (!doctorProfile) return;
    setError('');
    setFeedback('');
    setTogglingAvailability(true);

    try {
      const response = await doctorApi.update(doctorProfile._id, {
        isAvailable: !doctorProfile.isAvailable,
      });
      setDoctorProfile(response.data.doctor);
      setFeedback(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update availability.');
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleStatusUpdate = async (appointmentId, nextStatus) => {
    setError('');
    setFeedback('');
    setUpdatingId(appointmentId);

    try {
      const response = await appointmentApi.updateStatus(appointmentId, nextStatus);
      const updated = response.data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === appointmentId ? updated : item))
      );
      setFeedback(
        `Appointment ${updated.appointmentNo} moved to '${updated.status}'.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update appointment status.');
    } finally {
      setUpdatingId('');
    }
  };

  const filteredAppointments = appointments.filter(
    (appt) => statusFilter === 'all' || appt.status === statusFilter
  );

  const countByStatus = (target) =>
    appointments.filter((appt) => appt.status === target).length;

  if (loading) {
    return <Loading message="Loading Doctor Panel..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Panel</h1>
          <p className="page-subtitle">
            {doctorProfile
              ? `${doctorProfile.name} — ${doctorProfile.specialization} (Fee: ₹${doctorProfile.consultationFee})`
              : `Signed in as ${user?.name || 'Doctor'}`}
          </p>
        </div>

        {doctorProfile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span
              className={`availability-badge ${
                doctorProfile.isAvailable ? 'available' : 'unavailable'
              }`}
            >
              {doctorProfile.isAvailable ? 'Accepting Bookings' : 'Currently Unavailable'}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleToggleAvailability}
              disabled={togglingAvailability}
            >
              {togglingAvailability
                ? 'Updating...'
                : doctorProfile.isAvailable
                  ? 'Set Unavailable'
                  : 'Set Available'}
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{appointments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Booked</div>
          <div className="stat-value">{countByStatus('booked')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Checked-In</div>
          <div className="stat-value">{countByStatus('checked-in')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Consultation</div>
          <div className="stat-value">{countByStatus('in-consultation')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{countByStatus('completed')}</div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="doctor-status-filter">Filter by Status:</label>
          <select
            id="doctor-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Appointments</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked-in</option>
            <option value="in-consultation">In Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={loadDoctorDashboard}
        >
          Refresh Queue
        </button>
      </div>

      <div className="card">
        <h2 className="card-title">Patient Appointments Queue</h2>
        {filteredAppointments.length === 0 ? (
          <div className="empty-state">
            <h3>No appointments in queue</h3>
            <p>Appointments booked by patients will appear here.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Appointment No</th>
                  <th>Patient</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Slot</th>
                  <th>Visit Type</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Next Step</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appt) => {
                  const action = NEXT_STATUS_ACTION[appt.status];
                  const badgeStyle =
                    STATUS_BADGE_STYLE[appt.status] || STATUS_BADGE_STYLE.cancelled;

                  return (
                    <tr key={appt._id}>
                      <td>
                        <strong>{appt.appointmentNo}</strong>
                      </td>
                      <td>{appt.patientId?.name || 'Patient'}</td>
                      <td>{appt.patientId?.phone || '—'}</td>
                      <td>{formatDateDDMMYYYY(appt.date)}</td>
                      <td>{appt.timeSlot}</td>
                      <td>
                        {appt.visitType === 'video' ? (
                          <span className="video-tag">VIDEO</span>
                        ) : (
                          <span>In-Person</span>
                        )}
                      </td>
                      <td>₹{appt.fee}</td>
                      <td>
                        <span className="status-badge" style={badgeStyle}>
                          {appt.status}
                        </span>
                      </td>
                      <td>
                        {action ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={updatingId === appt._id}
                            onClick={() => handleStatusUpdate(appt._id, action.nextStatus)}
                          >
                            {updatingId === appt._id ? 'Saving...' : action.label}
                          </button>
                        ) : (
                          <span className="form-hint">No actions</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorPanel;

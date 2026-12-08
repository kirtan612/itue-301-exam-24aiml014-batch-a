import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { appointmentApi } from '../services/api';
import AppointmentCard from '../components/AppointmentCard';
import Loading from '../components/Loading';

const MyAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  const fetchMyAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await appointmentApi.getMy();
      setAppointments(response.data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load your appointments.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyAppointments();
  }, []);

  const handleCancel = async (appointmentNo) => {
    setError('');
    setActionMessage('');

    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    const identifier = target ? target._id : appointmentNo;

    try {
      const response = await appointmentApi.cancel(identifier);
      const updated = response.data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item.appointmentNo === appointmentNo ? updated : item))
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to cancel this appointment.'
      );
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'all' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  if (loading) {
    return <Loading message="Loading your appointments..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming consultations, filter by status or visit type, and manage bookings.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Appointment
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="filter-status">Status:</label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked-in">Checked-in</option>
            <option value="in-consultation">In Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-visit-type">Visit Type:</label>
          <select
            id="filter-visit-type"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="all">All Visit Types</option>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>
        </div>
      </div>

      {filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <h3>No appointments found</h3>
          <p>
            {appointments.length === 0
              ? 'You have not booked any appointments yet.'
              : 'No appointments match your selected filters.'}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book an Appointment
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;

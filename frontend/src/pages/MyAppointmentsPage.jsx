import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { appointmentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import Loading from '../components/Loading';

const MyAppointmentsPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    let isMounted = true;

    const fetchMyAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await appointmentApi.getMy();
        if (isMounted) {
          setAppointments(response.data.appointments || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (isMounted) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMyAppointments();

    return () => {
      isMounted = false;
    };
  }, [logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    setActionMessage('');

    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!target) {
      setActionError('Unable to locate the selected appointment.');
      return;
    }

    try {
      const response = await appointmentApi.cancel(target._id);
      const updated = response.data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === target._id ? updated : item))
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(
        err.response?.data?.message || 'Unable to cancel this appointment. Please try again.'
      );
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (status === 'All' || a.status === status) &&
      (type === 'All' || a.visitType === type)
  );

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
      {actionError && <div className="alert alert-error">{actionError}</div>}
      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="filter-status">Status:</label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-visit-type">Visit Type:</label>
          <select
            id="filter-visit-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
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

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { appointmentApi, doctorApi } from '../services/api';
import Loading from '../components/Loading';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayInputDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const BookAppointmentPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayInputDate());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState(null);

  useEffect(() => {
    const loadDoctors = async () => {
      setLoadingDoctors(true);
      setFetchError('');
      try {
        const response = await doctorApi.getAll();
        const doctorList = response.data.doctors || [];
        setDoctors(doctorList);
        const firstAvailable = doctorList.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        setFetchError(
          err.response?.data?.message || 'Failed to load available doctors.'
        );
      } finally {
        setLoadingDoctors(false);
      }
    };

    loadDoctors();
  }, []);

  // Calculate payable fee directly during render (never stored in useState)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointment(null);

    if (!doctorId) {
      setSubmitError('Please select an available doctor.');
      return;
    }
    if (!selectedDoctor || !selectedDoctor.isAvailable) {
      setSubmitError('Selected doctor is currently unavailable.');
      return;
    }
    if (!date) {
      setSubmitError('Please choose an appointment date.');
      return;
    }
    if (date < getTodayInputDate()) {
      setSubmitError('Appointment date cannot be in the past.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await appointmentApi.create({
        doctorId,
        date,
        timeSlot,
        visitType,
      });
      setBookedAppointment(response.data.appointment);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Could not complete booking. Please try another slot.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctors) {
    return <Loading message="Loading clinic specialists..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Clinic Appointment</h1>
          <p className="page-subtitle">
            Choose a specialist, select your preferred slot, and confirm your visit type.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-secondary">
          View My Appointments
        </Link>
      </div>

      {fetchError && <div className="alert alert-error">{fetchError}</div>}

      <div className="booking-layout">
        <section className="card">
          <h2 className="card-title">Appointment Details</h2>

          {submitError && <div className="alert alert-error">{submitError}</div>}

          {bookedAppointment && (
            <div className="alert alert-success">
              Appointment booked successfully! Reference:{' '}
              <strong>{bookedAppointment.appointmentNo}</strong> — Payable fee:{' '}
              <strong>₹{bookedAppointment.fee}</strong>.{' '}
              <Link to="/my-appointments">Manage in My Appointments</Link>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="booking-doctor" className="form-label">
                Select Doctor
              </label>
              <select
                id="booking-doctor"
                className="form-select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Choose a specialist --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="booking-date" className="form-label">
                  Appointment Date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  className="form-control"
                  min={getTodayInputDate()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="booking-slot" className="form-label">
                  Time Slot
                </label>
                <select
                  id="booking-slot"
                  className="form-select"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Visit Type</span>
              <div className="visit-type-group">
                <label
                  className={`visit-option ${visitType === 'in-person' ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <div>
                    <span className="visit-option-title">In-Person Visit</span>
                    <span className="visit-option-sub">Standard clinic consultation</span>
                  </div>
                </label>

                <label
                  className={`visit-option ${visitType === 'video' ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <div>
                    <span className="visit-option-title">Video Consultation</span>
                    <span className="visit-option-sub">20% discount (80% of fee)</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="fee-summary-box">
              <span className="fee-summary-label">Payable fee: ₹{payableFee}</span>
              <span className="fee-summary-note">
                {selectedDoctor
                  ? visitType === 'video'
                    ? `80% of ₹${selectedDoctor.consultationFee} standard fee`
                    : `Standard in-person fee for ${selectedDoctor.name}`
                  : 'Select a doctor to view fee'}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
            >
              {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
            </button>
          </form>
        </section>

        <aside className="card">
          <h2 className="card-title">Clinic Doctors Directory</h2>
          {doctors.length === 0 ? (
            <p className="page-subtitle">No doctors are registered yet.</p>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className={`doctor-item ${!doc.isAvailable ? 'unavailable' : ''} ${
                    doc._id === doctorId ? 'selected' : ''
                  }`}
                >
                  <div>
                    <p className="doctor-name">{doc.name}</p>
                    <p className="doctor-spec">{doc.specialization}</p>
                  </div>
                  <div className="doctor-meta">
                    <span className="doctor-fee">₹{doc.consultationFee}</span>
                    <span
                      className={`availability-badge ${
                        doc.isAvailable ? 'available' : 'unavailable'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    {doc.isAvailable && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setDoctorId(doc._id)}
                      >
                        {doc._id === doctorId ? 'Selected' : 'Select'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default BookAppointmentPage;

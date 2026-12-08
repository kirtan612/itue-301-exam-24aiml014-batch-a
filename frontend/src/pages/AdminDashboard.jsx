import { useEffect, useState } from 'react';
import { appointmentApi, authApi, doctorApi } from '../services/api';
import Loading from '../components/Loading';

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

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('appointments');
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    booked: 0,
    'checked-in': 0,
    'in-consultation': 0,
    completed: 0,
    cancelled: 0,
    totalFeeRevenue: 0,
  });
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');

  // Add Doctor form state
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    specialization: '',
    consultationFee: '',
    isAvailable: true,
  });
  const [creatingDoctor, setCreatingDoctor] = useState(false);

  // Edit Doctor inline state
  const [editingDoctorId, setEditingDoctorId] = useState('');
  const [editDoctorForm, setEditDoctorForm] = useState({
    name: '',
    specialization: '',
    consultationFee: '',
    isAvailable: true,
  });

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [apptRes, docRes, patientRes] = await Promise.all([
        appointmentApi.getAll(),
        doctorApi.getAll(),
        authApi.getPatients(),
      ]);

      setAppointments(apptRes.data.appointments || []);
      if (apptRes.data.stats) {
        setStats(apptRes.data.stats);
      }
      setDoctors(docRes.data.doctors || []);
      setPatients(patientRes.data.patients || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleToggleDoctorAvailability = async (doctor) => {
    setError('');
    setFeedback('');
    try {
      const response = await doctorApi.update(doctor._id, {
        isAvailable: !doctor.isAvailable,
      });
      const updated = response.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === doctor._id ? updated : d)));
      setFeedback(
        `${updated.name} marked as ${updated.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update doctor availability.');
    }
  };

  const startEditDoctor = (doctor) => {
    setEditingDoctorId(doctor._id);
    setEditDoctorForm({
      name: doctor.name,
      specialization: doctor.specialization,
      consultationFee: String(doctor.consultationFee),
      isAvailable: doctor.isAvailable,
    });
  };

  const handleSaveDoctorEdit = async (doctorId) => {
    setError('');
    setFeedback('');
    try {
      const response = await doctorApi.update(doctorId, {
        name: editDoctorForm.name.trim(),
        specialization: editDoctorForm.specialization.trim(),
        consultationFee: Number(editDoctorForm.consultationFee),
        isAvailable: editDoctorForm.isAvailable,
      });
      const updated = response.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === doctorId ? updated : d)));
      setEditingDoctorId('');
      setFeedback(`Updated record for ${updated.name}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update doctor record.');
    }
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const fee = Number(newDoctor.consultationFee);
    if (!newDoctor.name.trim() || !newDoctor.specialization.trim() || Number.isNaN(fee)) {
      setError('Please enter doctor name, specialization, and a valid consultation fee.');
      return;
    }

    setCreatingDoctor(true);
    try {
      const response = await doctorApi.create({
        name: newDoctor.name.trim(),
        specialization: newDoctor.specialization.trim(),
        consultationFee: fee,
        isAvailable: newDoctor.isAvailable,
      });
      const created = response.data.doctor;
      setDoctors((prev) => [...prev, created]);
      setNewDoctor({ name: '', specialization: '', consultationFee: '', isAvailable: true });
      setFeedback(`Added ${created.name} (${created.specialization}) to clinic directory.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add doctor.');
    } finally {
      setCreatingDoctor(false);
    }
  };

  const filteredAppointments = appointments.filter(
    (appt) => statusFilter === 'all' || appt.status === statusFilter
  );

  if (loading) {
    return <Loading message="Loading Admin Dashboard..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Clinic-wide oversight of appointments, specialists, and registered patients.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadDashboardData}>
          Refresh Data
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Booked</div>
          <div className="stat-value">{stats.booked}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">
            {(stats['checked-in'] || 0) + (stats['in-consultation'] || 0)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled</div>
          <div className="stat-value">{stats.cancelled}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Doctors / Patients</div>
          <div className="stat-value">
            {doctors.length} / {patients.length}
          </div>
        </div>
      </div>

      <div className="tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          className={`tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => setActiveTab('appointments')}
        >
          Appointments ({appointments.length})
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${activeTab === 'doctors' ? 'active' : ''}`}
          onClick={() => setActiveTab('doctors')}
        >
          Doctors ({doctors.length})
        </button>
        <button
          type="button"
          role="tab"
          className={`tab-btn ${activeTab === 'patients' ? 'active' : ''}`}
          onClick={() => setActiveTab('patients')}
        >
          Registered Patients ({patients.length})
        </button>
      </div>

      {activeTab === 'appointments' && (
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <h2 className="card-title" style={{ margin: 0 }}>
              All Clinic Appointments
            </h2>
            <div className="filter-group">
              <label htmlFor="admin-status-filter">Status:</label>
              <select
                id="admin-status-filter"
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
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="empty-state">
              <h3>No appointments found</h3>
              <p>There are no appointments matching the selected filter.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment No</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Slot</th>
                    <th>Visit Type</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((appt) => {
                    const badgeStyle =
                      STATUS_BADGE_STYLE[appt.status] || STATUS_BADGE_STYLE.cancelled;

                    return (
                      <tr key={appt._id}>
                        <td>
                          <strong>{appt.appointmentNo}</strong>
                        </td>
                        <td>
                          <div>{appt.patientId?.name || 'Patient'}</div>
                          <div className="form-hint">{appt.patientId?.phone || ''}</div>
                        </td>
                        <td>
                          <div>{appt.doctorId?.name || 'Doctor'}</div>
                          <div className="form-hint">
                            {appt.doctorId?.specialization || ''}
                          </div>
                        </td>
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'doctors' && (
        <div className="form-stack">
          <div className="card">
            <h2 className="card-title">Manage Doctors</h2>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor Name</th>
                    <th>Specialization</th>
                    <th>Consultation Fee</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => {
                    const isEditing = editingDoctorId === doc._id;

                    return (
                      <tr key={doc._id}>
                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="form-control"
                              value={editDoctorForm.name}
                              onChange={(e) =>
                                setEditDoctorForm((prev) => ({
                                  ...prev,
                                  name: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            <strong>{doc.name}</strong>
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <input
                              type="text"
                              className="form-control"
                              value={editDoctorForm.specialization}
                              onChange={(e) =>
                                setEditDoctorForm((prev) => ({
                                  ...prev,
                                  specialization: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            doc.specialization
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <input
                              type="number"
                              min={100}
                              max={5000}
                              className="form-control"
                              value={editDoctorForm.consultationFee}
                              onChange={(e) =>
                                setEditDoctorForm((prev) => ({
                                  ...prev,
                                  consultationFee: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            `₹${doc.consultationFee}`
                          )}
                        </td>
                        <td>
                          <span
                            className={`availability-badge ${
                              doc.isAvailable ? 'available' : 'unavailable'
                            }`}
                          >
                            {doc.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </td>
                        <td>
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleSaveDoctorEdit(doc._id)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingDoctorId('')}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleToggleDoctorAvailability(doc)}
                              >
                                {doc.isAvailable ? 'Disable' : 'Enable'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => startEditDoctor(doc)}
                              >
                                Edit
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Add New Doctor Record</h2>
            <form className="form-stack" onSubmit={handleCreateDoctor}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="new-doc-name" className="form-label">
                    Doctor Name
                  </label>
                  <input
                    id="new-doc-name"
                    type="text"
                    className="form-control"
                    placeholder="Dr. Kavita Rao"
                    value={newDoctor.name}
                    onChange={(e) =>
                      setNewDoctor((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-doc-spec" className="form-label">
                    Specialization
                  </label>
                  <input
                    id="new-doc-spec"
                    type="text"
                    className="form-control"
                    placeholder="General Medicine"
                    value={newDoctor.specialization}
                    onChange={(e) =>
                      setNewDoctor((prev) => ({ ...prev, specialization: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="new-doc-fee" className="form-label">
                    Consultation Fee (₹100 - ₹5000)
                  </label>
                  <input
                    id="new-doc-fee"
                    type="number"
                    min={100}
                    max={5000}
                    className="form-control"
                    placeholder="500"
                    value={newDoctor.consultationFee}
                    onChange={(e) =>
                      setNewDoctor((prev) => ({
                        ...prev,
                        consultationFee: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="new-doc-avail" className="form-label">
                    Initial Availability
                  </label>
                  <select
                    id="new-doc-avail"
                    className="form-select"
                    value={newDoctor.isAvailable ? 'true' : 'false'}
                    onChange={(e) =>
                      setNewDoctor((prev) => ({
                        ...prev,
                        isAvailable: e.target.value === 'true',
                      }))
                    }
                  >
                    <option value="true">Available</option>
                    <option value="false">Unavailable</option>
                  </select>
                </div>
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={creatingDoctor}>
                  {creatingDoctor ? 'Adding Doctor...' : '+ Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'patients' && (
        <div className="card">
          <h2 className="card-title">Registered Patients</h2>
          {patients.length === 0 ? (
            <div className="empty-state">
              <h3>No patients registered</h3>
              <p>Registered patient accounts will appear here.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Registered Date</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient._id}>
                      <td>
                        <strong>{patient.name}</strong>
                      </td>
                      <td>{patient.email}</td>
                      <td>{patient.phone}</td>
                      <td>{formatDateDDMMYYYY(patient.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

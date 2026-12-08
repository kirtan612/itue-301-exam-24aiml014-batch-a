require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTORS_SEED = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Nair',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: false,
  },
];

const upsertUser = async ({ name, email, password, phone, role, doctorId = null }) => {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role,
      doctorId,
    });
    return { user, created: true };
  }

  let modified = false;
  if (user.name !== name) {
    user.name = name;
    modified = true;
  }
  if (user.role !== role) {
    user.role = role;
    modified = true;
  }
  if (doctorId && (!user.doctorId || user.doctorId.toString() !== doctorId.toString())) {
    user.doctorId = doctorId;
    modified = true;
  }
  if (modified) {
    await user.save();
  }
  return { user, created: false };
};

const seedDatabase = async () => {
  try {
    await connectDB();

    const seededDoctors = [];
    for (const docData of DOCTORS_SEED) {
      let doctor = await Doctor.findOne({
        name: docData.name,
        specialization: docData.specialization,
      });

      if (!doctor) {
        doctor = await Doctor.create(docData);
        console.log(`Created doctor: ${doctor.name} (${doctor.specialization})`);
      } else {
        console.log(`Doctor already exists: ${doctor.name} (${doctor.specialization})`);
      }
      seededDoctors.push(doctor);
    }

    const primaryDoctor = seededDoctors[0];

    const doctorUserResult = await upsertUser({
      name: primaryDoctor.name,
      email: 'doctor@medislot.com',
      password: 'Doctor@123',
      phone: '9876543210',
      role: 'doctor',
      doctorId: primaryDoctor._id,
    });
    console.log(
      `${doctorUserResult.created ? 'Created' : 'Verified'} doctor login: doctor@medislot.com`
    );

    const adminUserResult = await upsertUser({
      name: 'MediSlot Admin',
      email: 'admin@medislot.com',
      password: 'Admin@123',
      phone: '9876543211',
      role: 'admin',
    });
    console.log(
      `${adminUserResult.created ? 'Created' : 'Verified'} admin login: admin@medislot.com`
    );

    const patientUserResult = await upsertUser({
      name: 'Aarav Mehta',
      email: 'patient@medislot.com',
      password: 'Patient@123',
      phone: '9876543212',
      role: 'patient',
    });
    console.log(
      `${patientUserResult.created ? 'Created' : 'Verified'} demo patient login: patient@medislot.com`
    );

    console.log('Database seeding completed successfully.');
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();

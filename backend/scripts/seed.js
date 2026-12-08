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
    email: 'doctor@medislot.com',
    phone: '9876543210',
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
    email: 'vikram.patel@medislot.com',
    phone: '9876543213',
  },
  {
    name: 'Dr. Meera Nair',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
    email: 'meera.nair@medislot.com',
    phone: '9876543214',
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: false,
    email: 'rajesh.kulkarni@medislot.com',
    phone: '9876543215',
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

    for (const docData of DOCTORS_SEED) {
      let doctor = await Doctor.findOne({
        name: docData.name,
        specialization: docData.specialization,
      });

      if (!doctor) {
        doctor = await Doctor.create({
          name: docData.name,
          specialization: docData.specialization,
          consultationFee: docData.consultationFee,
          isAvailable: docData.isAvailable,
        });
        console.log(`Created doctor: ${doctor.name} (${doctor.specialization})`);
      } else {
        console.log(`Doctor already exists: ${doctor.name} (${doctor.specialization})`);
      }

      const doctorUserResult = await upsertUser({
        name: doctor.name,
        email: docData.email,
        password: 'Doctor@123',
        phone: docData.phone,
        role: 'doctor',
        doctorId: doctor._id,
      });
      console.log(
        `${doctorUserResult.created ? 'Created' : 'Verified'} doctor login: ${docData.email}`
      );
    }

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

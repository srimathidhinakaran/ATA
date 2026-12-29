require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Counter = require('../models/Counter');
const UserCredentials = require('../models/UserCredentials');
const UserProfile = require('../models/UserProfile');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Route = require('../models/Route');
const Settings = require('../models/Settings');

const seed = async () => {
  await connectDB();
  console.log('[Seed] Starting idempotent seed for ATA (XYZ Travels Ltd.)...');

  // 1. Settings
  await Settings.findOneAndUpdate(
    { key: 'fare_config' },
    {
      $setOnInsert: {
        key: 'fare_config',
        acFarePerKm: 18,
        nonAcFarePerKm: 12,
        cancellationRefundPercent: 100,
        companyName: 'XYZ Travels Ltd.',
        supportEmail: 'support@xyztravels.com',
        supportPhone: '+91 44 2815 4400',
        updatedBy: 'SEED',
      },
    },
    { upsert: true, new: true }
  );

  // 2. Optional Initial Administrator (only when SEED_ADMIN_PASSWORD is set in env)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@xyztravels.com').toLowerCase();
  const adminPwd = process.env.SEED_ADMIN_PASSWORD;
  const existingAdmin = await UserCredentials.findOne({ userType: 'A' });
  if (!existingAdmin && adminPwd) {
    const adminHash = await bcrypt.hash(adminPwd, 10);
    await UserCredentials.create({
      userId: 'AD1000',
      password: adminHash,
      userType: 'A',
      loginStatus: 0,
    });
    await UserProfile.create({
      userId: 'AD1000',
      firstName: 'Admin',
      lastName: 'Manager',
      dateOfBirth: new Date('1988-05-12'),
      gender: 'Male',
      street: '14 Mount Road',
      location: 'Guindy',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600032',
      mobileNo: '9840011223',
      emailId: adminEmail,
    });
    console.log(`[Seed] Created initial administrator AD1000 (${adminEmail}).`);
  } else if (!existingAdmin) {
    console.log('[Seed] Skipped admin creation (set SEED_ADMIN_PASSWORD in .env to bootstrap AD1000).');
  }

  // 3. Vehicles (10 diverse AC / Non-AC cabs)
  const vehicles = [
    {
      vehicleId: 'IN1000',
      name: 'Toyota Innova Crysta',
      type: 'AC',
      category: 'MPV',
      registrationNumber: 'TN01AB4512',
      seatingCapacity: 7,
      farePerKm: 20,
      availabilityStatus: 'Available',
      fuelType: 'Diesel',
      modelYear: 2024,
      features: ['Dual-Zone AC', 'Captain Seats', 'USB Charging', 'GPS Tracked'],
      description: 'Premium long-distance MPV ideal for families and executive groups.',
    },
    {
      vehicleId: 'SW1001',
      name: 'Maruti Swift Dzire',
      type: 'AC',
      category: 'Sedan',
      registrationNumber: 'KA03MN2210',
      seatingCapacity: 4,
      farePerKm: 15,
      availabilityStatus: 'Available',
      fuelType: 'CNG',
      modelYear: 2024,
      features: ['Climate Control AC', 'Spacious Boot', 'GPS Tracked'],
      description: 'Comfortable AC sedan built for smooth city-to-city highway rides.',
    },
    {
      vehicleId: 'HO1002',
      name: 'Honda City ZX',
      type: 'AC',
      category: 'Sedan',
      registrationNumber: 'TN09CK8891',
      seatingCapacity: 4,
      farePerKm: 18,
      availabilityStatus: 'Available',
      fuelType: 'Hybrid',
      modelYear: 2025,
      features: ['Sunroof', 'Leather Seats', 'Rear AC Vents', 'Fast Charging'],
      description: 'Executive hybrid sedan for business and luxury intercity travel.',
    },
    {
      vehicleId: 'ET1003',
      name: 'Toyota Etios',
      type: 'Non-AC',
      category: 'Sedan',
      registrationNumber: 'TN37GH3309',
      seatingCapacity: 4,
      farePerKm: 12,
      availabilityStatus: 'Available',
      fuelType: 'Diesel',
      modelYear: 2022,
      features: ['Large Trunk', 'Comfortable Legroom', 'GPS Tracked'],
      description: 'Economical Non-AC sedan offering dependable daily intercity travel.',
    },
    {
      vehicleId: 'WA1004',
      name: 'Maruti WagonR',
      type: 'Non-AC',
      category: 'Hatchback',
      registrationNumber: 'KA05RT7714',
      seatingCapacity: 4,
      farePerKm: 10,
      availabilityStatus: 'Available',
      fuelType: 'CNG',
      modelYear: 2023,
      features: ['Budget Friendly', 'Tall Cabin', 'Easy City Pickup'],
      description: 'Affordable Non-AC compact cab for solo travelers and short intercity trips.',
    },
    {
      vehicleId: 'ER1005',
      name: 'Maruti Ertiga',
      type: 'AC',
      category: 'MPV',
      registrationNumber: 'KL07CD5520',
      seatingCapacity: 6,
      farePerKm: 17,
      availabilityStatus: 'Available',
      fuelType: 'Petrol',
      modelYear: 2024,
      features: ['Rear Roof AC', 'Foldable Seats', 'USB Ports'],
      description: 'Versatile 6-seater AC MPV suited for small groups and weekend journeys.',
    },
    {
      vehicleId: 'FO1006',
      name: 'Force Tempo Traveller',
      type: 'AC',
      category: 'Traveller',
      registrationNumber: 'TN07XY9901',
      seatingCapacity: 12,
      farePerKm: 28,
      availabilityStatus: 'Available',
      fuelType: 'Diesel',
      modelYear: 2024,
      features: ['Pushback Seats', 'Individual AC Vents', 'Overhead Luggage', 'Audio System'],
      description: 'Spacious AC traveller for corporate teams and large family outings.',
    },
    {
      vehicleId: 'MA1007',
      name: 'Mahindra XUV700',
      type: 'AC',
      category: 'SUV',
      registrationNumber: 'MH12PQ6641',
      seatingCapacity: 6,
      farePerKm: 22,
      availabilityStatus: 'Available',
      fuelType: 'Diesel',
      modelYear: 2025,
      features: ['Panoramic Sunroof', 'ADAS Safety', 'Dual-Zone AC', 'Wi-Fi Hotspot'],
      description: 'Flagship AC SUV delivering highway safety and effortless comfort.',
    },
    {
      vehicleId: 'TA1008',
      name: 'Tata Indica Vista',
      type: 'Non-AC',
      category: 'Hatchback',
      registrationNumber: 'TN22JK1182',
      seatingCapacity: 4,
      farePerKm: 11,
      availabilityStatus: 'Available',
      fuelType: 'Diesel',
      modelYear: 2021,
      features: ['Value Fare', 'Wide Rear Seat', 'GPS Tracked'],
      description: 'Reliable budget hatchback for cost-conscious one-way cab travel.',
    },
    {
      vehicleId: 'XY1009',
      name: 'Mahindra Bolero Neo',
      type: 'Non-AC',
      category: 'SUV',
      registrationNumber: 'DL01EF4490',
      seatingCapacity: 7,
      farePerKm: 14,
      availabilityStatus: 'Maintenance',
      fuelType: 'Diesel',
      modelYear: 2022,
      features: ['High Ground Clearance', 'Rugged Suspension', '7 Seats'],
      description: 'Currently under scheduled preventive maintenance.',
    },
  ];

  for (const v of vehicles) {
    await Vehicle.findOneAndUpdate(
      { vehicleId: v.vehicleId },
      { $setOnInsert: v },
      { upsert: true }
    );
  }

  // 4. Drivers (8 experienced chauffeurs)
  const drivers = [
    {
      driverId: 'RA1000',
      name: 'Rajesh Kumar',
      street: '12 Anna Salai',
      location: 'Teynampet',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600018',
      mobileNo: '9841011100',
      licenseNumber: 'TN012018004512',
      experienceYears: 9,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'SU1001',
      name: 'Suresh Babu',
      street: '78 Koramangala 4th Block',
      location: 'Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560034',
      mobileNo: '9900122211',
      licenseNumber: 'KA032016008821',
      experienceYears: 11,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'VI1002',
      name: 'Vikram Singh',
      street: '33 Lajpat Nagar II',
      location: 'Lajpat Nagar',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110024',
      mobileNo: '9811033322',
      licenseNumber: 'DL012017003319',
      experienceYears: 8,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'MA1003',
      name: 'Manoj Pillai',
      street: '5 Marine Drive',
      location: 'Ernakulam',
      city: 'Kochi',
      state: 'Kerala',
      pincode: '682031',
      mobileNo: '9447044433',
      licenseNumber: 'KL072019002104',
      experienceYears: 7,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'KA1004',
      name: 'Karthik Raj',
      street: '19 Avinashi Road',
      location: 'Peelamedu',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641004',
      mobileNo: '9842255544',
      licenseNumber: 'TN372015009120',
      experienceYears: 12,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'DE1005',
      name: 'Deepak Joshi',
      street: '101 FC Road',
      location: 'Shivajinagar',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411005',
      mobileNo: '9822066655',
      licenseNumber: 'MH122018007765',
      experienceYears: 6,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'SA1006',
      name: 'Santosh Verma',
      street: '28 Banjara Hills Rd 3',
      location: 'Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500034',
      mobileNo: '9701077766',
      licenseNumber: 'TS092017005543',
      experienceYears: 10,
      availabilityStatus: 'Available',
    },
    {
      driverId: 'AM1007',
      name: 'Amit Patel',
      street: '60 Linking Road',
      location: 'Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      mobileNo: '9820088877',
      licenseNumber: 'MH012016006632',
      experienceYears: 9,
      availabilityStatus: 'On Leave',
    },
  ];

  for (const d of drivers) {
    await Driver.findOneAndUpdate(
      { driverId: d.driverId },
      { $setOnInsert: d },
      { upsert: true }
    );
  }

  // 5. Routes (12 popular one-way intercity routes)
  const routes = [
    { routeId: 'CHBE1000', source: 'Chennai', destination: 'Bengaluru', distance: 350, travelDuration: 6.5, description: 'NH48 expressway corridor via Vellore & Hosur.' },
    { routeId: 'BECH1001', source: 'Bengaluru', destination: 'Chennai', distance: 350, travelDuration: 6.5, description: 'Smooth one-way highway route to Chennai.' },
    { routeId: 'CHCO1002', source: 'Chennai', destination: 'Coimbatore', distance: 505, travelDuration: 8.5, description: 'Via Salem and Erode bypass.' },
    { routeId: 'CHMA1003', source: 'Chennai', destination: 'Madurai', distance: 460, travelDuration: 7.5, description: 'NH38 heritage route via Trichy.' },
    { routeId: 'BEMY1004', source: 'Bengaluru', destination: 'Mysuru', distance: 145, travelDuration: 3, description: 'Bengaluru–Mysuru 10-lane expressway.' },
    { routeId: 'BEHY1005', source: 'Bengaluru', destination: 'Hyderabad', distance: 570, travelDuration: 9, description: 'NH44 scenic highway via Anantapur.' },
    { routeId: 'MUPU1006', source: 'Mumbai', destination: 'Pune', distance: 150, travelDuration: 3, description: 'Mumbai–Pune Expressway via Lonavala.' },
    { routeId: 'DEAG1007', source: 'Delhi', destination: 'Agra', distance: 230, travelDuration: 3.5, description: 'Yamuna Expressway direct cab transfer.' },
    { routeId: 'DEJA1008', source: 'Delhi', destination: 'Jaipur', distance: 280, travelDuration: 5, description: 'NH48 Delhi–Mumbai Expressway link.' },
    { routeId: 'KOMU1009', source: 'Kochi', destination: 'Munnar', distance: 130, travelDuration: 4, description: 'Hill route through tea gardens and waterfalls.' },
    { routeId: 'COOO1010', source: 'Coimbatore', destination: 'Ooty', distance: 85, travelDuration: 3, description: 'Nilgiri ghat road via Mettupalayam.' },
    { routeId: 'PUMA1011', source: 'Pune', destination: 'Mumbai', distance: 150, travelDuration: 3, description: 'Direct airport & city one-way drop.' },
  ];

  for (const r of routes) {
    await Route.findOneAndUpdate(
      { routeId: r.routeId },
      { $setOnInsert: r },
      { upsert: true }
    );
  }

  // 6. Sync Counters so new auto-generated IDs never collide with seeded records
  const counterTargets = [
    { _id: 'ata_seq_userId', seq: 1001 },
    { _id: 'ata_seq_vehicleId', seq: 1010 },
    { _id: 'ata_seq_driverId', seq: 1008 },
    { _id: 'ata_seq_routeId', seq: 1012 },
    { _id: 'ata_seq_reservationId', seq: 1000 },
    { _id: 'ata_seq_transactionId', seq: 1000 },
  ];
  for (const ct of counterTargets) {
    const existing = await Counter.findById(ct._id);
    if (!existing || existing.seq < ct.seq) {
      await Counter.findByIdAndUpdate(ct._id, { $set: { seq: ct.seq } }, { upsert: true });
    }
  }

  console.log('[Seed] Reference data (Settings, Vehicles, Drivers, Routes) seeded successfully!');
};

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed] Failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  });

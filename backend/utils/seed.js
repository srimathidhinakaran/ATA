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
const CreditCard = require('../models/CreditCard');
const Reservation = require('../models/Reservation');
const PaymentTransaction = require('../models/PaymentTransaction');
const Settings = require('../models/Settings');
const { toDateString, dateStringToUtcDate, maskCardNumber } = require('./dateUtils');

const daysFromNow = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateString(d);
};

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

  // 2. Users (1 Admin + 3 Customers)
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const custHash = await bcrypt.hash('Customer@123', 10);

  const users = [
    {
      creds: { userId: 'AD1000', password: adminHash, userType: 'A', loginStatus: 0 },
      profile: {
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
        emailId: 'admin@xyztravels.com',
      },
    },
    {
      creds: { userId: 'PR1001', password: custHash, userType: 'C', loginStatus: 0 },
      profile: {
        userId: 'PR1001',
        firstName: 'Priya',
        lastName: 'Sharma',
        dateOfBirth: new Date('1996-08-22'),
        gender: 'Female',
        street: '45 Indiranagar 100ft Rd',
        location: 'Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        mobileNo: '9886012345',
        emailId: 'priya.sharma@gmail.com',
      },
    },
    {
      creds: { userId: 'AR1002', password: custHash, userType: 'C', loginStatus: 0 },
      profile: {
        userId: 'AR1002',
        firstName: 'Arjun',
        lastName: 'Mehta',
        dateOfBirth: new Date('1992-02-14'),
        gender: 'Male',
        street: '22 Race Course Road',
        location: 'Gopalapuram',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641018',
        mobileNo: '9842298765',
        emailId: 'arjun.mehta@gmail.com',
      },
    },
    {
      creds: { userId: 'KA1003', password: custHash, userType: 'C', loginStatus: 0 },
      profile: {
        userId: 'KA1003',
        firstName: 'Kavya',
        lastName: 'Nair',
        dateOfBirth: new Date('1998-11-05'),
        gender: 'Female',
        street: '88 MG Road',
        location: 'Ernakulam',
        city: 'Kochi',
        state: 'Kerala',
        pincode: '682011',
        mobileNo: '9447123456',
        emailId: 'kavya.nair@gmail.com',
      },
    },
  ];

  for (const u of users) {
    await UserCredentials.findOneAndUpdate(
      { userId: u.creds.userId },
      { $setOnInsert: u.creds },
      { upsert: true }
    );
    await UserProfile.findOneAndUpdate(
      { userId: u.profile.userId },
      { $setOnInsert: u.profile },
      { upsert: true }
    );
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

  // 6. Credit Cards (10 entries per RS_ATA specification)
  const cards = [
    { creditCardNumber: '4532015112830366', cardHolderName: 'Priya Sharma', validFrom: '01/2024', validTo: '12/2030', cvv: '412', creditBalance: 125000, cardType: 'Visa', userId: 'PR1001' },
    { creditCardNumber: '5425233430109903', cardHolderName: 'Arjun Mehta', validFrom: '03/2024', validTo: '08/2030', cvv: '789', creditBalance: 95000, cardType: 'Mastercard', userId: 'AR1002' },
    { creditCardNumber: '6011111111111117', cardHolderName: 'Kavya Nair', validFrom: '06/2023', validTo: '11/2029', cvv: '234', creditBalance: 80000, cardType: 'RuPay', userId: 'KA1003' },
    { creditCardNumber: '4111111111111111', cardHolderName: 'XYZ Demo Card', validFrom: '01/2024', validTo: '12/2030', cvv: '123', creditBalance: 200000, cardType: 'Visa', userId: null },
    { creditCardNumber: '5500000000000004', cardHolderName: 'Corporate Travel Card', validFrom: '02/2024', validTo: '12/2030', cvv: '555', creditBalance: 150000, cardType: 'Mastercard', userId: null },
    { creditCardNumber: '6521000000001234', cardHolderName: 'RuPay Platinum Demo', validFrom: '01/2025', validTo: '06/2031', cvv: '678', creditBalance: 75000, cardType: 'RuPay', userId: null },
    { creditCardNumber: '4000056655665556', cardHolderName: 'Executive Visa Demo', validFrom: '05/2024', validTo: '12/2029', cvv: '321', creditBalance: 60000, cardType: 'Visa', userId: null },
    { creditCardNumber: '5105105105105100', cardHolderName: 'Business Mastercard', validFrom: '04/2024', validTo: '10/2030', cvv: '901', creditBalance: 50000, cardType: 'Mastercard', userId: null },
    // Low-balance card to demonstrate insufficient balance rejection
    { creditCardNumber: '4222222222222222', cardHolderName: 'Low Balance Test Card', validFrom: '01/2024', validTo: '12/2030', cvv: '111', creditBalance: 250, cardType: 'Visa', userId: null },
    // Expired card to demonstrate expiry validation
    { creditCardNumber: '4444333322221111', cardHolderName: 'Expired Test Card', validFrom: '01/2020', validTo: '12/2024', cvv: '999', creditBalance: 40000, cardType: 'Visa', userId: null },
  ];

  for (const c of cards) {
    await CreditCard.findOneAndUpdate(
      { creditCardNumber: c.creditCardNumber },
      { $setOnInsert: c },
      { upsert: true }
    );
  }

  // 7. Sample Reservations & Transactions (only seed if empty to keep re-runs clean)
  const existingResCount = await Reservation.countDocuments();
  if (existingResCount === 0) {
    const sampleBookings = [
      { resId: 'RE1000', user: 'PR1001', vId: 'IN1000', rId: 'CHBE1000', dId: 'RA1000', jDate: daysFromNow(-110), status: 'Completed', payStatus: 'Paid', board: 'Guindy Metro Gate 2', drop: 'Indiranagar 100ft Rd', pax: 5, card: '4532015112830366', txnId: 'TX1000' },
      { resId: 'RE1001', user: 'AR1002', vId: 'SW1001', rId: 'CHCO1002', dId: 'KA1004', jDate: daysFromNow(-95), status: 'Completed', payStatus: 'Paid', board: 'Chennai Central', drop: 'Gandhipuram Bus Stand', pax: 3, card: '5425233430109903', txnId: 'TX1001' },
      { resId: 'RE1002', user: 'KA1003', vId: 'ER1005', rId: 'KOMU1009', dId: 'MA1003', jDate: daysFromNow(-82), status: 'Completed', payStatus: 'Paid', board: 'Kochi Airport T3', drop: 'Munnar Town Center', pax: 4, card: '6011111111111117', txnId: 'TX1002' },
      { resId: 'RE1003', user: 'PR1001', vId: 'HO1002', rId: 'BEMY1004', dId: 'SU1001', jDate: daysFromNow(-60), status: 'Completed', payStatus: 'Paid', board: 'Koramangala BDA', drop: 'Mysuru Palace Gate', pax: 2, card: '4532015112830366', txnId: 'TX1003' },
      { resId: 'RE1004', user: 'AR1002', vId: 'ET1003', rId: 'COOO1010', dId: 'KA1004', jDate: daysFromNow(-48), status: 'Completed', payStatus: 'Paid', board: 'Peelamedu', drop: 'Ooty Charring Cross', pax: 3, card: '5425233430109903', txnId: 'TX1004' },
      { resId: 'RE1005', user: 'KA1003', vId: 'MA1007', rId: 'MUPU1006', dId: 'DE1005', jDate: daysFromNow(-35), status: 'Completed', payStatus: 'Paid', board: 'Bandra Kurla Complex', drop: 'Hinjewadi Phase 2', pax: 4, card: '6011111111111117', txnId: 'TX1005' },
      { resId: 'RE1006', user: 'PR1001', vId: 'FO1006', rId: 'DEAG1007', dId: 'VI1002', jDate: daysFromNow(-22), status: 'Completed', payStatus: 'Paid', board: 'Connaught Place', drop: 'Taj East Gate', pax: 10, card: '4532015112830366', txnId: 'TX1006' },
      { resId: 'RE1007', user: 'AR1002', vId: 'WA1004', rId: 'CHMA1003', dId: null, jDate: daysFromNow(-18), status: 'Cancelled', payStatus: 'Refunded', board: 'T Nagar', drop: 'Periyar Bus Stand', pax: 2, card: '5425233430109903', txnId: 'TX1007' },
      { resId: 'RE1008', user: 'KA1003', vId: 'SW1001', rId: 'BEHY1005', dId: 'SA1006', jDate: daysFromNow(-8), status: 'Completed', payStatus: 'Paid', board: 'MG Road Bengaluru', drop: 'Banjara Hills Rd 3', pax: 3, card: '6011111111111117', txnId: 'TX1008' },
      { resId: 'RE1009', user: 'PR1001', vId: 'IN1000', rId: 'DEJA1008', dId: 'VI1002', jDate: daysFromNow(3), status: 'Driver Allotted', payStatus: 'Paid', board: 'IGI Airport T3', drop: 'MI Road Jaipur', pax: 5, card: '4532015112830366', txnId: 'TX1009' },
      { resId: 'RE1010', user: 'AR1002', vId: 'HO1002', rId: 'CHBE1000', dId: null, jDate: daysFromNow(5), status: 'Confirmed', payStatus: 'Paid', board: 'Adyar Signal', drop: 'Whitefield ITPL', pax: 3, card: '5425233430109903', txnId: 'TX1010' },
      { resId: 'RE1011', user: 'KA1003', vId: 'ER1005', rId: 'KOMU1009', dId: null, jDate: daysFromNow(7), status: 'Confirmed', payStatus: 'Paid', board: 'Edappally Junction', drop: 'Tea Museum Road', pax: 5, card: '6011111111111117', txnId: 'TX1011' },
      { resId: 'RE1012', user: 'PR1001', vId: 'TA1008', rId: 'BECH1001', dId: null, jDate: daysFromNow(9), status: 'Pending Payment', payStatus: 'Pending', board: 'Electronic City', drop: 'Velachery Bypass', pax: 2, card: null, txnId: null },
      { resId: 'RE1013', user: 'AR1002', vId: 'MA1007', rId: 'PUMA1011', dId: 'DE1005', jDate: daysFromNow(12), status: 'Driver Allotted', payStatus: 'Paid', board: 'FC Road Pune', drop: 'Mumbai Airport T2', pax: 4, card: '5425233430109903', txnId: 'TX1012' },
    ];

    const vMap = Object.fromEntries(vehicles.map((v) => [v.vehicleId, v]));
    const rMap = Object.fromEntries(routes.map((r) => [r.routeId, r]));
    const dMap = Object.fromEntries(drivers.map((d) => [d.driverId, d]));
    const uMap = Object.fromEntries(users.map((u) => [u.profile.userId, u.profile]));
    const cMap = Object.fromEntries(cards.map((c) => [c.creditCardNumber, c]));

    for (const s of sampleBookings) {
      const v = vMap[s.vId];
      const r = rMap[s.rId];
      const d = s.dId ? dMap[s.dId] : null;
      const u = uMap[s.user];
      const totalFare = Math.round(r.distance * v.farePerKm);
      const jUtc = dateStringToUtcDate(s.jDate);
      const bDate = new Date(jUtc.getTime() - 4 * 24 * 60 * 60 * 1000);

      await Reservation.create({
        reservationId: s.resId,
        userId: s.user,
        vehicleId: s.vId,
        routeId: s.rId,
        driverId: s.dId,
        bookingDate: bDate,
        journeyDate: jUtc,
        journeyDateStr: s.jDate,
        boardingPoint: s.board,
        dropPoint: s.drop,
        noOfPassengers: s.pax,
        farePerKmSnapshot: v.farePerKm,
        distanceSnapshot: r.distance,
        totalFare,
        bookingStatus: s.status,
        paymentStatus: s.payStatus,
        paymentTransactionId: s.txnId,
        refundTransactionId: s.status === 'Cancelled' ? 'TX1013' : null,
        refundAmount: s.status === 'Cancelled' ? totalFare : 0,
        cancelledAt: s.status === 'Cancelled' ? new Date(jUtc.getTime() - 2 * 24 * 60 * 60 * 1000) : null,
        cancelledBy: s.status === 'Cancelled' ? s.user : null,
        cancellationReason: s.status === 'Cancelled' ? 'Travel plan rescheduled' : '',
        vehicleSnapshot: {
          name: v.name,
          type: v.type,
          category: v.category,
          registrationNumber: v.registrationNumber,
          seatingCapacity: v.seatingCapacity,
          farePerKm: v.farePerKm,
        },
        routeSnapshot: {
          source: r.source,
          destination: r.destination,
          distance: r.distance,
          travelDuration: r.travelDuration,
        },
        driverSnapshot: d
          ? { name: d.name, mobileNo: d.mobileNo, licenseNumber: d.licenseNumber }
          : undefined,
        customerSnapshot: {
          name: `${u.firstName} ${u.lastName}`,
          mobileNo: u.mobileNo,
          emailId: u.emailId,
        },
        createdAt: bDate,
        updatedAt: bDate,
      });

      if (s.txnId && s.card) {
        const card = cMap[s.card];
        await PaymentTransaction.create({
          transactionId: s.txnId,
          reservationId: s.resId,
          userId: s.user,
          cardNumberFull: card.creditCardNumber,
          maskedCardNumber: maskCardNumber(card.creditCardNumber),
          cardHolderName: card.cardHolderName,
          cardType: card.cardType,
          amount: totalFare,
          transactionType: 'PAYMENT',
          status: 'SUCCESS',
          processedAt: bDate,
        });

        if (s.status === 'Cancelled') {
          await PaymentTransaction.create({
            transactionId: 'TX1013',
            reservationId: s.resId,
            userId: s.user,
            cardNumberFull: card.creditCardNumber,
            maskedCardNumber: maskCardNumber(card.creditCardNumber),
            cardHolderName: card.cardHolderName,
            cardType: card.cardType,
            amount: totalFare,
            transactionType: 'REFUND',
            status: 'SUCCESS',
            processedAt: new Date(jUtc.getTime() - 2 * 24 * 60 * 60 * 1000),
          });
        }
      }
    }
  }

  // 8. Sync Counters so new auto-generated IDs never collide with seeded records
  const counterTargets = [
    { _id: 'ata_seq_userId', seq: 1004 },
    { _id: 'ata_seq_vehicleId', seq: 1010 },
    { _id: 'ata_seq_driverId', seq: 1008 },
    { _id: 'ata_seq_routeId', seq: 1012 },
    { _id: 'ata_seq_reservationId', seq: 1014 },
    { _id: 'ata_seq_transactionId', seq: 1014 },
  ];
  for (const ct of counterTargets) {
    const existing = await Counter.findById(ct._id);
    if (!existing || existing.seq < ct.seq) {
      await Counter.findByIdAndUpdate(ct._id, { $set: { seq: ct.seq } }, { upsert: true });
    }
  }

  console.log('[Seed] Completed successfully!');
  console.log('--- Default Credentials ---');
  console.log('Admin:    AD1000 / admin@xyztravels.com | Admin@123');
  console.log('Customer: PR1001 / priya.sharma@gmail.com | Customer@123');
  console.log('Customer: AR1002 / arjun.mehta@gmail.com | Customer@123');
  console.log('Customer: KA1003 / kavya.nair@gmail.com | Customer@123');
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

const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Reservation = require('../models/Reservation');
const { generateVehicleId } = require('../utils/idGenerator');
const { getTodayDateString } = require('../utils/dateUtils');

const getAllVehicles = async (req, res, next) => {
  try {
    const { type, status, search, minSeats } = req.query;
    const filter = { isDeleted: false };
    if (type && ['AC', 'Non-AC'].includes(type)) filter.type = type;
    if (status && ['Available', 'Maintenance', 'Unavailable'].includes(status)) {
      filter.availabilityStatus = status;
    }
    if (minSeats) filter.seatingCapacity = { $gte: Number(minSeats) };
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { vehicleId: regex },
        { registrationNumber: regex },
        { category: regex },
      ];
    }

    const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      count: vehicles.length,
      data: vehicles,
    });
  } catch (err) {
    next(err);
  }
};

const searchAvailableVehicles = async (req, res, next) => {
  try {
    const { source, destination, journeyDate, type, noOfPassengers } = req.query;
    if (!source || !destination || !journeyDate) {
      return res.status(400).json({
        success: false,
        message: 'Source, destination, and journey date are required.',
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(journeyDate)) {
      return res.status(400).json({
        success: false,
        message: 'Journey date must be in YYYY-MM-DD format.',
      });
    }

    const today = getTodayDateString();
    if (journeyDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Journey date cannot be in the past.',
      });
    }

    const route = await Route.findOne({
      source: new RegExp(`^${source.trim()}$`, 'i'),
      destination: new RegExp(`^${destination.trim()}$`, 'i'),
      isActive: true,
      isDeleted: false,
    }).lean();

    if (!route) {
      return res.status(404).json({
        success: false,
        message: `No active route found from ${source} to ${destination}.`,
      });
    }

    // Find vehicles already booked (Confirmed / Driver Allotted) on the selected date
    const bookedReservations = await Reservation.find({
      journeyDateStr: journeyDate,
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    })
      .select('vehicleId')
      .lean();

    const bookedVehicleIds = bookedReservations.map((r) => r.vehicleId);

    const vehicleFilter = {
      isDeleted: false,
      availabilityStatus: 'Available',
      vehicleId: { $nin: bookedVehicleIds },
    };

    if (type && ['AC', 'Non-AC'].includes(type)) {
      vehicleFilter.type = type;
    }

    const seatsNeeded = Number(noOfPassengers) || 1;
    vehicleFilter.seatingCapacity = { $gte: seatsNeeded };

    const vehicles = await Vehicle.find(vehicleFilter)
      .sort({ farePerKm: 1, seatingCapacity: 1 })
      .lean();

    const results = vehicles.map((v) => ({
      ...v,
      estimatedFare: Math.round(route.distance * v.farePerKm * 100) / 100,
    }));

    res.json({
      success: true,
      route,
      journeyDate,
      noOfPassengers: seatsNeeded,
      bookedCountOnDate: bookedVehicleIds.length,
      count: results.length,
      data: results,
    });
  } catch (err) {
    next(err);
  }
};

const getVehicleById = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOne({
      vehicleId: req.params.id.toUpperCase(),
      isDeleted: false,
    }).lean();
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    res.json({ success: true, data: vehicle });
  } catch (err) {
    next(err);
  }
};

const createVehicle = async (req, res, next) => {
  try {
    const data = req.body;
    const regUpper = data.registrationNumber.toUpperCase();
    const existingReg = await Vehicle.findOne({ registrationNumber: regUpper, isDeleted: false });
    if (existingReg) {
      return res.status(409).json({
        success: false,
        message: `Vehicle with registration number ${regUpper} already exists.`,
      });
    }

    const vehicleId = await generateVehicleId(data.name);
    const vehicle = await Vehicle.create({
      ...data,
      vehicleId,
      registrationNumber: regUpper,
    });

    res.status(201).json({
      success: true,
      message: `Vehicle added successfully with ID ${vehicleId}.`,
      data: vehicle,
    });
  } catch (err) {
    next(err);
  }
};

const updateVehicle = async (req, res, next) => {
  try {
    const vehicleId = req.params.id.toUpperCase();
    const data = req.body;
    const regUpper = data.registrationNumber.toUpperCase();

    const duplicateReg = await Vehicle.findOne({
      registrationNumber: regUpper,
      vehicleId: { $ne: vehicleId },
      isDeleted: false,
    });
    if (duplicateReg) {
      return res.status(409).json({
        success: false,
        message: `Registration number ${regUpper} is already assigned to another vehicle.`,
      });
    }

    const vehicle = await Vehicle.findOneAndUpdate(
      { vehicleId, isDeleted: false },
      { $set: { ...data, registrationNumber: regUpper } },
      { new: true, runValidators: true }
    );
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }

    res.json({
      success: true,
      message: `Vehicle ${vehicleId} updated successfully.`,
      data: vehicle,
    });
  } catch (err) {
    next(err);
  }
};

const updateVehicleStatus = async (req, res, next) => {
  try {
    const vehicleId = req.params.id.toUpperCase();
    const { availabilityStatus } = req.body;
    if (!['Available', 'Maintenance', 'Unavailable'].includes(availabilityStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid availability status.' });
    }

    const vehicle = await Vehicle.findOneAndUpdate(
      { vehicleId, isDeleted: false },
      { $set: { availabilityStatus } },
      { new: true }
    );
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }

    res.json({
      success: true,
      message: `Vehicle status changed to ${availabilityStatus}.`,
      data: vehicle,
    });
  } catch (err) {
    next(err);
  }
};

const deleteVehicle = async (req, res, next) => {
  try {
    const vehicleId = req.params.id.toUpperCase();
    const vehicle = await Vehicle.findOne({ vehicleId, isDeleted: false });
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }

    const today = getTodayDateString();
    const activeCount = await Reservation.countDocuments({
      vehicleId,
      journeyDateStr: { $gte: today },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (activeCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete ${vehicleId}: it has ${activeCount} active upcoming booking(s). Please cancel those reservations first.`,
      });
    }

    vehicle.isDeleted = true;
    vehicle.availabilityStatus = 'Unavailable';
    await vehicle.save();

    res.json({
      success: true,
      message: `Vehicle ${vehicleId} removed from fleet. Historical booking records are preserved.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllVehicles,
  searchAvailableVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  updateVehicleStatus,
  deleteVehicle,
};

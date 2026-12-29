const Driver = require('../models/Driver');
const Reservation = require('../models/Reservation');
const { generateDriverId } = require('../utils/idGenerator');
const { getTodayDateString } = require('../utils/dateUtils');

const getAllDrivers = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = { isDeleted: false };
    if (status && ['Available', 'On Leave', 'Unavailable'].includes(status)) {
      filter.availabilityStatus = status;
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { driverId: regex },
        { name: regex },
        { mobileNo: regex },
        { licenseNumber: regex },
        { city: regex },
      ];
    }

    const drivers = await Driver.find(filter).sort({ createdAt: -1 }).lean();

    // Attach active upcoming trips count
    const today = getTodayDateString();
    const assignments = await Reservation.aggregate([
      {
        $match: {
          driverId: { $ne: null },
          journeyDateStr: { $gte: today },
          bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
        },
      },
      { $group: { _id: '$driverId', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(assignments.map((a) => [a._id, a.count]));

    const enriched = drivers.map((d) => ({
      ...d,
      upcomingTrips: countMap[d.driverId] || 0,
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
};

const getAvailableDriversForDate = async (req, res, next) => {
  try {
    const { journeyDate, excludeReservationId } = req.query;
    if (!journeyDate || !/^\d{4}-\d{2}-\d{2}$/.test(journeyDate)) {
      return res.status(400).json({
        success: false,
        message: 'Valid journeyDate (YYYY-MM-DD) is required.',
      });
    }

    const resFilter = {
      journeyDateStr: journeyDate,
      driverId: { $ne: null },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    };
    if (excludeReservationId) {
      resFilter.reservationId = { $ne: excludeReservationId.toUpperCase() };
    }

    const assigned = await Reservation.find(resFilter).select('driverId').lean();
    const busyIds = assigned.map((a) => a.driverId);

    const drivers = await Driver.find({
      isDeleted: false,
      availabilityStatus: 'Available',
      driverId: { $nin: busyIds },
    })
      .sort({ name: 1 })
      .lean();

    res.json({
      success: true,
      journeyDate,
      busyCount: busyIds.length,
      count: drivers.length,
      data: drivers,
    });
  } catch (err) {
    next(err);
  }
};

const getDriverById = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({
      driverId: req.params.id.toUpperCase(),
      isDeleted: false,
    }).lean();
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }
    res.json({ success: true, data: driver });
  } catch (err) {
    next(err);
  }
};

const createDriver = async (req, res, next) => {
  try {
    const data = req.body;
    const licUpper = data.licenseNumber.toUpperCase();
    const existingLic = await Driver.findOne({ licenseNumber: licUpper, isDeleted: false });
    if (existingLic) {
      return res.status(409).json({
        success: false,
        message: `Driver with license number ${licUpper} already exists.`,
      });
    }

    const driverId = await generateDriverId(data.name);
    const driver = await Driver.create({
      ...data,
      driverId,
      licenseNumber: licUpper,
    });

    res.status(201).json({
      success: true,
      message: `Driver added successfully with ID ${driverId}.`,
      data: driver,
    });
  } catch (err) {
    next(err);
  }
};

const updateDriver = async (req, res, next) => {
  try {
    const driverId = req.params.id.toUpperCase();
    const data = req.body;
    const licUpper = data.licenseNumber.toUpperCase();

    const dup = await Driver.findOne({
      licenseNumber: licUpper,
      driverId: { $ne: driverId },
      isDeleted: false,
    });
    if (dup) {
      return res.status(409).json({
        success: false,
        message: `License number ${licUpper} already belongs to another driver.`,
      });
    }

    const driver = await Driver.findOneAndUpdate(
      { driverId, isDeleted: false },
      { $set: { ...data, licenseNumber: licUpper } },
      { new: true, runValidators: true }
    );
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }

    res.json({
      success: true,
      message: `Driver ${driverId} updated successfully.`,
      data: driver,
    });
  } catch (err) {
    next(err);
  }
};

const updateDriverStatus = async (req, res, next) => {
  try {
    const driverId = req.params.id.toUpperCase();
    const { availabilityStatus } = req.body;
    if (!['Available', 'On Leave', 'Unavailable'].includes(availabilityStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const driver = await Driver.findOneAndUpdate(
      { driverId, isDeleted: false },
      { $set: { availabilityStatus } },
      { new: true }
    );
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }

    res.json({
      success: true,
      message: `Driver status updated to ${availabilityStatus}.`,
      data: driver,
    });
  } catch (err) {
    next(err);
  }
};

const deleteDriver = async (req, res, next) => {
  try {
    const driverId = req.params.id.toUpperCase();
    const driver = await Driver.findOne({ driverId, isDeleted: false });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found.' });
    }

    const today = getTodayDateString();
    const activeCount = await Reservation.countDocuments({
      driverId,
      journeyDateStr: { $gte: today },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (activeCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete ${driverId}: assigned to ${activeCount} active upcoming trip(s). Reassign those trips first.`,
      });
    }

    driver.isDeleted = true;
    driver.availabilityStatus = 'Unavailable';
    await driver.save();

    res.json({
      success: true,
      message: `Driver ${driverId} removed successfully.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllDrivers,
  getAvailableDriversForDate,
  getDriverById,
  createDriver,
  updateDriver,
  updateDriverStatus,
  deleteDriver,
};

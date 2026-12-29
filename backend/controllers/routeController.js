const Route = require('../models/Route');
const Reservation = require('../models/Reservation');
const { generateRouteId } = require('../utils/idGenerator');
const { getTodayDateString } = require('../utils/dateUtils');

const getAllRoutes = async (req, res, next) => {
  try {
    const { search, activeOnly } = req.query;
    const filter = { isDeleted: false };
    if (activeOnly === 'true') filter.isActive = true;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ routeId: regex }, { source: regex }, { destination: regex }];
    }
    const routes = await Route.find(filter).sort({ source: 1, destination: 1 }).lean();
    res.json({ success: true, count: routes.length, data: routes });
  } catch (err) {
    next(err);
  }
};

const getCities = async (_req, res, next) => {
  try {
    const routes = await Route.find({ isDeleted: false, isActive: true })
      .select('source destination distance travelDuration routeId')
      .lean();
    const sources = [...new Set(routes.map((r) => r.source))].sort();
    const destinations = [...new Set(routes.map((r) => r.destination))].sort();
    const destinationMap = {};
    for (const r of routes) {
      if (!destinationMap[r.source]) destinationMap[r.source] = [];
      destinationMap[r.source].push({
        destination: r.destination,
        distance: r.distance,
        travelDuration: r.travelDuration,
        routeId: r.routeId,
      });
    }
    res.json({ success: true, sources, destinations, destinationMap });
  } catch (err) {
    next(err);
  }
};

const getRouteById = async (req, res, next) => {
  try {
    const route = await Route.findOne({
      routeId: req.params.id.toUpperCase(),
      isDeleted: false,
    }).lean();
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found.' });
    }
    res.json({ success: true, data: route });
  } catch (err) {
    next(err);
  }
};

const createRoute = async (req, res, next) => {
  try {
    const data = req.body;
    if (data.source.toLowerCase() === data.destination.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination cities cannot be the same.',
      });
    }

    const existing = await Route.findOne({
      source: new RegExp(`^${data.source}$`, 'i'),
      destination: new RegExp(`^${data.destination}$`, 'i'),
      isDeleted: false,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Route from ${data.source} to ${data.destination} already exists (${existing.routeId}).`,
      });
    }

    const routeId = await generateRouteId(data.source, data.destination);
    const route = await Route.create({ ...data, routeId });

    res.status(201).json({
      success: true,
      message: `Route created successfully with ID ${routeId}.`,
      data: route,
    });
  } catch (err) {
    next(err);
  }
};

const updateRoute = async (req, res, next) => {
  try {
    const routeId = req.params.id.toUpperCase();
    const data = req.body;
    if (data.source.toLowerCase() === data.destination.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination cities cannot be the same.',
      });
    }

    const duplicate = await Route.findOne({
      source: new RegExp(`^${data.source}$`, 'i'),
      destination: new RegExp(`^${data.destination}$`, 'i'),
      routeId: { $ne: routeId },
      isDeleted: false,
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Another route from ${data.source} to ${data.destination} already exists.`,
      });
    }

    const route = await Route.findOneAndUpdate(
      { routeId, isDeleted: false },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found.' });
    }

    res.json({
      success: true,
      message: `Route ${routeId} updated successfully.`,
      data: route,
    });
  } catch (err) {
    next(err);
  }
};

const deleteRoute = async (req, res, next) => {
  try {
    const routeId = req.params.id.toUpperCase();
    const route = await Route.findOne({ routeId, isDeleted: false });
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found.' });
    }

    const today = getTodayDateString();
    const activeCount = await Reservation.countDocuments({
      routeId,
      journeyDateStr: { $gte: today },
      bookingStatus: { $in: ['Confirmed', 'Driver Allotted'] },
    });

    if (activeCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete route ${routeId}: it has ${activeCount} active upcoming booking(s).`,
      });
    }

    route.isDeleted = true;
    route.isActive = false;
    await route.save();

    res.json({
      success: true,
      message: `Route ${routeId} deleted successfully.`,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllRoutes,
  getCities,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
};

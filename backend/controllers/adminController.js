const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Route = require('../models/Route');
const Reservation = require('../models/Reservation');
const UserCredentials = require('../models/UserCredentials');
const UserProfile = require('../models/UserProfile');
const Settings = require('../models/Settings');

const getDashboardAnalytics = async (_req, res, next) => {
  try {
    const [
      totalVehicles,
      availableVehicles,
      totalDrivers,
      availableDrivers,
      totalRoutes,
      totalCustomers,
      allReservations,
    ] = await Promise.all([
      Vehicle.countDocuments({ isDeleted: false }),
      Vehicle.countDocuments({ isDeleted: false, availabilityStatus: 'Available' }),
      Driver.countDocuments({ isDeleted: false }),
      Driver.countDocuments({ isDeleted: false, availabilityStatus: 'Available' }),
      Route.countDocuments({ isDeleted: false, isActive: true }),
      UserCredentials.countDocuments({ userType: 'C' }),
      Reservation.find().sort({ createdAt: -1 }).lean(),
    ]);

    const confirmedOrHigher = allReservations.filter((r) =>
      ['Confirmed', 'Driver Allotted', 'Completed'].includes(r.bookingStatus)
    );
    const totalRevenue = confirmedOrHigher.reduce((sum, r) => sum + (r.totalFare || 0), 0);
    const pendingAllotments = allReservations.filter(
      (r) => r.bookingStatus === 'Confirmed' && !r.driverId
    ).length;
    const cancelledCount = allReservations.filter((r) => r.bookingStatus === 'Cancelled').length;
    const totalRefunds = allReservations
      .filter((r) => r.bookingStatus === 'Cancelled')
      .reduce((sum, r) => sum + (r.refundAmount || 0), 0);

    // Status distribution
    const statusMap = {};
    for (const r of allReservations) {
      statusMap[r.bookingStatus] = (statusMap[r.bookingStatus] || 0) + 1;
    }
    const statusDistribution = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

    // Vehicle type revenue split
    const typeMap = { AC: { bookings: 0, revenue: 0 }, 'Non-AC': { bookings: 0, revenue: 0 } };
    for (const r of confirmedOrHigher) {
      const t = r.vehicleSnapshot?.type || 'AC';
      if (!typeMap[t]) typeMap[t] = { bookings: 0, revenue: 0 };
      typeMap[t].bookings += 1;
      typeMap[t].revenue += r.totalFare || 0;
    }
    const vehicleTypeBreakdown = Object.entries(typeMap).map(([name, v]) => ({
      name,
      bookings: v.bookings,
      revenue: Math.round(v.revenue),
    }));

    // Monthly revenue & bookings trend (by journeyDate)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyAgg = {};
    for (const r of allReservations) {
      if (!r.journeyDateStr) continue;
      const [y, m] = r.journeyDateStr.split('-');
      const key = `${y}-${m}`;
      if (!monthlyAgg[key]) {
        monthlyAgg[key] = {
          key,
          month: `${monthNames[Number(m) - 1]} ${String(y).slice(2)}`,
          bookings: 0,
          revenue: 0,
          cancelled: 0,
        };
      }
      monthlyAgg[key].bookings += 1;
      if (['Confirmed', 'Driver Allotted', 'Completed'].includes(r.bookingStatus)) {
        monthlyAgg[key].revenue += r.totalFare || 0;
      } else if (r.bookingStatus === 'Cancelled') {
        monthlyAgg[key].cancelled += 1;
      }
    }
    const monthlyTrend = Object.values(monthlyAgg)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8)
      .map((m) => ({
        month: m.month,
        bookings: m.bookings,
        revenue: Math.round(m.revenue),
        cancelled: m.cancelled,
      }));

    // Top routes
    const routeAgg = {};
    for (const r of confirmedOrHigher) {
      const label = `${r.routeSnapshot?.source || '?'} → ${r.routeSnapshot?.destination || '?'}`;
      if (!routeAgg[label]) routeAgg[label] = { route: label, bookings: 0, revenue: 0 };
      routeAgg[label].bookings += 1;
      routeAgg[label].revenue += r.totalFare || 0;
    }
    const topRoutes = Object.values(routeAgg)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      success: true,
      data: {
        kpis: {
          totalRevenue: Math.round(totalRevenue),
          totalRefunds: Math.round(totalRefunds),
          totalBookings: allReservations.length,
          confirmedBookings: confirmedOrHigher.length,
          pendingAllotments,
          cancelledBookings: cancelledCount,
          totalCustomers,
          totalVehicles,
          availableVehicles,
          totalDrivers,
          availableDrivers,
          totalRoutes,
        },
        charts: {
          monthlyTrend,
          statusDistribution,
          vehicleTypeBreakdown,
          topRoutes,
        },
        recentBookings: allReservations.slice(0, 8),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getCustomers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const customerCreds = await UserCredentials.find({ userType: 'C' })
      .select('userId loginStatus lastLoginAt createdAt')
      .lean();
    const userIds = customerCreds.map((c) => c.userId);

    const profileFilter = { userId: { $in: userIds } };
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      profileFilter.$or = [
        { userId: regex },
        { firstName: regex },
        { lastName: regex },
        { emailId: regex },
        { mobileNo: regex },
        { city: regex },
      ];
    }

    const profiles = await UserProfile.find(profileFilter).sort({ createdAt: -1 }).lean();
    const credMap = Object.fromEntries(customerCreds.map((c) => [c.userId, c]));

    const bookingStats = await Reservation.aggregate([
      {
        $group: {
          _id: '$userId',
          totalBookings: { $sum: 1 },
          activeBookings: {
            $sum: {
              $cond: [{ $in: ['$bookingStatus', ['Confirmed', 'Driver Allotted']] }, 1, 0],
            },
          },
          totalSpent: {
            $sum: {
              $cond: [
                { $in: ['$bookingStatus', ['Confirmed', 'Driver Allotted', 'Completed']] },
                '$totalFare',
                0,
              ],
            },
          },
        },
      },
    ]);
    const statsMap = Object.fromEntries(bookingStats.map((s) => [s._id, s]));

    const data = profiles.map((p) => {
      const c = credMap[p.userId];
      const s = statsMap[p.userId] || { totalBookings: 0, activeBookings: 0, totalSpent: 0 };
      return {
        ...p,
        fullName: `${p.firstName} ${p.lastName}`.trim(),
        loginStatus: c?.loginStatus || 0,
        lastLoginAt: c?.lastLoginAt || null,
        totalBookings: s.totalBookings,
        activeBookings: s.activeBookings,
        totalSpent: Math.round(s.totalSpent),
      };
    });

    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
};

const getReports = async (req, res, next) => {
  try {
    const { fromDate, toDate, status, type } = req.query;
    const filter = {};
    if (fromDate || toDate) {
      filter.journeyDateStr = {};
      if (fromDate) filter.journeyDateStr.$gte = fromDate;
      if (toDate) filter.journeyDateStr.$lte = toDate;
    }
    if (status && status !== 'All') filter.bookingStatus = status;
    if (type && ['AC', 'Non-AC'].includes(type)) filter['vehicleSnapshot.type'] = type;

    const bookings = await Reservation.find(filter).sort({ journeyDateStr: -1 }).lean();

    const paidBookings = bookings.filter((b) =>
      ['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus)
    );
    const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'Cancelled');

    const grossRevenue = paidBookings.reduce((sum, b) => sum + (b.totalFare || 0), 0);
    const totalRefunds = cancelledBookings.reduce((sum, b) => sum + (b.refundAmount || 0), 0);
    const totalDistance = paidBookings.reduce((sum, b) => sum + (b.distanceSnapshot || 0), 0);
    const avgFare = paidBookings.length > 0 ? grossRevenue / paidBookings.length : 0;

    // Group by route
    const byRoute = {};
    for (const b of bookings) {
      const label = `${b.routeSnapshot?.source || '?'} → ${b.routeSnapshot?.destination || '?'}`;
      if (!byRoute[label]) {
        byRoute[label] = {
          route: label,
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          revenue: 0,
        };
      }
      byRoute[label].totalBookings += 1;
      if (['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus)) {
        byRoute[label].confirmedBookings += 1;
        byRoute[label].revenue += b.totalFare || 0;
      } else if (b.bookingStatus === 'Cancelled') {
        byRoute[label].cancelledBookings += 1;
      }
    }

    // Group by vehicle type
    const byVehicleType = {};
    for (const b of paidBookings) {
      const vType = b.vehicleSnapshot?.type || 'AC';
      if (!byVehicleType[vType]) byVehicleType[vType] = { type: vType, bookings: 0, revenue: 0 };
      byVehicleType[vType].bookings += 1;
      byVehicleType[vType].revenue += b.totalFare || 0;
    }

    res.json({
      success: true,
      data: {
        summary: {
          totalBookings: bookings.length,
          confirmedBookings: paidBookings.length,
          cancelledBookings: cancelledBookings.length,
          grossRevenue: Math.round(grossRevenue),
          totalRefunds: Math.round(totalRefunds),
          netRevenue: Math.round(grossRevenue),
          totalDistanceKm: Math.round(totalDistance),
          averageFare: Math.round(avgFare),
        },
        byRoute: Object.values(byRoute).sort((a, b) => b.revenue - a.revenue),
        byVehicleType: Object.values(byVehicleType),
        bookings,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getSettings = async (_req, res, next) => {
  try {
    let settings = await Settings.findOne({ key: 'fare_config' }).lean();
    if (!settings) {
      settings = await Settings.create({ key: 'fare_config' });
    }
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const {
      acFarePerKm,
      nonAcFarePerKm,
      cancellationRefundPercent,
      companyName,
      supportEmail,
      supportPhone,
      applyToExistingVehicles,
    } = req.body;

    const update = {
      acFarePerKm,
      nonAcFarePerKm,
      updatedBy: req.user.userId,
    };
    if (cancellationRefundPercent !== undefined) {
      update.cancellationRefundPercent = cancellationRefundPercent;
    }
    if (companyName) update.companyName = companyName;
    if (supportEmail) update.supportEmail = supportEmail;
    if (supportPhone) update.supportPhone = supportPhone;

    const settings = await Settings.findOneAndUpdate(
      { key: 'fare_config' },
      { $set: update },
      { new: true, upsert: true, runValidators: true }
    );

    let updatedVehiclesCount = 0;
    if (applyToExistingVehicles) {
      const [acRes, nonAcRes] = await Promise.all([
        Vehicle.updateMany({ type: 'AC', isDeleted: false }, { $set: { farePerKm: acFarePerKm } }),
        Vehicle.updateMany(
          { type: 'Non-AC', isDeleted: false },
          { $set: { farePerKm: nonAcFarePerKm } }
        ),
      ]);
      updatedVehiclesCount = (acRes.modifiedCount || 0) + (nonAcRes.modifiedCount || 0);
    }

    res.json({
      success: true,
      message: applyToExistingVehicles
        ? `Settings saved and synced to ${updatedVehiclesCount} vehicle(s).`
        : 'Fare and agency settings updated successfully.',
      data: settings,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardAnalytics,
  getCustomers,
  getReports,
  getSettings,
  updateSettings,
};

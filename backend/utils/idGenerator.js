const Counter = require('../models/Counter');

const getNextSequence = async (sequenceName) => {
  // Ensures sequences start at 1000 matching DD_ATA Appendix
  const existing = await Counter.findById(sequenceName);
  if (!existing) {
    try {
      await Counter.create({ _id: sequenceName, seq: 999 });
    } catch (err) {
      // Ignore duplicate race condition
      if (err.code !== 11000) throw err;
    }
  }
  const updated = await Counter.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return updated.seq;
};

const alphaPrefix = (str, len = 2) => {
  const cleaned = String(str || 'XX')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
  return (cleaned + 'XX').slice(0, len);
};

const generateUserId = async (firstName) => {
  const seq = await getNextSequence('ata_seq_userId');
  return `${alphaPrefix(firstName, 2)}${seq}`;
};

const generateVehicleId = async (vehicleName) => {
  const seq = await getNextSequence('ata_seq_vehicleId');
  return `${alphaPrefix(vehicleName, 2)}${seq}`;
};

const generateDriverId = async (driverName) => {
  const seq = await getNextSequence('ata_seq_driverId');
  return `${alphaPrefix(driverName, 2)}${seq}`;
};

const generateRouteId = async (source, destination) => {
  const seq = await getNextSequence('ata_seq_routeId');
  return `${alphaPrefix(source, 2)}${alphaPrefix(destination, 2)}${seq}`;
};

const generateReservationId = async () => {
  const seq = await getNextSequence('ata_seq_reservationId');
  return `RE${seq}`;
};

const generateTransactionId = async () => {
  const seq = await getNextSequence('ata_seq_transactionId');
  return `TX${seq}`;
};

module.exports = {
  getNextSequence,
  generateUserId,
  generateVehicleId,
  generateDriverId,
  generateRouteId,
  generateReservationId,
  generateTransactionId,
};

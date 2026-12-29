/**
 * Date helpers for daily cab reservations.
 * Uses YYYY-MM-DD local date strings so timezone offsets do not shift journey dates.
 */
const toDateString = (input) => {
  if (!input) return null;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayDateString = () => {
  return toDateString(new Date());
};

const dateStringToUtcDate = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
};

/**
 * Returns true if the journey date is strictly in the future (before journey day begins).
 * Business rule: Customers cannot cancel bookings once the journey date begins.
 */
const isCancellableJourney = (journeyDateStr) => {
  const today = getTodayDateString();
  return journeyDateStr > today;
};

/**
 * Validate MM/YYYY card validity range against current month.
 */
const parseMonthYear = (mmYYYY) => {
  const match = /^(0[1-9]|1[0-2])\/(\d{4})$/.exec(String(mmYYYY || '').trim());
  if (!match) return null;
  return { month: Number(match[1]), year: Number(match[2]) };
};

const isCardWithinValidity = (validFrom, validTo) => {
  const from = parseMonthYear(validFrom);
  const to = parseMonthYear(validTo);
  if (!from || !to) return false;
  const now = new Date();
  const curVal = now.getFullYear() * 12 + (now.getMonth() + 1);
  const fromVal = from.year * 12 + from.month;
  const toVal = to.year * 12 + to.month;
  return curVal >= fromVal && curVal <= toVal;
};

const maskCardNumber = (cardNumber) => {
  const digits = String(cardNumber || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `XXXX XXXX XXXX ${digits.slice(-4)}`;
};

module.exports = {
  toDateString,
  getTodayDateString,
  dateStringToUtcDate,
  isCancellableJourney,
  parseMonthYear,
  isCardWithinValidity,
  maskCardNumber,
};

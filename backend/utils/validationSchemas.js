const { z } = require('zod');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

const registerSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters').max(40),
  lastName: z.string().trim().min(1, 'Last name is required').max(40),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  street: z.string().trim().min(3, 'Street address is required').max(80),
  location: z.string().trim().min(2, 'Location / area is required').max(40),
  city: z.string().trim().min(2, 'City is required').max(40),
  state: z.string().trim().min(2, 'State is required').max(40),
  pincode: z.string().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits'),
  mobileNo: z.string().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),
  emailId: z.string().trim().email('Enter a valid email address'),
  password: strongPasswordSchema,
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or User ID is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

const forgotPasswordSchema = z.object({
  emailId: z.string().trim().email('Enter a valid registered email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Invalid password reset token'),
  newPassword: strongPasswordSchema,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: strongPasswordSchema,
});

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2).max(40),
  lastName: z.string().trim().min(1).max(40),
  dateOfBirth: z.string().min(1),
  gender: z.enum(['Male', 'Female', 'Other']),
  street: z.string().trim().min(3).max(80),
  location: z.string().trim().min(2).max(40),
  city: z.string().trim().min(2).max(40),
  state: z.string().trim().min(2).max(40),
  pincode: z.string().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits'),
  mobileNo: z.string().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),
});

const vehicleSchema = z.object({
  name: z.string().trim().min(2, 'Vehicle name is required').max(60),
  type: z.enum(['AC', 'Non-AC']),
  category: z.enum(['Hatchback', 'Sedan', 'SUV', 'MPV', 'Traveller']).optional().default('Sedan'),
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'Registration number is required')
    .max(20),
  seatingCapacity: z.coerce.number().int().min(1).max(50),
  farePerKm: z.coerce.number().positive('Fare per km must be greater than 0').max(500),
  availabilityStatus: z.enum(['Available', 'Maintenance', 'Unavailable']).optional().default('Available'),
  fuelType: z.enum(['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid']).optional().default('Diesel'),
  modelYear: z.coerce.number().int().min(2005).max(2030).optional().default(2024),
  features: z.array(z.string()).optional().default([]),
  description: z.string().trim().max(300).optional().default(''),
});

const routeSchema = z.object({
  source: z.string().trim().min(2, 'Source city is required').max(40),
  destination: z.string().trim().min(2, 'Destination city is required').max(40),
  distance: z.coerce.number().positive('Distance must be greater than 0').max(10000),
  travelDuration: z.coerce.number().positive('Travel duration must be greater than 0').max(200),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const driverSchema = z.object({
  name: z.string().trim().min(2, 'Driver name is required').max(60),
  street: z.string().trim().min(3, 'Street address is required').max(80),
  location: z.string().trim().min(2, 'Location is required').max(40),
  city: z.string().trim().min(2, 'City is required').max(40),
  state: z.string().trim().min(2, 'State is required').max(40),
  pincode: z.string().regex(/^\d{6}$/, 'Pincode must be exactly 6 digits'),
  mobileNo: z.string().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),
  licenseNumber: z.string().trim().min(5, 'License number is required').max(25),
  experienceYears: z.coerce.number().int().min(0).max(50).optional().default(3),
  availabilityStatus: z.enum(['Available', 'On Leave', 'Unavailable']).optional().default('Available'),
});

const createBookingSchema = z.object({
  vehicleId: z.string().trim().min(1, 'Vehicle is required'),
  routeId: z.string().trim().min(1, 'Route is required'),
  journeyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Journey date must be YYYY-MM-DD'),
  boardingPoint: z.string().trim().min(2, 'Boarding point is required').max(100),
  dropPoint: z.string().trim().min(2, 'Drop point is required').max(100),
  noOfPassengers: z.coerce.number().int().min(1, 'At least 1 passenger is required').max(50),
  notes: z.string().trim().max(300).optional().default(''),
});

const createOrderSchema = z.object({
  reservationId: z.string().trim().min(1, 'Reservation ID is required'),
});

const verifyPaymentSchema = z.object({
  reservationId: z.string().trim().min(1, 'Reservation ID is required'),
  razorpay_order_id: z.string().trim().min(1, 'Razorpay Order ID is required'),
  razorpay_payment_id: z.string().trim().min(1, 'Razorpay Payment ID is required'),
  razorpay_signature: z.string().trim().min(1, 'Razorpay signature is required'),
});

const recordPaymentFailureSchema = z.object({
  reservationId: z.string().trim().min(1, 'Reservation ID is required'),
  razorpay_order_id: z.string().trim().optional().default(''),
  reason: z.string().trim().max(300).optional().default('Payment failed or cancelled by user'),
  status: z.enum(['FAILED', 'CANCELLED']).optional().default('FAILED'),
});

const prototypePaymentSchema = z.object({
  reservationId: z.string().trim().min(1, 'Reservation ID is required'),
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING']).optional().default('UPI'),
});

const allotDriverSchema = z.object({
  driverId: z.string().trim().min(1, 'Driver ID is required'),
});

const settingsSchema = z.object({
  acFarePerKm: z.coerce.number().positive().max(500),
  nonAcFarePerKm: z.coerce.number().positive().max(500),
  cancellationRefundPercent: z.coerce.number().min(0).max(100).optional(),
  companyName: z.string().trim().min(2).max(80).optional(),
  supportEmail: z.string().trim().email().optional(),
  supportPhone: z.string().trim().min(6).max(25).optional(),
  applyToExistingVehicles: z.boolean().optional().default(false),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  vehicleSchema,
  routeSchema,
  driverSchema,
  createBookingSchema,
  createOrderSchema,
  verifyPaymentSchema,
  recordPaymentFailureSchema,
  prototypePaymentSchema,
  allotDriverSchema,
  settingsSchema,
};

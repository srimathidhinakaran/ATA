import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CarFront, MapPin, Calendar, Users, CreditCard, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate, getTodayStr, getTomorrowStr } from '../../utils/formatters';

const BookVehiclePage = () => {
  const { vehicleId, routeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(location.state?.vehicle || null);
  const [route, setRoute] = useState(location.state?.route || null);
  const [loading, setLoading] = useState(!vehicle || !route);

  const [journeyDate, setJourneyDate] = useState(location.state?.journeyDate || getTomorrowStr());
  const [noOfPassengers, setNoOfPassengers] = useState(location.state?.noOfPassengers || 2);
  const [boardingPoint, setBoardingPoint] = useState('');
  const [dropPoint, setDropPoint] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (vehicle && route) return;
    setLoading(true);
    Promise.all([api.get(`/vehicles/${vehicleId}`), api.get(`/routes/${routeId}`)])
      .then(([vRes, rRes]) => {
        setVehicle(vRes.data.data);
        setRoute(rRes.data.data);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load booking details.'));
        navigate('/customer/search');
      })
      .finally(() => setLoading(false));
  }, [vehicleId, routeId, vehicle, route, navigate]);

  if (loading || !vehicle || !route) return <PageLoader label="Preparing booking summary..." />;

  const totalFare = Math.round(route.distance * vehicle.farePerKm);
  const exceedsCapacity = noOfPassengers > vehicle.seatingCapacity;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (exceedsCapacity) {
      toast.error(`Maximum seating capacity for ${vehicle.name} is ${vehicle.seatingCapacity}.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        vehicleId: vehicle.vehicleId,
        routeId: route.routeId,
        journeyDate,
        boardingPoint: boardingPoint.trim(),
        dropPoint: dropPoint.trim(),
        noOfPassengers: Number(noOfPassengers),
        notes: notes.trim(),
      });
      toast.success(`Reservation ${res.data.data.reservationId} created! Proceed to payment.`);
      navigate(`/customer/payment/${res.data.data.reservationId}`, {
        state: { reservation: res.data.data },
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Search Results
      </button>

      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Complete Reservation Details</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your booking will be confirmed immediately after completing payment on the next step.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card-surface p-6 space-y-5 lg:col-span-7">
          <h2 className="text-base font-bold text-navy-900">Pickup, Drop & Passenger Details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Journey Date</label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  min={getTodayStr()}
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  className="input-field pl-9"
                  required
                />
              </div>
            </div>

            <div>
              <label className="input-label">No. of Passengers (Max {vehicle.seatingCapacity})</label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  max={vehicle.seatingCapacity}
                  value={noOfPassengers}
                  onChange={(e) => setNoOfPassengers(Number(e.target.value) || 1)}
                  className="input-field pl-9"
                  required
                />
              </div>
              {exceedsCapacity && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  Exceeds {vehicle.name} seating capacity ({vehicle.seatingCapacity}).
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="input-label">Boarding Point ({route.source})</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-teal-600" />
              <input
                type="text"
                value={boardingPoint}
                onChange={(e) => setBoardingPoint(e.target.value)}
                placeholder={`e.g. ${route.source} Central Railway Station / Airport`}
                className="input-field pl-9"
                required
                minLength={2}
              />
            </div>
          </div>

          <div>
            <label className="input-label">Drop Point ({route.destination})</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-navy-700" />
              <input
                type="text"
                value={dropPoint}
                onChange={(e) => setDropPoint(e.target.value)}
                placeholder={`e.g. ${route.destination} Tech Park / Main Bus Stand`}
                className="input-field pl-9"
                required
                minLength={2}
              />
            </div>
          </div>

          <div>
            <label className="input-label">Special Notes (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Luggage count, landmark instructions, etc."
              className="input-field resize-none"
              maxLength={300}
            />
          </div>

          <div className="rounded-xl bg-teal-50 px-4 py-3 text-xs text-teal-800 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-teal-600" />
            <span>
              <strong>Note:</strong> Driver allocation is performed by the Administrator after your booking is confirmed. This is a one-way daily cab booking.
            </span>
          </div>

          <Button type="submit" size="lg" loading={submitting} disabled={exceedsCapacity} className="w-full">
            <CreditCard className="h-4 w-4" />
            Proceed to Payment ({formatCurrency(totalFare)})
          </Button>
        </form>

        {/* Fare Summary Card */}
        <div className="space-y-4 lg:col-span-5">
          <div className="card-surface overflow-hidden">
            <div className="bg-navy-900 px-5 py-4 text-white">
              <p className="text-[11px] font-bold uppercase tracking-widest text-teal-400">Trip Summary</p>
              <p className="mt-1 text-lg font-extrabold">
                {route.source} <span className="text-teal-400">→</span> {route.destination}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {formatDate(journeyDate)} • One-Way Daily Cab
              </p>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <CarFront className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-navy-900 truncate">{vehicle.name}</p>
                  <p className="text-xs text-slate-500 font-mono">
                    {vehicle.vehicleId} • {vehicle.registrationNumber}
                  </p>
                </div>
                <Badge variant={vehicle.type}>{vehicle.type}</Badge>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Route Distance</span>
                  <span className="font-semibold text-navy-900">{route.distance} km</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Estimated Duration</span>
                  <span className="font-semibold text-navy-900">{route.travelDuration} hrs</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Fare Per Kilometre</span>
                  <span className="font-semibold text-navy-900">₹{vehicle.farePerKm} / km</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Seating Capacity</span>
                  <span className="font-semibold text-navy-900">{vehicle.seatingCapacity} Seats</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Passengers</span>
                  <span className="font-semibold text-navy-900">{noOfPassengers}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Payable Fare</p>
                  <p className="text-[11px] text-slate-400">{route.distance} × ₹{vehicle.farePerKm}</p>
                </div>
                <p className="font-display text-3xl font-extrabold text-teal-600">
                  {formatCurrency(totalFare)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookVehiclePage;

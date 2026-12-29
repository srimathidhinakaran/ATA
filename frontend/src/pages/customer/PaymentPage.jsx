import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CreditCard,
  ShieldCheck,
  Lock,
  CheckCircle2,
  FileDown,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate, formatCardInput } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const DEMO_CVV_MAP = {
  '4532015112830366': '412',
  '5425233430109903': '789',
  '6011111111111117': '234',
  '4111111111111111': '123',
  '5500000000000004': '555',
  '6521000000001234': '678',
  '4000056655665556': '321',
  '5105105105105100': '901',
  '4222222222222222': '111',
  '4444333322221111': '999',
};

const PaymentPage = () => {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState(null);
  const [demoCards, setDemoCards] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cardNumber, setCardNumber] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [validFrom, setValidFrom] = useState('01/2024');
  const [validTo, setValidTo] = useState('12/2030');
  const [cvv, setCvv] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get(`/bookings/${reservationId}`),
      api.get('/payments/demo-cards'),
    ])
      .then(([bRes, cRes]) => {
        setReservation(bRes.data.data);
        setDemoCards(cRes.data.data || []);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/customer/bookings');
      })
      .finally(() => setLoading(false));
  }, [reservationId, navigate]);

  if (loading || !reservation) return <PageLoader label="Connecting to secure payment gateway..." />;

  const selectTestCard = (card) => {
    setCardNumber(formatCardInput(card.creditCardNumber));
    setCardHolderName(card.cardHolderName);
    setValidFrom(card.validFrom);
    setValidTo(card.validTo);
    setCvv(DEMO_CVV_MAP[card.creditCardNumber] || '123');
  };

  const handlePay = async (e) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\s+/g, '');
    if (digits.length !== 16) {
      toast.error('Enter a valid 16-digit credit card number.');
      return;
    }
    setProcessing(true);
    try {
      const res = await api.post('/payments/process', {
        reservationId: reservation.reservationId,
        creditCardNumber: digits,
        cardHolderName,
        validFrom: validFrom.trim(),
        validTo: validTo.trim(),
        cvv: cvv.trim(),
      });
      setPaymentResult(res.data.data);
      setReservation(res.data.data.reservation);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Payment declined.'));
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadTicket = async () => {
    try {
      const res = await api.get(`/bookings/${reservation.reservationId}/ticket`);
      downloadBookingETicket(res.data.data);
      toast.success('PDF E-Ticket downloaded!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (paymentResult || (reservation.paymentStatus === 'Paid' && reservation.bookingStatus !== 'Cancelled')) {
    const txn = paymentResult?.transaction;
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="card-surface p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-navy-900">
            Booking Confirmed!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your payment was verified and reservation <strong>{reservation.reservationId}</strong> is confirmed.
          </p>

          <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-left space-y-2.5 text-sm border border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Reservation ID</span>
              <span className="font-mono font-bold text-navy-900">{reservation.reservationId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Route</span>
              <span className="font-semibold text-navy-900">
                {reservation.routeSnapshot?.source} → {reservation.routeSnapshot?.destination}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Journey Date</span>
              <span className="font-semibold text-navy-900">{formatDate(reservation.journeyDateStr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount Paid</span>
              <span className="font-bold text-teal-600">{formatCurrency(reservation.totalFare)}</span>
            </div>
            {txn && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction ID</span>
                  <span className="font-mono font-semibold text-slate-700">{txn.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining Card Balance</span>
                  <span className="font-semibold text-slate-700">
                    {formatCurrency(paymentResult.remainingBalance)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={handleDownloadTicket} className="flex-1">
              <FileDown className="h-4 w-4" />
              Download PDF E-Ticket
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/customer/bookings')} className="flex-1">
              My Bookings
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Simulated Payment Gateway</h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete credit card payment to confirm reservation <strong>{reservation.reservationId}</strong>.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <Lock className="h-3.5 w-3.5" />
          256-Bit Encrypted Simulation
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Card Form */}
        <div className="space-y-5 lg:col-span-7">
          {/* Visual Card Preview */}
          <div className="rounded-2xl bg-gradient-to-br from-navy-950 via-navy-800 to-teal-700 p-6 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-teal-300">
                XYZ Travel Pay
              </span>
              <CreditCard className="h-6 w-6 text-teal-200" />
            </div>
            <p className="mt-6 font-mono text-xl font-bold tracking-[0.2em]">
              {cardNumber || '•••• •••• •••• ••••'}
            </p>
            <div className="mt-6 flex items-end justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Card Holder</p>
                <p className="text-sm font-semibold">{cardHolderName || 'YOUR NAME'}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Valid Thru</p>
                <p className="font-mono text-sm font-semibold">{validTo || 'MM/YYYY'}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePay} className="card-surface p-6 space-y-4">
            <div>
              <label className="input-label">Card Number (16 Digits)</label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                placeholder="4111 1111 1111 1111"
                className="input-field font-mono"
                required
              />
            </div>

            <div>
              <label className="input-label">Card Holder Name</label>
              <input
                type="text"
                value={cardHolderName}
                onChange={(e) => setCardHolderName(e.target.value)}
                placeholder="Priya Sharma"
                className="input-field"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="input-label">Valid From</label>
                <input
                  type="text"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  placeholder="01/2024"
                  className="input-field font-mono"
                  required
                />
              </div>
              <div>
                <label className="input-label">Valid To</label>
                <input
                  type="text"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  placeholder="12/2030"
                  className="input-field font-mono"
                  required
                />
              </div>
              <div>
                <label className="input-label">CVV</label>
                <input
                  type="password"
                  maxLength={4}
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                  placeholder="123"
                  className="input-field font-mono"
                  required
                />
              </div>
            </div>

            <Button type="submit" size="lg" loading={processing} className="w-full mt-2">
              <ShieldCheck className="h-4 w-4" />
              Pay {formatCurrency(reservation.totalFare)} & Confirm Booking
            </Button>
          </form>
        </div>

        {/* Summary + Seeded Test Cards */}
        <div className="space-y-4 lg:col-span-5">
          <div className="card-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Order Summary</h3>
              <Badge variant={reservation.bookingStatus}>{reservation.bookingStatus}</Badge>
            </div>
            <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <div className="flex justify-between">
                <span>Reservation ID</span>
                <span className="font-mono font-bold text-navy-900">{reservation.reservationId}</span>
              </div>
              <div className="flex justify-between">
                <span>Route</span>
                <span className="font-semibold text-navy-900">
                  {reservation.routeSnapshot?.source} → {reservation.routeSnapshot?.destination}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Journey Date</span>
                <span className="font-semibold text-navy-900">{formatDate(reservation.journeyDateStr)}</span>
              </div>
              <div className="flex justify-between">
                <span>Vehicle</span>
                <span className="font-semibold text-navy-900">
                  {reservation.vehicleSnapshot?.name} ({reservation.vehicleSnapshot?.type})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Formula</span>
                <span>{reservation.distanceSnapshot} km × ₹{reservation.farePerKmSnapshot}/km</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-sm font-bold text-navy-900">Total Payable</span>
              <span className="font-display text-2xl font-extrabold text-teal-600">
                {formatCurrency(reservation.totalFare)}
              </span>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-teal-600" />
              <h3 className="text-sm font-bold text-navy-900">Registered Test Cards (Click to Fill)</h3>
            </div>
            <p className="mb-3 text-[11px] text-slate-500">
              Seeded in MongoDB (<code className="font-mono">CreditCard</code> collection) per ATA specs. Try low-balance or expired cards to test validation!
            </p>
            <div className="max-h-[310px] space-y-2 overflow-y-auto pr-1">
              {demoCards.map((c) => {
                const isExpired = c.cardHolderName.toLowerCase().includes('expired');
                const isLow = c.creditBalance < reservation.totalFare;
                return (
                  <button
                    key={c.creditCardNumber}
                    type="button"
                    onClick={() => selectTestCard(c)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-teal-400 hover:bg-teal-50/40 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy-900 truncate">{c.cardHolderName}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isExpired
                          ? 'bg-rose-100 text-rose-700'
                          : isLow
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {isExpired ? 'Expired' : formatCurrency(c.creditBalance)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-600">
                      {c.maskedCardNumber} • {c.cardType} • {c.validTo}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;

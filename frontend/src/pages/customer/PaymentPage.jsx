import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  FileDown,
  ArrowRight,
  AlertTriangle,
  CreditCard,
  IndianRupee,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PaymentPage = () => {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [prototypeMethod, setPrototypeMethod] = useState('UPI');

  useEffect(() => {
    Promise.all([api.get(`/bookings/${reservationId}`), api.get('/payments/config')])
      .then(([bRes, cRes]) => {
        setReservation(bRes.data.data);
        setPaymentConfig(cRes.data.data);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/customer/bookings');
      })
      .finally(() => setLoading(false));
  }, [reservationId, navigate]);

  if (loading || !reservation) {
    return <PageLoader label="Loading booking & Razorpay payment configuration..." />;
  }

  const handleRazorpayPay = async () => {
    setPaymentError('');
    setProcessing(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        toast.error('Failed to load Razorpay Checkout SDK. Please check your internet connection.');
        setProcessing(false);
        return;
      }

      const orderRes = await api.post('/payments/create-order', {
        reservationId: reservation.reservationId,
      });
      const orderData = orderRes.data.data;

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'XYZ Travels Ltd.',
        description: `Cab Booking ${reservation.reservationId} (${reservation.routeSnapshot?.source} → ${reservation.routeSnapshot?.destination})`,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: { color: '#0d9488' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              reservationId: reservation.reservationId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setPaymentResult(verifyRes.data.data);
            setReservation(verifyRes.data.data.reservation);
            toast.success(verifyRes.data.message);
          } catch (verifyErr) {
            const msg = getErrorMessage(verifyErr, 'Payment verification failed.');
            setPaymentError(msg);
            toast.error(msg);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await api.post('/payments/record-failure', {
                reservationId: reservation.reservationId,
                razorpay_order_id: orderData.orderId,
                reason: 'Checkout closed by customer before completing payment',
                status: 'CANCELLED',
              });
            } catch {
              // Non-blocking audit log
            }
            setProcessing(false);
            toast('Payment cancelled. Your reservation remains Pending Payment.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (failResp) => {
        const reason = failResp?.error?.description || 'Payment declined by Razorpay';
        try {
          await api.post('/payments/record-failure', {
            reservationId: reservation.reservationId,
            razorpay_order_id: orderData.orderId,
            reason,
            status: 'FAILED',
          });
        } catch {
          // Non-blocking
        }
        setPaymentError(reason);
        setProcessing(false);
        toast.error(reason);
      });

      rzp.open();
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to initiate Razorpay payment.');
      setPaymentError(msg);
      toast.error(msg);
      setProcessing(false);
    }
  };

  const handlePrototypePay = async () => {
    setPaymentError('');
    setProcessing(true);
    try {
      const res = await api.post('/payments/prototype-pay', {
        reservationId: reservation.reservationId,
        paymentMethod: prototypeMethod,
      });
      setPaymentResult(res.data.data);
      setReservation(res.data.data.reservation);
      toast.success(res.data.message);
    } catch (err) {
      const msg = getErrorMessage(err, 'Prototype payment failed.');
      setPaymentError(msg);
      toast.error(msg);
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

  if (
    paymentResult ||
    (reservation.paymentStatus === 'Paid' && reservation.bookingStatus !== 'Cancelled')
  ) {
    const txn = paymentResult?.transaction;
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="card-surface p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Booking Confirmed!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your payment was verified with Razorpay and reservation{' '}
            <strong>{reservation.reservationId}</strong> is confirmed.
          </p>

          <div className="mt-6 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left text-sm">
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
              <span className="font-semibold text-navy-900">
                {formatDate(reservation.journeyDateStr)}
              </span>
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
                {txn.razorpayPaymentId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Razorpay Payment ID</span>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {txn.razorpayPaymentId}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={handleDownloadTicket} className="flex-1">
              <FileDown className="h-4 w-4" />
              Download PDF E-Ticket
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/customer/bookings')}
              className="flex-1"
            >
              My Bookings
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Complete Booking Payment</h1>
          <p className="mt-1 text-sm text-slate-500">
            Secure Razorpay checkout for reservation <strong>{reservation.reservationId}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              paymentConfig?.mode === 'live'
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Razorpay {paymentConfig?.mode === 'live' ? 'Live Mode' : 'Test Mode'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Payment Action Panel */}
        <div className="space-y-5 lg:col-span-7">
          {!paymentConfig?.configured ? (
            <div className="card-surface p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-navy-900">
                      Prototype Checkout (Test Mode)
                    </h2>
                    <p className="text-xs text-slate-500">
                      No external Razorpay keys required — confirms booking directly in MongoDB
                    </p>
                  </div>
                </div>
              </div>

              {paymentError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {paymentError}
                </div>
              )}

              <div>
                <label className="input-label">Select Payment Method</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {['UPI', 'CARD', 'NETBANKING'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPrototypeMethod(method)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                        prototypeMethod === method
                          ? 'border-teal-600 bg-teal-50 text-teal-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {method === 'NETBANKING' ? 'NetBanking' : method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Server-Validated Prototype Confirmation
                </p>
                <p>
                  Verifies vehicle availability for <strong>{formatDate(reservation.journeyDateStr)}</strong>, records transaction in MongoDB, and unlocks your PDF E-Ticket.
                </p>
              </div>

              <Button
                size="lg"
                loading={processing}
                onClick={handlePrototypePay}
                className="w-full"
              >
                <IndianRupee className="h-4 w-4" />
                Pay {formatCurrency(reservation.totalFare)} (Prototype Mode)
              </Button>
            </div>
          ) : (
            <div className="card-surface p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-navy-900">Razorpay Secure Checkout</h2>
                    <p className="text-xs text-slate-500">
                      UPI, Cards, NetBanking & Wallets • Signature verified on server
                    </p>
                  </div>
                </div>
              </div>

              {paymentError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {paymentError}
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 space-y-1.5 border border-slate-200">
                <p className="font-semibold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Server-Verified Payment Guarantee
                </p>
                <p>
                  Your fare is locked at <strong>{formatCurrency(reservation.totalFare)}</strong>. Booking confirmation occurs only after backend HMAC-SHA256 signature verification and Razorpay status confirmation.
                </p>
              </div>

              <Button
                size="lg"
                loading={processing}
                onClick={handleRazorpayPay}
                className="w-full"
              >
                <IndianRupee className="h-4 w-4" />
                Pay {formatCurrency(reservation.totalFare)} with Razorpay
              </Button>
            </div>
          )}
        </div>

        {/* Reservation Summary */}
        <div className="lg:col-span-5">
          <div className="card-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Reservation Summary</h2>
              <Badge variant={reservation.bookingStatus}>{reservation.bookingStatus}</Badge>
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Route</span>
                <span className="font-semibold text-navy-900">
                  {reservation.routeSnapshot?.source} → {reservation.routeSnapshot?.destination}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Journey Date</span>
                <span className="font-semibold text-navy-900">
                  {formatDate(reservation.journeyDateStr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-semibold text-navy-900">
                  {reservation.vehicleSnapshot?.name} ({reservation.vehicleSnapshot?.type})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Distance × Rate</span>
                <span className="font-medium text-slate-700">
                  {reservation.distanceSnapshot} km × ₹{reservation.farePerKmSnapshot}/km
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Passengers</span>
                <span className="font-medium text-slate-700">{reservation.noOfPassengers}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="font-bold text-navy-900">Total Payable</span>
                <span className="font-display text-2xl font-extrabold text-teal-600">
                  {formatCurrency(reservation.totalFare)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;

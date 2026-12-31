import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate, formatDateTime } from './formatters';

export const downloadBookingETicket = (ticketPayload) => {
  const { reservation, payment, agency } = ticketPayload;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  const navy = [11, 31, 58];
  const teal = [13, 148, 136];
  const slate = [71, 85, 105];
  const lightBg = [241, 245, 249];

  // Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 108, 'F');

  doc.setFillColor(...teal);
  doc.rect(0, 108, pageWidth, 6, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(agency?.companyName || 'XYZ Travels Ltd.', 40, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text('AUTOMATION OF TRAVEL AGENCY (ATA)  •  OFFICIAL E-TICKET', 40, 68);
  doc.text(
    `Support: ${agency?.supportPhone || '+91 44 2815 4400'}  |  ${agency?.supportEmail || 'support@xyztravels.com'}`,
    40,
    84
  );

  // Reservation ID Badge on Right
  doc.setFillColor(20, 48, 86);
  doc.roundedRect(pageWidth - 195, 28, 155, 58, 6, 6, 'F');
  doc.setTextColor(94, 234, 212);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('RESERVATION ID', pageWidth - 117.5, 47, { align: 'center' });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(reservation.reservationId, pageWidth - 117.5, 71, { align: 'center' });

  // Route Summary Strip
  doc.setFillColor(...lightBg);
  doc.roundedRect(40, 134, pageWidth - 80, 74, 8, 8, 'F');

  doc.setTextColor(...slate);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('ORIGIN', 60, 156);
  doc.text('DESTINATION', 240, 156);
  doc.text('JOURNEY DATE', pageWidth - 190, 156);

  doc.setTextColor(...navy);
  doc.setFontSize(16);
  doc.text(reservation.routeSnapshot?.source || '—', 60, 178);
  doc.text('→', 202, 177);
  doc.text(reservation.routeSnapshot?.destination || '—', 240, 178);
  doc.text(formatDate(reservation.journeyDateStr), pageWidth - 190, 178);

  doc.setTextColor(...slate);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Boarding: ${reservation.boardingPoint}`, 60, 195);
  doc.text(`Drop: ${reservation.dropPoint}`, 240, 195);
  doc.text(`Status: ${reservation.bookingStatus}`, pageWidth - 190, 195);

  // Passenger & Booking Details Table
  autoTable(doc, {
    startY: 228,
    margin: { left: 40, right: 40 },
    head: [['Passenger & Booking Details', 'Information']],
    body: [
      ['Customer ID', reservation.userId],
      ['Passenger Name', reservation.customerSnapshot?.name || '—'],
      ['Contact Number', reservation.customerSnapshot?.mobileNo || '—'],
      ['Email Address', reservation.customerSnapshot?.emailId || '—'],
      ['No. of Passengers', `${reservation.noOfPassengers} Passenger(s)`],
      ['Booking Date', formatDateTime(reservation.bookingDate)],
      ['Trip Type', 'One-Way Daily Cab Reservation'],
    ],
    theme: 'grid',
    headStyles: { fillColor: navy, textColor: 255, fontSize: 10 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59], cellPadding: 6.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 190, fillColor: [248, 250, 252] } },
  });

  // Vehicle & Driver Table
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    margin: { left: 40, right: 40 },
    head: [['Vehicle & Chauffeur Details', 'Information']],
    body: [
      ['Vehicle', `${reservation.vehicleSnapshot?.name || '—'} (${reservation.vehicleId})`],
      ['Category & AC Type', `${reservation.vehicleSnapshot?.category || 'Cab'} • ${reservation.vehicleSnapshot?.type || '—'}`],
      ['Registration Number', reservation.vehicleSnapshot?.registrationNumber || '—'],
      ['Seating Capacity', `${reservation.vehicleSnapshot?.seatingCapacity || '—'} Seats`],
      [
        'Assigned Driver',
        reservation.driverId
          ? `${reservation.driverSnapshot?.name || 'Assigned'} (${reservation.driverId})`
          : 'Pending Admin Allotment',
      ],
      [
        'Driver Contact / License',
        reservation.driverId
          ? `${reservation.driverSnapshot?.mobileNo || '—'}  |  Lic: ${reservation.driverSnapshot?.licenseNumber || '—'}`
          : 'Will be notified before journey begins',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: teal, textColor: 255, fontSize: 10 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59], cellPadding: 6.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 190, fillColor: [248, 250, 252] } },
  });

  // Fare & Payment Summary
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    margin: { left: 40, right: 40 },
    head: [['Fare Breakdown & Payment Receipt', 'Amount / Detail']],
    body: [
      ['Route Distance', `${reservation.distanceSnapshot} km (Est. ${reservation.routeSnapshot?.travelDuration || '—'} hrs)`],
      ['Fare Per Kilometre', `INR ${Number(reservation.farePerKmSnapshot).toFixed(2)} / km`],
      ['Calculation Formula', `${reservation.distanceSnapshot} km × INR ${reservation.farePerKmSnapshot}/km`],
      [
        'Total Paid Fare',
        {
          content: `INR ${Number(reservation.totalFare).toLocaleString('en-IN')}.00`,
          styles: { fontStyle: 'bold', textColor: teal, fontSize: 11 },
        },
      ],
      ['Payment Status', reservation.paymentStatus],
      ['Transaction ID', payment?.transactionId || reservation.paymentTransactionId || '—'],
      [
        'Gateway Reference',
        payment?.razorpayPaymentId
          ? `Razorpay (${payment.razorpayPaymentId})`
          : payment?.gateway === 'PROTOTYPE'
            ? `Prototype Checkout (${payment.transactionId})`
            : payment?.razorpayOrderId || 'Online Payment',
      ],
      [
        'Payment Method',
        payment?.paymentMethod ? String(payment.paymentMethod).toUpperCase() : 'Online',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: navy, textColor: 255, fontSize: 10 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59], cellPadding: 6.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 190, fillColor: [248, 250, 252] } },
  });

  // Important Notes Footer
  const footerY = doc.lastAutoTable.finalY + 26;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(40, footerY, pageWidth - 80, 62, 6, 6, 'FD');

  doc.setTextColor(...navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('IMPORTANT TRAVEL GUIDELINES', 54, footerY + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...slate);
  doc.text('• Please carry a valid government photo ID matching the passenger name during the journey.', 54, footerY + 33);
  doc.text('• One-way daily cab booking only. Cancellations are permitted only before the journey date begins.', 54, footerY + 46);
  doc.text('• This is a computer-generated e-ticket issued by XYZ Travels Ltd. (ATA System) and requires no signature.', 54, footerY + 57);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated on ${new Date().toLocaleString('en-IN')}  •  ${agency?.companyName || 'XYZ Travels Ltd.'}`,
    pageWidth / 2,
    808,
    { align: 'center' }
  );

  doc.save(`ATA-ETicket-${reservation.reservationId}.pdf`);
};

export const downloadRevenueReportPdf = (reportData, filters) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 68, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('XYZ Travels Ltd. — Revenue & Booking Report', 36, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Range: ${filters.fromDate || 'All'} to ${filters.toDate || 'All'}  |  Status: ${filters.status || 'All'}  |  Type: ${filters.type || 'All'}`,
    36,
    54
  );

  const s = reportData.summary;
  autoTable(doc, {
    startY: 90,
    margin: { left: 36, right: 36 },
    head: [['Total Bookings', 'Confirmed/Completed', 'Cancelled', 'Gross Revenue', 'Refunds', 'Distance (km)', 'Avg Fare']],
    body: [
      [
        s.totalBookings,
        s.confirmedBookings,
        s.cancelledBookings,
        `INR ${s.grossRevenue.toLocaleString('en-IN')}`,
        `INR ${s.totalRefunds.toLocaleString('en-IN')}`,
        `${s.totalDistanceKm.toLocaleString('en-IN')} km`,
        `INR ${s.averageFare.toLocaleString('en-IN')}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [13, 148, 136], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 10, fontStyle: 'bold', halign: 'center' },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    margin: { left: 36, right: 36 },
    head: [['Res ID', 'Journey Date', 'Customer', 'Route', 'Vehicle', 'Type', 'Driver', 'Fare (INR)', 'Status']],
    body: reportData.bookings.map((b) => [
      b.reservationId,
      formatDate(b.journeyDateStr),
      b.customerSnapshot?.name || b.userId,
      `${b.routeSnapshot?.source || ''} → ${b.routeSnapshot?.destination || ''}`,
      b.vehicleSnapshot?.name || b.vehicleId,
      b.vehicleSnapshot?.type || '—',
      b.driverId ? `${b.driverSnapshot?.name || b.driverId}` : 'Unassigned',
      Number(b.totalFare).toLocaleString('en-IN'),
      b.bookingStatus,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [11, 31, 58], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
  });

  doc.save(`ATA-Revenue-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
};

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import SearchVehiclesPage from './pages/customer/SearchVehiclesPage';
import BookVehiclePage from './pages/customer/BookVehiclePage';
import PaymentPage from './pages/customer/PaymentPage';
import MyBookingsPage from './pages/customer/MyBookingsPage';
import BookingDetailPage from './pages/customer/BookingDetailPage';
import ProfilePage from './pages/customer/ProfilePage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageVehiclesPage from './pages/admin/ManageVehiclesPage';
import ManageDriversPage from './pages/admin/ManageDriversPage';
import ManageRoutesPage from './pages/admin/ManageRoutesPage';
import ManageReservationsPage from './pages/admin/ManageReservationsPage';
import CustomersPage from './pages/admin/CustomersPage';
import ReportsPage from './pages/admin/ReportsPage';

const App = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Customer Routes */}
      <Route
        path="/customer"
        element={
          <ProtectedRoute role="C">
            <DashboardLayout role="C" />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerDashboard />} />
        <Route path="search" element={<SearchVehiclesPage />} />
        <Route path="book/:vehicleId/:routeId" element={<BookVehiclePage />} />
        <Route path="payment/:reservationId" element={<PaymentPage />} />
        <Route path="bookings" element={<MyBookingsPage />} />
        <Route path="bookings/:reservationId" element={<BookingDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Administrator Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="A">
            <DashboardLayout role="A" />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="reservations" element={<ManageReservationsPage />} />
        <Route path="vehicles" element={<ManageVehiclesPage />} />
        <Route path="drivers" element={<ManageDriversPage />} />
        <Route path="routes" element={<ManageRoutesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="reports" element={<ReportsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;

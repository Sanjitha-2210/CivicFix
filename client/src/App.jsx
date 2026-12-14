import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleBasedRoute from './components/auth/RoleBasedRoute';
import { AuthProvider } from './context/AuthContext';
import AdminLayout from './layouts/AdminLayout';
import MainLayout from './layouts/MainLayout';
import AdminComplaintsPage from './pages/AdminComplaintsPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminDepartmentsPage from './pages/AdminDepartmentsPage';
import AdminLoginPage from './pages/AdminLoginPage';
import CitizenDashboard from './pages/CitizenDashboard';
import ComplaintDetailPage from './pages/ComplaintDetailPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MyComplaintsPage from './pages/MyComplaintsPage';
import NotFoundPage from './pages/NotFoundPage';
import RegisterPage from './pages/RegisterPage';
import SubmitComplaintPage from './pages/SubmitComplaintPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public & Citizen Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Citizen-only Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<RoleBasedRoute allowedRoles={['citizen']} />}>
                <Route
                  path="/citizen/dashboard"
                  element={<CitizenDashboard />}
                />
                <Route
                  path="/citizen/complaints"
                  element={<MyComplaintsPage />}
                />
                <Route
                  path="/citizen/complaints/new"
                  element={<SubmitComplaintPage />}
                />
                <Route
                  path="/citizen/complaints/:id"
                  element={<ComplaintDetailPage />}
                />
              </Route>
            </Route>

            {/* Fallback 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Dedicated Admin Login (isolated from Citizen navigation) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin-only Portal Routes with Sidebar Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route
                  path="/admin/departments"
                  element={<AdminDepartmentsPage />}
                />
                <Route
                  path="/admin/complaints"
                  element={<AdminComplaintsPage />}
                />
                <Route
                  path="/admin/complaints/:id"
                  element={<ComplaintDetailPage />}
                />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

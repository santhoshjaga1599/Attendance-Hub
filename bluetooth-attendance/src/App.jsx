import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';

// Pages
import Login from './pages/Login';
import StudentDashboard from './pages/student/StudentDashboard';
import AttendanceHistory from './pages/student/AttendanceHistory';
import QRAttendanceDashboard from './pages/student/QRAttendanceDashboard';
import StudentQRAttendanceNew from './pages/student/StudentQRAttendanceNew';
import QRScanEntry from './pages/student/QRScanEntry';
import QRRegister from './pages/student/QRRegister';
import StudentRegistration from './pages/student/StudentRegistration';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import LiveAttendance from './pages/teacher/LiveAttendance';
import Reports from './pages/teacher/Reports';
import CreateClass from './pages/teacher/CreateClass';
import StudentList from './pages/teacher/StudentList';
import QRAttendanceTeacher from './pages/teacher/QRAttendanceTeacher';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageStudents from './pages/admin/ManageStudents';
import ManageTeachers from './pages/admin/ManageTeachers';
import ManageClasses from './pages/admin/ManageClasses';
import SecurityMonitoring from './pages/admin/SecurityMonitoring';
import GenerateStudentPIN from './pages/admin/GenerateStudentPIN';
import StudentDeviceReset from './pages/admin/StudentDeviceReset';

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && currentUser.role !== requiredRole) {
    return <Navigate to={`/${currentUser.role.toLowerCase()}`} replace />;
  }

  return children;
};

// Layout Component for Dashboard Pages
const DashboardLayout = ({ children }) => {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        {children}
      </div>
    </div>
  );
};

export default function App() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return (
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <Routes>
        {/* PUBLIC Routes - No Login Required */}
        <Route path="/student/qr-scan" element={<QRScanEntry />} />
        <Route path="/student/qr-register" element={<QRRegister />} />

        {/* Student Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute requiredRole="student">
              <DashboardLayout>
                <StudentDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/history"
          element={
            <ProtectedRoute requiredRole="student">
              <DashboardLayout>
                <AttendanceHistory />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/qr-attendance"
          element={
            <ProtectedRoute requiredRole="student">
              <DashboardLayout>
                <QRAttendanceDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/qr-complete"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentQRAttendanceNew />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/register"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentRegistration onRegistrationComplete={() => window.location.href = '/student'} />
            </ProtectedRoute>
          }
        />

        {/* Teacher Routes */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <TeacherDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/live"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <LiveAttendance />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/reports"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <Reports />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/create-class"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <CreateClass />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/student-list"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <StudentList />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/qr-attendance"
          element={
            <ProtectedRoute requiredRole="teacher">
              <DashboardLayout>
                <QRAttendanceTeacher />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <AdminDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <ManageStudents />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/teachers"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <ManageTeachers />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/classes"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <ManageClasses />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/security"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <SecurityMonitoring />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/generate-student-pin"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <GenerateStudentPIN />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/device-reset"
          element={
            <ProtectedRoute requiredRole="admin">
              <DashboardLayout>
                <StudentDeviceReset />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Catch all */}
        <Route
          path="/login"
          element={<Login />}
        />
        <Route
          path="/"
          element={
            currentUser ? (
              <Navigate to={`/${currentUser.role.toLowerCase()}`} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

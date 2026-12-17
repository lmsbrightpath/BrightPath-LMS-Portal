import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import LoadingScreen from "./components/LoadingScreen";

function lazyComponent(loader, exportName, moduleLabel) {
  return lazy(async () => {
    const module = await loader();
    const Component = exportName ? module[exportName] : (module.default || module.AuthPage);
    if (typeof Component !== "function") {
      throw new Error(`${moduleLabel} did not export a valid React component${exportName ? ` (${exportName})` : ""}.`);
    }
    return { default: Component };
  });
}

const AuthPage = lazyComponent(() => import("./pages/auth/AuthPage"), null, "AuthPage");
const StudentDashboard = lazyComponent(() => import("./pages/student/StudentPages"), "DashboardPage", "DashboardPage");
const BooksPage = lazyComponent(() => import("./pages/student/StudentPages"), "BooksPage", "BooksPage");
const LecturesPage = lazyComponent(() => import("./pages/student/StudentPages"), "LecturesPage", "LecturesPage");
const QuizzesPage = lazyComponent(() => import("./pages/student/StudentPages"), "QuizzesPage", "QuizzesPage");
const ProfilePage = lazyComponent(() => import("./pages/student/StudentPages"), "ProfilePage", "ProfilePage");
const SharedStudentProfilePage = lazyComponent(() => import("./pages/student/StudentPages"), "SharedStudentProfilePage", "SharedStudentProfilePage");
const StudentSettingsPage = lazyComponent(() => import("./pages/student/StudentPages"), "StudentSettingsPage", "StudentSettingsPage");
const StudentResultsPage = lazyComponent(() => import("./pages/student/AccountSections"), "StudentResultsPage", "StudentResultsPage");
const StudentPaymentsPage = lazyComponent(() => import("./pages/student/AccountSections"), "StudentPaymentsPage", "StudentPaymentsPage");
const AdminDashboard = lazyComponent(() => import("./pages/admin/AdminPages"), "AdminDashboard", "AdminDashboard");
const AdminManage = lazyComponent(() => import("./pages/admin/AdminPages"), "AdminManage", "AdminManage");
const StudentDirectory = lazyComponent(() => import("./pages/admin/AdminPages"), "StudentDirectory", "StudentDirectory");
const AdminResultsPage = lazyComponent(() => import("./pages/admin/ManagementSections"), "AdminResultsPage", "AdminResultsPage");
const AdminPaymentsPage = lazyComponent(() => import("./pages/admin/ManagementSections"), "AdminPaymentsPage", "AdminPaymentsPage");

function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/student/dashboard"} replace />;
  }
  return children;
}

function RoleLanding() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return <Navigate to={user ? (user.role === "admin" ? "/admin" : "/student/dashboard") : "/login"} replace />;
}

function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/" element={<RoleLanding />} />
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/student/dashboard" element={<ProtectedRoute allowedRole="student"><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/books" element={<ProtectedRoute allowedRole="student"><BooksPage /></ProtectedRoute>} />
          <Route path="/student/lectures" element={<ProtectedRoute allowedRole="student"><LecturesPage /></ProtectedRoute>} />
          <Route path="/student/quizzes" element={<ProtectedRoute allowedRole="student"><QuizzesPage /></ProtectedRoute>} />
          <Route path="/student/results" element={<ProtectedRoute allowedRole="student"><StudentResultsPage /></ProtectedRoute>} />
          <Route path="/student/payments" element={<ProtectedRoute allowedRole="student"><StudentPaymentsPage /></ProtectedRoute>} />
          <Route path="/student/profile" element={<ProtectedRoute allowedRole="student"><ProfilePage /></ProtectedRoute>} />
          <Route path="/student/settings" element={<ProtectedRoute allowedRole="student"><StudentSettingsPage /></ProtectedRoute>} />
          <Route path="/student/profile-card/:uid" element={<SharedStudentProfilePage />} />
          <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/books" element={<ProtectedRoute allowedRole="admin"><AdminManage type="books" /></ProtectedRoute>} />
          <Route path="/admin/lectures" element={<ProtectedRoute allowedRole="admin"><AdminManage type="lectures" /></ProtectedRoute>} />
          <Route path="/admin/quizzes" element={<ProtectedRoute allowedRole="admin"><AdminManage type="quizzes" /></ProtectedRoute>} />
          <Route path="/admin/results" element={<ProtectedRoute allowedRole="admin"><AdminResultsPage /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute allowedRole="admin"><AdminPaymentsPage /></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute allowedRole="admin"><StudentDirectory /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<RoleLanding />} />
      </Routes>
    </Suspense>
  );
}

export default App;

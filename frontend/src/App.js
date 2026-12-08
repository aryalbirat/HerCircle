import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";

import CommunityFeed from "./pages/CommunityFeed";
import PostDetail from "./pages/PostDetail";
import HealthLibrary from "./pages/HealthLibrary";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import ExpertDashboard from "./pages/ExpertDashboard";
import AdminConsole from "./pages/AdminConsole";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<CommunityFeed />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/resources" element={<HealthLibrary />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/expert"
            element={
              <RoleRoute allowedRoles={["expert"]}>
                <ExpertDashboard />
              </RoleRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <AdminConsole />
              </RoleRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <ToastContainer
          position="bottom-right"
          autoClose={3200}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          theme="light"
          toastClassName="rounded-xl border border-[#EFE7EB] shadow-md text-sm"
        />
      </Router>
    </AuthProvider>
  );
}

export default App;

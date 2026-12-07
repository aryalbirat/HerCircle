import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Home from "./pages/Home";
import AboutUs from "./pages/AboutUs";
import Individual from "./pages/Individual";
import Couples from "./pages/Couples";
import Stress from "./pages/Stress";
import Depression from "./pages/Depression";
import Resources from "./pages/Resources";
import Profile from "./pages/Profile";
import AddResource from "./pages/Resource";

import ProtectedRoute from "./components/ProtectedRoute";

import AdminDashboard from "./pages/admin/AdminDashboard";
//import Students from "./pages/admin/Students";
import AddStudent from "./pages/admin/AddStudent";
import ViewStudents from "./pages/admin/ViewStudents";
import EditStudent from "./pages/admin/EditStudent";
import AddCounselor from "./pages/admin/AddCounselor";
import ViewCounselors from './pages/admin/ViewCounselors';
import EditCounselor from './pages/admin/EditCounselor';
import AdminProfile from "./pages/admin/AdminProfile";
import Resource from "./pages/admin/Resources.js";



function App() {
  return (
    <Router>
      <Routes>

        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/AboutUs" element={<AboutUs />} />
        <Route path="/individual-therapy" element={<Individual />} />
        <Route path="/couples-counseling" element={<Couples />} />
        <Route path="/stress-management" element={<Stress />} />
        <Route path="/depression-therapy" element={<Depression />} />
        <Route path="/resources" element={<Resources />} />

        <Route path="/admin" element={<AdminDashboard />} />

        <Route path="/admin/students/add" element={<AddStudent />} />
        <Route path="/admin/students" element={<ViewStudents />} />
        <Route path="/admin/students/edit/:id" element={<EditStudent />} />

        <Route path="/admin/counselors/add" element={<AddCounselor />} />
        <Route path="/admin/counselors" element={<ViewCounselors />} />
        <Route path="/admin/counselors/edit/:id" element={<EditCounselor />} />

        <Route path="/admin/profile" element={<AdminProfile />} />
        <Route path="/admin/resources" element={<Resource />} />


        {/* Protected */}
        <Route
          path="/Resource"
          element={
            <ProtectedRoute>
              <AddResource />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        
      </Routes>
      <ToastContainer
          position="bottom-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          theme="dark"
          toastClassName="rounded-xl"
        />
        
    </Router>

    
  );
}

export default App;
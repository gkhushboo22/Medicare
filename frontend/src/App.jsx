import { Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Doctors from "./pages/Doctors";
import DoctorDetail from "./pages/DoctorDetail";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import Appointments from "./pages/Appointments";
import Contact from "./pages/Contact";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";
import DoctorLogin from "./pages/DoctorLogin";
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorAppointments from "./pages/DoctorAppointments";
import DoctorEditProfile from "./pages/DoctorEditProfile";
import AdminDashboard from "./pages/AdminDashboard";
import DoctorProtectedRoute from "./components/DoctorProtectedRoute";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

function NotFound() {
  return (
    <>
      <Navbar />
      <main className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center font-serif">
        <h1 className="text-4xl font-bold text-emerald-800 mb-3">404</h1>
        <p className="text-gray-600 mb-6">The page you are looking for does not exist.</p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
        >
          Back to Home
        </Link>
      </main>
      <Footer />
    </>
  );
}

const App = () => {
  return (
    <div>
      <Routes>
        {/* Public & Patient Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/doctors/:id" element={<DoctorDetail />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ServiceDetail />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/cancel" element={<PaymentCancel />} />

        {/* Doctor Portal Routes */}
        <Route path="/doctor-admin/login" element={<DoctorLogin />} />
        <Route
          path="/doctor-admin/dashboard"
          element={
            <DoctorProtectedRoute>
              <DoctorDashboard />
            </DoctorProtectedRoute>
          }
        />
        <Route
          path="/doctor-admin/appointments"
          element={
            <DoctorProtectedRoute>
              <DoctorAppointments />
            </DoctorProtectedRoute>
          }
        />
        <Route
          path="/doctor-admin/profile"
          element={
            <DoctorProtectedRoute>
              <DoctorEditProfile />
            </DoctorProtectedRoute>
          }
        />

        {/* Admin Portal Route (verified by MAJOR_ADMIN_ID on backend) */}
        <Route path="/admin" element={<AdminDashboard />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

export default App;

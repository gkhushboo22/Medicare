import { Navigate } from "react-router-dom";
import { getDoctorToken } from "../utils/doctorAuth";

export default function DoctorProtectedRoute({ children }) {
  const token = getDoctorToken();
  if (!token) {
    return <Navigate to="/doctor-admin/login" replace />;
  }
  return children;
}

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarCheck,
  UserCog,
  LogOut,
  Menu,
  X,
  Home,
} from "lucide-react";
import { navbarStylesDr } from "../assets/dummyStyles";
import { clearDoctorSession } from "../utils/doctorAuth";
import logo from "../assets/logo.png";

const links = [
  { to: "/doctor-admin/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/doctor-admin/appointments", label: "Appointments", Icon: CalendarCheck },
  { to: "/doctor-admin/profile", label: "Edit Profile", Icon: UserCog },
  { to: "/", label: "Public Site", Icon: Home },
];

export default function DoctorNavbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearDoctorSession();
    setIsOpen(false);
    navigate("/doctor-admin/login");
  };

  return (
    <>
      <nav className={navbarStylesDr.navContainer}>
        <div className={navbarStylesDr.leftBrand}>
          <Link to="/doctor-admin/dashboard" className={navbarStylesDr.logoContainer}>
            <img src={logo} alt="MediCare" className={navbarStylesDr.logoImage} />
          </Link>
          <div className={navbarStylesDr.brandTextContainer}>
            <div className="text-lg sm:text-xl font-bold text-emerald-800 leading-tight">
              MediCare
            </div>
            <div className={navbarStylesDr.brandSubtitle}>Doctor Portal</div>
          </div>
        </div>

        <div className={navbarStylesDr.desktopMenu}>
          <div className={navbarStylesDr.desktopMenuItems}>
            {links.map(({ to, label, Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`${navbarStylesDr.baseLink} ${
                    active ? navbarStylesDr.activeLink : navbarStylesDr.inactiveLink
                  }`}
                >
                  <span className={navbarStylesDr.linkContent}>
                    <Icon size={16} className={navbarStylesDr.linkIcon} />
                    <span className={navbarStylesDr.linkText}>{label}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className={navbarStylesDr.rightActions}>
          <button
            type="button"
            onClick={handleLogout}
            className={`${navbarStylesDr.logoutButtonDesktop} cursor-pointer`}
          >
            <LogOut size={16} />
            Logout
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-label="Toggle menu"
            className={navbarStylesDr.hamburgerButtonMd}
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-label="Toggle menu"
            className={navbarStylesDr.hamburgerButtonLg}
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile / tablet menu */}
      <div className={navbarStylesDr.mobileMenuContainer(isOpen)}>
        <div className={navbarStylesDr.mobileMenuContent}>
          {links.map(({ to, label, Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setIsOpen(false)}
                className={`${navbarStylesDr.mobileBaseLink} ${
                  active ? navbarStylesDr.mobileActiveLink : navbarStylesDr.mobileInactiveLink
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className={`${navbarStylesDr.mobileLogoutButton} cursor-pointer`}
          >
            <span className={navbarStylesDr.mobileLogoutContent}>
              <LogOut size={16} />
              Logout
            </span>
          </button>
        </div>
      </div>

      <div className={navbarStylesDr.spacer} />
    </>
  );
}

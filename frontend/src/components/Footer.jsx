import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Stethoscope,
  Activity,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  Send,
  Heart,
} from "lucide-react";

const SocialIcons = {
  Facebook: (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.2-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z" />
    </svg>
  ),
  Twitter: (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.2 2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7-6.1 7H1.4l7.9-9.1L1 2h7l4.8 6.4L18.2 2zm-1.2 18h1.9L7.1 3.9H5.1L17 20z" />
    </svg>
  ),
  Instagram: (props) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  LinkedIn: (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M6.9 8.5H3.6V20h3.3V8.5zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.4c0-3.1-1.7-5.1-4.4-5.1-1.4 0-2.4.8-2.8 1.5V8.5H10V20h3.3v-6.1c0-1.6.7-2.6 2-2.6 1.2 0 1.8.9 1.8 2.6V20h3.3v-6.6z" />
    </svg>
  ),
  YouTube: (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.7 4.7 12 4.7 12 4.7s-6.7 0-8.5.5a2.8 2.8 0 0 0-2 2C1 9 1 12 1 12s0 3 .5 4.8a2.8 2.8 0 0 0 2 2c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a2.8 2.8 0 0 0 2-2C23 15 23 12 23 12s0-3-.5-4.8zM9.8 15.1V8.9l5.7 3.1-5.7 3.1z" />
    </svg>
  ),
};
import { footerStyles } from "../assets/dummyStyles";
import logo from "../assets/logo.png";

const quickLinks = [
  { label: "Home", to: "/" },
  { label: "Find Doctors", to: "/doctors" },
  { label: "Services", to: "/services" },
  { label: "My Appointments", to: "/appointments" },
  { label: "Contact Us", to: "/contact" },
];

const serviceLinks = [
  "General Consultation",
  "Cardiology Checkup",
  "Diagnostic Lab Tests",
  "Pediatric Care",
  "Dental Screening",
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subMessage, setSubMessage] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setSubMessage("Please enter a valid email address.");
      return;
    }
    setSubMessage("Thanks for subscribing to MediCare health updates!");
    setEmail("");
  };

  return (
    <footer className={footerStyles.footerContainer}>
      <style>{footerStyles.animationStyles}</style>

      <div className={footerStyles.floatingIcon1}>
        <Stethoscope className={footerStyles.stethoscopeIcon} />
      </div>
      <div className={footerStyles.floatingIcon2}>
        <Activity className={footerStyles.activityIcon} />
      </div>

      <div className={footerStyles.mainContent}>
        <div className={footerStyles.gridContainer}>
          {/* Company info */}
          <div className={footerStyles.companySection}>
            <div className={footerStyles.logoContainer}>
              <div className={footerStyles.logoWrapper}>
                <div className={footerStyles.logoImageContainer}>
                  <img src={logo} alt="MediCare" className={footerStyles.logoImage} />
                </div>
              </div>
              <div>
                <h2 className={footerStyles.companyName}>MediCare</h2>
                <p className={footerStyles.companyTagline}>Healthcare Solutions</p>
              </div>
            </div>
            <p className={footerStyles.companyDescription}>
              Modern, compassionate healthcare appointment booking connecting patients with verified specialists and diagnostic services.
            </p>
            <div className={footerStyles.contactContainer}>
              <a href="tel:+911800123456" className={footerStyles.contactItem}>
                <span className={footerStyles.contactIconWrapper}>
                  <Phone className={footerStyles.contactIcon} />
                </span>
                <span className={footerStyles.contactText}>+91 1800 123 456</span>
              </a>
              <a href="mailto:care@medicare.in" className={footerStyles.contactItem}>
                <span className={footerStyles.contactIconWrapper}>
                  <Mail className={footerStyles.contactIcon} />
                </span>
                <span className={footerStyles.contactText}>care@medicare.in</span>
              </a>
              <div className={footerStyles.contactItem}>
                <span className={footerStyles.contactIconWrapper}>
                  <MapPin className={footerStyles.contactIcon} />
                </span>
                <span className={footerStyles.contactText}>Bengaluru, India</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className={footerStyles.linksSection}>
            <h3 className={footerStyles.sectionTitle}>Quick Links</h3>
            <ul className={footerStyles.linksList}>
              {quickLinks.map((link) => (
                <li key={link.to} className={footerStyles.linkItem}>
                  <Link to={link.to} className={footerStyles.quickLink}>
                    <span className={footerStyles.quickLinkIconWrapper}>
                      <ArrowRight className={footerStyles.quickLinkIcon} />
                    </span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div className={footerStyles.linksSection}>
            <h3 className={footerStyles.sectionTitle}>Our Services</h3>
            <ul className={footerStyles.linksList}>
              {serviceLinks.map((item) => (
                <li key={item} className={footerStyles.linkItem}>
                  <Link to="/services" className={footerStyles.serviceLink}>
                    <span className={footerStyles.serviceIcon} />
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter & Social */}
          <div className={footerStyles.newsletterSection}>
            <h3 className={footerStyles.newsletterTitle}>Stay Informed</h3>
            <p className={footerStyles.newsletterDescription}>
              Receive seasonal health tips, wellness reminders, and service updates.
            </p>
            <form onSubmit={handleSubscribe} className={footerStyles.newsletterForm}>
              <div className={footerStyles.mobileNewsletterContainer}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={footerStyles.emailInput}
                />
                <button type="submit" className={footerStyles.mobileSubscribeButton}>
                  <Send className={footerStyles.mobileButtonIcon} />
                  Subscribe
                </button>
              </div>
              <div className={footerStyles.desktopNewsletterContainer}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={footerStyles.desktopEmailInput}
                />
                <button type="submit" className={footerStyles.desktopSubscribeButton}>
                  <Send className={footerStyles.desktopButtonIcon} />
                  <span className={footerStyles.desktopButtonText}>Join</span>
                </button>
              </div>
              {subMessage && (
                <p className="mt-2 text-xs text-emerald-700 font-medium">{subMessage}</p>
              )}
            </form>

            <div className={footerStyles.socialContainer}>
              {[
                { Icon: SocialIcons.Facebook, color: footerStyles.facebookColor, label: "Facebook" },
                { Icon: SocialIcons.Twitter, color: footerStyles.twitterColor, label: "Twitter" },
                { Icon: SocialIcons.Instagram, color: footerStyles.instagramColor, label: "Instagram" },
                { Icon: SocialIcons.LinkedIn, color: footerStyles.linkedinColor, label: "LinkedIn" },
                { Icon: SocialIcons.YouTube, color: footerStyles.youtubeColor, label: "YouTube" },
              ].map(({ Icon, color, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  onClick={(e) => e.preventDefault()}
                  className={footerStyles.socialLink}
                >
                  <span className={footerStyles.socialIconBackground} />
                  <Icon className={`${footerStyles.socialIcon} ${color}`} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className={footerStyles.bottomSection}>
          <p className={footerStyles.copyright}>
            &copy; {new Date().getFullYear()} MediCare. All rights reserved.
          </p>
          <p className={footerStyles.designerText}>
            Crafted with <Heart className="w-4 h-4 text-rose-500 fill-rose-500" /> for better healthcare.
          </p>
        </div>
      </div>
    </footer>
  );
}

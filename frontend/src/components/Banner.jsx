import { Link } from "react-router-dom";
import {
  Stethoscope,
  Star,
  Calendar,
  Phone,
  ShieldCheck,
  Clock,
  Award,
  HeartPulse,
} from "lucide-react";
import { bannerStyles } from "../assets/dummyStyles";
import BannerImg from "../assets/BannerImg.png";

export default function Banner() {
  return (
    <section className={bannerStyles.bannerContainer}>
      <div className={bannerStyles.mainContainer}>
        <div className={bannerStyles.borderOutline}>
          <div className={bannerStyles.outerAnimatedBand} />
          <div className={bannerStyles.innerWhiteBorder} />
        </div>

        <div className={bannerStyles.contentContainer}>
          <div className={bannerStyles.flexContainer}>
            {/* Left content */}
            <div className={bannerStyles.leftContent}>
              <div className={bannerStyles.headerBadgeContainer}>
                <div className={bannerStyles.stethoscopeContainer}>
                  <div className={bannerStyles.stethoscopeInner}>
                    <Stethoscope className={bannerStyles.stethoscopeIcon} />
                  </div>
                </div>
                <div className={bannerStyles.titleContainer}>
                  <h1 className={bannerStyles.title}>
                    Medi<span className={bannerStyles.titleGradient}>Care</span>
                  </h1>
                  <div className={bannerStyles.starsContainer}>
                    <div className={bannerStyles.starsInner}>
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={bannerStyles.starIcon} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <p className={bannerStyles.tagline}>
                Trusted healthcare at your fingertips —{" "}
                <span className={bannerStyles.taglineHighlight}>
                  book top specialists in minutes.
                </span>
              </p>

              <div className={bannerStyles.featuresGrid}>
                <div className={`${bannerStyles.featureItem} ${bannerStyles.featureBorderGreen}`}>
                  <ShieldCheck className={bannerStyles.featureIcon} />
                  <span className={bannerStyles.featureText}>Certified Specialists</span>
                </div>
                <div className={`${bannerStyles.featureItem} ${bannerStyles.featureBorderBlue}`}>
                  <Clock className={bannerStyles.featureIcon} />
                  <span className={bannerStyles.featureText}>24/7 Slot Booking</span>
                </div>
                <div className={`${bannerStyles.featureItem} ${bannerStyles.featureBorderEmerald}`}>
                  <Award className={bannerStyles.featureIcon} />
                  <span className={bannerStyles.featureText}>Verified Reviews</span>
                </div>
                <div className={`${bannerStyles.featureItem} ${bannerStyles.featureBorderPurple}`}>
                  <HeartPulse className={bannerStyles.featureIcon} />
                  <span className={bannerStyles.featureText}>Modern Diagnostics</span>
                </div>
              </div>

              <div className={bannerStyles.ctaButtonsContainer}>
                <Link to="/doctors" className={bannerStyles.bookButton}>
                  <span className={bannerStyles.bookButtonOverlay} />
                  <span className={bannerStyles.bookButtonContent}>
                    <Calendar className={bannerStyles.bookButtonIcon} />
                    Book Appointment
                  </span>
                </Link>
                <a href="tel:+911800123456" className={bannerStyles.emergencyButton}>
                  <span className={bannerStyles.emergencyButtonContent}>
                    <Phone className={bannerStyles.emergencyButtonIcon} />
                    Emergency Call
                  </span>
                </a>
              </div>
            </div>

            {/* Right image */}
            <div className={bannerStyles.rightImageSection}>
              <div className={bannerStyles.imageContainer}>
                <div className={bannerStyles.imageFrame}>
                  <img
                    src={BannerImg}
                    alt="MediCare healthcare professionals"
                    className={bannerStyles.image}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

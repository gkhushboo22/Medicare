import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, XCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { servicePageStyles, serviceCardStyles } from "../assets/dummyStyles";
import { apiRequest, formatINR } from "../utils/api";
import fallbackServiceImg from "../assets/S1.png";

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchServices = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/services");
      setServices(res?.data || []);
    } catch (err) {
      setError(err.message || "Unable to load services.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  return (
    <>
      <Navbar />
      <main className={servicePageStyles.pageContainer}>
        <div className={servicePageStyles.maxWidthContainer}>
          <header className={servicePageStyles.header}>
            <h1 className={servicePageStyles.title}>Medical &amp; Diagnostic Services</h1>
            <p className={servicePageStyles.subtitle}>
              Transparent pricing, certified labs, and easy online slot booking.
            </p>
          </header>

          {error && (
            <div className={servicePageStyles.errorContainer}>
              <p className={servicePageStyles.errorText}>{error}</p>
              <button onClick={fetchServices} className={servicePageStyles.retryButton}>
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className={servicePageStyles.skeletonGrid}>
              {[...Array(4)].map((_, idx) => (
                <div key={idx} className={servicePageStyles.skeletonCard}>
                  <div className={servicePageStyles.skeletonImage} />
                  <div className={servicePageStyles.skeletonText1} />
                  <div className={servicePageStyles.skeletonText2} />
                  <div className={servicePageStyles.skeletonButton} />
                </div>
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className={servicePageStyles.emptyState}>
              No services are available right now. Please check back soon.
            </div>
          ) : (
            <div className={servicePageStyles.servicesGrid}>
              {services.map((svc) => (
                <div key={svc._id} className={serviceCardStyles.card}>
                  <div className={serviceCardStyles.imageContainer}>
                    <picture className={serviceCardStyles.picture}>
                      <img
                        src={svc.imageUrl || fallbackServiceImg}
                        alt={svc.name}
                        onError={(e) => {
                          e.currentTarget.src = fallbackServiceImg;
                        }}
                        className={serviceCardStyles.responsiveImage}
                      />
                    </picture>
                  </div>

                  <div className={serviceCardStyles.content}>
                    <h2 className={serviceCardStyles.serviceName}>{svc.name}</h2>
                    {svc.shortDescription && (
                      <p className="mt-1 text-xs text-emerald-700/80 line-clamp-2">
                        {svc.shortDescription}
                      </p>
                    )}
                    <p className="mt-2 font-bold text-emerald-700">{formatINR(svc.price)}</p>

                    <div className={serviceCardStyles.buttonContainer}>
                      {svc.available !== false ? (
                        <Link
                          to={`/services/${svc._id}`}
                          className={serviceCardStyles.buttonAvailable}
                        >
                          <Calendar className="w-4 h-4" />
                          Book Now
                        </Link>
                      ) : (
                        <button disabled className={serviceCardStyles.buttonUnavailable}>
                          <XCircle className="w-4 h-4" />
                          Unavailable
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

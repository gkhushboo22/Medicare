import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Calendar, XCircle } from "lucide-react";
import { homeDoctorsStyles } from "../assets/dummyStyles";
import { apiRequest } from "../utils/api";
import fallbackDoctorImg from "../assets/HD1.png";

export default function HomeDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDoctors = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/doctors?limit=8");
      setDoctors(res?.doctors || res?.data || []);
    } catch (err) {
      setError(err.message || "Unable to load doctors right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  return (
    <section className={homeDoctorsStyles.section}>
      <style>{homeDoctorsStyles.customCSS}</style>
      <div className={homeDoctorsStyles.container}>
        <div className={homeDoctorsStyles.header}>
          <h2 className={homeDoctorsStyles.title}>
            Meet Our <span className={homeDoctorsStyles.titleSpan}>Featured Doctors</span>
          </h2>
          <p className={homeDoctorsStyles.subtitle}>
            Experienced specialists dedicated to compassionate, evidence-based care for you and your family.
          </p>
        </div>

        {error && (
          <div className={homeDoctorsStyles.errorContainer}>
            <p className={homeDoctorsStyles.errorText}>{error}</p>
            <button onClick={fetchDoctors} className={homeDoctorsStyles.retryButton}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className={homeDoctorsStyles.skeletonGrid}>
            {[...Array(4)].map((_, idx) => (
              <div key={idx} className={homeDoctorsStyles.skeletonCard}>
                <div className={homeDoctorsStyles.skeletonImage} />
                <div className={homeDoctorsStyles.skeletonText1} />
                <div className={homeDoctorsStyles.skeletonText2} />
                <div className={homeDoctorsStyles.skeletonButton} />
              </div>
            ))}
          </div>
        ) : doctors.length === 0 ? (
          !error && (
            <p className="text-center text-emerald-700 py-8">
              No doctors are listed yet. Please check back soon.
            </p>
          )
        ) : (
          <div className={homeDoctorsStyles.doctorsGrid}>
            {doctors.map((doc) => {
              const id = doc._id || doc.id;
              const isAvailable = doc.availability === "Available" || doc.availability === true;
              return (
                <article key={id} className={homeDoctorsStyles.article}>
                  <div
                    className={
                      isAvailable
                        ? homeDoctorsStyles.imageContainerAvailable
                        : homeDoctorsStyles.imageContainerUnavailable
                    }
                  >
                    <img
                      src={doc.imageUrl || fallbackDoctorImg}
                      alt={doc.name}
                      onError={(e) => {
                        e.currentTarget.src = fallbackDoctorImg;
                      }}
                      className={homeDoctorsStyles.image}
                    />
                    {!isAvailable && (
                      <span className={homeDoctorsStyles.unavailableBadge}>Unavailable</span>
                    )}
                  </div>

                  <div className={homeDoctorsStyles.cardBody}>
                    <h3 className={homeDoctorsStyles.doctorName}>{doc.name}</h3>
                    <p className={homeDoctorsStyles.specialization}>
                      {doc.specialization || "General Physician"}
                    </p>

                    <div className={homeDoctorsStyles.experienceContainer}>
                      <span className={homeDoctorsStyles.experienceBadge}>
                        <Award className="w-4 h-4 text-emerald-700" />
                        {doc.experience || "Experienced"}
                      </span>
                    </div>

                    <div className={homeDoctorsStyles.buttonContainer}>
                      {isAvailable ? (
                        <Link to={`/doctors/${id}`} className={homeDoctorsStyles.buttonAvailable}>
                          <Calendar className="w-4 h-4" />
                          Book Now
                        </Link>
                      ) : (
                        <button disabled className={homeDoctorsStyles.buttonUnavailable}>
                          <XCircle className="w-4 h-4" />
                          Unavailable
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

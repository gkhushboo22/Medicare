import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X, Award, Calendar, XCircle, ChevronDown } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { doctorsPageStyles } from "../assets/dummyStyles";
import { apiRequest } from "../utils/api";
import fallbackDoctorImg from "../assets/HD1.png";

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [visibleCount, setVisibleCount] = useState(8);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const fetchDoctors = async (searchTerm = debouncedQuery) => {
    setLoading(true);
    setError("");
    try {
      const qs = searchTerm ? `?q=${encodeURIComponent(searchTerm)}&limit=100` : "?limit=100";
      const res = await apiRequest(`/api/doctors${qs}`);
      setDoctors(res?.doctors || res?.data || []);
      setVisibleCount(8);
    } catch (err) {
      setError(err.message || "Failed to load doctors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors(debouncedQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  const displayedDoctors = doctors.slice(0, visibleCount);

  return (
    <>
      <Navbar />
      <main className={doctorsPageStyles.mainContainer}>
        <div className={doctorsPageStyles.backgroundShape1} />
        <div className={doctorsPageStyles.backgroundShape2} />

        <div className={doctorsPageStyles.wrapper}>
          <header className={doctorsPageStyles.headerContainer}>
            <h1 className={doctorsPageStyles.headerTitle}>Our Medical Specialists</h1>
            <p className={doctorsPageStyles.headerSubtitle}>
              Search by name, specialization, or email and book an available consultation slot.
            </p>
          </header>

          <div className={doctorsPageStyles.searchContainer}>
            <div className={doctorsPageStyles.searchWrapper}>
              <Search className={doctorsPageStyles.searchIcon} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search doctors by name or specialization..."
                className={doctorsPageStyles.searchInput}
                aria-label="Search doctors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className={doctorsPageStyles.clearButton}
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className={doctorsPageStyles.errorContainer}>
              <p className={doctorsPageStyles.errorText}>{error}</p>
              <button onClick={() => fetchDoctors()} className={doctorsPageStyles.retryButton}>
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className={doctorsPageStyles.skeletonGrid}>
              {[...Array(8)].map((_, i) => (
                <div key={i} className={doctorsPageStyles.skeletonCard}>
                  <div className={doctorsPageStyles.skeletonImage} />
                  <div className={doctorsPageStyles.skeletonName} />
                  <div className={doctorsPageStyles.skeletonSpecialization} />
                  <div className={doctorsPageStyles.skeletonButton} />
                </div>
              ))}
            </div>
          ) : displayedDoctors.length === 0 ? (
            <div className={doctorsPageStyles.noResults}>
              {debouncedQuery
                ? `No doctors matched "${debouncedQuery}".`
                : "No doctors found. Please check back later."}
            </div>
          ) : (
            <>
              <div className={doctorsPageStyles.doctorsGrid}>
                {displayedDoctors.map((doc) => {
                  const id = doc._id || doc.id;
                  const isAvailable = doc.availability === "Available" || doc.availability === true;
                  return (
                    <div
                      key={id}
                      className={`${doctorsPageStyles.doctorCard} ${
                        !isAvailable ? doctorsPageStyles.doctorCardUnavailable : ""
                      } group`}
                    >
                      <div
                        className={`${doctorsPageStyles.imageContainer} ${
                          !isAvailable ? doctorsPageStyles.imageContainerUnavailable : ""
                        }`}
                      >
                        <img
                          src={doc.imageUrl || fallbackDoctorImg}
                          alt={doc.name}
                          onError={(e) => {
                            e.currentTarget.src = fallbackDoctorImg;
                          }}
                          className={`${doctorsPageStyles.doctorImage} ${
                            !isAvailable ? doctorsPageStyles.doctorImageUnavailable : ""
                          }`}
                        />
                      </div>

                      <h3 className={doctorsPageStyles.doctorName}>{doc.name}</h3>
                      <p className={doctorsPageStyles.doctorSpecialization}>
                        {doc.specialization || "General Physician"}
                      </p>

                      <div className={doctorsPageStyles.experienceBadge}>
                        <Award className={doctorsPageStyles.experienceIcon} />
                        <span>{doc.experience || "Verified Doctor"}</span>
                      </div>

                      {isAvailable ? (
                        <Link
                          to={`/doctors/${id}`}
                          className={`${doctorsPageStyles.bookButton} ${doctorsPageStyles.focusRing}`}
                        >
                          <Calendar className={doctorsPageStyles.bookButtonIcon} />
                          Book Appointment
                        </Link>
                      ) : (
                        <button disabled className={doctorsPageStyles.notAvailableButton}>
                          <XCircle className={doctorsPageStyles.notAvailableIcon} />
                          Not Available
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {visibleCount < doctors.length && (
                <div className={doctorsPageStyles.showMoreContainer}>
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 8)}
                    className={doctorsPageStyles.showMoreButton}
                  >
                    Show More Doctors
                    <ChevronDown className={doctorsPageStyles.showMoreIcon} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

import { certificationStyles, uiHelperStyles } from "../assets/dummyStyles";
import C1 from "../assets/C1.png";
import C2 from "../assets/C2.png";
import C3 from "../assets/C3.png";
import C4 from "../assets/C4.svg";
import C5 from "../assets/C5.png";
import C6 from "../assets/C6.png";
import C7 from "../assets/C7.svg";

const certifications = [
  { name: "NABH Accredited", image: C1 },
  { name: "JCI Quality", image: C2 },
  { name: "ISO 9001:2015", image: C3 },
  { name: "CAP Certified Lab", image: C4 },
  { name: "WHO Patient Safety", image: C5 },
  { name: "NABL Diagnostics", image: C6 },
  { name: "Digital Health Trust", image: C7 },
];

export default function Certifications() {
  const repeated = [...certifications, ...certifications, ...certifications];

  return (
    <section className={uiHelperStyles.certWrapperFallback}>
      <div className={certificationStyles.container}>
        <style>{certificationStyles.animationStyles}</style>

        <div className={certificationStyles.backgroundGrid}>
          <div className={certificationStyles.topLine} />
          <div className={certificationStyles.gridContainer}>
            <div className={certificationStyles.grid}>
              {[...Array(24)].map((_, i) => (
                <div key={i} className={certificationStyles.gridCell} />
              ))}
            </div>
          </div>
        </div>

        <div className={certificationStyles.contentWrapper}>
          <div className={certificationStyles.headingContainer}>
            <div className={certificationStyles.headingInner}>
              <div className={certificationStyles.leftLine} />
              <div className={certificationStyles.rightLine} />
              <h2 className={certificationStyles.title}>
                <span className={certificationStyles.titleText}>
                  Certifications &amp; Accreditations
                </span>
              </h2>
            </div>
            <p className={certificationStyles.subtitle}>
              Committed to the highest international standards of clinical safety, privacy, and diagnostic excellence.
            </p>
            <div className={certificationStyles.badgeContainer}>
              <span className={certificationStyles.badgeDot} />
              <span className={certificationStyles.badgeText}>
                Verified Healthcare Excellence
              </span>
            </div>
          </div>

          <div className={certificationStyles.logosContainer}>
            <div className={certificationStyles.logosInner}>
              <div className={certificationStyles.logosFlexContainer}>
                <div className={certificationStyles.logosMarquee}>
                  {repeated.map((cert, idx) => (
                    <div key={idx} className={certificationStyles.logoItem}>
                      <img
                        src={cert.image}
                        alt={cert.name}
                        className={certificationStyles.logoImage}
                      />
                      <span className={certificationStyles.logoText}>{cert.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

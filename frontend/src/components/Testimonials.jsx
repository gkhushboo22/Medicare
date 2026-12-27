import { Star } from "lucide-react";
import { testimonialStyles } from "../assets/dummyStyles";
import D1 from "../assets/D1.png";
import D2 from "../assets/D2.png";
import D3 from "../assets/D3.png";
import HD2 from "../assets/HD2.png";
import HD3 from "../assets/HD3.png";
import HD4 from "../assets/HD4.png";

const doctorTestimonials = [
  {
    name: "Dr. Ananya Mehta",
    role: "Senior Cardiologist",
    image: D1,
    rating: 5,
    quote: "MediCare keeps my schedule organized so I can spend more focused time with every patient.",
  },
  {
    name: "Dr. Vikram Rao",
    role: "Orthopedic Surgeon",
    image: D2,
    rating: 5,
    quote: "Slot verification and instant status updates eliminated double bookings in our clinic.",
  },
  {
    name: "Dr. Kavita Nair",
    role: "Pediatric Specialist",
    image: D3,
    rating: 5,
    quote: "Parents love how quickly they can find an available consultation and reschedule if needed.",
  },
];

const patientTestimonials = [
  {
    name: "Rohan Sharma",
    role: "Cardiology Patient",
    image: HD2,
    rating: 5,
    quote: "Booked a morning slot online, paid securely, and got confirmed within seconds. Smooth experience!",
  },
  {
    name: "Priya Verma",
    role: "Diagnostic Services",
    image: HD3,
    rating: 5,
    quote: "Clear instructions, transparent pricing, and zero waiting queues when I arrived for my lab test.",
  },
  {
    name: "Arjun Patel",
    role: "General Consultation",
    image: HD4,
    rating: 4,
    quote: "Rescheduling my appointment took two clicks. Definitely my go-to healthcare platform now.",
  },
];

function RatingStars({ count }) {
  return (
    <>
      {[...Array(5)].map((_, i) => (
        <span key={i} className={testimonialStyles.starContainer}>
          <Star
            className={`${testimonialStyles.star} ${
              i < count ? testimonialStyles.activeStar : testimonialStyles.inactiveStar
            }`}
            fill={i < count ? "currentColor" : "none"}
          />
        </span>
      ))}
    </>
  );
}

function TestimonialColumn({ title, items, isLeft }) {
  return (
    <div
      className={`${testimonialStyles.columnContainer} ${
        isLeft ? testimonialStyles.leftColumnBorder : testimonialStyles.rightColumnBorder
      }`}
    >
      <div
        className={`${testimonialStyles.columnHeader} ${
          isLeft ? testimonialStyles.leftColumnHeader : testimonialStyles.rightColumnHeader
        }`}
      >
        {title}
      </div>
      <div className={`${testimonialStyles.scrollContainer} overflow-y-auto`}>
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`${testimonialStyles.testimonialCard} ${
              isLeft ? testimonialStyles.leftCardBorder : testimonialStyles.rightCardBorder
            }`}
          >
            <div className={testimonialStyles.cardContent}>
              <img
                src={item.image}
                alt={item.name}
                className={testimonialStyles.avatar}
              />
              <div className={testimonialStyles.textContainer}>
                <div className={testimonialStyles.nameRoleContainer}>
                  <div>
                    <h4
                      className={`${testimonialStyles.name} ${
                        isLeft ? testimonialStyles.leftName : testimonialStyles.rightName
                      }`}
                    >
                      {item.name}
                    </h4>
                    <p className={testimonialStyles.role}>{item.role}</p>
                  </div>
                  <div className={testimonialStyles.starsContainer}>
                    <RatingStars count={item.rating} />
                  </div>
                </div>
                <p className={testimonialStyles.quote}>&ldquo;{item.quote}&rdquo;</p>
                <div className={testimonialStyles.mobileStarsContainer}>
                  <RatingStars count={item.rating} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Testimonials() {
  return (
    <section className={testimonialStyles.container}>
      <style>{testimonialStyles.animationStyles}</style>
      <div className={testimonialStyles.headerContainer}>
        <h2 className={testimonialStyles.title}>Voices of Trust</h2>
        <p className={testimonialStyles.subtitle}>
          Hear from both our medical specialists and the patients we care for every day.
        </p>
      </div>

      <div className={testimonialStyles.grid}>
        <TestimonialColumn title="What Doctors Say" items={doctorTestimonials} isLeft />
        <TestimonialColumn title="What Patients Say" items={patientTestimonials} isLeft={false} />
      </div>
    </section>
  );
}

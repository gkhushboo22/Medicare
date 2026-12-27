import Navbar from "../components/Navbar";
import Banner from "../components/Banner";
import HomeDoctors from "../components/HomeDoctors";
import Certifications from "../components/Certifications";
import Testimonials from "../components/Testimonials";
import Footer from "../components/Footer";

const Home = () => {
  return (
    <div>
      <Navbar />
      <Banner />
      <HomeDoctors />
      <Certifications />
      <Testimonials />
      <Footer />
    </div>
  );
};

export default Home;

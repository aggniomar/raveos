import { Link } from "react-router-dom";
import BrandLogo from "../../components/BrandLogo.jsx";
import UpcomingRavesSection from "../../components/UpcomingRavesSection.jsx";
import { club } from "../../data/raveClub.js";

export default function JoinParty() {
  return (
    <div className="customer-page story-home station-home booking-home">
      <section className="booking-hero">
        <div className="station-topline">
          <BrandLogo variant="hero" />
          <div className="station-status"><i /> LIVE RAVE CALENDAR</div>
          <span className="story-edition">KENITRA · LIVE</span>
        </div>

        <div className="booking-hero-copy">
          <span className="story-kicker">{club.program}</span>
          <h1>Join a <em>party.</em></h1>
          <p>
            Find every available Rave Club Morocco night in one place — pick your seat,
            book early bird, standard or VIP, and never miss the next rave.
          </p>
          <div className="story-actions">
            <a className="btn story-light-btn" href="#upcoming-events">Browse raves</a>
            <Link className="story-link" to="/book-artist">Book a DJ <span>↗</span></Link>
            <Link className="story-link" to="/home">Back to Discover <span>↗</span></Link>
          </div>
        </div>

        <figure className="booking-hero-photo">
          <img src="/club/radar-gig.jpg" alt="Rave Club Morocco party" />
          <figcaption>
            <span className="live-dot" />
            Open ticket nights
          </figcaption>
        </figure>
      </section>

      <div className="club-hero-strip" aria-hidden="true">
        {(club.heroImages || []).map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </div>

      <UpcomingRavesSection />
    </div>
  );
}

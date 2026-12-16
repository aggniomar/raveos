import { Link } from "react-router-dom";
import { Icon } from "../../components/icons.jsx";
import { club } from "../../data/raveClub.js";
import BrandLogo from "../../components/BrandLogo.jsx";

export default function CustomerHome() {
  return (
    <div className="customer-page story-home station-home">
      <section className="station-hero">
        <div className="station-topline">
          <BrandLogo variant="hero" />
          <div className="station-status"><i /> {club.program} · {club.slogan}</div>
          <span className="story-edition">KENITRA · LIVE</span>
        </div>

        <div className="station-copy">
          <span className="story-kicker">{club.welcome}</span>
          <h1>Become a <em>Raver.</em></h1>
          <p>{club.pitch}</p>
          <div className="story-actions">
            <Link className="btn story-light-btn" to="/join-party">Buy tickets</Link>
            <Link className="story-link" to="/book-artist">Book a DJ <span>↗</span></Link>
            <a className="story-link" href="#club-services">Our services</a>
          </div>
        </div>

        <div className="story-speaker station-speaker" aria-hidden="true">
          <div className="speaker-output-waves"><i /><i /><i /></div>
          <div className="speaker-body">
            <div className="speaker-brand">RAVEOS</div>
            <div className="speaker-cone speaker-cone-top"><i /></div>
            <div className="speaker-cone speaker-cone-bottom"><i /></div>
            <div className="speaker-port" />
          </div>
          <div className="speaker-shadow" />
        </div>

        <aside className="station-info">
          <Icon name="waveform" />
          <strong>Lead the rave</strong>
          <p>{club.leadTheRave}</p>
          <div className="story-equalizer" aria-hidden="true">
            {[14, 28, 18, 37, 24, 44, 31, 19, 36, 25, 42, 16].map((height, index) => (
              <i key={index} style={{ height }} />
            ))}
          </div>
        </aside>

        <div className="station-footer">
          <div className="story-now-playing">
            <span className="live-dot" />
            <div>
              <small>RAVE RADAR</small>
              <strong>LIVE NIGHTS</strong>
            </div>
          </div>
          <span>{club.contact.phone}</span>
        </div>
      </section>

      <div className="club-hero-strip" aria-hidden="true">
        {club.heroImages.map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </div>

      <section className="club-section club-about">
        <div className="club-about-media">
          <div className="club-intro">
            <span className="story-kicker">United by the beat</span>
            <h2>We are not just celebrating the music. We are building a movement.</h2>
            <p>{club.about}</p>
          </div>
          <img src={club.aboutImage} alt="Rave Club Morocco" />
        </div>
        <div className="club-values">
          {club.values.map((value) => (
            <article key={value.title}>
              <div className="club-card-body">
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="club-section" id="club-services">
        <div className="club-intro">
          <span className="story-kicker">Our services</span>
          <h2>Make your own vibe.</h2>
          <p>The same eight services published on raveclub.ma — now inside RaveOS.</p>
        </div>
        <ol className="club-roadmap">
          {club.services.map((service, index) => (
            <li key={service.title} className={`club-roadmap-step ${index % 2 ? "is-right" : "is-left"}`}>
              <span className="club-roadmap-index">{String(index + 1).padStart(2, "0")}</span>
              <div className="club-roadmap-card">
                <h3>{service.title}</h3>
                <p>{service.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="club-section">
        <div className="club-intro">
          <span className="story-kicker">The collective</span>
          <h2>The people behind the pulse.</h2>
        </div>
        <div className="club-team-grid">
          {club.team.map((member) => (
            <article key={member.name}>
              <img className="club-card-photo club-team-photo" src={member.image} alt={member.name} />
              <div className="club-card-body">
                <strong>{member.name}</strong>
                <span>{member.role}</span>
                <p>{member.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="club-section radar-board">
        <div className="club-intro">
          <span className="story-kicker">Rave Radar</span>
          <h2>Gigs, masterclasses and trips.</h2>
        </div>
        <div className="radar-board-grid">
          {club.radar.map((item, index) => (
            <article key={item.title} className={`radar-poster${index === 0 ? " is-featured" : ""}`}>
              <div className="radar-poster-photo">
                <img src={item.image} alt={item.title} />
                <b>{item.tag}</b>
              </div>
              <div className="radar-poster-copy">
                <time>{item.when}</time>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="club-section story-liner">
        <div className="club-intro">
          <span className="story-kicker">Raver&apos;s experiences</span>
          <h2>Stories from the community.</h2>
        </div>
        <div className="story-liner-list">
          {club.stories.map((story, index) => (
            <blockquote key={story.name} className={index === 0 ? "is-lead" : undefined}>
              <span className="story-liner-mark" aria-hidden="true">{story.name.slice(0, 1)}</span>
              <p>{story.quote}</p>
              <footer>
                <strong>{story.name}</strong>
                <cite>{story.title}</cite>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="club-stats">
        {club.stats.map((stat) => (
          <div key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section className="club-section faq-setlist">
        <div className="club-intro">
          <span className="story-kicker">Support & FAQ</span>
          <h2>Popular questions.</h2>
        </div>
        <ol className="faq-setlist-list">
          {club.faqs.map((item, index) => (
            <li key={item.q}>
              <details open={index === 0}>
                <summary>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{item.q}</strong>
                </summary>
                <p>{item.a}</p>
              </details>
            </li>
          ))}
        </ol>
      </section>

      <section className="club-section">
        <div className="club-intro">
          <span className="story-kicker">Event gallery</span>
          <h2>Nights we already made.</h2>
        </div>
        <div className="club-gallery">
          {club.gallery.map((src) => (
            <img key={src} src={src} alt="Rave Club Morocco event" />
          ))}
        </div>
      </section>

      <section className="club-section">
        <div className="club-values">
          <article>
            <img className="club-card-photo" src={club.shop.image} alt={club.shop.title} />
            <div className="club-card-body">
              <span className="story-kicker">Shop</span>
              <h3>{club.shop.title}</h3>
              <p>{club.shop.text}</p>
            </div>
          </article>
          <article>
            <img className="club-card-photo" src={club.partners.image} alt={club.partners.title} />
            <div className="club-card-body">
              <span className="story-kicker">Partners</span>
              <h3>{club.partners.title}</h3>
              <p>{club.partners.text}</p>
              <div className="club-partner-row">
                {club.partners.logos.map((src) => (
                  <img key={src} src={src} alt="" />
                ))}
              </div>
            </div>
          </article>
          <article>
            <img className="club-card-photo" src={club.podcast.image} alt={club.podcast.title} />
            <div className="club-card-body">
              <span className="story-kicker">Register</span>
              <h3>Become a raver</h3>
              <p>Create an account in RaveOS to buy tickets, book a DJ, and stay on the radar for the next Eclipse night.</p>
            </div>
          </article>
        </div>
      </section>

      <section className="club-section press-archive">
        <div className="club-intro">
          <span className="story-kicker">Beat Breakers</span>
          <h2>Rave news & EDM history.</h2>
          <p>{club.podcast.title} — {club.podcast.text}</p>
        </div>
        <div className="press-archive-layout">
          {club.news.slice(0, 1).map((item) => (
            <article key={item.title} className="is-cover">
              <img src={item.image} alt={item.title} />
              <div>
                <span>{item.tag}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
          <div className="press-clips">
            {club.news.slice(1).map((item) => (
              <article key={item.title} className="is-clip">
                <img src={item.image} alt={item.title} />
                <div>
                  <span>{item.tag}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="club-contact">
        <div>
          <BrandLogo variant="footer" />
          <span className="story-kicker">Have questions?</span>
          <h2>Contact Rave Club Morocco.</h2>
          <p>{club.contact.address}</p>
        </div>
        <div className="club-contact-links">
          <a href={`tel:${club.contact.phone}`}>{club.contact.phone}</a>
          <a href={`mailto:${club.contact.email}`}>{club.contact.email}</a>
          <a href={club.contact.site} target="_blank" rel="noreferrer">raveclub.ma</a>
        </div>
      </footer>
    </div>
  );
}

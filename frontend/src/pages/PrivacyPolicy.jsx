import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo.jsx";

export default function PrivacyPolicy() {
  return (
    <main className="privacy-shell">
      <header className="privacy-header">
        <BrandLogo variant="inline" to="/" showWordmark subtitle="Privacy center" />
        <Link className="btn secondary" to="/login">Back to sign in</Link>
      </header>

      <article className="privacy-document">
        <span className="eyebrow">Privacy Policy</span>
        <h1>Your data, clearly explained</h1>
        <p className="privacy-lead">
          This policy explains what RaveOS collects, why it is used, how long it is retained,
          and the controls available to you.
        </p>
        <p className="privacy-date">Last updated: 30 December 2026</p>

        <section>
          <h2>1. Data we collect</h2>
          <p>We collect the information needed to operate the event-management service:</p>
          <ul>
            <li>Account information: name, email address, encrypted password, role and account status.</li>
            <li>Booking information: artist requests, event description, date, location, guest count and messages.</li>
            <li>Ticket information: customer name, email, ticket type, price and status.</li>
            <li>Reservation information, with or without an account: name, phone number, event, tickets, total and reference.</li>
            <li>Artist information, if you apply: stage name, phone, description, price and picture.</li>
            <li>Operational records: account and management actions recorded in the activity history.</li>
            <li>Consent records: when the policy was acknowledged and whether optional marketing was accepted.</li>
          </ul>
        </section>

        <section>
          <h2>2. Why we use it</h2>
          <ul>
            <li>To create and secure your account.</li>
            <li>To manage events, tickets and artist-booking requests.</li>
            <li>To confirm your reservation, contact you about it and let you in at the door.</li>
            <li>To communicate decisions and operational updates.</li>
            <li>To maintain accountability, prevent misuse and diagnose service problems.</li>
            <li>To send optional event announcements only when you have chosen to receive them.</li>
          </ul>
        </section>

        <section>
          <h2>3. Retention</h2>
          <ul>
            <li>Your account, artist application and artist listing are kept until your account is deleted.</li>
            <li>
              When you ask for deletion, an administrator deletes your account within 30 days. Your artist
              application, listing and its picture are deleted with it.
            </li>
            <li>
              Your tickets and artist requests then stay without your name, email, phone or messages. All tickets
              and artist requests are erased five years after they were created.
            </li>
            <li>The activity history is erased after twelve months. Your name is removed from it when your account is deleted.</li>
            <li>
              If you were listed as an artist, your stage name stays in the requests other customers made
              for you, until those are erased.
            </li>
          </ul>
        </section>

        <section>
          <h2>4. Your rights and controls</h2>
          <p>
            Authenticated users can open <strong>Privacy &amp; account</strong> to download a machine-readable
            copy of their data, correct their name, change optional marketing consent, or submit and
            cancel an account-deletion request. To correct your email, or for a ticket or reservation made
            without your account, contact us. You may also request restriction or raise a privacy concern.
          </p>
        </section>

        <section>
          <h2>5. Sharing and security</h2>
          <p>
            Data is available only to authorized RaveOS roles where required for their work. Passwords are
            hashed and access is protected by authenticated, role-based API controls. RaveOS does not sell
            personal data. To confirm a reservation, WhatsApp opens with a message that holds your name, your
            reference and your order. For an artist request, the message holds the reference, the artist, the date
            and the place. You choose whether to send it, and WhatsApp then handles it under its own
            privacy policy. Production deployments should use HTTPS and restricted database access.
          </p>
        </section>

        <section>
          <h2>6. Contact</h2>
          <p>
            For privacy questions or to exercise a right that is not available in the application, contact
            the RaveOS administrator at <a href="mailto:privacy@raveos.com">privacy@raveos.com</a>.
          </p>
        </section>
      </article>
    </main>
  );
}

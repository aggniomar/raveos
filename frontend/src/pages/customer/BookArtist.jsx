import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import Loading from "../../components/Loading.jsx";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import WhatsAppStep from "../../components/WhatsAppStep.jsx";
import BrandLogo from "../../components/BrandLogo.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  createArtistBookingRequest,
  listAvailableArtists,
  listMyArtistBookingRequests,
} from "../../services/artistBookingRequestService.js";
import { getMyArtistProfile, createMyArtistProfile, updateMyArtistProfile, deleteMyArtistProfile } from "../../services/artistApplicationService.js";
import { getErrorMessage } from "../../services/api.js";
import { money } from "../../utils/money.js";
import { club } from "../../data/raveClub.js";
import { artistPhoto } from "../../utils/photos.js";
import ImageUpload from "../../components/ImageUpload.jsx";
import { clubToday } from "../../utils/clubTime.js";

function artistName(artist) {
  return artist.stageName || artist.name;
}

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(`${value}T12:00:00`))
    : "Date to be announced";
}

export default function BookArtist() {
  const { user, role, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [artists, setArtists] = useState([]);
  const [requests, setRequests] = useState([]);
  const [myProfile, setMyProfile] = useState(null);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [savedRequest, setSavedRequest] = useState(null);
  // Set at once: a double click is faster than the next drawing of the button.
  const sending = useRef(false);
  const [loading, setLoading] = useState(true);
  const [deletingProfile, setDeletingProfile] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    setValue: setProfileValue,
    watch: watchProfile,
    formState: { isSubmitting: savingProfile },
  } = useForm({
    defaultValues: {
      stageName: "",
      genre: "",
      phone: "",
      description: "",
      imageUrl: "",
      bookingPrice: 0,
      status: "AVAILABLE",
    },
  });

  async function refresh() {
    setLoading(true);
    try {
      const tasks = [listAvailableArtists(), isAuthenticated ? listMyArtistBookingRequests() : []];
      if (role === "ARTIST") {
        tasks.push(getMyArtistProfile().catch(() => null));
      }
      const [artistData, requestData, profile] = await Promise.all(tasks);
      setArtists(artistData);
      setRequests(requestData);
      if (role === "ARTIST") {
        setMyProfile(profile || null);
        if (profile) {
          resetProfile({
            stageName: profile.stageName || "",
            genre: profile.genre || "",
            phone: profile.phone || "",
            description: profile.description || "",
            imageUrl: profile.imageUrl || "",
            bookingPrice: profile.bookingPrice || 0,
            status: profile.status || "AVAILABLE",
          });
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load artist bookings"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [role, isAuthenticated]);

  function openRequest(artist) {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/book-artist" } });
      return;
    }
    if (role === "ARTIST" && myProfile && artist.id === myProfile.id) {
      toast.info("You cannot book yourself. Update your listing below instead.");
      return;
    }
    setSelectedArtist(artist);
    reset({
      eventType: "",
      eventDate: "",
      location: "",
      expectedGuests: "",
      description: "",
      contactEmail: user?.email || "",
    });
  }

  async function onSubmit(values) {
    if (sending.current) {
      return;
    }
    sending.current = true;
    try {
      setSavedRequest(await createArtistBookingRequest({
        ...values,
        artistId: selectedArtist.id,
        expectedGuests: values.expectedGuests ? Number(values.expectedGuests) : null,
      }));
      setSelectedArtist(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send your request"));
    } finally {
      sending.current = false;
    }
  }

  async function saveProfile(values) {
    const payload = {
      ...values,
      bookingPrice: Number(values.bookingPrice),
    };
    try {
      const updated = myProfile
        ? await updateMyArtistProfile(payload)
        : await createMyArtistProfile(payload);
      setMyProfile(updated);
      toast.success(updated.status === "AVAILABLE"
        ? "Your services are live on the booking roster."
        : "Your profile was saved as unavailable — customers will not see you until you switch back to available.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save your artist services"));
    }
  }

  async function removeProfile() {
    if (!myProfile) {
      return;
    }
    const confirmed = await toast.confirm(
      "Delete your booking listing? Customers will no longer see you on the roster. You can publish a new listing anytime.",
      { danger: true }
    );
    if (!confirmed) {
      return;
    }
    setDeletingProfile(true);
    try {
      await deleteMyArtistProfile();
      setMyProfile(null);
      resetProfile({
        stageName: "",
        genre: "",
        phone: "",
        description: "",
        imageUrl: "",
        bookingPrice: 0,
        status: "AVAILABLE",
      });
      toast.success("Your listing was deleted. Publish a new one below whenever you are ready.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete your listing"));
    } finally {
      setDeletingProfile(false);
    }
  }

  return (
    <div className="customer-page story-home station-home booking-home">
      <section className="booking-hero">
        <div className="station-topline">
          <BrandLogo variant="hero" />
          <div className="station-status"><i /> DJ SERVICES</div>
          <span className="story-edition">KENITRA · LIVE</span>
        </div>

        <div className="booking-hero-copy">
          <span className="story-kicker">Private nights</span>
          <h1>Book a <em>DJ.</em></h1>
          <p>
            Professional DJs for pubs, lounges, rooftops and private venues — the same artist
            booking service from raveclub.ma, now inside RaveOS.
          </p>
          <div className="story-actions">
            <a className="btn story-light-btn" href="#artist-roster">Browse artists</a>
            {role === "ARTIST" && <a className="story-link" href="#my-services">My services <span>↗</span></a>}
            <Link className="story-link" to="/home">Back to Discover <span>↗</span></Link>
          </div>
        </div>

        <figure className="booking-hero-photo">
          <img src="/club/service-dj.jpg" alt="Rave Club Morocco DJ" />
          <figcaption>
            <span className="live-dot" />
            {artists.length > 0 ? `${artists.length} artists ready` : "Artists coming soon"}
          </figcaption>
        </figure>
      </section>

      <div className="club-hero-strip" aria-hidden="true">
        <img src="/club/service-dj.jpg" alt="" />
        <img src="/club/radar-gig.jpg" alt="" />
        <img src="/club/service-masterclass.jpg" alt="" />
      </div>

      {role === "ARTIST" && (
        <section className="club-section" id="my-services">
          <div className="club-intro">
            <span className="story-kicker">Your listing</span>
            <h2>{myProfile ? "Manage your services." : "Publish your services."}</h2>
            <p>
              Create, update, or delete your booking listing. When status is AVAILABLE, customers can request you.
              Set UNAVAILABLE when you are on tour or busy.
            </p>
          </div>
          <form className="card settings-card artist-service-form" onSubmit={handleProfileSubmit(saveProfile)}>
            <div className="booking-request-top" style={{ marginBottom: 16 }}>
              <span className="story-kicker">{myProfile ? "Linked roster profile" : "New roster listing"}</span>
              {myProfile ? <StatusBadge value={myProfile.status} /> : <small className="subtitle">Not published yet</small>}
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Stage name</label>
                <input {...registerProfile("stageName", { required: true })} />
              </div>
              <div className="field">
                <label>Genre</label>
                <input {...registerProfile("genre", { required: true })} />
              </div>
              <div className="field">
                <label>Phone</label>
                <input {...registerProfile("phone")} />
              </div>
              <div className="field">
                <label>Booking price (DH)</label>
                <input type="number" min="0" step="0.01" {...registerProfile("bookingPrice", { required: true })} />
              </div>
              <div className="field">
                <label>Availability</label>
                <select {...registerProfile("status")}>
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="UNAVAILABLE">UNAVAILABLE</option>
                </select>
              </div>
              <div className="field full">
                <label>Portrait image</label>
                <input type="hidden" {...registerProfile("imageUrl")} />
                <ImageUpload
                  value={watchProfile("imageUrl")}
                  onChange={(url) => setProfileValue("imageUrl", url, { shouldDirty: true })}
                />
              </div>
              <div className="field full">
                <label>Service description</label>
                <textarea {...registerProfile("description")} />
              </div>
            </div>
            <div className="row-actions" style={{ marginTop: 16 }}>
              <button className="btn" type="submit" disabled={savingProfile || deletingProfile}>
                {savingProfile
                  ? "Saving..."
                  : myProfile
                    ? "Update my services"
                    : "Publish my services"}
              </button>
              {myProfile && (
                <button
                  className="btn danger"
                  type="button"
                  disabled={savingProfile || deletingProfile}
                  onClick={removeProfile}
                >
                  {deletingProfile ? "Deleting..." : "Delete listing"}
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="club-section" id="artist-roster">
        <div className="club-intro">
          <span className="story-kicker">The roster</span>
          <h2>Choose the artist for your night.</h2>
          <p>Tell us about your event. The team reviews every request and replies by email.</p>
        </div>
        {loading ? (
          <Loading label="Loading available artists..." />
        ) : artists.length === 0 ? (
          <div className="empty">No artists are available for booking right now.</div>
        ) : (
          <div className="booking-roster">
            {artists.map((artist) => (
              <article className="booking-artist" key={artist.id}>
                <img src={artistPhoto(artist)} alt={artistName(artist)} />
                <div className="club-card-body">
                  <span className="story-kicker">{artist.genre || "Performer"}</span>
                  <h3>{artistName(artist)}</h3>
                  <p>{artist.description || "Professional performer available for private events."}</p>
                  <div className="booking-artist-meta">
                    <div>
                      <small>Starting price</small>
                      <strong>{money(artist.bookingPrice)}</strong>
                    </div>
                    {role === "ARTIST" && myProfile?.id === artist.id ? (
                      <a className="btn secondary" href="#my-services">Edit my listing</a>
                    ) : (
                      <button className="btn story-light-btn" type="button" onClick={() => openRequest(artist)}>
                        Request booking
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {isAuthenticated && (
        <section className="club-section">
          <div className="club-intro">
            <span className="story-kicker">Your requests</span>
            <h2>Track confirmation.</h2>
            <p>Once a manager reviews your night, the status and reply appear here.</p>
          </div>
          {requests.length === 0 ? (
            <div className="empty">You have not requested an artist yet.</div>
          ) : (
            <div className="booking-requests">
              {requests.map((request) => (
                <article key={request.id}>
                  <div className="club-card-body">
                    <div className="booking-request-top">
                      <span className="story-kicker">{request.eventType}</span>
                      <StatusBadge value={request.status} />
                    </div>
                    <h3>{request.artistName}</h3>
                    <p>{formatDate(request.eventDate)} · {money(request.quotedPrice)}</p>
                    {request.reference && <p>Reference: <strong>{request.reference}</strong></p>}
                    <small>{request.managerMessage || "Waiting for a reply from the team."}</small>
                    {request.whatsappUrl && (
                      <p>
                        <a className="btn secondary" href={request.whatsappUrl} target="_blank" rel="noopener noreferrer">
                          Open WhatsApp
                        </a>
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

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

      {savedRequest && (
        <Modal title="Your request is saved" onClose={() => setSavedRequest(null)}>
          <WhatsAppStep
            reference={savedRequest.reference}
            url={savedRequest.whatsappUrl}
            purpose="answer your request"
          />
          <p>You can find this request again on this page, under Your requests.</p>
        </Modal>
      )}

      {selectedArtist && (
        <Modal title={`Request ${artistName(selectedArtist)}`} onClose={() => setSelectedArtist(null)}>
          <div className="booking-quote">
            <span>Artist price</span>
            <strong>{money(selectedArtist.bookingPrice)}</strong>
          </div>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field">
              <label htmlFor="request-type">Type of event</label>
              <input id="request-type" placeholder="Birthday, wedding, company party..." {...register("eventType", { required: "Event type is required" })} />
              {errors.eventType && <small className="error">{errors.eventType.message}</small>}
            </div>
            <div className="field">
              <label htmlFor="request-date">Event date</label>
              <input id="request-date" type="date" min={clubToday()} {...register("eventDate", { required: "Date is required" })} />
            </div>
            <div className="field">
              <label htmlFor="request-location">Location</label>
              <input id="request-location" placeholder="Venue or city" {...register("location", { required: "Location is required" })} />
            </div>
            <div className="field">
              <label htmlFor="request-guests">Expected guests</label>
              <input id="request-guests" type="number" min="1" {...register("expectedGuests")} />
            </div>
            <div className="field full">
              <label htmlFor="request-email">Contact email</label>
              <input id="request-email" type="email" {...register("contactEmail", { required: "Email is required" })} />
            </div>
            <div className="field full">
              <label htmlFor="request-description">Describe your event and expectations</label>
              <textarea
                id="request-description"
                placeholder="Tell us about the atmosphere, audience, schedule and any special requirements..."
                {...register("description", {
                  required: "Description is required",
                  minLength: { value: 20, message: "Please provide at least 20 characters" },
                })}
              />
              {errors.description && <small className="error">{errors.description.message}</small>}
            </div>
            <div className="full">
              <button className="btn" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Sending..." : "Send booking request"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

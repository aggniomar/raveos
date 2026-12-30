import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import ChangePasswordCard from "../components/ChangePasswordCard.jsx";
import Modal from "../components/Modal.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  cancelAccountDeletion,
  exportMyData,
  requestAccountDeletion,
  updateMyProfile,
} from "../services/userService.js";
import {
  listMyArtistApplications,
  submitArtistApplication,
} from "../services/artistApplicationService.js";
import { getErrorMessage } from "../services/api.js";
import { me } from "../services/authService.js";
import ImageUpload from "../components/ImageUpload.jsx";

const ARTIST_RULES = [
  "You confirm that the information you submit is accurate and that you are available for private bookings in Morocco.",
  "Approved artists appear on Book an artist with their price and availability. You must keep your profile up to date.",
  "Rave Club Morocco / RaveOS staff may approve, decline, or later suspend a listing if rules or safety standards are not met.",
  "Booking requests go through the platform. Do not take payments outside the agreed process without staff awareness.",
  "You remain responsible for your sets, punctuality, and professional conduct at every booked night.",
];

export default function PrivacyAccount() {
  const { user, token, updateSession } = useAuth();
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applications, setApplications] = useState([]);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
      marketingConsent: Boolean(user?.marketingConsent),
    },
  });
  const {
    register: registerApply,
    handleSubmit: handleApplySubmit,
    reset: resetApply,
    setValue: setApplyValue,
    watch: watchApply,
    formState: { errors: applyErrors, isSubmitting: applying },
  } = useForm({
    defaultValues: {
      stageName: "",
      genre: "",
      phone: "",
      bookingPrice: 500,
      imageUrl: "",
      description: "",
      acceptedRules: false,
    },
  });

  useEffect(() => {
    reset({
      name: user?.name || "",
      email: user?.email || "",
      marketingConsent: Boolean(user?.marketingConsent),
    });
  }, [user, reset]);

  useEffect(() => {
    if (user?.role === "USER" || user?.role === "ARTIST") {
      listMyArtistApplications()
        .then(setApplications)
        .catch(() => setApplications([]));
    }
  }, [user?.role, user?.id]);

  const pendingApplication = applications.find((item) => item.status === "PENDING");
  const latestApplication = applications[0];

  async function saveProfile(values) {
    try {
      const auth = await updateMyProfile(values);
      updateSession(auth);
      toast.success("Your profile and consent preferences were updated.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update your profile"));
    }
  }

  async function downloadExport() {
    setExporting(true);
    try {
      const data = await exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `raveos-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Your personal-data export was downloaded.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not export your data"));
    } finally {
      setExporting(false);
    }
  }

  async function toggleDeletionRequest() {
    const cancelling = Boolean(user?.deletionRequestedAt);
    const prompt = cancelling
      ? "Cancel your account-deletion request?"
      : "Request account deletion? An administrator will review it before any data is removed.";
    const confirmed = await toast.confirm(prompt, cancelling ? undefined : { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      const updated = cancelling ? await cancelAccountDeletion() : await requestAccountDeletion();
      updateSession({ token, user: updated });
      toast.success(cancelling
        ? "Your deletion request was cancelled."
        : "Your deletion request was submitted for administrator review.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the deletion request"));
    }
  }

  function openApply() {
    resetApply({
      stageName: "",
      genre: "",
      phone: "",
      bookingPrice: 500,
      imageUrl: "",
      description: "",
      acceptedRules: false,
    });
    setApplyOpen(true);
  }

  async function onApply(values) {
    try {
      await submitArtistApplication({
        ...values,
        bookingPrice: Number(values.bookingPrice),
        acceptedRules: Boolean(values.acceptedRules),
      });
      setApplyOpen(false);
      setApplications(await listMyArtistApplications());
      toast.success("Your artist application was sent. Staff will review it and reply here.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not submit your artist application"));
    }
  }

  async function refreshRole() {
    try {
      const current = await me();
      updateSession({ token, user: current });
      toast.success(current.role === "ARTIST"
        ? "Your account is now an artist. Open Book an artist to publish your services."
        : "Account status refreshed.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not refresh your account"));
    }
  }

  return (
    <div className="privacy-account-page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Privacy center</span>
          <h1 className="page-title">Privacy &amp; account</h1>
          <p className="subtitle">Correct, download, and control your personal information.</p>
        </div>
        <Link className="btn secondary" to="/privacy">Read Privacy Policy</Link>
      </div>

      <div className="privacy-control-grid">
        <form className="card settings-card" onSubmit={handleSubmit(saveProfile)}>
          <div className="settings-card-head">
            <h2>Profile information</h2>
            <p>Correct your account details and optional consent.</p>
          </div>
          <div className="field privacy-field">
            <label>Name</label>
            <input {...register("name", { required: true, minLength: 2 })} />
          </div>
          <div className="field privacy-field">
            <label>Email</label>
            <input type="email" {...register("email", { required: true })} />
          </div>
          <label className="consent-row optional">
            <input type="checkbox" {...register("marketingConsent")} />
            <span>Receive optional news and event announcements.</span>
          </label>
          <button className="btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save corrections"}
          </button>
        </form>

        <ChangePasswordCard />

        <div className="card settings-card">
          <div className="settings-card-head">
            <h2>Download your data</h2>
            <p>Export your account, ticket records and artist-booking requests as JSON.</p>
          </div>
          <div className="privacy-action-block">
            <strong>Machine-readable export</strong>
            <small>The download does not include your password hash or internal security data.</small>
            <button className="btn secondary" type="button" disabled={exporting} onClick={downloadExport}>
              {exporting ? "Preparing..." : "Export my data"}
            </button>
          </div>
        </div>

        {user?.role === "USER" && (
          <div className="card settings-card artist-apply-card">
            <div className="settings-card-head">
              <h2>Become an artist</h2>
              <p>Apply to list your DJ / performer services on Book an artist for other ravers.</p>
            </div>
            {pendingApplication ? (
              <div className="privacy-action-block">
                <strong>Application under review</strong>
                <small>
                  Stage name <b>{pendingApplication.stageName}</b> · {pendingApplication.genre} ·{" "}
                  <StatusBadge value={pendingApplication.status} />
                </small>
                <button className="btn secondary" type="button" onClick={refreshRole}>
                  Refresh account status
                </button>
              </div>
            ) : latestApplication?.status === "DECLINED" ? (
              <div className="privacy-action-block">
                <strong>Previous application declined</strong>
                <small>{latestApplication.managerMessage || "You can update your details and apply again."}</small>
                <button className="btn" type="button" onClick={openApply}>Become an artist</button>
              </div>
            ) : (
              <div className="privacy-action-block">
                <strong>Join the roster</strong>
                <small>Staff (admin, manager or staff) must approve your application before you go live.</small>
                <button className="btn" type="button" onClick={openApply}>Become an artist</button>
              </div>
            )}
          </div>
        )}

        {user?.role === "ARTIST" && (
          <div className="card settings-card artist-apply-card">
            <div className="settings-card-head">
              <h2>Artist account</h2>
              <p>Your account is validated. Manage availability and pricing on Book an artist.</p>
            </div>
            <div className="privacy-action-block">
              <Link className="btn" to="/book-artist">Manage my services</Link>
            </div>
          </div>
        )}

        <div className="card settings-card danger-zone">
          <div className="settings-card-head">
            <h2>Account deletion</h2>
            <p>Submit a request for administrator review. You can cancel it while it is pending.</p>
          </div>
          {user?.deletionRequestedAt && (
            <div className="deletion-status">
              Requested on {new Date(user.deletionRequestedAt).toLocaleString()}
            </div>
          )}
          <button
            className={user?.deletionRequestedAt ? "btn secondary" : "btn danger"}
            type="button"
            onClick={toggleDeletionRequest}
          >
            {user?.deletionRequestedAt ? "Cancel deletion request" : "Request account deletion"}
          </button>
        </div>
      </div>

      {applyOpen && (
        <Modal title="Become an artist" onClose={() => setApplyOpen(false)}>
          <div className="artist-apply-rules">
            <h3>Rules &amp; conditions</h3>
            <ol>
              {ARTIST_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          </div>
          <form className="form-grid" onSubmit={handleApplySubmit(onApply)}>
            <div className="field">
              <label>Stage name</label>
              <input {...registerApply("stageName", { required: "Stage name is required", minLength: 2 })} />
              {applyErrors.stageName && <small className="error">{applyErrors.stageName.message}</small>}
            </div>
            <div className="field">
              <label>Genre</label>
              <input placeholder="House, techno, afro house..." {...registerApply("genre", { required: "Genre is required" })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input {...registerApply("phone")} />
            </div>
            <div className="field">
              <label>Starting booking price (€)</label>
              <input type="number" min="0" step="0.01" {...registerApply("bookingPrice", { required: true })} />
            </div>
            <div className="field full">
              <label>Portrait image</label>
              <input type="hidden" {...registerApply("imageUrl")} />
              <ImageUpload
                value={watchApply("imageUrl")}
                onChange={(url) => setApplyValue("imageUrl", url, { shouldDirty: true })}
              />
            </div>
            <div className="field full">
              <label>Describe your services</label>
              <textarea
                placeholder="Style, experience, typical venues, what customers can expect..."
                {...registerApply("description", {
                  required: "Description is required",
                  minLength: { value: 20, message: "Please provide at least 20 characters" },
                })}
              />
              {applyErrors.description && <small className="error">{applyErrors.description.message}</small>}
            </div>
            <label className="consent-row full">
              <input
                type="checkbox"
                {...registerApply("acceptedRules", { required: "You must accept the rules and conditions" })}
              />
              <span>I have read and accept the artist rules and conditions.</span>
            </label>
            {applyErrors.acceptedRules && <small className="error full">{applyErrors.acceptedRules.message}</small>}
            <div className="full">
              <button className="btn" type="submit" disabled={applying}>
                {applying ? "Sending..." : "Send artist application"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

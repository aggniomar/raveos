import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { listArtistBookingInbox } from "../../services/artistBookingRequestService.js";
import ArtistRequests from "./ArtistRequests.jsx";

/** The page of an artist, in the public site. */
export default function MyArtistRequests() {
  const { t } = useLanguage();
  return (
    <section className="page">
      <header className="page-head">
        <h1>{t("officeRequests.mine")}</h1>
        <p className="lead">{t("officeRequests.mineIntro")}</p>
        <Link className="button" to="/book-artist#my-profile">{t("officeRequests.myProfile")}</Link>
      </header>
      <ArtistRequests readPage={listArtistBookingInbox} isArtist />
    </section>
  );
}

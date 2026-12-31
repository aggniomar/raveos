import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import FadeIn from "../components/FadeIn.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { INSTAGRAM } from "../data/club.js";

// Change this date with the text. The texts must say what the application really does: docs/ARCHITECTURE.md.
const UPDATED = "2026-12-30";

const PARTS = [
  {
    id: "data",
    title: "privacy.dataTitle",
    list: [
      "privacy.dataReservation", "privacy.dataAccount", "privacy.dataRequest", "privacy.dataArtist",
      "privacy.dataHistory", "privacy.dataLimits",
    ],
  },
  {
    id: "use",
    title: "privacy.useTitle",
    list: ["privacy.useReservation", "privacy.useRequest", "privacy.useAccount", "privacy.useNews"],
  },
  {
    id: "sharing",
    title: "privacy.sharingTitle",
    list: ["privacy.sharingTeam", "privacy.sharingArtist", "privacy.sharingPublic", "privacy.sharingHosts"],
  },
  {
    id: "whatsapp",
    title: "privacy.whatsappTitle",
    text: "privacy.whatsappText",
    list: ["privacy.whatsappReservation", "privacy.whatsappRequest", "privacy.whatsappAfter"],
  },
  { id: "pictures", title: "privacy.imagesTitle", text: "privacy.imagesText", list: ["privacy.imagesArtist"] },
  { id: "browser", title: "privacy.browserTitle", text: "privacy.browserText" },
  {
    id: "time",
    title: "privacy.timeTitle",
    list: [
      "privacy.timeTickets", "privacy.timeHistory", "privacy.timeAccount", "privacy.timeDeleted", "privacy.timeStageName",
    ],
  },
  { id: "rights", title: "privacy.rightsTitle", list: ["privacy.rightsAccount", "privacy.rightsOther"] },
];

export default function PrivacyPolicy() {
  const { t, formatDay } = useLanguage();
  const { hash } = useLocation();

  // The page loads after the browser has looked for the part named in the address.
  useEffect(() => {
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <section className="page">
      <FadeIn as="header" className="page-head">
        <h1>{t("privacy.title")}</h1>
        <p className="lead">{t("privacy.intro")}</p>
      </FadeIn>
      <div className="policy">
        <nav className="policy-contents" aria-label={t("privacy.contents")}>
          <ul>
            {[...PARTS, { id: "contact", title: "privacy.contactTitle" }].map((part) => (
              <li key={part.id}><a href={`#${part.id}`}>{t(part.title)}</a></li>
            ))}
          </ul>
        </nav>
        <article className="policy-text glass glass-box">
          <p>{t("privacy.updated", { date: formatDay(UPDATED) })}</p>
          {PARTS.map(({ id, title, text, list }) => (
            <section key={id} id={id}>
              <h2>{t(title)}</h2>
              {text && <p>{t(text)}</p>}
              {list && <ul>{list.map((item) => <li key={item}>{t(item)}</li>)}</ul>}
            </section>
          ))}
          <section id="contact">
            <h2>{t("privacy.contactTitle")}</h2>
            <p>{t("privacy.contactText")}</p>
            <a className="button" href={INSTAGRAM}>{t("privacy.contactAction")}</a>
          </section>
        </article>
      </div>
    </section>
  );
}

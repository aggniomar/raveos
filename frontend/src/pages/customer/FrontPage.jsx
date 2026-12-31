import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext.jsx";
import FadeIn from "../../components/FadeIn.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import SiteFooter from "../../components/SiteFooter.jsx";
import NextNight from "../../components/NextNight.jsx";

const VALUES = [
  ["home.valueDiversityTitle", "home.valueDiversityText"],
  ["home.valueExpressionTitle", "home.valueExpressionText"],
  ["home.valueGrowthTitle", "home.valueGrowthText"],
];

const SERVICES = [
  ["home.servicePartiesTitle", "home.servicePartiesText"],
  ["home.serviceProductionTitle", "home.serviceProductionText"],
  ["home.serviceDjTitle", "home.serviceDjText"],
  ["home.serviceManagementTitle", "home.serviceManagementText"],
  ["home.serviceMasterclassTitle", "home.serviceMasterclassText"],
  ["home.serviceLabelTitle", "home.serviceLabelText"],
  ["home.serviceEditingTitle", "home.serviceEditingText"],
  ["home.serviceTripsTitle", "home.serviceTripsText"],
];

const QUESTIONS = [
  ["home.faqReserveQuestion", "home.faqReserveAnswer"],
  ["home.faqAccountQuestion", "home.faqAccountAnswer"],
  ["home.faqPaymentQuestion", "home.faqPaymentAnswer"],
  ["home.faqHoldQuestion", "home.faqHoldAnswer"],
  ["home.faqRulesQuestion", "home.faqRulesAnswer"],
];

const TEAM = [
  { name: "Nizar Houar", role: "team.nizarHouar", photo: "/club/team-nizar.webp" },
  { name: "Aymane Chotbi", role: "team.aymaneChotbi", photo: "/club/team-aymane.webp" },
  { name: "Zainab Ibnmansour", role: "team.zainabIbnmansour", photo: "/club/team-zainab.webp" },
  { name: "Mohamed Arzou", role: "team.mohamedArzou", photo: "/club/team-mohamed.webp" },
  { name: "Hamza Baycha", role: "team.hamzaBaycha", photo: "/club/team-hamza.webp" },
  { name: "Wadiae Taiaa", role: "team.wadiaeTaiaa", photo: "/club/team-wadiae.webp" },
  { name: "Hind Mohdadi", role: "team.hindMohdadi", photo: "/club/team-hind.webp" },
  { name: "Abderahman Gayedi", role: "team.abderahmanGayedi", photo: "/club/team-abderahman.webp" },
];

export default function FrontPage() {
  const { t } = useLanguage();

  return (
    <div className="site">
      <SiteHeader />
      <main id="main">
        <FadeIn as="section" className="hero">
          <img
            className="hero-photo"
            src="/club/about-photo-2.webp"
            alt={t("photos.crowdLight")}
            width="1600"
            height="1181"
            // React 18 only knows the name in small letters.
            // eslint-disable-next-line react/no-unknown-property
            fetchpriority="high"
          />
          <div className="hero-content">
            <h1>{t("common.clubName")}</h1>
            <p className="hero-slogan">{t("home.slogan")}</p>
          </div>
          <NextNight />
        </FadeIn>
        <FadeIn as="section" className="section about">
          <div>
            <h2>{t("home.aboutTitle")}</h2>
            <p className="lead">{t("home.aboutText")}</p>
          </div>
          <img
            src="/club/gallery-1.webp"
            alt={t("photos.beams")}
            width="946"
            height="476"
            loading="lazy"
          />
        </FadeIn>
        <FadeIn as="section" className="section values">
          <h2>{t("home.valuesTitle")}</h2>
          <div className="values-list">
            {VALUES.map(([titleKey, textKey]) => (
              <article key={titleKey}>
                <h3>{t(titleKey)}</h3>
                <p>{t(textKey)}</p>
              </article>
            ))}
          </div>
        </FadeIn>
        <FadeIn as="section" className="section services">
          <div className="services-head">
            <h2>{t("home.servicesTitle")}</h2>
            <img
              src="/club/service-equipment.webp"
              alt={t("photos.stageGear")}
              width="1200"
              height="1175"
              loading="lazy"
            />
          </div>
          <ul>
            {SERVICES.map(([titleKey, textKey]) => (
              <li key={titleKey}>
                <h3>{t(titleKey)}</h3>
                <p>{t(textKey)}</p>
              </li>
            ))}
          </ul>
        </FadeIn>
        <FadeIn as="section" className="book">
          <img
            src="/club/hero-side1.webp"
            alt={t("photos.mixer")}
            width="1600"
            height="917"
            loading="lazy"
          />
          <div className="book-panel glass">
            <h2>{t("home.bookArtistTitle")}</h2>
            <p>{t("home.bookArtistText")}</p>
            <Link className="button" to="/book-artist">{t("home.bookArtistAction")}</Link>
          </div>
        </FadeIn>
        <FadeIn as="section" className="section team">
          <h2>{t("home.teamTitle")}</h2>
          <ul>
            {TEAM.map((member) => (
              <li key={member.name}>
                <img
                  src={member.photo}
                  alt={t("photos.portrait", { name: member.name })}
                  width="640"
                  height="689"
                  loading="lazy"
                />
                <h3>{member.name}</h3>
                <p>{t(member.role)}</p>
              </li>
            ))}
          </ul>
        </FadeIn>
        <FadeIn as="section" className="section faq">
          <h2>{t("home.faqTitle")}</h2>
          <div>
            {QUESTIONS.map(([questionKey, answerKey]) => (
              <details key={questionKey}>
                <summary>{t(questionKey)}</summary>
                <p>{t(answerKey)}</p>
              </details>
            ))}
          </div>
        </FadeIn>
      </main>
      <SiteFooter />
    </div>
  );
}

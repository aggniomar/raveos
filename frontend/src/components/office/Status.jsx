import { useLanguage } from "../../context/LanguageContext.jsx";

/** <Status of="ticketStatus" value="VALID" />: "of" is the group of texts. "strong" is for what waits for someone. */
export default function Status({ of, value, strong = value === "PENDING" }) {
  const { label } = useLanguage();
  return value ? <span className={strong ? "status status-strong" : "status"}>{label(of, value)}</span> : null;
}

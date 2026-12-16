import { Link } from "react-router-dom";

export default function BrandLogo({
  variant = "inline",
  to,
  showWordmark = false,
  subtitle,
}) {
  const image = <img src="/logo.webp" alt="Rave Club Morocco" />;
  const mark = (
    <div className={`brand-logo brand-logo-${variant}`}>
      {image}
      {showWordmark && (
        <div className="brand-logo-copy">
          <strong>RaveOS</strong>
          {subtitle && <small>{subtitle}</small>}
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link className="brand-logo-link" to={to} aria-label="Rave Club Morocco">
        {mark}
      </Link>
    );
  }

  return mark;
}

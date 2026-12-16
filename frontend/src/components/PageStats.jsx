import { Icon } from "./icons.jsx";

export function countBy(items, match) {
  return items.filter(match).length;
}

export function sumBy(items, valueOf) {
  return items.reduce((total, item) => total + Number(valueOf(item) || 0), 0);
}

export function money(value) {
  return `€${Number(value || 0).toLocaleString()}`;
}

export default function PageStats({ cards }) {
  return (
    <div className="kpi-grid">
      {cards.map((card) => (
        <div className="card kpi" key={card.label}>
          <div className="kpi-copy">
            <span>{card.label}</span>
            <strong>{card.value}</strong>
            {card.hint ? <div className="kpi-trend">{card.hint}</div> : null}
          </div>
          <div className={`icon-chip ${card.tone || "slate"}`}>
            <Icon name={card.icon} />
          </div>
        </div>
      ))}
    </div>
  );
}

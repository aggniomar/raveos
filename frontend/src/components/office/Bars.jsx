/** Months side by side: [{ name, value, text }]. The number stands over its bar, so nothing depends on the drawing. */
export function MonthBars({ items }) {
  const most = Math.max(...items.map((item) => item.value));
  return (
    <ol className="month-bars">
      {items.map(({ name, value, text }) => (
        <li key={name}>
          <strong>{text}</strong>
          <span className="month-bar" style={{ "--share": value / most }} aria-hidden="true" />
          <span>{name}</span>
        </li>
      ))}
    </ol>
  );
}

/** One line for each item, with its share of the largest: [{ name, value }]. */
export function LineBars({ items }) {
  const most = Math.max(...items.map((item) => item.value), 1);
  return (
    <dl className="line-bars">
      {items.map(({ name, value }, index) => (
        <div key={`${name}-${index}`}>
          <dt>{name}</dt>
          <dd>{value}</dd>
          <dd className="meter" aria-hidden="true"><span style={{ width: `${(value / most) * 100}%` }} /></dd>
        </div>
      ))}
    </dl>
  );
}

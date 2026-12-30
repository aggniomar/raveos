/** The numbers at the top of a page: [{ label, value, help }]. */
export default function Figures({ items }) {
  return (
    <dl className="figures">
      {items.map(({ label, value, help }) => (
        <div className="glass" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
          {help && <dd className="figure-help">{help}</dd>}
        </div>
      ))}
    </dl>
  );
}

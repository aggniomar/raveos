export default function Pager({ list }) {
  const { page, size, total, goTo } = list;
  if (total <= size) {
    return null;
  }
  return (
    <nav className="pager" aria-label="Pages">
      <button className="btn secondary" type="button" disabled={page === 0} onClick={() => goTo(page - 1)}>Previous</button>
      <span>{`${page * size + 1}–${Math.min(total, (page + 1) * size)} of ${total}`}</span>
      <button className="btn secondary" type="button" disabled={(page + 1) * size >= total} onClick={() => goTo(page + 1)}>Next</button>
    </nav>
  );
}

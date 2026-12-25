export default function Pagination({ list }) {
  const { page, totalPages, load, loading, error } = list;
  if (error) {
    return (
      <div role="alert">
        {error}
        <button className="text-button" onClick={() => load(page)}>Try again</button>
      </div>
    );
  }
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      <button className="text-button" disabled={loading || page <= 1} onClick={() => load(page - 1)}>Previous</button>
      <span>{page} / {totalPages}</span>
      <button className="text-button" disabled={loading || page >= totalPages} onClick={() => load(page + 1)}>Next</button>
    </nav>
  );
}

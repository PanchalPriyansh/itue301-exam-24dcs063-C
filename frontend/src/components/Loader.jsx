// Loading indicator used while API data or a lazy chunk is loading.
function Loader({ text = 'Loading…' }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__pulse" aria-hidden="true">
        <svg viewBox="0 0 64 24">
          <polyline points="0,12 18,12 24,3 31,21 37,8 42,12 64,12" />
        </svg>
      </span>
      <p>{text}</p>
    </div>
  );
}

export default Loader;

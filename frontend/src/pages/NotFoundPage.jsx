import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <main className="container page-body not-found">
      <p className="not-found__code">404</p>
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Go to MediSlot home
      </Link>
    </main>
  );
}

export default NotFoundPage;

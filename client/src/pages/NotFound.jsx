import { Link } from "react-router-dom";

export const NotFound = () => (
  <div className="vendor-not-found">
    <h1>Page not found</h1>
    <p>The page you're looking for doesn't exist.</p>
    <Link to="/">Back to home</Link>
  </div>
);

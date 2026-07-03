import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function HomePage() {
  const { user } = useAuth();

  return (
    <section className="hero">
      <h1>Memorize GRE Vocabulary</h1>
      <p>
        Study thousands of GRE words with a two-column workflow: learn on the left,
        review memorized words on the right.
      </p>
      <div className="hero-actions">
        {user ? (
          <>
            <Link className="btn btn-primary" to="/memorize">
              Start Memorizing
            </Link>
            <Link className="btn btn-secondary" to="/search">
              Search Words
            </Link>
          </>
        ) : (
          <Link className="btn btn-primary" to="/login">
            Login to Begin
          </Link>
        )}
      </div>
    </section>
  );
}

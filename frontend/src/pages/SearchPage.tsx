import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import type { Word } from "../types";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [results, setResults] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .getWords({ q: debouncedQuery, limit: 100 })
      .then((data) => {
        if (!cancelled) setResults(data.items);
      })
      .catch(() => {
        if (!cancelled) setError("Search failed. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  return (
    <section className="search-page">
      <h1>Search Words</h1>
      <input
        type="search"
        className="search-input"
        placeholder="Search by English word or Chinese translation..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />

      {loading && <p className="status-message">Searching...</p>}
      {error && <p className="error-text">{error}</p>}
      {!loading && debouncedQuery && results.length === 0 && (
        <p className="empty-state">No words found for "{debouncedQuery}".</p>
      )}

      <ul className="search-results">
        {results.map((word) => (
          <li key={word.id} className="search-result-item">
            <div>
              <strong>{word.word}</strong>
              <span className={`badge ${word.memorized ? "badge-memorized" : "badge-learning"}`}>
                {word.memorized ? "Memorized" : "Learning"}
              </span>
              <p className="translation-inline">{word.translation}</p>
            </div>
            <Link className="btn btn-secondary" to={`/memorize?wordId=${word.id}`}>
              Open in Memorize
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

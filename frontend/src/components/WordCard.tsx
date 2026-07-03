import type { Word } from "../types";

interface WordCardProps {
  word: Word;
  column: "learning" | "memorized";
  expanded: boolean;
  highlighted?: boolean;
  onToggle: () => void;
  onMemorize: () => void;
  onUnmemorize: () => void;
  onLike: () => void;
}

export function WordCard({
  word,
  column,
  expanded,
  highlighted = false,
  onToggle,
  onMemorize,
  onUnmemorize,
  onLike,
}: WordCardProps) {
  const isLearning = column === "learning";

  return (
    <article className={`word-card ${highlighted ? "word-card-highlighted" : ""}`}>
      <button type="button" className="word-card-header" onClick={onToggle}>
        <div className="word-title-row">
          <h3>{word.word}</h3>
          {word.liked && <span className="liked-badge" title="Liked">★</span>}
        </div>
        {expanded && word.pronunciation && (
          <span className="pronunciation">{word.pronunciation}</span>
        )}
        {!expanded && <span className="expand-hint">Click to expand</span>}
      </button>

      {expanded && (
        <div className="word-card-body">
          <p className="translation">
            <strong>释义：</strong>
            {word.translation}
          </p>
          {word.example_sentences.length > 0 && (
            <ul className="examples">
              {word.example_sentences.map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          )}

          <div className="word-actions">
            <button
              type="button"
              className={`btn btn-like ${word.liked ? "is-liked" : ""}`}
              onClick={onLike}
              aria-label={word.liked ? "Unlike" : "Like"}
              title={word.liked ? "Unlike" : "Like"}
            >
              {word.liked ? "❤️" : "🤍"}
            </button>
            {isLearning ? (
              <button type="button" className="btn btn-primary" onClick={onMemorize}>
                I know this
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={onUnmemorize}>
                Need more memorization
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

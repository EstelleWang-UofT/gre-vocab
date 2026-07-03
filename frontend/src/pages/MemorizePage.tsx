import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { ColumnHeader } from "../components/ColumnHeader";
import { WordCard } from "../components/WordCard";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import type { Word, WordStats } from "../types";

const LEARNING_PAGE_SIZE = 100;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function MemorizePage() {
  const [searchParams] = useSearchParams();
  const highlightId = Number(searchParams.get("wordId") || 0);

  const [stats, setStats] = useState<WordStats | null>(null);
  const [learningWords, setLearningWords] = useState<Word[]>([]);
  const [memorizedWords, setMemorizedWords] = useState<Word[]>([]);
  const [memorizedTotal, setMemorizedTotal] = useState(0);
  const [learningPage, setLearningPage] = useState(1);
  const [learningTotal, setLearningTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const debouncedFilter = useDebouncedValue(filterQuery, 300);

  const [expandedLearning, setExpandedLearning] = useState<Record<number, boolean>>({});
  const [expandedMemorized, setExpandedMemorized] = useState<Record<number, boolean>>({});

  const learningParentRef = useRef<HTMLDivElement>(null);

  const loadStats = useCallback(async () => {
    const data = await api.getStats();
    setStats(data);
  }, []);

  const loadMemorized = useCallback(async (query = "", letter: string | null = null) => {
    const data = await api.getWords({
      memorized: true,
      q: query,
      letter: letter ?? undefined,
      limit: 500,
    });
    setMemorizedWords(data.items);
    setMemorizedTotal(data.total);
  }, []);

  const loadLearning = useCallback(
    async (page: number, query = "", letter: string | null = null, append = false) => {
      const useLetterFilter = letter !== null;
      const data = await api.getWords({
        memorized: false,
        q: query,
        letter: letter ?? undefined,
        page,
        limit: useLetterFilter ? 500 : LEARNING_PAGE_SIZE,
      });
      setLearningTotal(data.total);
      setLearningWords((prev) => (append ? [...prev, ...data.items] : data.items));
      if (!append) {
        const defaults: Record<number, boolean> = {};
        data.items.forEach((word) => {
          defaults[word.id] = true;
        });
        setExpandedLearning(defaults);
      }
    },
    []
  );

  const refreshAll = useCallback(
    async (query = "", letter: string | null = null) => {
      setLoading(true);
      setError("");
      try {
        await Promise.all([
          loadStats(),
          loadLearning(1, query, letter, false),
          loadMemorized(query, letter),
        ]);
        setLearningPage(1);
      } catch {
        setError("Failed to load words. Is the backend running?");
      } finally {
        setLoading(false);
      }
    },
    [loadLearning, loadMemorized, loadStats]
  );

  useEffect(() => {
    refreshAll(debouncedFilter, selectedLetter);
  }, [debouncedFilter, selectedLetter, refreshAll]);

  const learningVirtualizer = useVirtualizer({
    count: learningWords.length,
    getScrollElement: () => learningParentRef.current,
    estimateSize: () => 260,
    overscan: 8,
    gap: 12,
    getItemKey: (index) => learningWords[index]?.id ?? index,
    measureElement: (element) => element.getBoundingClientRect().height,
  });

  useEffect(() => {
    learningVirtualizer.measure();
  }, [expandedLearning, learningWords, selectedLetter, learningVirtualizer]);

  useEffect(() => {
    learningParentRef.current?.scrollTo({ top: 0 });
  }, [selectedLetter, debouncedFilter]);

  const useVirtualLearningList = selectedLetter === null && learningTotal > LEARNING_PAGE_SIZE;
  const hasMoreLearning = !selectedLetter && learningWords.length < learningTotal;

  const loadMoreLearning = useCallback(async () => {
    if (!hasMoreLearning || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = learningPage + 1;
      await loadLearning(nextPage, debouncedFilter, selectedLetter, true);
      setLearningPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  }, [debouncedFilter, hasMoreLearning, loadLearning, learningPage, loadingMore, selectedLetter]);

  const updateWordEverywhere = useCallback((updated: Word) => {
    if (updated.memorized) {
      setLearningWords((prev) => prev.filter((w) => w.id !== updated.id));
      setMemorizedWords((prev) => [updated, ...prev.filter((w) => w.id !== updated.id)]);
      setExpandedMemorized((prev) => ({ ...prev, [updated.id]: false }));
    } else {
      setMemorizedWords((prev) => prev.filter((w) => w.id !== updated.id));
      setLearningWords((prev) => {
        const next = [updated, ...prev.filter((w) => w.id !== updated.id)];
        return next.sort((a, b) => a.word.localeCompare(b.word));
      });
      setExpandedLearning((prev) => ({ ...prev, [updated.id]: true }));
    }
  }, []);

  const patchWord = useCallback(
    async (word: Word, body: { memorized?: boolean; liked?: boolean }) => {
      const previousLearning = learningWords;
      const previousMemorized = memorizedWords;
      const previousStats = stats;

      const optimistic: Word = { ...word, ...body };
      if (body.memorized !== undefined) {
        optimistic.memorized = body.memorized;
        optimistic.memorized_at = body.memorized ? new Date().toISOString() : null;
        updateWordEverywhere(optimistic);
        if (stats) {
          const left = body.memorized ? stats.left - 1 : stats.left + 1;
          const right = body.memorized ? stats.right + 1 : stats.right - 1;
          const total = left + right;
          setStats({
            left,
            right,
            leftPct: total ? left / total : 0,
            rightPct: total ? right / total : 0,
          });
        }
      } else if (body.liked !== undefined) {
        if (word.memorized) {
          setMemorizedWords((prev) =>
            prev.map((item) => (item.id === word.id ? optimistic : item))
          );
        } else {
          setLearningWords((prev) =>
            prev.map((item) => (item.id === word.id ? optimistic : item))
          );
        }
      }

      try {
        const updated = await api.updateUserWord(word.id, body);
        updateWordEverywhere(updated);
        await loadStats();
      } catch {
        setLearningWords(previousLearning);
        setMemorizedWords(previousMemorized);
        setStats(previousStats);
        setError("Update failed. Please try again.");
      }
    },
    [learningWords, loadStats, memorizedWords, stats, updateWordEverywhere]
  );

  const statsReady = useMemo(() => {
    if (selectedLetter) {
      const left = learningTotal;
      const right = memorizedTotal;
      const total = left + right;
      return {
        left,
        right,
        leftPct: total ? left / total : 0,
        rightPct: total ? right / total : 0,
      };
    }
    return stats ?? { left: 0, right: 0, leftPct: 0, rightPct: 0 };
  }, [learningTotal, memorizedTotal, selectedLetter, stats]);

  const memorizedList = useMemo(() => memorizedWords, [memorizedWords]);

  if (loading) {
    return <div className="status-message">Loading vocabulary...</div>;
  }

  return (
    <section className="memorize-page">
      <div className="memorize-toolbar">
        <input
          type="search"
          placeholder="Filter words in both columns..."
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
        />
        <div className="letter-filter" role="group" aria-label="Filter by starting letter">
          <button
            type="button"
            className={`letter-btn ${selectedLetter === null ? "is-active" : ""}`}
            onClick={() => setSelectedLetter(null)}
          >
            All
          </button>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              type="button"
              className={`letter-btn ${selectedLetter === letter ? "is-active" : ""}`}
              onClick={() => setSelectedLetter(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}

      <div className="memorize-columns">
        <div className="memorize-column">
          <ColumnHeader
            title="Learning"
            count={statsReady.left}
            percentage={statsReady.leftPct}
          />
          <div
            ref={learningParentRef}
            className={useVirtualLearningList ? "virtual-list" : "scroll-list"}
          >
            {learningWords.length === 0 ? (
              <p className="empty-state">No learning words match this filter.</p>
            ) : useVirtualLearningList ? (
            <div
              style={{
                height: `${learningVirtualizer.getTotalSize()}px`,
                position: "relative",
              }}
            >
              {learningVirtualizer.getVirtualItems().map((virtualRow) => {
                const word = learningWords[virtualRow.index];
                if (!word) return null;
                return (
                  <div
                    key={word.id}
                    data-index={virtualRow.index}
                    ref={learningVirtualizer.measureElement}
                    className="virtual-row"
                    style={{
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <WordCard
                      word={word}
                      column="learning"
                      expanded={expandedLearning[word.id] ?? true}
                      highlighted={highlightId === word.id}
                      onToggle={() =>
                        setExpandedLearning((prev) => ({
                          ...prev,
                          [word.id]: !(prev[word.id] ?? true),
                        }))
                      }
                      onMemorize={() => patchWord(word, { memorized: true })}
                      onUnmemorize={() => patchWord(word, { memorized: false })}
                      onLike={() => patchWord(word, { liked: !word.liked })}
                    />
                  </div>
                );
              })}
            </div>
            ) : (
              learningWords.map((word) => (
                <WordCard
                  key={word.id}
                  word={word}
                  column="learning"
                  expanded={expandedLearning[word.id] ?? true}
                  highlighted={highlightId === word.id}
                  onToggle={() =>
                    setExpandedLearning((prev) => ({
                      ...prev,
                      [word.id]: !(prev[word.id] ?? true),
                    }))
                  }
                  onMemorize={() => patchWord(word, { memorized: true })}
                  onUnmemorize={() => patchWord(word, { memorized: false })}
                  onLike={() => patchWord(word, { liked: !word.liked })}
                />
              ))
            )}
          </div>
          {hasMoreLearning && (
            <button
              type="button"
              className="btn btn-secondary load-more-btn"
              onClick={loadMoreLearning}
              disabled={loadingMore}
            >
              {loadingMore ? "Loading..." : "Load more words"}
            </button>
          )}
        </div>

        <div className="memorize-column">
          <ColumnHeader
            title="Memorized"
            count={statsReady.right}
            percentage={statsReady.rightPct}
          />
          <div className="scroll-list">
            {memorizedList.length === 0 ? (
              <p className="empty-state">
                {selectedLetter
                  ? `No memorized words starting with "${selectedLetter}".`
                  : "No memorized words yet."}
              </p>
            ) : (
              memorizedList.map((word) => (
                <WordCard
                  key={word.id}
                  word={word}
                  column="memorized"
                  expanded={expandedMemorized[word.id] ?? false}
                  highlighted={highlightId === word.id}
                  onToggle={() =>
                    setExpandedMemorized((prev) => ({
                      ...prev,
                      [word.id]: !(prev[word.id] ?? false),
                    }))
                  }
                  onMemorize={() => patchWord(word, { memorized: true })}
                  onUnmemorize={() => patchWord(word, { memorized: false })}
                  onLike={() => patchWord(word, { liked: !word.liked })}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface User {
  id: number;
  username: string;
}

export interface Word {
  id: number;
  word: string;
  pronunciation: string;
  definition: string;
  translation: string;
  example_sentences: string[];
  memorized: boolean;
  liked: boolean;
  memorized_at: string | null;
}

export interface WordStats {
  left: number;
  right: number;
  leftPct: number;
  rightPct: number;
}

export interface WordsResponse {
  items: Word[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

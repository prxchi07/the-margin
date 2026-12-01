/*
  Retrieval for the AI assistant — the "R" in RAG (Retrieval-Augmented Generation).

  Instead of sending ALL your notes to the AI, we pick the few pieces most
  related to the question and send only those, with a number the AI cites
  ("[2]"). That keeps answers grounded in YOUR material and requests small.

  Ranking uses BM25, the classic search-engine formula:
    - a chunk scores higher when it contains the question's words often…
    - …especially RARE words (a word in every chunk, like "unit", tells us little)
    - …and long chunks don't win just by being long.
  Possible upgrade later: embeddings (vectors that match meaning, not just words).

  Pure functions, no network — easy to test.
*/

export type SourceDoc = { id: string; title: string; text: string };
export type Chunk = { docId: string; title: string; text: string };

const CHUNK_CHARS = 900;

// Common words that carry no meaning for search
const STOP_WORDS = new Set(
  "a an and are as at be by can do does for from how i in is it me my of on or so that the this to was what when where which who why will with you your about explain tell give".split(
    " ",
  ),
);

/** Lower-case words, without stop words; a trailing plural "s" is dropped ("joins" → "join"). */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((word) => !STOP_WORDS.has(word))
    .map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word));
}

/** Split each document into chunks of about CHUNK_CHARS, breaking at line ends where possible. */
export function chunkDocs(docs: SourceDoc[]): Chunk[] {
  const chunks: Chunk[] = [];
  for (const doc of docs) {
    let current = "";
    for (const line of doc.text.split("\n")) {
      // A single very long line is cut into pieces
      for (let start = 0; start < Math.max(line.length, 1); start += CHUNK_CHARS) {
        const piece = line.slice(start, start + CHUNK_CHARS);
        if (current.length + piece.length > CHUNK_CHARS && current.trim() !== "") {
          chunks.push({ docId: doc.id, title: doc.title, text: current.trim() });
          current = "";
        }
        current += piece + "\n";
      }
    }
    if (current.trim() !== "") chunks.push({ docId: doc.id, title: doc.title, text: current.trim() });
  }
  return chunks;
}

/**
 * The `limit` chunks that best match the query (BM25), best first.
 * Chunks with no matching word at all are never returned.
 */
export function retrieve(query: string, docs: SourceDoc[], limit = 6): Chunk[] {
  const queryWords = [...new Set(tokenize(query))];
  if (queryWords.length === 0) return [];

  const chunks = chunkDocs(docs);
  // Title words count too ("DBMS · Unit 2" should match a question about DBMS)
  const chunkWords = chunks.map((chunk) => tokenize(`${chunk.title} ${chunk.text}`));
  const averageLength = chunkWords.reduce((sum, words) => sum + words.length, 0) / Math.max(chunks.length, 1);

  // Document frequency: in how many chunks does each query word appear?
  const docFrequency = new Map<string, number>();
  for (const word of queryWords) {
    docFrequency.set(word, chunkWords.filter((words) => words.includes(word)).length);
  }

  const K1 = 1.5; // how fast repeated words stop adding score
  const B = 0.75; // how much long chunks are penalised
  const scored = chunks.map((chunk, index) => {
    const words = chunkWords[index];
    let score = 0;
    for (const word of queryWords) {
      const frequency = words.filter((w) => w === word).length;
      if (frequency === 0) continue;
      const df = docFrequency.get(word) ?? 0;
      const rarity = Math.log(1 + (chunks.length - df + 0.5) / (df + 0.5)); // "IDF": rare words weigh more
      score += (rarity * frequency * (K1 + 1)) / (frequency + K1 * (1 - B + (B * words.length) / averageLength));
    }
    return { chunk, score };
  });

  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.chunk);
}

const key = (slug) => `attract:best:${slug}`;

export function bestScore(slug) {
  try {
    return Number(localStorage.getItem(key(slug))) || 0;
  } catch {
    return 0;
  }
}

/** Returns true when the score is a new record. */
export function saveScore(slug, score) {
  if (score <= bestScore(slug)) {
    return false;
  }
  try {
    localStorage.setItem(key(slug), String(score));
  } catch {
    // Without storage the record only lasts on screen.
  }
  return true;
}

export const formatScore = (score) => score.toLocaleString('es-ES', { useGrouping: 'always' });

import { QUESTION_BANK } from '../constants/questions';
import { CategoryId, Player, QuestionItem } from '../types/game';

export const STARTING_LIVES = 10;
export const LIFE_PENALTY_WRONG = 1;

export function getActivePlayers(players: Player[]): Player[] {
  return players.filter((p) => !p.eliminated && p.lives > 0);
}

export function getFirstActiveTurnIndex(players: Player[]): number {
  const idx = players.findIndex((p) => !p.eliminated && p.lives > 0);
  return idx >= 0 ? idx : 0;
}

export function getNextActiveTurnIndexInRound(
  players: Player[],
  currentIndex: number
): number {
  for (let i = currentIndex + 1; i < players.length; i++) {
    if (!players[i].eliminated && players[i].lives > 0) {
      return i;
    }
  }
  return -1;
}

export function pickRandomCaptain(
  players: Player[],
  previousCaptainId?: string | null
): Player | null {
  const active = getActivePlayers(players);
  if (active.length === 0) return null;
  if (active.length === 1) return active[0];

  const pool =
    previousCaptainId && active.length > 2
      ? active.filter((p) => p.id !== previousCaptainId)
      : active;

  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}

export function getCategoryItems(category: CategoryId): QuestionItem[] {
  return QUESTION_BANK.filter((q) => q.category === category);
}

export function pickQuestionForCategory(
  category: CategoryId,
  usedIds: string[]
): QuestionItem {
  const categoryQuestions = getCategoryItems(category);
  const unused = categoryQuestions.filter((q) => !usedIds.includes(q.id));
  const pool = unused.length > 0 ? unused : categoryQuestions;
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

export function getSortedStandings(players: Player[]): Player[] {
  return [...players].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (b.lives !== a.lives) return b.lives - a.lives;
    if ((b.eliminatedRound ?? 0) !== (a.eliminatedRound ?? 0)) {
      return (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0);
    }
    return a.index - b.index;
  });
}

export function getWinners(players: Player[]): Player[] {
  if (players.length === 0) return [];
  const active = getActivePlayers(players);
  if (active.length > 0) {
    const topLives = Math.max(...active.map((p) => p.lives));
    return active.filter((p) => p.lives === topLives);
  }
  const sorted = getSortedStandings(players);
  return sorted.length > 0 ? [sorted[0]] : [];
}

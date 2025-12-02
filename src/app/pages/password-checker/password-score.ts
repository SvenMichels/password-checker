/**
 * Password scoring helpers
 * ------------------------
 * Pure, testable functions to compute a numeric password score
 * and a level mapping. No side-effects or network access.
 *
 * Usage:
 * import { computePreliminaryScore, computeFinalScore, mapScoreToLevel } from './password-score';
 */

export type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong' | 'breached';

/**
 * Maps a numeric score to a strength level.
 *
 * Rules:
 * - >= 80 => 'strong'
 * - >= 40 => 'medium'
 * - otherwise => 'weak'
 *
 * @param score - Numeric score (0-100)
 * @returns 'weak' | 'medium' | 'strong'
 */
export function mapScoreToLevel(score: number): Exclude<PasswordStrengthLevel, 'empty' | 'breached'> {
    if (score >= 80) return 'strong';
    if (score >= 40) return 'medium';
    return 'weak';
}

/**
 * Computes a preliminary score based on length and character variety.
 * This score provides immediate feedback before any optional breach check
 * (e.g. HIBP) completes.
 *
 * Scoring summary:
 * - Length: >=8, >=12, >=16 points
 * - Variety: bonuses for 2, 3 or 4 character classes
 * - Extra bonus when >=3 classes AND length >= 12
 *
 * Values are clamped to the 0..100 range.
 *
 * @param password - Plaintext password (only used for length and regex tests)
 * @param lowerCase - contains lowercase letters
 * @param upperCase - contains uppercase letters
 * @param number - contains digits
 * @param symbol - contains symbols
 * @returns Numeric score between 0 and 100
 */
export function computePreliminaryScore(
  password: string,
  lowerCase: boolean,
  upperCase: boolean,
  number: boolean,
  symbol: boolean,
): number {
    let score = 0;
    if (password.length >= 8) score += 20;
    if (password.length >= 12) score += 20;
    if (password.length >= 16) score += 10;

    const varietyCount = [
        lowerCase,
        upperCase,
        number,
        symbol,
    ].filter(Boolean).length;

    if (varietyCount >= 2) score += 10;
    if (varietyCount >= 3) score += 10;
    if (varietyCount === 4) score += 10;

    if (varietyCount >= 3 && password.length >= 12) {
        score += 10;
    }

    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return score;
}

/**
 * Computes the final score. Uses the same base logic as the
 * preliminary function, but applies a negative penalty for a
 * detected breach.
 *
 * @param password - Plaintext password (only used for length checks)
 * @param isBreached - true if the password was found in a breached database
 * @param lowerCase - contains lowercase letters
 * @param upperCase - contains uppercase letters
 * @param number - contains digits
 * @param symbol - contains symbols
 * @returns Numeric score between 0 and 100 (clamped)
 */
export function computeFinalScore(
  password: string,
  isBreached: boolean,
  lowerCase: boolean,
  upperCase: boolean,
  number: boolean,
  symbol: boolean,
): number {
    let score: number = 0;
    if (isBreached) score -= 50;
    if (password.length >= 8) score += 20;
    if (password.length >= 12) score += 20;
    if (password.length >= 16) score += 10;

    const varietyCount = [
        lowerCase,
        upperCase,
        number,
        symbol,
    ].filter(Boolean).length;
    score += varietyCount * 10;

    if (varietyCount >= 3 && password.length >= 12) {
        score += 10;
    }

    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return score;
}

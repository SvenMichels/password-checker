/**
 * Pure helper functions for password scoring. Keinerlei Seiteneffekte.
 */

export type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong' | 'breached';

export function mapScoreToLevel(score: number): Exclude<PasswordStrengthLevel, 'empty' | 'breached'> {
    if (score >= 80) return 'strong';
    if (score >= 40) return 'medium';
    return 'weak';
}

export function computePreliminaryScore(password: string, lowerCase: boolean, upperCase: boolean, number: boolean, symbol: boolean): number {
    let score = 0;
    if (password.length >= 8) score += 20;
    if (password.length >= 12) score += 20;
    if (password.length >= 16) score += 10;

    const varietyCount = [lowerCase, upperCase, number, symbol].filter(Boolean).length;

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

export function computeFinalScore(password: string, isBreached: boolean, lowerCase: boolean, upperCase: boolean, number: boolean, symbol: boolean): number {
    let score = 0;
    if (isBreached) score -= 50;
    if (password.length >= 8) score += 20;
    if (password.length >= 12) score += 20;
    if (password.length >= 16) score += 10;

    const varietyCount = [lowerCase, upperCase, number, symbol].filter(Boolean).length;
    score += varietyCount * 10;

    if (varietyCount >= 3 && password.length >= 12) {
        score += 10;
    }

    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return score;
}


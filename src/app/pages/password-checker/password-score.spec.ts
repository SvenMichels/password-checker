import { describe, it, expect } from 'vitest';
import { computePreliminaryScore, computeFinalScore, mapScoreToLevel } from './password-score';

function flagsFromPassword(p: string) {
    return {
        lowerCase: /[a-z]/.test(p),
        upperCase: /[A-Z]/.test(p),
        number: /\d/.test(p),
        symbol: /[^A-Za-z0-9]/.test(p),
    };
}

describe('password-score helpers', () => {
    it('preliminary: simple lower-case 8 chars', () => {
        const p = 'password';
        const f = flagsFromPassword(p);
        const pre = computePreliminaryScore(p, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(pre).toBe(20);
        const fin = computeFinalScore(p, false, f.lowerCase, f.upperCase, f.number, f.symbol);
        // computeFinalScore adds varietyCount * 10, so a single lowercase yields +10 -> 30 total
        expect(fin).toBe(30);
        expect(mapScoreToLevel(fin)).toBe('weak');
    });

    it('mixed example yields medium', () => {
        const p = 'Tr0ub4dor&3';
        const f = flagsFromPassword(p);
        const pre = computePreliminaryScore(p, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(pre).toBeGreaterThanOrEqual(40);
        const fin = computeFinalScore(p, false, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(mapScoreToLevel(fin)).toBe('medium');
    });

    it('long strong password is strong', () => {
        const p = 'Aa1!Aa1!Aa1!Aa1!';
        const f = flagsFromPassword(p);
        const pre = computePreliminaryScore(p, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(pre).toBeGreaterThanOrEqual(80);
        const fin = computeFinalScore(p, false, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(mapScoreToLevel(fin)).toBe('strong');
    });

    it('breached password penalized and clamped', () => {
        const p = 'password';
        const f = flagsFromPassword(p);
        const fin = computeFinalScore(p, true, f.lowerCase, f.upperCase, f.number, f.symbol);
        expect(fin).toBeGreaterThanOrEqual(0);
        expect(fin).toBeLessThanOrEqual(50);
    });

    it('mapScoreToLevel boundaries', () => {
        expect(mapScoreToLevel(40)).toBe('medium');
        expect(mapScoreToLevel(80)).toBe('strong');
        expect(mapScoreToLevel(39)).toBe('weak');
    });
});

import { Component, ChangeDetectionStrategy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong' | 'breached';

interface PasswordChecks {
    isBreached: boolean;
    minLength: boolean;
    lowerCase: boolean;
    upperCase: boolean;
    number: boolean;
    symbol: boolean;
}

@Component({
    selector: 'app-password-checker',
    imports: [
        CommonModule,
        ReactiveFormsModule,
    ],
    templateUrl: './password-checker.html',
    styleUrls: [ './password-checker.css' ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})

export class PasswordChecker {
    private readonly cdr = inject(ChangeDetectorRef);

    private async isPasswordBreached(password: string): Promise<boolean> {
        try {
            const encoder = new TextEncoder();
            const data = encoder.encode(password);
            const hashBuffer = await crypto.subtle.digest('SHA-1', data);
            const hashArray: number[] = Array.from(new Uint8Array(hashBuffer));
            const fullHash: string = hashArray
              .map((b: number): string => b.toString(16).padStart(2, '0'))
              .join('')
              .toUpperCase();

            const prefix: string = fullHash.slice(0, 5);
            const suffix: string = fullHash.slice(5);

            console.debug('[HIBP] fetching prefix:', prefix);

            const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
                headers: {
                    'Add-Padding': 'true',
                },
            });

            console.debug('[HIBP] response status:', response.status, 'ok:', response.ok);

            if (!response.ok) {
                console.error('HIBP request failed:', response.status, response.statusText);
                return false;
            }

            const body: string = await response.text();
            const lines: string[] = body.split('\n');

            for (const line of lines) {
                const [ hashSuffix ] = line.trim().split(':');
                if (hashSuffix === suffix) {
                    return true;
                }
            }

            return false;
        } catch (error) {
            console.error('HIBP error:', error);
            return false;
        }
    }

    passwordControl = new FormControl<string>('', { nonNullable: true });

    strengthScore: number = 0;
    strengthLevel: PasswordStrengthLevel = 'empty';

    checks: PasswordChecks = {
        isBreached: false,
        minLength: false,
        lowerCase: false,
        upperCase: false,
        number: false,
        symbol: false,
    };

    constructor() {
        console.debug('PasswordChecker constructed');
        this.passwordControl.valueChanges.subscribe((value: string): void => {
            this.evaluatePassword(value ?? '').then();
        });
    }

    // Map a numeric score to the level label
    private mapScoreToLevel(score: number): PasswordStrengthLevel {
        if (score >= 80) return 'strong';
        if (score >= 40) return 'medium';
        return 'weak';
    }

    // Preliminary score calculation used for immediate feedback before breach check
    private computePreliminaryScore(password: string, lowerCase: boolean, upperCase: boolean, number: boolean, symbol: boolean): number {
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

    // Final score calculation after breach check
    private computeFinalScore(password: string, isBreached: boolean, lowerCase: boolean, upperCase: boolean, number: boolean, symbol: boolean): number {
        let score = 0;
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

    private async evaluatePassword(password: string): Promise<void> {
        if (!password) {
            this.strengthScore = 0;
            this.strengthLevel = 'empty';
            this.checks = {
                isBreached: false,
                minLength: false,
                lowerCase: false,
                upperCase: false,
                number: false,
                symbol: false,
            };
            return;
        }

        const minLength: boolean = password.length >= 12;
        const lowerCase: boolean = /[a-z]/.test(password);
        const upperCase: boolean = /[A-Z]/.test(password);
        const number: boolean = /\d/.test(password);
        const symbol: boolean = /[^A-Za-z0-9]/.test(password);
        let isBreached: boolean = false;

        this.checks = {
            isBreached,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
        };

        const preliminaryScore = this.computePreliminaryScore(password, lowerCase, upperCase, number, symbol);
        this.strengthScore = preliminaryScore;
        this.strengthLevel = this.mapScoreToLevel(preliminaryScore);

        const currentPassword: string = password;

        const breached: boolean = await this.isPasswordBreached(currentPassword);

        if (this.passwordControl.value !== currentPassword) {
            return;
        }

        if (breached) {
            isBreached = true;
            this.checks = {
                ...this.checks,
                isBreached: true,
            };
        }

        this.checks = {
            isBreached,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
        };

        const finalScore = this.computeFinalScore(password, isBreached, lowerCase, upperCase, number, symbol);
        this.strengthScore = finalScore;

        if (isBreached) {
            this.strengthLevel = 'breached';
        } else {
            this.strengthLevel = this.mapScoreToLevel(finalScore);
        }

        try {
            this.cdr.markForCheck();
        } catch {
            // Ignore change detection errors
        }
    }

    get strengthLabel(): string {
        switch (this.strengthLevel) {
            case 'breached':
                return 'Breached';
            case 'weak':
                return 'Weak';
            case 'medium':
                return 'Medium';
            case 'strong':
                return 'Strong';
            default:
                return '…';
        }
    }

    get strengthDescription(): string {
        switch (this.strengthLevel) {
            case 'breached':
                return 'This password has been found in data breaches. Avoid using it.';
            case 'weak':
                return 'Better not use this in production. Add length and more character types.';
            case 'medium':
                return 'Okay for low-risk stuff. For real accounts: longer and more variety.';
            case 'strong':
                return 'Nice. This would be a solid candidate for real-world usage.';
            default:
                return 'Start typing to see the analysis.';
        }
    }
}

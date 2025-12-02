import { Component, ChangeDetectionStrategy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong' | 'breched';

interface PasswordChecks {
    isBreched: boolean;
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
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const fullHash = hashArray
              .map((b) => b.toString(16).padStart(2, '0'))
              .join('')
              .toUpperCase();

            const prefix = fullHash.slice(0, 5);
            const suffix = fullHash.slice(5);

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

            const body = await response.text();

            console.debug('[HIBP] response length:', body.length);

            const lines = body.split('\n');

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
        isBreched: false,
        minLength: false,
        lowerCase: false,
        upperCase: false,
        number: false,
        symbol: false,
    };

    constructor() {
        console.debug('PasswordChecker constructed');
        this.passwordControl.valueChanges.subscribe((value) => {
            this.evaluatePassword(value ?? '');
        });
    }

    private async evaluatePassword(password: string): Promise<void> {
        if (!password) {
            this.strengthScore = 0;
            this.strengthLevel = 'empty';
            this.checks = {
                isBreched: false,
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
        let isBreched: boolean = false;

        this.checks = {
            isBreched,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
        };


        let score: number = 0;
        if (password.length >= 8) score += 20;
        if (password.length >= 12) score += 20;
        if (password.length >= 16) score += 10;

        let varietyCount: number = [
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
        this.strengthScore = score;

        if (score >= 80) {
            this.strengthLevel = 'strong';
        } else if (score >= 40) {
            this.strengthLevel = 'medium';
        } else {
            this.strengthLevel = 'weak';
        }


        const currentPassword = password;

        const breached = await this.isPasswordBreached(currentPassword);

        // Falls der User inzwischen weitergetippt hat,
        // einfach nicht mehr updaten:
        if (this.passwordControl.value !== currentPassword) {
            return;
        }

        if (breached) {
            isBreched = true;

            // Checks-Objekt aktualisieren
            this.checks = {
                ...this.checks,
                isBreched: true,
            };

            // Score hart bestrafen + Label auf "breched"
            this.strengthScore = Math.max(0, this.strengthScore - 50);
            this.strengthLevel = 'breched';
        }

        this.checks = {
            isBreched,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
        };

        // Recompute final score (reuse variables to avoid redeclaration errors)
        score = 0;
        if (isBreched) score -= 50;
        if (password.length >= 8) score += 20;
        if (password.length >= 12) score += 20;
        if (password.length >= 16) score += 10;

        varietyCount = [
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
        this.strengthScore = score;

        if (score >= 80) {
            this.strengthLevel = 'strong';
        } else if (score >= 40) {
            this.strengthLevel = 'medium';
        } else {
            this.strengthLevel = 'weak';
        }

        // Force detection for OnPush after async work
        try {
            this.cdr.markForCheck();
        } catch {
            // noop - best effort
        }
    }

    get strengthLabel(): string {
        switch (this.strengthLevel) {
            case 'breched':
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
            case 'breched':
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

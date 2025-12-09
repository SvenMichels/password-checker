import { Component, ChangeDetectionStrategy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { computePreliminaryScore, computeFinalScore, mapScoreToLevel } from './password-score';
import { debounceTime } from 'rxjs/operators';

type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong' | 'breached';

interface PasswordChecks {
    isBreached: boolean;
    minLength: boolean;
    lowerCase: boolean;
    upperCase: boolean;
    number: boolean;
    symbol: boolean;
    isSecure?: boolean;
}

/**
 * PasswordChecker component
 *
 * Live analysis of a password: local checks (length, character variety)
 * plus an optional breach check against HIBP (k-anonymized query).
 */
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

    /**
     * Asynchronously checks whether a password appears in the HIBP database.
     * The password is hashed locally with SHA-1 and only the prefix is sent to the API.
     *
     * @param password - plaintext password
     * @returns true if the password was found in the HIBP response
     */
    private async isPasswordBreached(password: string): Promise<boolean> {
        try {
            const encoder = new TextEncoder();
            const data = encoder.encode(password);
            const hashBuffer: ArrayBuffer = await crypto.subtle.digest('SHA-1', data);
            const hashArray: number[] = Array.from(new Uint8Array(hashBuffer));
            const fullHash: string = hashArray
              .map((b: number): string => b.toString(16).padStart(2, '0'))
              .join('')
              .toUpperCase();

            const prefix: string = fullHash.slice(0, 5);
            const suffix: string = fullHash.slice(5);

            console.debug('[HIBP] fetching prefix:', prefix);

            const response: Response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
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

    /** Reactive form control for the password input */
    passwordControl = new FormControl<string>('', { nonNullable: true });

    /** Numeric score (0-100) of the current input */
    strengthScore: number = 0;

    /** Level label ('empty'|'weak'|'medium'|'strong'|'breached') */
    strengthLevel: PasswordStrengthLevel = 'empty';

    /** Individual checks (for the UI checklist) */
    checks: PasswordChecks = {
        isBreached: false,
        minLength: false,
        lowerCase: false,
        upperCase: false,
        number: false,
        symbol: false,
    } as PasswordChecks & { isSecure?: boolean };

    /**
     * Sets up the reactive form subscription to evaluate password strength with debounce.
     */
    constructor() {
        this.passwordControl.valueChanges
          .pipe(
            debounceTime(400),
          )
          .subscribe((value: string): void => {
              this.evaluatePassword(value ?? '').then();
          });
    }

    /**
     * Evaluates the password synchronously and asynchronously.
     * - Immediate: perform local checks and compute a preliminary score.
     * - Async: perform breach check and compute a final score afterward.
     *
     * @param password - plaintext password
     * @returns promise that resolves when both local and breach checks finish
     */
    private async evaluatePassword(password: string): Promise<void> {
        if (!password || password.trim().length === 0) {
            this.strengthScore = 0;
            this.strengthLevel = 'empty';
            this.checks = {
                isBreached: false,
                minLength: false,
                lowerCase: false,
                upperCase: false,
                number: false,
                symbol: false,
                isSecure: false,
            };

            try {
                this.cdr.markForCheck();
            } catch {
            }

            return;
        }

        const minLength: boolean = password.length >= 12;
        const lowerCase: boolean = /[a-z]/.test(password);
        const upperCase: boolean = /[A-Z]/.test(password);
        const number: boolean = /\d/.test(password);
        const symbol: boolean = /[^A-Za-z0-9]/.test(password);
        let isBreached: boolean = false;

        const varietyCount: number = [
            lowerCase,
            upperCase,
            number,
            symbol,
        ].filter(Boolean).length;
        const isSecure: boolean = password.length >= 12 && varietyCount >= 3;

        this.checks = {
            isBreached,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
            isSecure,
        } as PasswordChecks & { isSecure?: boolean };

        const preliminaryScore: number = computePreliminaryScore(password, lowerCase, upperCase, number, symbol);
        this.strengthScore = preliminaryScore;
        this.strengthLevel = mapScoreToLevel(preliminaryScore);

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
            } as PasswordChecks & { isSecure?: boolean };
        }

        this.checks = {
            isBreached,
            minLength,
            lowerCase,
            upperCase,
            number,
            symbol,
            isSecure,
        } as PasswordChecks & { isSecure?: boolean };

        const finalScore: number = computeFinalScore(password, isBreached, lowerCase, upperCase, number, symbol);

        if (isSecure && mapScoreToLevel(finalScore) === 'strong' && !isBreached) {
            this.strengthScore = 100;
            this.strengthLevel = 'strong';
        } else {
            this.strengthScore = finalScore;
            if (isBreached) {
                this.strengthLevel = 'breached';
                this.strengthScore = 0;
                this.checks.isSecure = false;
            } else {
                this.strengthLevel = mapScoreToLevel(finalScore);
            }
        }

        try {
            this.cdr.markForCheck();
        } catch {
            // no op, change detector might be destroyed already
        }
    }

    /**
     * Short label for the UI based on the current strength level.
     *
     * @returns translated label representing the current strength state
     */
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

    /**
     * Description for the UI based on the current strength level.
     *
     * @returns helper text guiding the user for the current strength state
     */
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

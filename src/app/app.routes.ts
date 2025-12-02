import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'password-checker',
    },
    {
        path: 'password-checker',
        loadComponent: () =>
          import('./pages/password-checker/password-checker')
            .then(m => m.PasswordChecker),
        title: 'PixelByte Password Checker',
    },
    {
        path: '**',
        redirectTo: 'password-checker',
    },
];

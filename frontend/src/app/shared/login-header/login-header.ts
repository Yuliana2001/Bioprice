import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login-header',
  imports: [RouterLink],
  templateUrl: './login-header.html',
  styleUrl: './login-header.css',
})
export class LoginHeader {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly errorMessage = signal<string | null>(null);

  protected signOut(): void {
    this.errorMessage.set(null);
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/ingresar'),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401 && error.url?.endsWith('/api/auth/logout')) {
          void this.router.navigate(['/ingresar'], { queryParams: { sesion: 'no-valida' } });
        } else {
          this.errorMessage.set('No se pudo cerrar la sesión. Inténtalo nuevamente.');
        }
      },
    });
  }
}

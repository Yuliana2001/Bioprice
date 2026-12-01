import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { LoginHeader } from './login-header';

describe('LoginHeader', () => {
  const auth = jasmine.createSpyObj<AuthService>('AuthService', ['logout']);

  beforeEach(() => {
    auth.logout.calls.reset();
    TestBed.configureTestingModule({
      imports: [LoginHeader],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  it('links to the dashboard and signs out', () => {
    auth.logout.and.returnValue(of({ message: 'Sesión cerrada.' }));
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    const fixture = TestBed.createComponent(LoginHeader);
    fixture.detectChanges();
    const header = fixture.nativeElement as HTMLElement;

    expect(header.querySelector('a')?.getAttribute('href')).toBe('/app/dashboard');
    header.querySelector('button')?.click();
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/ingresar');
  });

  it('shows a failure without reporting a successful logout', () => {
    auth.logout.and.returnValue(throwError(() => new HttpErrorResponse({ status: 503 })));
    const fixture = TestBed.createComponent(LoginHeader);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo cerrar la sesión');
  });
});

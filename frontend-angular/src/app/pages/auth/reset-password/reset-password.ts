import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/icon';
import { errorMessage } from '../../../shared/shop';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, IconComponent],
  templateUrl: './reset-password.html'
})
export class ResetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  private router = inject(Router);

  token = '';
  password = '';
  success = signal<string>('');
  error = signal<string>('');
  loading = signal<boolean>(false);

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      this.token = params['token'] || '';
    });
  }

  async onSubmit() {
    this.error.set('');
    this.success.set('');
    this.loading.set(true);

    if (!this.token) {
      this.error.set('This reset link is missing its token.');
      this.loading.set(false);
      return;
    }

    try {
      const res = await this.authService.resetPassword(this.token, this.password);
      this.success.set(res.message || 'Your password has been changed. Redirecting to sign in…');
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 3000);
    } catch (err) {
      this.error.set(errorMessage(err, 'Could not reset your password. The link may have expired.'));
    } finally {
      this.loading.set(false);
    }
  }
}

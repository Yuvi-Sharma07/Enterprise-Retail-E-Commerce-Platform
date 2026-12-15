import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/icon';
import { errorMessage } from '../../../shared/shop';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './forgot-password.html'
})
export class ForgotPasswordComponent {
  private authService = inject(AuthService);

  email = '';
  success = signal<string>('');
  error = signal<string>('');
  loading = signal<boolean>(false);

  async onSubmit() {
    this.error.set('');
    this.success.set('');
    this.loading.set(true);
    try {
      const res = await this.authService.forgotPassword(this.email);
      this.success.set(res.message || 'If that email has an account, a reset link is on its way.');
    } catch (err) {
      this.error.set(errorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }
}

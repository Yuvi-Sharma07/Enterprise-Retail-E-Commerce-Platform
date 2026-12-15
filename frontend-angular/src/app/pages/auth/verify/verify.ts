import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/icon';
import { errorMessage } from '../../../shared/shop';

@Component({
  selector: 'app-verify',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './verify.html'
})
export class VerifyComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  status = signal<'verifying' | 'success' | 'error'>('verifying');
  message = signal<string>('Verifying your email…');

  ngOnInit() {
    this.route.queryParams.subscribe(async (params) => {
      const token = params['token'];
      if (!token) {
        this.status.set('error');
        this.message.set('This verification link is missing its token.');
        return;
      }
      try {
        const res = await this.authService.verifyEmail(token);
        this.status.set('success');
        this.message.set(res.message || 'Your email is verified. You can sign in now.');
      } catch (err) {
        this.status.set('error');
        this.message.set(errorMessage(err, 'This verification link is invalid or has expired.'));
      }
    });
  }
}

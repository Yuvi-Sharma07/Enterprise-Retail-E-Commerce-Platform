import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/icon';
import { errorMessage } from '../../../shared/shop';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './login.html'
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly demoAccounts = [
    { label: 'Customer', email: 'customer@ecomm.com', password: 'customer123' },
    { label: 'Admin', email: 'admin@ecomm.com', password: 'admin123' },
    { label: 'Warehouse', email: 'manager@ecomm.com', password: 'manager123' },
    { label: 'Supplier', email: 'supplier@ecomm.com', password: 'supplier123' },
  ];

  email = '';
  password = '';
  error = signal<string>('');
  loading = signal<boolean>(false);

  async onSubmit() {
    this.error.set('');
    this.loading.set(true);
    try {
      const user = await this.authService.login(this.email, this.password);
      if (user.roles.includes('ROLE_ADMIN')) {
        this.router.navigate(['/admin']);
      } else if (user.roles.includes('ROLE_WAREHOUSE_MANAGER')) {
        this.router.navigate(['/warehouse']);
      } else if (user.roles.includes('ROLE_SUPPLIER')) {
        this.router.navigate(['/supplier']);
      } else {
        this.router.navigate(['/']);
      }
    } catch (err) {
      this.error.set(errorMessage(err, 'Incorrect email or password.'));
    } finally {
      this.loading.set(false);
    }
  }

  useDemo(account: { email: string; password: string }) {
    this.email = account.email;
    this.password = account.password;
    this.error.set('');
  }
}

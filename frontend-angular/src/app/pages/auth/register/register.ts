import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../shared/icon';
import { errorMessage } from '../../../shared/shop';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './register.html'
})
export class RegisterComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly roles = [
    { value: 'CUSTOMER', label: 'Shopper', description: 'Browse and buy products' },
    { value: 'SUPPLIER', label: 'Supplier', description: 'Fulfil purchase orders' },
    { value: 'WAREHOUSE_MANAGER', label: 'Warehouse', description: 'Manage stock' },
  ];

  email = '';
  password = '';
  role = 'CUSTOMER';
  firstName = '';
  lastName = '';
  phone = '';
  address = '';

  success = signal<string>('');
  error = signal<string>('');
  loading = signal<boolean>(false);

  async onSubmit() {
    this.error.set('');
    this.success.set('');
    this.loading.set(true);

    try {
      const payload: any = {
        email: this.email,
        password: this.password,
        role: this.role
      };

      if (this.role === 'CUSTOMER') {
        payload.firstName = this.firstName;
        payload.lastName = this.lastName;
        payload.phone = this.phone;
        payload.address = this.address;
      }

      const res = await this.authService.register(payload);
      this.success.set(res.message || 'Account created. Check your email to verify it, then sign in.');
      
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 6000);
    } catch (err) {
      this.error.set(errorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      this.loading.set(false);
    }
  }
}

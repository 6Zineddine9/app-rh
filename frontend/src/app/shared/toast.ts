import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  template: `
    @if (toast.message(); as m) {
      <div class="toast" role="status">{{ m }}</div>
    }
  `,
  styles: `
    .toast {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 2000;
      padding: 12px 20px;
      background: #15803d;
      color: #fff;
      font-weight: 600;
      border-radius: 8px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
    }
  `,
})
export class Toast {
  toast = inject(ToastService);
}

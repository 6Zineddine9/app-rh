import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  host: { '(document:keydown.escape)': 'dismissed.emit()' },
  template: `
    <div class="backdrop" (click)="dismissed.emit()">
      <div class="dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <h2>{{ title() }}</h2>
        <p class="message">{{ message() }}</p>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <div class="actions">
          @if (!blocked()) {
            <button class="btn btn-danger" type="button" [disabled]="busy()" (click)="confirmed.emit()">
              {{ busy() ? 'Suppression…' : confirmLabel() }}
            </button>
          }
          <button class="btn btn-secondary" type="button" (click)="dismissed.emit()">
            {{ blocked() ? 'Fermer' : 'Annuler' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(17, 24, 39, 0.5);
    }
    .dialog {
      width: min(440px, calc(100vw - 32px));
      padding: 24px;
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
    }
    h2 { margin: 0 0 12px; font-size: 1.2rem; }
    .message { margin: 0 0 16px; color: #374151; line-height: 1.5; }
    .actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 8px; }
  `,
})
export class ConfirmDialog {
  title = input.required<string>();
  message = input.required<string>();
  confirmLabel = input('Supprimer');
  blocked = input(false);
  busy = input(false);
  error = input<string | null>(null);

  confirmed = output<void>();
  dismissed = output<void>();
}

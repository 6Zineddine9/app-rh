import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Rejects empty values and values made only of spaces. */
export function notBlank(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').trim() ? null : { required: true };
}

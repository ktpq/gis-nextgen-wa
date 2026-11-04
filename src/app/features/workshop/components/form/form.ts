import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-form',
  imports: [ReactiveFormsModule],
  templateUrl: './form.html',
  styleUrl: './form.scss',
})
export class Form {
  fb = inject(FormBuilder);

  expenseForm = this.fb.group({
    name: ['', Validators.required],
    amount: [0, [
      Validators.required,
      Validators.min(1),
    ]],
  });

  expenseFormValues = toSignal(this.expenseForm.valueChanges, {
    initialValue: this.expenseForm.value
  });

  readonly expenses = signal<{ name: string; amount: number }[]>([]);

  submitForm(): void {
    if (this.expenseForm.invalid) {
      return;
    }

    const values = this.expenseFormValues();
    const name = values.name;
    const amount = values.amount;

    if (name == null || amount == null) {
      return;
    }

    this.expenses.update(items => [...items, { name, amount }]);
  }
}

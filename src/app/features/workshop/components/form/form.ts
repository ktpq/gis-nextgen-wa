import { Component, inject, signal, computed } from '@angular/core';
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
    category: ['', Validators.required],
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    amount: [0, [
      Validators.required,
      Validators.min(Number.MIN_VALUE),
    ]],
  });

  expenseFormValues = toSignal(this.expenseForm.valueChanges, {
    initialValue: this.expenseForm.value
  });

  readonly expenses = signal<{ name: string; amount: number; category: string }[]>([]);

  readonly totalAmount = computed(() =>
  this.expenses().reduce((total, expense) => total + expense.amount, 0)
  );

  readonly submitted = signal(false);

  submitForm(): void {
    this.submitted.set(true);

    if (this.expenseForm.invalid) {
      return;
    }

    const { name, amount, category } = this.expenseFormValues();

    if (name == null || amount == null || category == null) {
      return;
    }

    this.expenses.update(items => [...items, { name, amount, category }]);
    this.submitted.set(false);
    this.expenseForm.reset({ name: '', amount: 0, category: '' });
  }
}

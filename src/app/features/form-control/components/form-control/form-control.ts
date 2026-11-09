import { Component, inject, signal, computed } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

type Employee = {
  id: number
  name: string
  email: string
  phone: string
  startDate: string
  teams: string
  position: string
  note: string
}

// compares 'YYYY-MM-DD' strings so the result does not shift with the browser timezone
function notPastDate(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;

  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');

  return control.value < today ? { pastDate: true } : null;
}

@Component({
  selector: 'app-form-control',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './form-control.html',
  styleUrl: './form-control.scss',
})
export class FormControl {
  private fb = inject(FormBuilder)
  private nextId = 1;

  teamOptions = ['Designer', 'Engineer', 'Marketing', 'Programmer'];

  employees = signal<Employee[]>([]);
  search = signal<string>("");
  selectedTeams = signal<string[]>([]);

  filterEmployees = computed(() => {
    const keyword = this.search().trim().toLowerCase();
    const teams = this.selectedTeams();

    return this.employees().filter(e => {
      const matchKeyword =
        !keyword ||
        e.name.toLowerCase().includes(keyword) ||
        e.position.toLowerCase().includes(keyword) ||
        e.email.toLowerCase().includes(keyword);

      const matchTeam = teams.length === 0 || teams.includes(e.teams);

      return matchKeyword && matchTeam;
    })
  })

  teamCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const team of this.teamOptions) counts[team] = 0;

    for (const e of this.employees()) {
      counts[e.teams] = (counts[e.teams] ?? 0) + 1;
    }
    return counts;
  })

  myForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(5)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{3}-\d{3}-\d{4}$/)]],
    startDate: ['', [Validators.required, notPastDate]],
    teams: ['', [Validators.required]],
    position: ['', [Validators.required]],
    note: ['']
  })

  onSubmit(){
    // Form Invalid => Show Error
    if (this.myForm.invalid){
      this.myForm.markAllAsTouched()
      return;
    }

    // Form Valid => Submit and Save
    const newEmployee: Employee = {
      id: this.nextId++,
      ...this.myForm.getRawValue()
    };

    this.employees.update(employees => [...employees, newEmployee])
    this.resetForm()
  }


  onSearch(event: Event){
    this.search.set((event.target as HTMLInputElement).value);
  }

  toggleTeam(team: string){
    this.selectedTeams.update(selected =>
      selected.includes(team)
        ? selected.filter(t => t !== team)
        : [...selected, team]
    )
  }

  clearFilters(){
    this.search.set('');
    this.selectedTeams.set([]);
  }

  deleteEmployee(id: number){
    this.employees.update(employees => employees.filter(e => e.id !== id))
  }

  resetForm(){
    this.myForm.reset();
  }

  get mf(){
    return this.myForm.controls
  }
}

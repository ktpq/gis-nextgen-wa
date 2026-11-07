import { Component, inject, signal, computed } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

// Custom validator ระดับฟิลด์เดียว: รับ parameter ได้เพราะเราคืนฟังก์ชันออกมา (validator factory)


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

@Component({
  selector: 'app-form-control',
  imports: [ReactiveFormsModule],
  templateUrl: './form-control.html',
  styleUrl: './form-control.scss',
})
export class FormControl {
  private fb = inject(FormBuilder)

  employees = signal<Employee[]>([]);
  filterEmployees = computed(() => {
    // search filter
    const keyword = this.search().trim().toLowerCase();
    if (!keyword) return this.employees();
    
    

    return this.employees().filter(e => 
      e.name.toLowerCase().includes(keyword) ||
      e.position.toLowerCase().includes(keyword) ||
      e.email.toLowerCase().includes(keyword)
    )
  })

  search = signal<string>("");
  teamFilter = signal<string[]>([]);

  
  
  myForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(5)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{3}-\d{3}-\d{4}$/)]],
    startDate: ['', [Validators.required]],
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
      id: this.employees().length + 1,
      ...this.myForm.getRawValue()
    };

    this.employees.update(employees => [...employees, newEmployee])
  }

  onSearch(event: Event){
    this.search.set((event.target as HTMLInputElement).value);
  }

  filterTeam(team: string){
    if (this.teamFilter().includes(team)){
      this.teamFilter.update(teams => teams.filter(t => t !== team))
    } else {
      this.teamFilter.update(teams => [...teams, team])
    }
    console.log(this.teamFilter());
  }

  deleteEmployee(id: number){
    this.employees.update(employees => employees.filter(e => e.id !== id))
  }

  get mf(){
    return this.myForm.controls
  }
}

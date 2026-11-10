import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MOCK_REQUESTS,
  MOCK_USERS,
  ROLE_LABEL,
  User,
  UserRole,
  thaiDate,
} from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';

/** บทบาทที่หน้านี้ดูแล — ประชาชนสมัครเองจากหน้าสมัครสมาชิก จึงไม่อยู่ที่นี่ */
type ManagedRole = Exclude<UserRole, 'User'>;

const MANAGED_ROLES: ManagedRole[] = ['Admin', 'Technician'];

@Component({
  selector: 'app-user-accounts',
  imports: [ReactiveFormsModule, EmptyState],
  templateUrl: './user-accounts.html',
  styleUrl: './user-accounts.scss',
})
export class UserAccounts {
  private fb = inject(FormBuilder);

  readonly roleLabel = ROLE_LABEL;
  readonly managedRoles = MANAGED_ROLES;

  activeRole = signal<ManagedRole>('Technician');
  users = signal<User[]>(MOCK_USERS.filter((u) => u.role !== 'User'));

  modalOpen = signal(false);
  editingId = signal<number | null>(null);
  deletingId = signal<number | null>(null);

  accountForm = this.fb.nonNullable.group({
    role: 'Technician' as ManagedRole,
    name: ['', [Validators.required, Validators.minLength(5)]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{3}-\d{3}-\d{4}$/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(8)]],
  });

  get af() {
    return this.accountForm.controls;
  }

  tabs = computed(() =>
    MANAGED_ROLES.map((role) => ({
      role,
      label: ROLE_LABEL[role],
      count: this.users().filter((u) => u.role === role).length,
    })),
  );

  visible = computed(() => this.users().filter((u) => u.role === this.activeRole()));

  deletingUser = computed(() => this.users().find((u) => u.id === this.deletingId()) ?? null);

  isEditing = computed(() => this.editingId() !== null);

  /** จำนวนงานที่ช่างคนนั้นถืออยู่ — ใช้ทั้งในตารางและเงื่อนไขปุ่มลบ */
  activeJobs(userId: number): number {
    return MOCK_REQUESTS.filter((r) => r.technicianId === userId && r.status === 'InProgress')
      .length;
  }

  joinedOn(user: User): string {
    return thaiDate(user.createdAt);
  }

  initial(user: User): string {
    return user.name.charAt(0);
  }

  switchTab(role: ManagedRole) {
    this.activeRole.set(role);
  }

  openAdd() {
    this.editingId.set(null);
    this.accountForm.reset({
      role: this.activeRole(),
      name: '',
      phone: '',
      email: '',
      password: '',
    });
    this.af.password.addValidators(Validators.required);
    this.af.password.updateValueAndValidity();
    this.modalOpen.set(true);
  }

  openEdit(user: User) {
    this.editingId.set(user.id);
    this.accountForm.reset({
      role: user.role as ManagedRole,
      name: user.name,
      phone: user.phone,
      email: user.email,
      password: '',
    });
    // แก้ไขบัญชีไม่ต้องกรอกรหัสผ่านใหม่
    this.af.password.removeValidators(Validators.required);
    this.af.password.updateValueAndValidity();
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
    this.editingId.set(null);
  }

  save() {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }

    const value = this.accountForm.getRawValue();
    const editingId = this.editingId();

    if (editingId !== null) {
      this.users.update((list) =>
        list.map((u) =>
          u.id === editingId
            ? { ...u, role: value.role, name: value.name, phone: value.phone, email: value.email }
            : u,
        ),
      );
    } else {
      const nextId = Math.max(...this.users().map((u) => u.id), ...MOCK_USERS.map((u) => u.id)) + 1;
      this.users.update((list) => [
        ...list,
        {
          id: nextId,
          name: value.name,
          email: value.email,
          phone: value.phone,
          role: value.role,
          createdAt: new Date().toISOString().slice(0, 19),
        },
      ]);
      this.activeRole.set(value.role);
    }

    this.closeModal();
  }

  askDelete(user: User) {
    this.deletingId.set(user.id);
  }

  cancelDelete() {
    this.deletingId.set(null);
  }

  confirmDelete() {
    const id = this.deletingId();
    if (id === null) return;

    this.users.update((list) => list.filter((u) => u.id !== id));
    this.deletingId.set(null);
  }
}

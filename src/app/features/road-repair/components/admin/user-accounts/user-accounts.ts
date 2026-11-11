import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ManagedRole, UserListItem, UserService } from '../../../../../core';
import { ROLE_LABEL, thaiDate } from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { SkeletonList } from '../../shared/skeleton-list/skeleton-list';

const MANAGED_ROLES: ManagedRole[] = ['Admin', 'Technician'];

@Component({
  selector: 'app-user-accounts',
  imports: [ReactiveFormsModule, EmptyState, SkeletonList],
  templateUrl: './user-accounts.html',
  styleUrl: './user-accounts.scss',
})
export class UserAccounts {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  readonly roleLabel = ROLE_LABEL;
  readonly managedRoles = MANAGED_ROLES;

  activeRole = signal<ManagedRole>('Technician');
  includeInactive = signal(false);

  users = signal<UserListItem[]>([]);
  isLoading = signal(false);
  errorMessage = signal('');

  modalOpen = signal(false);
  editingId = signal<number | null>(null);
  isSaving = signal(false);
  /** error ที่เกิดใน modal เช่น อีเมลซ้ำ — แยกจาก error ของตาราง */
  formError = signal('');

  /** บัญชีที่กำลังถามยืนยันว่าจะปิด/เปิดการใช้งาน */
  togglingId = signal<number | null>(null);
  isToggling = signal(false);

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

  /**
   * จำนวนในแท็บนับจากรายชื่อที่โหลดมา
   *
   * API คืนทั้ง Admin และ Technician มาพร้อมกันเมื่อไม่ได้ระบุ role
   * จึงโหลดครั้งเดียวแล้วแบ่งแท็บในเครื่อง ไม่ต้องยิงใหม่ตอนสลับแท็บ
   */
  tabs = computed(() =>
    MANAGED_ROLES.map((role) => ({
      role,
      label: ROLE_LABEL[role],
      count: this.users().filter((u) => u.role === role).length,
    })),
  );

  visible = computed(() => this.users().filter((u) => u.role === this.activeRole()));

  togglingUser = computed(() => this.users().find((u) => u.id === this.togglingId()) ?? null);

  isEditing = computed(() => this.editingId() !== null);

  constructor() {
    this.load();
  }

  joinedOn(user: UserListItem): string {
    return thaiDate(user.createdAt);
  }

  initial(user: UserListItem): string {
    return user.name.charAt(0);
  }

  switchTab(role: ManagedRole) {
    this.activeRole.set(role);
  }

  toggleInactive(event: Event) {
    this.includeInactive.set((event.target as HTMLInputElement).checked);
    this.load();
  }

  load() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.userService.list({ includeInactive: this.includeInactive() }).subscribe({
      next: (result) => {
        this.users.set(result.items);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message ?? 'โหลดรายชื่อผู้ใช้ไม่สำเร็จ');
      },
    });
  }

  openAdd() {
    this.editingId.set(null);
    this.formError.set('');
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

  openEdit(user: UserListItem) {
    this.editingId.set(user.id);
    this.formError.set('');
    this.accountForm.reset({
      role: user.role,
      name: user.name,
      phone: user.phone ?? '',
      email: user.email,
      password: '',
    });
    // แก้ไขบัญชีไม่ต้องกรอกรหัสผ่านใหม่ (API ไม่มีช่องให้ตั้งรหัสตอนแก้ไข)
    this.af.password.removeValidators(Validators.required);
    this.af.password.updateValueAndValidity();
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
    this.editingId.set(null);
    this.formError.set('');
  }

  save() {
    if (this.accountForm.invalid || this.isSaving()) {
      this.accountForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.formError.set('');

    const { role, name, phone, email, password } = this.accountForm.getRawValue();
    const editingId = this.editingId();

    const request$ =
      editingId !== null
        ? this.userService.update(editingId, { role, name, phone, email })
        : this.userService.create({ role, name, phone, email, password });

    request$.subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.upsert(saved);

        // พาไปแท็บของบทบาทที่เพิ่งบันทึก ไม่งั้นบันทึกแล้วไม่เห็นผล
        this.activeRole.set(saved.role);
        this.closeModal();
      },
      error: (err) => {
        this.isSaving.set(false);

        // ข้อความจาก backend เป็นภาษาไทยที่อ่านได้เลย เช่น "อีเมลนี้ถูกใช้งานแล้ว"
        // หรือ "ช่างคนนี้ยังมีงานค้างอยู่ 2 งาน" ตอนพยายามเปลี่ยนบทบาท
        this.formError.set(err?.error?.message ?? 'บันทึกบัญชีไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      },
    });
  }

  askToggleActive(user: UserListItem) {
    this.errorMessage.set('');
    this.togglingId.set(user.id);
  }

  cancelToggle() {
    this.togglingId.set(null);
  }

  confirmToggleActive() {
    const user = this.togglingUser();
    if (!user || this.isToggling()) return;

    this.isToggling.set(true);

    this.userService.setActive(user.id, !user.isActive).subscribe({
      next: (saved) => {
        this.isToggling.set(false);
        this.togglingId.set(null);

        // ปิดการใช้งานขณะที่ไม่ได้ติ๊ก "แสดงบัญชีที่ปิดการใช้งาน"
        // แถวนั้นต้องหายออกจากตาราง ให้ตรงกับสิ่งที่ API จะคืนครั้งหน้า
        if (!saved.isActive && !this.includeInactive()) {
          this.users.update((list) => list.filter((u) => u.id !== saved.id));
          return;
        }

        this.upsert(saved);
      },
      error: (err) => {
        this.isToggling.set(false);
        this.togglingId.set(null);

        // backend กันไว้หลายด่าน เช่น ปิดบัญชีตัวเองไม่ได้ ต้องเหลือแอดมินอย่างน้อย 1 คน
        // หรือช่างยังมีงานค้าง — ทุกด่านตอบ 409 พร้อมข้อความไทยที่แสดงได้เลย
        this.errorMessage.set(err?.error?.message ?? 'เปลี่ยนสถานะบัญชีไม่สำเร็จ');
      },
    });
  }

  /** แทนที่แถวเดิมถ้ามีอยู่แล้ว ไม่งั้นเพิ่มเข้าไป */
  private upsert(user: UserListItem) {
    this.users.update((list) => {
      const exists = list.some((u) => u.id === user.id);
      return exists ? list.map((u) => (u.id === user.id ? user : u)) : [...list, user];
    });
  }
}

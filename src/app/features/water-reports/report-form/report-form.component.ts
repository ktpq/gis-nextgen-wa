import { HttpErrorResponse } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideMapPin, LucideSave } from '@lucide/angular';
import { WaterReportsService } from '../../../services/water-reports.service';
import { REPORT_STATUSES } from '../../../shared/constants/water-report-reference';
import { ApiValidationProblem } from '../../../types/api-validation-problem';
import {
  CreateWaterReportRequest,
  CreateWaterReportResponse,
  UpdateWaterReportRequest,
} from '../../../types/water-report';
import { MapLocation } from '../../../types/map-location';
import { ReportMapComponent } from '../../../shared/components/report-map/report-map.component';
import { hasValidReportLocation } from '../../../shared/utils/water-report-location';
import { provinceForBoundary } from '../../../shared/utils/province-boundary';
import { ProvincesService } from '../../../services/provinces.service';
import { ProvinceReference, ProvinceQueryResponse } from '../../../types/province';
import { CategoriesService } from '../../../services/categories.service';
import { CategoryReference } from '../../../types/category';
import { Observable, Subscription, timeout } from 'rxjs';

@Component({
  selector: 'app-report-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DecimalPipe,
    LucideArrowLeft,
    LucideMapPin,
    LucideSave,
    ReportMapComponent,
  ],
  templateUrl: './report-form.component.html',
})
export class ReportFormComponent implements OnInit {
  @ViewChild('latitudeInput') private latitudeInput?: ElementRef<HTMLInputElement>;
  private readonly reportsService = inject(WaterReportsService);
  private readonly provincesService = inject(ProvincesService);
  private readonly categoriesService = inject(CategoriesService);
  private provinceRequest?: Subscription;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly provinces = signal<ProvinceReference[]>([]);
  readonly categories = signal<CategoryReference[]>([]);
  readonly isSaving = signal(false);
  readonly isSaved = signal(false);
  readonly submitted = signal(false);
  readonly error = signal<string | null>(null);
  readonly isLocationPickerOpen = signal(false);
  readonly pendingLocation = signal<MapLocation | null>(null);
  readonly hasUnconfirmedLocation = signal(false);
  readonly pendingProvince = signal<ProvinceReference | null>(null);
  readonly isLocatingProvince = signal(false);
  readonly provinceLookupError = signal<string | null>(null);
  readonly locationNotice = signal<string | null>(null);
  readonly reportId = signal<number | null>(null);
  readonly isEditMode = this.route.snapshot.paramMap.has('id');
  readonly isLoading = signal(false);
  readonly loadFailed = signal(false);
  readonly statuses = REPORT_STATUSES;

  readonly form = new FormGroup({
    provinceId: new FormControl<number | null>(null, [
      Validators.required,
      (control) =>
        this.provinces().some((province) => province.provinceId === control.value) ? null : { reference: true },
    ]),
    categoryId: new FormControl<number | null>(null, [
      Validators.required,
      (control) =>
        this.categories().some((category) => category.categoryId === control.value)
          ? null
          : { reference: true },
    ]),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
    }),
    description: new FormControl('', { nonNullable: true }),
    latitude: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    waterLevelCentimeters: new FormControl<number | null>(0, [
      Validators.required,
      Validators.min(0),
      Validators.max(99999999.99),
      Validators.pattern(/^\d+(?:\.\d{1,2})?$/),
    ]),
    status: new FormControl<UpdateWaterReportRequest['status']>('Pending', {
      nonNullable: true,
      validators: [
        Validators.required,
        (control) =>
          REPORT_STATUSES.some((status) => status.value === control.value)
            ? null
            : { reference: true },
      ],
    }),
  });

  ngOnInit(): void {
    this.provincesService.getProvinces().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => {
        this.provinces.set(items);
        this.form.controls.provinceId.updateValueAndValidity();
      },
      error: () => this.error.set('ไม่สามารถโหลดรายการจังหวัดได้'),
    });
    this.categoriesService.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => {
        this.categories.set(items);
        this.form.controls.categoryId.updateValueAndValidity();
      },
      error: () => this.error.set('ไม่สามารถโหลดประเภทปัญหาได้'),
    });
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) return;
    const id = Number(idParam);
    if (!Number.isSafeInteger(id) || id <= 0) {
      this.loadFailed.set(true);
      this.error.set('ไม่พบรายงานที่ต้องการแก้ไข');
      return;
    }
    this.reportId.set(id);
    this.loadReport();
  }

  loadReport(): void {
    const id = this.reportId();
    if (id === null) return;
    this.isLoading.set(true);
    this.loadFailed.set(false);
    this.error.set(null);
    this.reportsService
      .getWaterReports()
      .pipe(timeout(15_000), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reports) => {
          this.isLoading.set(false);
          const report = reports.find((item) => item.reportId === id);
          if (!report) {
            this.loadFailed.set(true);
            this.error.set('ไม่พบรายงานที่ต้องการแก้ไข');
            return;
          }
          this.form.patchValue({
            provinceId: report.provinceId,
            categoryId: report.categoryId,
            title: report.title,
            description: report.description ?? '',
            latitude: report.latitude,
            longitude: report.longitude,
            waterLevelCentimeters: report.waterLevelCentimeters,
            status: report.status as UpdateWaterReportRequest['status'],
          });
          this.form.markAsPristine();
        },
        error: () => {
          this.isLoading.set(false);
          this.loadFailed.set(true);
          this.error.set('ไม่สามารถโหลดรายงานได้ กรุณาลองอีกครั้ง');
        },
      });
  }

  save(): void {
    if (
      this.isSaving() ||
      this.isSaved() ||
      this.isLoading() ||
      this.loadFailed() ||
      this.isLocationPickerOpen()
    )
      return;
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const values = this.form.getRawValue();
    const request: CreateWaterReportRequest = {
      provinceId: Number(values.provinceId),
      categoryId: Number(values.categoryId),
      title: values.title.trim(),
      description: values.description.trim() || null,
      latitude: Number(values.latitude),
      longitude: Number(values.longitude),
      waterLevelCentimeters: Number(values.waterLevelCentimeters),
    };

    this.isSaving.set(true);
    this.error.set(null);
    const id = this.reportId();
    const saveRequest: Observable<CreateWaterReportResponse | void> =
      id === null
        ? this.reportsService.createWaterReport(request)
        : this.reportsService.updateWaterReport(id, { ...request, status: values.status });
    saveRequest.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (created) => {
        this.isSaving.set(false);
        this.isSaved.set(true);
        this.form.markAsPristine();
        void this.router
          .navigate(['/water-reports'], {
            state:
              id === null
                ? { createdReportId: (created as { reportId: number }).reportId }
                : { updatedReportId: id },
          })
          .catch(() => {
            this.error.set('บันทึกสำเร็จ แต่ไม่สามารถเปิดหน้ารายการได้ กรุณากดกลับไปรายการ');
          });
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.showSaveError(error);
      },
    });
  }

  openLocationPicker(): void {
    const { latitude, longitude } = this.form.getRawValue();
    const location = latitude !== null && longitude !== null ? { latitude, longitude } : null;
    this.pendingLocation.set(location && hasValidReportLocation(location) ? location : null);
    this.pendingProvince.set(null);
    this.provinceLookupError.set(null);
    this.hasUnconfirmedLocation.set(false);
    this.isLocationPickerOpen.set(true);
    const pendingLocation = this.pendingLocation();
    if (pendingLocation) this.lookupProvince(pendingLocation);
  }

  onLocationPicked(location: MapLocation): void {
    if (!this.isLocationPickerOpen() || !hasValidReportLocation(location)) return;
    this.pendingLocation.set(location);
    this.hasUnconfirmedLocation.set(true);
    this.lookupProvince(location);
  }

  confirmLocation(): void {
    const location = this.pendingLocation();
    if (!location || !hasValidReportLocation(location) || this.isLocatingProvince()) return;

    const previous = this.form.getRawValue();
    const provinceId = this.pendingProvince()?.provinceId ?? null;
    this.form.patchValue({ ...location, provinceId });
    this.form.controls.provinceId.markAsTouched();
    this.locationNotice.set(
      provinceId === null
        ? 'ไม่สามารถเลือกจังหวัดอัตโนมัติได้ กรุณาเลือกจังหวัดให้ตรงกับพิกัด'
        : null,
    );
    this.form.controls.latitude.markAsTouched();
    this.form.controls.longitude.markAsTouched();
    if (
      previous.latitude !== location.latitude ||
      previous.longitude !== location.longitude ||
      previous.provinceId !== provinceId
    ) {
      this.form.markAsDirty();
    }
    this.closeLocationPicker();
  }

  closeLocationPicker(): void {
    this.provinceRequest?.unsubscribe();
    this.isLocatingProvince.set(false);
    this.isLocationPickerOpen.set(false);
    this.pendingLocation.set(null);
    this.pendingProvince.set(null);
    this.provinceLookupError.set(null);
    this.hasUnconfirmedLocation.set(false);
    this.latitudeInput?.nativeElement.focus();
  }

  private lookupProvince(location: MapLocation): void {
    // ยกเลิกจุดก่อนหน้า เพื่อไม่ให้ผลตอบกลับเก่าทับตำแหน่งล่าสุด
    this.provinceRequest?.unsubscribe();
    this.pendingProvince.set(null);
    this.provinceLookupError.set(null);
    this.isLocatingProvince.set(true);
    this.provinceRequest = this.provincesService
      .getProvinceAt(location)
      .pipe(timeout(10_000), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.isLocatingProvince.set(false);
          this.setProvinceFromQuery(response);
        },
        error: () => {
          this.isLocatingProvince.set(false);
          this.provinceLookupError.set(
            'ไม่สามารถค้นหาจังหวัดได้ กรุณาเลือกจังหวัดเองหลังยืนยันตำแหน่ง',
          );
        },
      });
  }

  private setProvinceFromQuery(response: ProvinceQueryResponse): void {
    if (!response || response.error || !Array.isArray(response.features)) {
      this.provinceLookupError.set(
        'ไม่สามารถค้นหาจังหวัดได้ กรุณาเลือกจังหวัดเองหลังยืนยันตำแหน่ง',
      );
      return;
    }
    const codes = new Set(
      response.features.map((feature) => String(feature?.attributes?.P_code ?? '').trim()),
    );
    const [code] = codes;
    const province = codes.size === 1 && code ? provinceForBoundary(code, undefined, this.provinces()) : undefined;
    if (province) {
      this.pendingProvince.set(province);
      return;
    }
    this.provinceLookupError.set(
      codes.size > 1
        ? 'จุดนี้อยู่ใกล้รอยต่อหลายจังหวัด กรุณาเลือกจังหวัดเองหลังยืนยันตำแหน่ง'
        : 'ไม่พบจังหวัดของจุดนี้ในข้อมูลขอบเขต กรุณาเลือกจังหวัดเองหลังยืนยันตำแหน่ง',
    );
  }

  fieldError(name: keyof UpdateWaterReportRequest): string | null {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) return null;

    if (control.errors['server']) return control.errors['server'];
    if (control.hasError('required')) return 'กรุณาระบุข้อมูลนี้';
    if (control.hasError('reference')) return 'กรุณาเลือกข้อมูลจากรายการ';
    if (control.hasError('maxlength')) return 'ชื่อเรื่องต้องไม่เกิน 100 ตัวอักษร';
    if (control.hasError('min') || control.hasError('max')) {
      if (name === 'latitude') return 'ละติจูดต้องอยู่ระหว่าง -90 ถึง 90';
      if (name === 'longitude') return 'ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180';
      return 'ระดับน้ำต้องอยู่ระหว่าง 0 ถึง 99,999,999.99 cm';
    }
    if (control.hasError('pattern')) {
      return name === 'title'
        ? 'กรุณากรอกชื่อเรื่องที่ไม่ใช่ช่องว่าง'
        : 'ระดับน้ำใช้ทศนิยมได้ไม่เกิน 2 ตำแหน่ง';
    }
    return 'กรุณาตรวจสอบข้อมูลนี้';
  }

  categoryLabel(name: string): string {
    return ({ 'Water Leak': 'ท่อน้ำรั่ว', Flood: 'น้ำท่วม', 'Water Pollution': 'น้ำเสีย' } as Record<string, string>)[name] ?? name;
  }

  canDeactivate(): boolean {
    if (this.isSaving()) return false;
    if (this.isSaved() || (!this.form.dirty && !this.hasUnconfirmedLocation())) return true;
    return window.confirm('มีข้อมูลที่ยังไม่บันทึก ต้องการออกจากหน้านี้หรือไม่?');
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (
      this.isSaving() ||
      ((this.form.dirty || this.hasUnconfirmedLocation()) && !this.isSaved())
    ) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private showSaveError(error: HttpErrorResponse): void {
    if (error.status === 400 && error.error && typeof error.error === 'object') {
      const problem = error.error as ApiValidationProblem;
      for (const [field, messages] of Object.entries(problem.errors ?? {})) {
        const name = field.split('.').pop() ?? field;
        const controlName = name.charAt(0).toLowerCase() + name.slice(1);
        const control = this.form.get(controlName);
        if (control && Array.isArray(messages)) {
          control.setErrors({ ...control.errors, server: messages.join(' ') });
          control.markAsTouched();
        }
      }
      this.error.set(problem.detail || 'กรุณาตรวจสอบข้อมูลและแก้ไขก่อนบันทึกอีกครั้ง');
      return;
    }

    this.error.set(
      error.status === 404 && this.isEditMode
        ? 'ไม่พบรายงานนี้แล้ว กรุณากลับไปตรวจสอบหน้ารายการ'
        : error.status === 0
          ? 'ไม่สามารถยืนยันผลการบันทึกได้ กรุณาตรวจสอบหน้ารายการก่อนลองใหม่'
          : 'ไม่สามารถบันทึกรายงานได้ กรุณาลองอีกครั้ง',
    );
  }
}

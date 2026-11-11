import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideMapPin,
  LucidePencil,
  LucidePlus,
  LucideRefreshCw,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideTrash2,
} from '@lucide/angular';
import { EMPTY, Subject, catchError, debounceTime, switchMap, timeout } from 'rxjs';
import { WaterReportsService } from '../../services/water-reports.service';
import { WaterReport } from '../../types/water-report';
import { CategoryReference } from '../../types/category';
import { ProvincesService } from '../../services/provinces.service';
import { CategoriesService } from '../../services/categories.service';
import { ProvinceReference } from '../../types/province';
import { reportCreatedAtUtc } from '../../shared/utils/water-report-date';
import { REPORT_STATUSES } from '../../shared/constants/water-report-reference';

@Component({
  selector: 'app-water-reports',
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    LucideMapPin,
    LucidePencil,
    LucidePlus,
    LucideRefreshCw,
    LucideSearch,
    LucideSlidersHorizontal,
    LucideTrash2,
  ],
  templateUrl: './water-reports.component.html',
})
export class WaterReportsComponent implements OnInit {
  private readonly reportsService = inject(WaterReportsService);
  private readonly provincesService = inject(ProvincesService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // ข้อมูลและสถานะการโหลด
  readonly reports = signal<WaterReport[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasLoaded = signal(false);
  readonly createdReportId = signal<number | null>(null);
  readonly updatedReportId = signal<number | null>(null);
  readonly deletedReportId = signal<number | null>(null);
  readonly deletingReportId = signal<number | null>(null);
  readonly deleteError = signal<string | null>(null);
  readonly provinces = signal<ProvinceReference[]>([]);
  readonly categories = signal<CategoryReference[]>([]);
  readonly statuses = REPORT_STATUSES;

  // ค่าที่ผู้ใช้เลือกในตัวกรอง
  readonly search = signal('');
  readonly province = signal('');
  readonly category = signal('');
  readonly status = signal('');
  readonly sort = signal('newest');
  readonly hasFilters = computed(() =>
    Boolean(this.search().trim() || this.province() || this.category() || this.status()),
  );

  private readonly filterChanges = new Subject<void>();
  readonly filteredReports = computed(() =>
    [...this.reports()].sort((firstReport, secondReport) => {
      const sortOldestFirst = this.sort() === 'oldest';
      const firstCreatedAt = Date.parse(firstReport.createdAt);
      const secondCreatedAt = Date.parse(secondReport.createdAt);
      if (sortOldestFirst) return firstCreatedAt - secondCreatedAt;
      return secondCreatedAt - firstCreatedAt;
    }),
  );

  constructor() {
    this.filterChanges.pipe(
      debounceTime(250),
      switchMap(() => this.fetchReports().pipe(
        catchError(() => {
          this.error.set(
            this.deletedReportId() !== null
              ? 'ลบรายงานสำเร็จ แต่โหลดข้อมูลล่าสุดไม่ได้'
              : this.createdReportId() !== null || this.updatedReportId() !== null
                ? 'บันทึกสำเร็จ แต่โหลดข้อมูลล่าสุดไม่ได้'
                : 'ไม่สามารถโหลดข้อมูลรายงานได้ กรุณาลองอีกครั้ง',
          );
          this.isLoading.set(false);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((reports) => {
      this.reports.set(reports.map((report) => this.normalizeCreatedAt(report)));
      this.hasLoaded.set(true);
      this.isLoading.set(false);
    });
    // Navigation state ต้องอ่านขณะสร้าง component ก่อน navigation จบ
    const createdReportId = this.router.currentNavigation()?.extras.state?.['createdReportId'];
    if (Number.isSafeInteger(createdReportId) && createdReportId > 0) {
      this.createdReportId.set(createdReportId);
    }
    const updatedReportId = this.router.currentNavigation()?.extras.state?.['updatedReportId'];
    if (Number.isSafeInteger(updatedReportId) && updatedReportId > 0) {
      this.updatedReportId.set(updatedReportId);
    }
  }

  ngOnInit(): void {
    this.provincesService.getProvinces().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => this.provinces.set(items),
      error: () => this.error.set('ไม่สามารถโหลดรายการจังหวัดได้'),
    });
    this.categoriesService.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => this.categories.set(items),
      error: () => this.error.set('ไม่สามารถโหลดประเภทปัญหาได้'),
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.province.set(params.get('provinceId') ?? '');
      this.loadReports();
    });
  }

  loadReports(): void {
    this.filterChanges.next();
  }

  updateFilter(filter: 'search' | 'province' | 'category' | 'status', value: string): void {
    this[filter].set(value);
    this.filterChanges.next();
  }

  private fetchReports() {
    this.isLoading.set(true);
    this.error.set(null);
    return this.reportsService.searchWaterReports({
      keyword: this.search(),
      provinceId: this.province() ? Number(this.province()) : undefined,
      categoryId: this.category() ? Number(this.category()) : undefined,
      status: this.status(),
    }).pipe(timeout(15_000));
  }

  deleteReport(report: WaterReport): void {
    if (this.deletingReportId() !== null || this.isLoading()) return;
    if (!window.confirm(`ต้องการลบรายงาน “${report.title}” (#${report.reportId}) ใช่หรือไม่?`))
      return;

    this.deletingReportId.set(report.reportId);
    this.deleteError.set(null);
    this.reportsService
      .deleteWaterReport(report.reportId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deletingReportId.set(null);
          this.deletedReportId.set(report.reportId);
          this.reports.update((reports) =>
            reports.filter((item) => item.reportId !== report.reportId),
          );
          this.loadReports();
        },
        error: (error: HttpErrorResponse) => {
          this.deletingReportId.set(null);
          this.deleteError.set(
            error.status === 0
              ? 'ไม่สามารถยืนยันผลการลบได้ กรุณาโหลดข้อมูลใหม่ก่อนลองอีกครั้ง'
              : error.status === 404
                ? 'ไม่พบรายงานนี้แล้ว กรุณาโหลดข้อมูลใหม่'
                : 'ไม่สามารถลบรายงานได้ กรุณาลองอีกครั้ง',
          );
        },
      });
  }

  clearFilters(): void {
    this.search.set('');
    this.province.set('');
    this.category.set('');
    this.status.set('');
    this.loadReports();
  }

  categoryLabel(id: number, fallback: string): string {
    return this.categoryLabelFor(this.categories(), id, fallback);
  }

  private categoryLabelFor(items: CategoryReference[], id: number, fallback: string): string {
    const name = items.find((item) => item.categoryId === id)?.categoryName ?? fallback;
    return ({ 'Water Leak': 'ท่อน้ำรั่ว', Flood: 'น้ำท่วม', 'Water Pollution': 'น้ำเสีย' } as Record<string, string>)[name] ?? name;
  }

  statusLabel(value: string): string {
    return this.statuses.find((status) => status.value === value)?.label ?? value;
  }

  private normalizeCreatedAt(report: WaterReport): WaterReport {
    return { ...report, createdAt: reportCreatedAtUtc(report.createdAt) };
  }
}

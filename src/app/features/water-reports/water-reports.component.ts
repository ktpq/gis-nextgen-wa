import { DatePipe, DecimalPipe } from '@angular/common';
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
} from '@lucide/angular';
import { timeout } from 'rxjs';
import { WaterReportsService } from '../../services/water-reports.service';
import { WaterReport } from '../../types/water-report';
import { reportCreatedAtUtc } from '../../shared/utils/water-report-date';
import {
  REPORT_CATEGORIES,
  REPORT_STATUSES,
  PROVINCES,
} from '../../shared/constants/water-report-reference';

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
  ],
  templateUrl: './water-reports.component.html',
})
export class WaterReportsComponent implements OnInit {
  private readonly reportsService = inject(WaterReportsService);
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
  readonly provinces = PROVINCES;
  readonly categories = REPORT_CATEGORIES;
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

  readonly filteredReports = computed(() => {
    const searchTerm = this.search().trim().toLocaleLowerCase('th');
    const selectedProvince = this.province();
    const selectedCategory = this.category();
    const selectedStatus = this.status();
    const sortOldestFirst = this.sort() === 'oldest';

    const matchingReports = this.reports().filter((report) => {
      const title = report.title.toLocaleLowerCase('th');

      if (searchTerm && !title.includes(searchTerm)) return false;
      if (selectedProvince && String(report.provinceId) !== selectedProvince) return false;
      if (selectedCategory && String(report.categoryId) !== selectedCategory) return false;
      if (selectedStatus && report.status !== selectedStatus) return false;

      return true;
    });

    return matchingReports.sort((firstReport, secondReport) => {
      const firstCreatedAt = Date.parse(firstReport.createdAt);
      const secondCreatedAt = Date.parse(secondReport.createdAt);

      if (sortOldestFirst) return firstCreatedAt - secondCreatedAt;
      return secondCreatedAt - firstCreatedAt;
    });
  });

  constructor() {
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
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.province.set(params.get('provinceId') ?? '');
    });

    this.loadReports();
  }

  loadReports(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.error.set(null);

    this.reportsService
      .getWaterReports()
      .pipe(timeout(15_000), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reports) => {
          const reportsWithTimezone = reports.map((report) => this.normalizeCreatedAt(report));
          this.reports.set(reportsWithTimezone);
          this.hasLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set(
            this.createdReportId() !== null || this.updatedReportId() !== null
              ? 'บันทึกสำเร็จ แต่โหลดข้อมูลล่าสุดไม่ได้'
              : 'ไม่สามารถโหลดข้อมูลรายงานได้ กรุณาลองอีกครั้ง',
          );
          this.isLoading.set(false);
        },
      });
  }

  clearFilters(): void {
    this.search.set('');
    this.province.set('');
    this.category.set('');
    this.status.set('');
  }

  categoryLabel(id: number, fallback: string): string {
    return this.categories.find((category) => category.id === id)?.label ?? fallback;
  }

  statusLabel(value: string): string {
    return this.statuses.find((status) => status.value === value)?.label ?? value;
  }

  private normalizeCreatedAt(report: WaterReport): WaterReport {
    return { ...report, createdAt: reportCreatedAtUtc(report.createdAt) };
  }
}

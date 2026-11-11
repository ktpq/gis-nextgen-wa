import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucidePlus, LucideRefreshCw } from '@lucide/angular';
import { timeout } from 'rxjs';
import { WaterReportsService } from '../../services/water-reports.service';
import { ProvincesService } from '../../services/provinces.service';
import { CategoriesService } from '../../services/categories.service';
import { WaterReport } from '../../types/water-report';
import { ReportMapComponent } from '../../shared/components/report-map/report-map.component';
import { REPORT_CATEGORIES, REPORT_STATUSES, UNKNOWN_REPORT_CATEGORY } from '../../shared/constants/water-report-reference';
import { reportCreatedAtUtc } from '../../shared/utils/water-report-date';
import { hasValidReportLocation } from '../../shared/utils/water-report-location';
import { ProvinceReference } from '../../types/province';
import { CategoryReference } from '../../types/category';

@Component({
  selector: 'app-overview',
  imports: [DatePipe, FormsModule, RouterLink, LucidePlus, LucideRefreshCw, ReportMapComponent],
  templateUrl: './overview.component.html',
})
export class OverviewComponent implements OnInit {
  private readonly service = inject(WaterReportsService);
  private readonly provincesService = inject(ProvincesService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  readonly reports = signal<WaterReport[]>([]);
  readonly isLoading = signal(false);
  readonly hasLoaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly provinceId = signal<number>(1);
  readonly provinces = signal<ProvinceReference[]>([]);
  readonly categories = signal<CategoryReference[]>([]);
  readonly categoryItems = computed(() => [
    ...this.categories().map((item) => ({
      id: item.categoryId,
      label: this.categoryLabel(item.categoryName),
      color: REPORT_CATEGORIES.find((preset) => preset.name === item.categoryName)?.color ?? UNKNOWN_REPORT_CATEGORY.color,
    })),
    UNKNOWN_REPORT_CATEGORY,
  ]);
  readonly statuses = REPORT_STATUSES;
  readonly kpis = computed(() => [
    { label: 'รายงานทั้งหมด', count: this.reports().length },
    ...this.statuses.map((status) => ({
      label: status.label,
      count: this.reports().filter((report) => report.status === status.value).length,
    })),
  ]);
  readonly recentReports = computed(() =>
    [...this.reports()]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.reportId - a.reportId)
      .slice(0, 5),
  );
  readonly provinceReports = computed(() =>
    this.reports().filter((report) => report.provinceId === this.provinceId()),
  );
  readonly provinceSummary = computed(() => ({
    total: this.provinceReports().length,
    categories: this.categories().map((category) => ({
      label: this.categoryLabel(category.categoryName),
      count: this.provinceReports().filter((report) => report.categoryId === category.categoryId).length,
    })),
    statuses: this.statuses.map((status) => ({
      label: status.label,
      count: this.provinceReports().filter((report) => report.status === status.value).length,
    })),
  }));
  readonly invalidLocationCount = computed(
    () => this.reports().filter((report) => !hasValidReportLocation(report)).length,
  );

  ngOnInit(): void {
    this.provincesService.getProvinces().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => {
        this.provinces.set(items);
        this.provinceId.set(items.find((item) => item.provinceCode === '10')?.provinceId ?? items[0]?.provinceId ?? 0);
      },
    });
    this.categoriesService.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => this.categories.set(items),
    });
    this.loadReports();
  }

  loadReports(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.error.set(null);
    this.service
      .getWaterReports()
      .pipe(timeout(15_000), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reports) => {
          this.reports.set(
            reports.map((report) => ({
              ...report,
              createdAt: reportCreatedAtUtc(report.createdAt),
            })),
          );
          this.hasLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set('ไม่สามารถโหลดข้อมูลภาพรวมได้ กรุณาลองอีกครั้ง');
          this.isLoading.set(false);
        },
      });
  }

  statusLabel(value: string): string {
    return this.statuses.find((status) => status.value === value)?.label ?? value;
  }

  categoryLabel(name: string): string {
    return ({ 'Water Leak': 'ท่อน้ำรั่ว', Flood: 'น้ำท่วม', 'Water Pollution': 'น้ำเสีย' } as Record<string, string>)[name] ?? name;
  }
}

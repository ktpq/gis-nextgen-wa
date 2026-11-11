import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucidePlus, LucideRefreshCw } from '@lucide/angular';
import { timeout } from 'rxjs';
import { WaterReportsService } from '../../services/water-reports.service';
import { CategoriesService } from '../../services/categories.service';
import { ReportMapComponent } from '../../shared/components/report-map/report-map.component';
import { WaterReport } from '../../types/water-report';
import { hasValidReportLocation } from '../../shared/utils/water-report-location';
import { CategoryReference } from '../../types/category';
import { REPORT_CATEGORIES, UNKNOWN_REPORT_CATEGORY } from '../../shared/constants/water-report-reference';

@Component({
  selector: 'app-map',
  imports: [RouterLink, LucidePlus, LucideRefreshCw, ReportMapComponent],
  templateUrl: './map.component.html',
})
export class MapComponent implements OnInit {
  private readonly reportsService = inject(WaterReportsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly categoriesService = inject(CategoriesService);

  readonly reports = signal<WaterReport[]>([]);
  readonly isLoading = signal(false);
  readonly hasLoaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly selectedReportId = signal<number | null>(null);
  readonly categoryReferences = signal<CategoryReference[]>([]);
  readonly categories = computed(() => [
    ...this.categoryReferences().map((item) => ({
      label: ({ 'Water Leak': 'ท่อน้ำรั่ว', Flood: 'น้ำท่วม', 'Water Pollution': 'น้ำเสีย' } as Record<string, string>)[item.categoryName] ?? item.categoryName,
      color: REPORT_CATEGORIES.find((preset) => preset.name === item.categoryName)?.color ?? UNKNOWN_REPORT_CATEGORY.color,
    })),
    UNKNOWN_REPORT_CATEGORY,
  ]);
  readonly selectedReportMissing = computed(
    () =>
      this.hasLoaded() &&
      this.selectedReportId() !== null &&
      !this.reports().some((report) => report.reportId === this.selectedReportId()),
  );
  readonly invalidLocationCount = computed(
    () => this.reports().filter((report) => !hasValidReportLocation(report)).length,
  );

  ngOnInit(): void {
    this.categoriesService.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => this.categoryReferences.set(items),
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const reportId = Number(params.get('reportId'));
      this.selectedReportId.set(Number.isSafeInteger(reportId) && reportId > 0 ? reportId : null);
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
          this.reports.set(reports);
          this.hasLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set('ไม่สามารถโหลดข้อมูลรายงานได้ กรุณาลองอีกครั้ง');
          this.isLoading.set(false);
        },
      });
  }
}

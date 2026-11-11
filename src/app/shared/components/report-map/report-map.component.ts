import {
  AfterViewInit,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { LucideLocateFixed } from '@lucide/angular';

// Map Components สร้างและดูแล MapView ให้เอง
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import Point from '@arcgis/core/geometry/Point.js';
import Graphic from '@arcgis/core/Graphic.js';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol.js';
import { WaterReport } from '../../../types/water-report';
import { MapLocation } from '../../../types/map-location';
import {
  REPORT_CATEGORIES,
  REPORT_STATUSES,
  UNKNOWN_REPORT_CATEGORY,
} from '../../constants/water-report-reference';
import { reportCreatedAtUtc } from '../../utils/water-report-date';
import { hasValidReportLocation } from '../../utils/water-report-location';

@Component({
  selector: 'app-report-map',
  imports: [LucideLocateFixed],
  templateUrl: './report-map.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block' },
})
export class ReportMapComponent implements AfterViewInit {
  readonly reports = input<readonly WaterReport[]>([]);
  readonly selectedReportId = input<number | null>(null);
  readonly locationPicker = input(false);
  readonly previewLocation = input<MapLocation | null>(null);
  readonly locationPicked = output<MapLocation>();
  readonly mapError = signal<string | null>(null);
  readonly basemapError = signal(false);
  readonly mapInstances = signal([{ id: 0 }]);

  private readonly destroyRef = inject(DestroyRef);
  private readonly mapElement = signal<HTMLArcgisMapElement | null>(null);
  private graphicsLayer?: GraphicsLayer;
  private previewGraphicsLayer?: GraphicsLayer;
  private loadingTimer?: ReturnType<typeof setTimeout>;

  readonly isReady = computed(() => this.mapElement() !== null);

  constructor() {
    effect(() => {
      const reports = this.reports();
      const selectedReportId = this.selectedReportId();
      const mapElement = this.mapElement();
      if (!mapElement) return;

      this.updateReportPoints(reports);
      if (selectedReportId !== null) void this.showReport(mapElement, selectedReportId);
    });

    effect(() => {
      const mapElement = this.mapElement();
      const location = this.previewLocation();
      const isPicker = this.locationPicker();
      if (!mapElement?.map) return;

      if (isPicker && !this.previewGraphicsLayer) {
        this.previewGraphicsLayer = new GraphicsLayer({
          id: 'location-preview',
          title: 'ตำแหน่งที่กำลังเลือก',
        });
        mapElement.map.add(this.previewGraphicsLayer);
      }
      this.updatePreviewPoint(isPicker ? location : null);
    });

    // arcgis-map จะทำลาย MapView และ resources เมื่อถูกนำออกจาก DOM
    this.destroyRef.onDestroy(() => clearTimeout(this.loadingTimer));
  }

  ngAfterViewInit(): void {
    this.startLoadingTimer();
  }

  onArcgisViewReadyChange(event: Event): void {
    const mapElement = event.target as HTMLArcgisMapElement;
    if (!mapElement.map || !mapElement.ready || this.destroyRef.destroyed) return;

    // Ready event อาจเกิดซ้ำ จึงเพิ่ม Layer เฉพาะเมื่อยังไม่มี
    let graphicsLayer = mapElement.map.findLayerById('reports-points') as GraphicsLayer | undefined;
    if (!graphicsLayer) {
      graphicsLayer = this.createGraphicsLayer();
      mapElement.map.add(graphicsLayer);
    }

    const isNewMap = this.mapElement() !== mapElement;
    this.graphicsLayer = graphicsLayer;
    this.mapElement.set(mapElement);
    this.mapError.set(null);
    clearTimeout(this.loadingTimer);

    const location = this.previewLocation();
    if (isNewMap && this.locationPicker() && location && hasValidReportLocation(location)) {
      void mapElement
        .goTo({ center: [location.longitude, location.latitude], zoom: 13 })
        .catch(() => {});
    }
  }

  onArcgisViewClick(event: Event): void {
    if (!this.locationPicker() || !this.isReady() || this.mapError()) return;
    const mapPoint = (event as CustomEvent<__esri.ViewClickEvent>).detail?.mapPoint;
    if (!mapPoint) return;

    const point = mapPoint.clone().normalize();
    const latitude = point.latitude;
    const longitude = point.longitude;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return;
    const location: MapLocation = {
      latitude: Number(latitude.toFixed(7)),
      longitude: Number(longitude.toFixed(7)),
    };
    if (hasValidReportLocation(location)) this.locationPicked.emit(location);
  }

  onArcgisViewReadyError(): void {
    clearTimeout(this.loadingTimer);
    this.mapError.set(
      this.locationPicker()
        ? 'ไม่สามารถแสดงแผนที่ได้ ยังสามารถปิดแผนที่แล้วกรอกพิกัดเองได้'
        : 'ไม่สามารถแสดงแผนที่ได้ ยังสามารถดูรายงานในหน้ารายการได้',
    );
  }

  retryMap(): void {
    this.mapElement.set(null);
    this.graphicsLayer = undefined;
    this.previewGraphicsLayer = undefined;
    this.mapError.set(null);
    this.basemapError.set(false);
    // เปลี่ยน key เพื่อให้ Angular สร้าง arcgis-map ใหม่และทำลายตัวเก่า
    this.mapInstances.update(([current]) => [{ id: current.id + 1 }]);
    this.startLoadingTimer();
  }

  resetExtent(): void {
    const mapElement = this.mapElement();
    mapElement?.closePopup();
    void mapElement?.goTo({ center: [100.5408628, 13.69992], zoom: 7 }).catch(() => {});
  }

  private createGraphicsLayer(): GraphicsLayer {
    return new GraphicsLayer({ id: 'reports-points', title: 'รายงานปัญหาน้ำ' });
  }

  private createPointGraphic(report: WaterReport): Graphic {
    const point = new Point({ latitude: report.latitude, longitude: report.longitude });
    const category = REPORT_CATEGORIES.find((item) => item.id === report.categoryId);
    const markerSymbol = new SimpleMarkerSymbol({
      style: 'circle',
      color: category?.color ?? UNKNOWN_REPORT_CATEGORY.color,
      size: 12,
      outline: { color: '#ffffff', width: 2 },
    });

    return new Graphic({
      geometry: point,
      symbol: markerSymbol,
      attributes: { reportId: report.reportId },
      popupTemplate: {
        title: 'รายละเอียดรายงาน',
        content: () => this.popupContent(report),
      },
    });
  }

  private updatePreviewPoint(location: MapLocation | null): void {
    this.previewGraphicsLayer?.removeAll();
    if (!location || !hasValidReportLocation(location)) return;

    const point = new Point({ latitude: location.latitude, longitude: location.longitude });
    const markerSymbol = new SimpleMarkerSymbol({
      style: 'circle',
      color: '#27667B',
      size: 16,
      outline: { color: '#ffffff', width: 3 },
    });
    this.previewGraphicsLayer?.add(new Graphic({ geometry: point, symbol: markerSymbol }));
  }

  private updateReportPoints(reports: readonly WaterReport[]): void {
    this.mapElement()?.closePopup();
    this.graphicsLayer?.removeAll();

    const graphics = reports
      .filter(hasValidReportLocation)
      .map((report) => this.createPointGraphic(report));
    this.graphicsLayer?.addMany(graphics);
  }

  private async showReport(mapElement: HTMLArcgisMapElement, reportId: number): Promise<void> {
    const graphic = this.graphicsLayer?.graphics.find(
      (item) => item.attributes.reportId === reportId,
    );
    if (!graphic) return;

    try {
      await mapElement.goTo({ target: graphic.geometry, zoom: 13 });
      if (!this.isCurrentSelection(mapElement, graphic, reportId)) return;

      await mapElement.openPopup({ features: [graphic], location: graphic.geometry as Point });
      if (
        !this.isCurrentSelection(mapElement, graphic, reportId) &&
        !mapElement.view.destroyed &&
        mapElement.popup?.features?.includes(graphic)
      ) {
        mapElement.closePopup();
      }
    } catch {
      // การแพน เปลี่ยนรายงาน หรือออกจากหน้า สามารถยกเลิก goTo ได้
    }
  }

  private isCurrentSelection(
    mapElement: HTMLArcgisMapElement,
    graphic: Graphic,
    reportId: number,
  ): boolean {
    return (
      !this.destroyRef.destroyed &&
      !mapElement.view.destroyed &&
      this.mapElement() === mapElement &&
      this.selectedReportId() === reportId &&
      this.graphicsLayer?.graphics.includes(graphic) === true
    );
  }

  private startLoadingTimer(): void {
    clearTimeout(this.loadingTimer);
    this.loadingTimer = setTimeout(() => {
      this.mapError.set('โหลดแผนที่นานเกินไป กรุณาลองอีกครั้ง');
    }, 20_000);
  }

  private popupContent(report: WaterReport): HTMLElement {
    const content = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = report.title;
    content.append(title);

    const category = REPORT_CATEGORIES.find((item) => item.id === report.categoryId);
    const status = REPORT_STATUSES.find((item) => item.value === report.status);
    const createdAt = new Date(reportCreatedAtUtc(report.createdAt)).toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      calendar: 'gregory',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const details = [
      `ประเภท: ${category?.label ?? report.categoryName}`,
      `จังหวัด: ${report.provinceName}`,
      `สถานะ: ${status?.label ?? report.status}`,
      `ระดับน้ำ: ${report.waterLevelCentimeters} cm`,
      `สร้างเมื่อ: ${createdAt} (เวลาไทย)`,
    ];
    if (report.description) details.push(`รายละเอียด: ${report.description}`);

    for (const detail of details) {
      const paragraph = document.createElement('p');
      paragraph.textContent = detail;
      content.append(paragraph);
    }
    if (Number.isSafeInteger(report.reportId) && report.reportId > 0) {
      const editLink = document.createElement('a');
      editLink.href = `/water-reports/${report.reportId}/edit`;
      editLink.textContent = 'แก้ไขรายงาน';
      editLink.className = 'mt-3 inline-block text-brand-ocean underline underline-offset-4';
      content.append(editLink);
    }
    return content;
  }
}

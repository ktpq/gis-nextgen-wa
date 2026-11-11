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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';

// Map Components สร้างและดูแล MapView ให้เอง
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import Point from '@arcgis/core/geometry/Point.js';
import Graphic from '@arcgis/core/Graphic.js';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol.js';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol.js';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import Color from '@arcgis/core/Color.js';
import { PROVINCE_SERVICE_URL } from '../../../core/config/api-url.token';
import { PROVINCE_REPORT_COUNT_COLORS } from '../../constants/province-report-count';
import { provinceForBoundary } from '../../utils/province-boundary';
import { WaterReport } from '../../../types/water-report';
import { CategoryReference } from '../../../types/category';
import { ProvincesService } from '../../../services/provinces.service';
import { CategoriesService } from '../../../services/categories.service';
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
  readonly reportsLoaded = input(false);
  readonly selectedProvinceId = input<number | null>(null);
  readonly provincePicked = output<number>();
  readonly boundariesLoading = signal(false);
  readonly boundariesError = signal<string | null>(null);
  readonly showPoints = signal(true);
  readonly showProvinces = signal(true);
  readonly countColors = PROVINCE_REPORT_COUNT_COLORS;
  private readonly clickedProvinceId = signal<number | null>(null);
  private readonly provinceUrl = inject(PROVINCE_SERVICE_URL);
  private readonly provincesService = inject(ProvincesService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly categoryReferences = signal<CategoryReference[]>([]);
  private readonly provinceGraphics = signal<Graphic[]>([]);
  private provinceLayer?: GraphicsLayer;
  private boundaryRequest?: AbortController;
  private clickSequence = 0;
  readonly mapError = signal<string | null>(null);
  readonly basemapError = signal(false);
  readonly mapInstances = signal([{ id: 0 }]);

  private readonly destroyRef = inject(DestroyRef);
  private readonly mapElement = signal<HTMLArcgisMapElement | null>(null);
  private graphicsLayer?: GraphicsLayer;
  private previewGraphicsLayer?: GraphicsLayer;
  private loadingTimer?: ReturnType<typeof setTimeout>;
  private highlightedProvinceId: number | null = null;
  private readonly provinceCounts = computed(() => {
    const counts = new Map<number, number>();
    for (const report of this.reports()) {
      counts.set(report.provinceId, (counts.get(report.provinceId) ?? 0) + 1);
    }
    return counts;
  });

  readonly isReady = computed(() => this.mapElement() !== null);

  constructor() {
    this.categoriesService.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (items) => this.categoryReferences.set(items),
    });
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

    effect(() => {
      const counts = this.provinceCounts();
      const graphics = this.provinceGraphics();
      const loaded = this.reportsLoaded();
      for (const graphic of graphics) {
        const count = counts.get(graphic.attributes.provinceId) ?? 0;
        const color = new Color(
          [...this.countColors].reverse().find((item) => count >= item.min)!.color,
        );
        color.a = 0.45;
        graphic.symbol = new SimpleFillSymbol({
          color: loaded ? color : [0, 0, 0, 0],
          outline: { color: '#64748B', width: 0.6 },
        });
      }
    });

    effect(() => {
      // เมื่อข้อมูลเปลี่ยนให้คง highlight เดิม; เมื่อคลิกให้เปลี่ยนเฉพาะขอบจังหวัดเดิมกับใหม่
      this.provinceCounts();
      this.reportsLoaded();
      const selected = this.selectedProvinceId() ?? this.clickedProvinceId();
      for (const graphic of this.provinceGraphics()) {
        const id = graphic.attributes.provinceId;
        if (id !== selected && id !== this.highlightedProvinceId) continue;
        const symbol = (graphic.symbol as SimpleFillSymbol).clone();
        if (!symbol.outline) continue;
        symbol.outline.color = new Color(id === selected ? '#143D60' : '#64748B');
        symbol.outline.width = id === selected ? 2.5 : 0.6;
        graphic.symbol = symbol;
      }
      this.highlightedProvinceId = selected;
    });

    effect(() => {
      this.mapElement();
      if (this.graphicsLayer) this.graphicsLayer.visible = this.showPoints();
      if (this.provinceLayer) this.provinceLayer.visible = this.showProvinces();
    });

    // arcgis-map จะทำลาย MapView และ resources เมื่อถูกนำออกจาก DOM
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.loadingTimer);
      this.boundaryRequest?.abort();
      this.clickSequence++;
    });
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
    if (isNewMap && !this.locationPicker()) void this.loadProvinceBoundaries();

    const location = this.previewLocation();
    if (isNewMap && this.locationPicker() && location && hasValidReportLocation(location)) {
      void mapElement
        .goTo({ center: [location.longitude, location.latitude], zoom: 13 })
        .catch(() => {});
    }
  }

  onArcgisViewClick(event: Event): void {
    if (!this.isReady() || this.mapError()) return;
    if (!this.locationPicker()) {
      void this.selectMapFeature((event as CustomEvent<__esri.ViewClickEvent>).detail);
      return;
    }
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
    this.boundaryRequest?.abort();
    this.provinceLayer = undefined;
    this.provinceGraphics.set([]);
    this.clickSequence++;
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

  async loadProvinceBoundaries(): Promise<void> {
    const map = this.mapElement();
    if (!map?.map || this.locationPicker()) return;
    this.boundaryRequest?.abort();
    const request = new AbortController();
    this.boundaryRequest = request;
    this.boundariesLoading.set(true);
    this.boundariesError.set(null);
    const source = new FeatureLayer({ url: this.provinceUrl });
    const timer = setTimeout(() => request.abort(), 30_000);
    try {
      const provinces = await firstValueFrom(this.provincesService.getProvinces());
      // Query ทุก object ID ก่อน เพื่อไม่ให้ข้อมูลขาดเพราะ service จำกัดจำนวนแถว
      const ids = await source.queryObjectIds({ where: '1=1' }, { signal: request.signal });
      const graphics: Graphic[] = [];
      for (let offset = 0; offset < ids.length; offset += 50) {
        const result = await source.queryFeatures(
          {
            objectIds: ids.slice(offset, offset + 50),
            outFields: ['P_code', 'P_Name_T'],
            returnGeometry: true,
          },
          { signal: request.signal },
        );
        if (result.exceededTransferLimit) throw new Error('Incomplete boundaries');
        for (const feature of result.features) {
          const code = String(feature.attributes.P_code ?? '').trim();
          const province = provinceForBoundary(code, feature.attributes.P_Name_T, provinces);
          if (!province || feature.geometry?.type !== 'polygon')
            throw new Error('Unknown province mapping');
          graphics.push(
            new Graphic({
              geometry: feature.geometry,
              attributes: { provinceId: province.provinceId, name: province.provinceName },
            }),
          );
        }
      }
      if (
        new Set(graphics.map((graphic) => graphic.attributes.provinceId)).size !== provinces.length
      )
        throw new Error('Incomplete province mapping');
      if (
        this.destroyRef.destroyed ||
        this.mapElement() !== map ||
        this.boundaryRequest !== request
      )
        return;
      if (this.provinceLayer) map.map.remove(this.provinceLayer);
      this.provinceLayer = new GraphicsLayer({
        id: 'province-boundaries',
        title: 'จำนวนรายงานรายจังหวัด',
        graphics,
      });
      map.map.add(this.provinceLayer, 0);
      this.provinceGraphics.set(graphics);
    } catch {
      if (
        !this.destroyRef.destroyed &&
        this.mapElement() === map &&
        this.boundaryRequest === request
      )
        this.boundariesError.set(
          'ไม่สามารถโหลดขอบเขตจังหวัดครบ 77 จังหวัดได้ จุดรายงานยังใช้งานได้',
        );
    } finally {
      clearTimeout(timer);
      source.destroy();
      if (!this.destroyRef.destroyed && this.boundaryRequest === request)
        this.boundariesLoading.set(false);
    }
  }

  private async selectMapFeature(event: __esri.ViewClickEvent): Promise<void> {
    const map = this.mapElement();
    if (!map || !event) return;
    const sequence = ++this.clickSequence;
    try {
      const hit = await map.view.hitTest(event);
      if (sequence !== this.clickSequence || this.destroyRef.destroyed || this.mapElement() !== map)
        return;
      const graphics = hit.results
        .filter((result): result is __esri.GraphicHit => result.type === 'graphic')
        .map((result) => result.graphic);
      const point =
        this.showPoints() && graphics.find((graphic) => graphic.layer === this.graphicsLayer);
      if (point) {
        await map.openPopup({ features: [point], location: point.geometry as Point });
        return;
      }
      const province =
        this.showProvinces() && graphics.find((graphic) => graphic.layer === this.provinceLayer);
      if (province && this.reportsLoaded()) {
        this.clickedProvinceId.set(province.attributes.provinceId);
        this.provincePicked.emit(province.attributes.provinceId);
        await map.openPopup({
          title: province.attributes.name,
          content: this.provincePopup(province.attributes.provinceId),
          location: event.mapPoint,
        });
      } else map.closePopup();
    } catch {
      /* View อาจถูกทำลายขณะเปลี่ยนหน้า */
    }
  }

  private provincePopup(provinceId: number): HTMLElement {
    const reports = this.reports().filter((report) => report.provinceId === provinceId);
    const content = document.createElement('div');
    const lines = [
      `ทั้งหมด ${reports.length} รายงาน`,
      ...this.categoryReferences().map(
        (item) => `${this.categoryLabel(item.categoryName)}: ${reports.filter((report) => report.categoryId === item.categoryId).length}`,
      ),
      ...REPORT_STATUSES.map(
        (item) =>
          `${item.label}: ${reports.filter((report) => report.status === item.value).length}`,
      ),
    ];
    for (const line of lines) {
      const p = document.createElement('p');
      p.textContent = line;
      content.append(p);
    }
    const link = document.createElement('a');
    link.href = `/water-reports?provinceId=${provinceId}`;
    link.textContent = 'ดูรายงานของจังหวัดนี้';
    link.className = 'text-brand-ocean underline';
    content.append(link);
    return content;
  }

  private createPointGraphic(report: WaterReport): Graphic {
    const point = new Point({ latitude: report.latitude, longitude: report.longitude });
    const category = this.categoryReferences().find((item) => item.categoryId === report.categoryId);
    const markerSymbol = new SimpleMarkerSymbol({
      style: 'circle',
      color: REPORT_CATEGORIES.find((item) => item.name === category?.categoryName)?.color ?? UNKNOWN_REPORT_CATEGORY.color,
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

    const category = this.categoryReferences().find((item) => item.categoryId === report.categoryId);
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
      `ประเภท: ${category ? this.categoryLabel(category.categoryName) : report.categoryName}`,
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

  private categoryLabel(name: string): string {
    return ({ 'Water Leak': 'ท่อน้ำรั่ว', Flood: 'น้ำท่วม', 'Water Pollution': 'น้ำเสีย' } as Record<string, string>)[name] ?? name;
  }
}

import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, signal } from '@angular/core';

import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import SimpleRenderer from '@arcgis/core/renderers/SimpleRenderer';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';

type TocGroupId = string;
type MapLoadState = 'loading' | 'ready' | 'error';

interface TocSublayerState {
  id: number;
  title: string;
  visible: boolean;
  opacity: number;
  symbol: {
    kind: 'boundary' | 'point';
    color: string;
    shape?: 'circle' | 'square' | 'cross' | 'diamond' | 'triangle' | 'x';
    size?: number;
    fillOpacity?: number;
    lineWidth?: number;
    lineStyle?: 'solid' | 'dash' | 'dot';
  };
}

interface TocGroupState {
  id: TocGroupId;
  title: string;
  description: string;
  serviceUrl: string;
  visible: boolean;
  sublayers: TocSublayerState[];
}

@Component({
  selector: 'app-control-toc',
  templateUrl: './control-toc.component.html',
  styleUrl: './control-toc.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ControlTocComponent {
  // URL ของ Map Service แต่ละกลุ่ม
  private readonly administrativeServiceUrl =
    'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer';
  private readonly importantPlacesServiceUrl =
    'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%AA%E0%B8%96%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%AA%E0%B8%B3%E0%B8%84%E0%B8%B1%E0%B8%8D/MapServer';

  // เก็บ FeatureLayer แต่ละรายการ เช่น 'important-places-3' คือโรงพยาบาล
  private readonly layers = new Map<string, FeatureLayer>();
  // กันไม่ให้สร้าง layers ซ้ำเมื่อ Map แจ้งว่าพร้อมหลายครั้ง
  private mapInitialized = false;

  // สถานะแผนที่: loading, ready หรือ error
  readonly mapLoadState = signal<MapLoadState>('loading');
  // กลุ่มที่เปิดอยู่ เช่น 'administrative'; null คือปิดทั้งหมด
  readonly openAccordionGroupId = signal<TocGroupId | null>('administrative');
  // รายชื่อกลุ่มและชั้นข้อมูล; เพิ่มกลุ่มใหม่โดยใส่ข้อมูลตามตัวอย่างสองกลุ่มนี้
  readonly tocGroups = signal<TocGroupState[]>([
    {
      id: 'administrative',
      title: 'ขอบเขตการปกครอง',
      description: 'ข้อมูลจังหวัด อำเภอ ตำบล หมู่บ้าน และองค์กรปกครองส่วนท้องถิ่น',
      serviceUrl: this.administrativeServiceUrl,
      visible: true,
      sublayers: [
        {
          id: 2,
          title: 'ขอบเขตจังหวัด',
          visible: true,
          opacity: 75,
          symbol: {
            kind: 'boundary',
            color: '#7c3aed',
            fillOpacity: 0.08,
            lineWidth: 2.5,
            lineStyle: 'solid',
          },
        },
        {
          id: 3,
          title: 'ขอบเขตอำเภอ',
          visible: false,
          opacity: 75,
          symbol: {
            kind: 'boundary',
            color: '#06b6d4',
            fillOpacity: 0.06,
            lineWidth: 1.75,
            lineStyle: 'dash',
          },
        },
        {
          id: 4,
          title: 'ขอบเขตตำบล',
          visible: false,
          opacity: 75,
          symbol: {
            kind: 'boundary',
            color: '#ec4899',
            fillOpacity: 0.04,
            lineWidth: 1.25,
            lineStyle: 'dot',
          },
        },
        {
          id: 1,
          title: 'ตำแหน่งหมู่บ้าน',
          visible: false,
          opacity: 75,
          symbol: { kind: 'point', color: '#3b82f6', shape: 'circle' },
        },
        {
          id: 0,
          title: 'ตำแหน่งองค์กรปกครองส่วนท้องถิ่น',
          visible: false,
          opacity: 75,
          symbol: { kind: 'point', color: '#8b5cf6', shape: 'square' },
        },
      ],
    },
    {
      id: 'important-places',
      title: 'ตำแหน่งสถานที่สำคัญ',
      description: 'ข้อมูลโรงพยาบาล โรงเรียน สถานที่ท่องเที่ยว และสถานที่ทางศาสนา',
      serviceUrl: this.importantPlacesServiceUrl,
      visible: true,
      sublayers: [
        {
          id: 3,
          title: 'โรงพยาบาล',
          visible: true,
          opacity: 100,
          symbol: { kind: 'point', color: '#ef4444', shape: 'cross', size: 12 },
        },
        {
          id: 4,
          title: 'โรงเรียน',
          visible: false,
          opacity: 100,
          symbol: { kind: 'point', color: '#f59e0b', shape: 'diamond', size: 11 },
        },
        {
          id: 2,
          title: 'สถานที่ท่องเที่ยว',
          visible: false,
          opacity: 100,
          symbol: { kind: 'point', color: '#10b981', shape: 'triangle', size: 11 },
        },
        {
          id: 1,
          title: 'สถานที่ทางศาสนา',
          visible: false,
          opacity: 100,
          symbol: { kind: 'point', color: '#ec4899', shape: 'x', size: 12 },
        },
      ],
    },
  ]);

  // นับชั้นย่อยที่เปิดอยู่ในกลุ่มที่เปิดใช้งาน
  readonly enabledSublayerCount = computed(() =>
    this.tocGroups().reduce(
      (total, group) =>
        total + (group.visible ? group.sublayers.filter((sublayer) => sublayer.visible).length : 0),
      0,
    ),
  );

  // นับชั้นย่อยทั้งหมด เช่น จังหวัด อำเภอ และโรงพยาบาล
  readonly totalSublayerCount = computed(() =>
    this.tocGroups().reduce((total, group) => total + group.sublayers.length, 0),
  );

  // ===== Methods: เริ่มแผนที่ =====
  // เมื่อ Map พร้อม สร้าง layers จาก tocGroups แล้วเพิ่มลงแผนที่
  onArcgisViewReadyChange = (event: CustomEvent): void => {
    if (this.mapInitialized) {
      return;
    }

    const mapElement = event.target as HTMLArcgisMapElement;
    const map = mapElement.map;

    if (!map) {
      this.mapLoadState.set('error');
      return;
    }

    this.mapInitialized = true;
    this.mapLoadState.set('loading');

    // หนึ่งรายการใน TOC สร้างเป็นหนึ่ง FeatureLayer
    for (const group of this.tocGroups()) {
      for (const sublayer of group.sublayers) {
        const layerUrl = `${group.serviceUrl}/${sublayer.id}`;
        const layer = new FeatureLayer({
          id: `${group.id}-${sublayer.id}`,
          title: sublayer.title,
          url: layerUrl,
          renderer: this.createRenderer(sublayer),
          popupEnabled: false,
          visible: group.visible && sublayer.visible,
          opacity: sublayer.opacity / 100,
        });

        // การรวมจุดใกล้กันใช้เฉพาะข้อมูลแบบจุด
        if (sublayer.symbol.kind === 'point') {
          layer.featureReduction = {
            type: 'cluster',
            clusterRadius: '80px',
            clusterMinSize: 16,
            clusterMaxSize: 30,
          };
        }

        this.layers.set(this.getSublayerKey(group.id, sublayer.id), layer);
        console.log(`${group.title} — ${sublayer.title} service URL:`, layerUrl);
      }
    }

    // เพิ่ม layers ก่อน เพื่อไม่ให้ชั้นข้อมูลที่โหลดช้าบังแผนที่ทั้งหน้า
    try {
      const layers = [...this.layers.values()];
      map.addMany(layers);
      this.mapLoadState.set('ready');

      // ArcGIS โหลดแต่ละชั้นเอง; แจ้งชื่อชั้นที่มีปัญหาใน console
      for (const layer of layers) {
        layer.load().catch((error) => {
          console.error(`โหลดชั้นข้อมูล ${layer.title} ไม่สำเร็จ`, error);
        });
      }
    } catch (error) {
      console.error('ไม่สามารถโหลดชั้นข้อมูลสำหรับ Control TOC ได้', error);
      this.mapLoadState.set('error');
    }
  };

  // ===== Methods: ปุ่มและตัวควบคุมในหน้า =====
  // เปิด/ปิดทั้งกลุ่ม เช่น setGroupVisibility('administrative', false)
  setGroupVisibility(groupId: TocGroupId, visible: boolean): void {
    this.updateGroup(groupId, (group) => ({ ...group, visible }));

    const group = this.tocGroups().find((item) => item.id === groupId);
    for (const sublayer of group?.sublayers ?? []) {
      const layer = this.layers.get(this.getSublayerKey(groupId, sublayer.id));
      if (layer) {
        layer.visible = visible && sublayer.visible;
      }
    }
  }

  // เปิด/ปิดรายละเอียดกลุ่ม เช่น toggleAccordionGroup('important-places')
  toggleAccordionGroup(groupId: TocGroupId): void {
    this.openAccordionGroupId.update((currentGroupId) =>
      currentGroupId === groupId ? null : groupId,
    );
  }

  // เปิด/ปิดชั้นย่อย เช่น ('important-places', 3, true) เพื่อแสดงโรงพยาบาล
  setSublayerVisibility(groupId: TocGroupId, sublayerId: number, visible: boolean): void {
    this.updateGroup(groupId, (group) => ({
      ...group,
      sublayers: group.sublayers.map((item) =>
        item.id === sublayerId ? { ...item, visible } : item,
      ),
    }));

    const group = this.tocGroups().find((item) => item.id === groupId);
    const layer = this.layers.get(this.getSublayerKey(groupId, sublayerId));
    if (layer) {
      layer.visible = Boolean(group?.visible) && visible;
    }
  }

  // ตั้งความโปร่งใสของรายการเดียว เช่น โรงพยาบาล 50%
  setSublayerOpacity(groupId: TocGroupId, sublayerId: number, value: string | number): void {
    const parsedValue = Number(value);
    const opacity = Number.isFinite(parsedValue)
      ? Math.min(100, Math.max(0, Math.round(parsedValue)))
      : 0;
    const layer = this.layers.get(this.getSublayerKey(groupId, sublayerId));

    if (layer) {
      layer.opacity = opacity / 100;
    }

    this.updateGroup(groupId, (group) => ({
      ...group,
      sublayers: group.sublayers.map((item) =>
        item.id === sublayerId ? { ...item, opacity } : item,
      ),
    }));
  }

  // ===== Methods: ตัวช่วยจัดการ Layer =====
  // สร้าง key สำหรับค้นหา FeatureLayer เช่น ('important-places', 3)
  private getSublayerKey(groupId: TocGroupId, sublayerId: number): string {
    return `${groupId}-${sublayerId}`;
  }

  // สร้างสัญลักษณ์ตามข้อมูล sublayer เช่น จุดสีแดงหรือขอบเขตเส้นประ
  private createRenderer(sublayer: TocSublayerState): SimpleRenderer {
    const { kind, color, shape, size, fillOpacity, lineWidth, lineStyle } = sublayer.symbol;

    if (kind === 'point') {
      return this.createPointRenderer(color, shape ?? 'circle', size ?? 9);
    }

    return new SimpleRenderer({
      symbol: new SimpleFillSymbol({
        color: this.getColorWithOpacity(color, fillOpacity ?? 0.05),
        outline: new SimpleLineSymbol({
          color,
          width: lineWidth ?? 1.5,
          style: lineStyle ?? 'solid',
        }),
      }),
    });
  }

  // สร้าง marker เช่น กากบาทสีแดงขนาด 12 สำหรับโรงพยาบาล
  private createPointRenderer(
    color: string,
    style: 'circle' | 'square' | 'cross' | 'diamond' | 'triangle' | 'x',
    size = 9,
  ): SimpleRenderer {
    const isLineMarker = style === 'cross' || style === 'x';

    return new SimpleRenderer({
      symbol: new SimpleMarkerSymbol({
        color,
        style,
        size,
        outline: new SimpleLineSymbol({
          color: isLineMarker ? color : '#ffffff',
          width: isLineMarker ? 2.5 : 1.25,
        }),
      }),
    });
  }

  // แปลงสี hex เป็น RGBA สำหรับสีพื้นขอบเขต
  private getColorWithOpacity(hexColor: string, opacity: number): [number, number, number, number] {
    const hex = hexColor.replace('#', '');
    const red = Number.parseInt(hex.slice(0, 2), 16);
    const green = Number.parseInt(hex.slice(2, 4), 16);
    const blue = Number.parseInt(hex.slice(4, 6), 16);
    return [red, green, blue, opacity];
  }

  // อัปเดตข้อมูลกลุ่มเดียว เช่นเปลี่ยน visible โดยเก็บกลุ่มอื่นไว้เหมือนเดิม
  private updateGroup(groupId: TocGroupId, updater: (group: TocGroupState) => TocGroupState): void {
    this.tocGroups.update((groups) =>
      groups.map((group) => (group.id === groupId ? updater(group) : group)),
    );
  }
}

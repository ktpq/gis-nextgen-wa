import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import MapView from '@arcgis/core/views/MapView';

import { Priority } from '../../../../../core';

export interface PickedLocation {
  latitude: number;
  longitude: number;
}

export interface MapPin {
  id: number;
  latitude: number;
  longitude: number;
  priority: Priority | null;
}

/**
 * สีหมุดตามระดับความสำคัญ
 *
 * ต้องเขียนค่า hex ไว้ที่นี่ ใช้ CSS variable ไม่ได้
 * เพราะ ArcGIS วาดหมุดลง canvas ไม่ใช่ DOM จึงไม่ผ่านการคำนวณ CSS
 * ค่าทั้งหมดตรงกับ --rr-pri-* ใน styles/_tokens.scss ถ้าแก้ที่นั่นต้องแก้ที่นี่ด้วย
 */
const PRIORITY_COLOR: Record<Priority, string> = {
  Low: '#7a8599',
  Medium: '#d9a400',
  High: '#e4572e',
  Critical: '#c81e1e',
};

/** หมุดที่ยังไม่ได้กำหนดความสำคัญ และหมุดโหมดจุดเดียว */
const DEFAULT_COLOR = '#dc2626';

/** กลางกรุงเทพฯ — ใช้เป็นจุดตั้งต้นเมื่อไม่มีใครบอกพิกัดมา */
const FALLBACK_CENTER = { latitude: 13.7563, longitude: 100.5018 };

/**
 * แผนที่ ArcGIS ที่ปักหมุดคำร้อง
 *
 * ใช้ได้สองโหมด:
 *   โหมดจุดเดียว   ส่ง latitude/longitude มา (หน้าแจ้งปัญหา · รายละเอียด · ตรวจสอบของแอดมิน)
 *                  เปิด pickable = true เพิ่มได้ เพื่อให้คลิกย้ายหมุดแล้ว emit พิกัดกลับไป
 *   โหมดหลายหมุด  ส่ง pins มา (หน้าคิวงานของช่าง) หมุดลงสีตามความสำคัญ คลิกแล้ว emit id
 *
 * แพตเทิร์นการต่อ ArcGIS เหมือนกับ map-viewer.component.ts ที่มีอยู่แล้วในโปรเจกต์:
 *   side-effect import -> CUSTOM_ELEMENTS_SCHEMA -> (arcgisViewReadyChange) -> mapElement.view
 */
@Component({
  selector: 'app-request-map',
  templateUrl: './request-map.html',
  styleUrl: './request-map.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class RequestMap {
  /** โหมดจุดเดียว — ไม่ส่งมาก็ได้ถ้าใช้ pins แทน */
  latitude = input(FALLBACK_CENTER.latitude);
  longitude = input(FALLBACK_CENTER.longitude);

  /** โหมดหลายหมุด — ว่าง = ใช้โหมดจุดเดียว */
  pins = input<MapPin[]>([]);

  /** หมุดที่ถูกเลือกอยู่ จะวาดใหญ่กว่าและขอบหนากว่าตัวอื่น */
  selectedId = input<number | null>(null);

  /** true = คลิกบนแผนที่เพื่อย้ายหมุดได้ (ใช้คู่กับโหมดจุดเดียวเท่านั้น) */
  pickable = input(false);
  height = input('320px');
  zoom = input(16);

  pick = output<PickedLocation>();
  pinClick = output<number>();

  /**
   * หมุดที่จะวาดจริง
   *
   * รวมสองโหมดไว้ที่เดียวตรงนี้ ที่เหลือของ component จึงทำงานกับ array อย่างเดียว
   * ไม่ต้องมี if กระจายอยู่หลายจุด
   */
  private readonly markers = computed<MapPin[]>(() => {
    const many = this.pins();
    if (many.length) return many;

    return [
      { id: 0, latitude: this.latitude(), longitude: this.longitude(), priority: null },
    ];
  });

  /**
   * จุดกึ่งกลางตอนเปิดแผนที่ครั้งแรก
   *
   * อ่านค่าด้วย untracked() เพื่อให้ computed ตัวนี้ไม่มี dependency อะไรเลย
   * มันจึงคำนวณครั้งเดียวแล้วค้างค่าไว้ตลอด ซึ่งเป็นสิ่งที่ต้องการ —
   * ถ้าผูก center กับพิกัดปัจจุบันตรง ๆ แผนที่จะรีเซ็ตมุมมองทุกครั้งที่ผู้ใช้คลิกปักหมุด
   */
  readonly initialCenter = computed(() => {
    const first = untracked(this.markers)[0];
    return `${first.longitude}, ${first.latitude}`;
  });

  private readonly view = signal<MapView | null>(null);
  private readonly pinLayer = new GraphicsLayer({ id: 'request-pin' });

  /** พิกัดที่ผู้ใช้เพิ่งคลิก ใช้กันไม่ให้แผนที่เลื่อนตามการคลิกของตัวเอง */
  private lastPicked = '';

  /** จัดมุมมองให้เห็นทุกหมุดแค่ครั้งเดียว ไม่งั้นแผนที่จะกระโดดทุกครั้งที่คิวเปลี่ยน */
  private hasFitted = false;

  constructor() {
    effect(() => {
      const view = this.view();
      const markers = this.markers();
      const selectedId = this.selectedId();

      // แผนที่ยังไม่พร้อม — ไม่ต้องทำอะไร เดี๋ยว view() ถูกเซ็ตแล้ว effect จะวิ่งใหม่เอง
      if (!view) return;

      this.draw(markers, selectedId);

      if (this.pins().length) {
        this.fitOnce(view);
        return;
      }

      // โหมดจุดเดียว: เลื่อนแผนที่เฉพาะตอนพิกัดถูกเปลี่ยนจากข้างนอก
      // (เช่นกดปุ่ม "ใช้ตำแหน่งปัจจุบัน") ถ้าเลื่อนทุกครั้งรวมถึงตอนผู้ใช้คลิกเอง
      // แผนที่จะกระตุกใต้นิ้วทุกทีที่ปักหมุด
      const single = markers[0];
      if (this.keyOf(single.latitude, single.longitude) !== this.lastPicked) {
        view.goTo({ center: [single.longitude, single.latitude] }).catch(() => {
          // goTo ถูกยกเลิกได้ถ้ามีการเลื่อนแผนที่ซ้อนเข้ามา ซึ่งไม่ใช่ error ที่ต้องแจ้งใคร
        });
      }
    });
  }

  onViewReady(event: CustomEvent) {
    const mapElement = event.target as HTMLArcgisMapElement;

    mapElement.map?.add(this.pinLayer);

    const view = mapElement.view;

    view.on('click', (clickEvent) => {
      if (this.pickable()) {
        const { latitude, longitude } = clickEvent.mapPoint;
        if (latitude == null || longitude == null) return;

        this.lastPicked = this.keyOf(latitude, longitude);
        this.pick.emit({ latitude, longitude });
        return;
      }

      // โหมดหลายหมุด: หาว่าคลิกโดนหมุดไหน แล้วบอก id กลับไปให้หน้าจอ
      // hitTest จำกัดเฉพาะ layer ของเราเอง จะได้ไม่ไปโดน basemap
      void view.hitTest(clickEvent, { include: this.pinLayer }).then((response) => {
        const hit = response.results.find((result) => result.type === 'graphic');
        const id = hit?.type === 'graphic' ? hit.graphic.attributes?.['id'] : undefined;

        if (typeof id === 'number') this.pinClick.emit(id);
      });
    });

    // เซ็ตท้ายสุด เพราะการเซ็ตค่านี้เป็นตัวจุดชนวนให้ effect ข้างบนวาดหมุดครั้งแรก
    this.view.set(view);
  }

  private draw(markers: MapPin[], selectedId: number | null) {
    this.pinLayer.removeAll();

    for (const marker of markers) {
      const isSelected = marker.id === selectedId;

      this.pinLayer.add(
        new Graphic({
          geometry: new Point({ latitude: marker.latitude, longitude: marker.longitude }),
          // เก็บ id ไว้กับตัวหมุด เพื่อให้ hitTest อ่านกลับได้ตอนผู้ใช้คลิก
          attributes: { id: marker.id },
          symbol: new SimpleMarkerSymbol({
            color: marker.priority ? PRIORITY_COLOR[marker.priority] : DEFAULT_COLOR,
            size: isSelected ? 20 : 14,
            outline: { color: '#ffffff', width: isSelected ? 3 : 2 },
          }),
        }),
      );
    }
  }

  private fitOnce(view: MapView) {
    if (this.hasFitted || this.pinLayer.graphics.length === 0) return;

    this.hasFitted = true;

    // หมุดเดียวไม่มี extent ให้ขยาย ต้องกำหนด zoom เองไม่งั้นจะซูมสุดจนเห็นแต่พื้น
    const target =
      this.pinLayer.graphics.length === 1
        ? { target: this.pinLayer.graphics.toArray(), zoom: this.zoom() }
        : { target: this.pinLayer.graphics.toArray(), padding: 40 };

    view.goTo(target).catch(() => {
      // ยกเลิกระหว่างทางได้ ไม่ใช่ error
    });
  }

  /** ปัดเป็น 6 ตำแหน่งให้เท่ากับความละเอียดของคอลัมน์ decimal(9,6) ใน DB */
  private keyOf(latitude: number, longitude: number): string {
    return `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  }
}

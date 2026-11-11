import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import MapView from '@arcgis/core/views/MapView';

export interface PickedLocation {
  latitude: number;
  longitude: number;
}

/**
 * แผนที่ ArcGIS ที่ปักหมุดหนึ่งจุด
 *
 * ใช้สองแบบ:
 *   pickable = true   หน้าแจ้งปัญหา — คลิกบนแผนที่เพื่อย้ายหมุด แล้ว emit พิกัดออกไป
 *   pickable = false  หน้ารายละเอียด — ดูอย่างเดียว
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
  latitude = input.required<number>();
  longitude = input.required<number>();

  /** true = คลิกบนแผนที่เพื่อย้ายหมุดได้ */
  pickable = input(false);
  height = input('320px');
  zoom = input(16);

  pick = output<PickedLocation>();

  /**
   * จุดกึ่งกลางตอนเปิดแผนที่ครั้งแรก
   *
   * อ่านค่าด้วย untracked() เพื่อให้ computed ตัวนี้ไม่มี dependency อะไรเลย
   * มันจึงคำนวณครั้งเดียวแล้วค้างค่าไว้ตลอด ซึ่งเป็นสิ่งที่ต้องการ —
   * ถ้าผูก center กับพิกัดปัจจุบันตรง ๆ แผนที่จะรีเซ็ตมุมมองทุกครั้งที่ผู้ใช้คลิกปักหมุด
   */
  readonly initialCenter = computed(() => `${untracked(this.longitude)}, ${untracked(this.latitude)}`);

  private readonly view = signal<MapView | null>(null);
  private readonly pinLayer = new GraphicsLayer({ id: 'request-pin' });

  /** พิกัดที่ผู้ใช้เพิ่งคลิก ใช้กันไม่ให้แผนที่เลื่อนตามการคลิกของตัวเอง */
  private lastPicked = '';

  constructor() {
    effect(() => {
      const view = this.view();
      const latitude = this.latitude();
      const longitude = this.longitude();

      // แผนที่ยังไม่พร้อม — ไม่ต้องทำอะไร เดี๋ยว view() ถูกเซ็ตแล้ว effect จะวิ่งใหม่เอง
      if (!view) return;

      this.drawPin(latitude, longitude);

      // เลื่อนแผนที่เฉพาะตอนพิกัดถูกเปลี่ยนจากข้างนอก (เช่นกดปุ่ม "ใช้ตำแหน่งปัจจุบัน")
      // ถ้าเลื่อนทุกครั้งรวมถึงตอนผู้ใช้คลิกเอง แผนที่จะกระตุกใต้นิ้วทุกทีที่ปักหมุด
      if (this.keyOf(latitude, longitude) !== this.lastPicked) {
        view.goTo({ center: [longitude, latitude] }).catch(() => {
          // goTo ถูกยกเลิกได้ถ้ามีการเลื่อนแผนที่ซ้อนเข้ามา ซึ่งไม่ใช่ error ที่ต้องแจ้งใคร
        });
      }
    });
  }

  onViewReady(event: CustomEvent) {
    const mapElement = event.target as HTMLArcgisMapElement;

    mapElement.map?.add(this.pinLayer);

    const view = mapElement.view;

    if (this.pickable()) {
      view.on('click', (clickEvent) => {
        const { latitude, longitude } = clickEvent.mapPoint;
        if (latitude == null || longitude == null) return;

        this.lastPicked = this.keyOf(latitude, longitude);
        this.pick.emit({ latitude, longitude });
      });
    }

    // เซ็ตท้ายสุด เพราะการเซ็ตค่านี้เป็นตัวจุดชนวนให้ effect ข้างบนวาดหมุดครั้งแรก
    this.view.set(view);
  }

  private drawPin(latitude: number, longitude: number) {
    this.pinLayer.removeAll();
    this.pinLayer.add(
      new Graphic({
        geometry: new Point({ latitude, longitude }),
        symbol: new SimpleMarkerSymbol({
          color: '#dc2626',
          size: 14,
          outline: { color: '#ffffff', width: 2 },
        }),
      }),
    );
  }

  /** ปัดเป็น 6 ตำแหน่งให้เท่ากับความละเอียดของคอลัมน์ decimal(9,6) ใน DB */
  private keyOf(latitude: number, longitude: number): string {
    return `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  }
}

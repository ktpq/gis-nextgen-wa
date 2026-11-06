import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

// เรียกใช้ ArcGIS Map Components ที่แสดงแผนที่และปุ่มซูม
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

@Component({
  selector: 'app-gis-map',
  templateUrl: './gis-map.component.html',
  styleUrl: './gis-map.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class GisMapComponent {
  // ป้องกันการผูก pointer-move ซ้ำ เมื่อ Map ส่ง Ready Event มากกว่าหนึ่งครั้ง
  private firstMapLoad = false;

  // เก็บค่าพิกัดล่าสุดของตำแหน่งเมาส์ เพื่อแสดงผลบนหน้าเว็บ
  readonly latitude = signal<number>(0);
  readonly longitude = signal<number>(0);

  onArcgisViewReadyChange = (event: CustomEvent): void => {
    if (this.firstMapLoad) {
      return;
    }

    this.firstMapLoad = true;

    // เข้าถึง Map Element และ View เพื่อรับ Event จากแผนที่
    const mapElement = event.target as HTMLArcgisMapElement;
    const view = mapElement.view;

    // ติดตามตำแหน่งเมาส์ทุกครั้งที่เลื่อนผ่านบนแผนที่
    view.on('pointer-move', (pointerEvent) => {
      // แปลงตำแหน่งบนหน้าจอเป็นจุดพิกัดจริงบนแผนที่
      const mapPoint = view.toMap(pointerEvent);
      const latitude = mapPoint?.latitude ?? 0;
      const longitude = mapPoint?.longitude ?? 0;

      // อัปเดตค่าพิกัดที่นำไปแสดงบริเวณมุมขวาของแผนที่
      this.latitude.set(latitude);
      this.longitude.set(longitude);
    });
  };
}

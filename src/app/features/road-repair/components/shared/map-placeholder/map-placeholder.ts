import { Component, computed, input, output } from '@angular/core';
import { Priority } from '../../../mock-data';

export interface MapPin {
  id: number;
  latitude: number;
  longitude: number;
  priority: Priority | null;
}

/** กรอบพิกัดสมมติของพื้นที่ในข้อมูลตัวอย่าง ใช้แปลง lat/lng เป็นตำแหน่งบนภาพ */
const BOUNDS = { minLat: 13.734, maxLat: 13.776, minLng: 100.486, maxLng: 100.528 };

@Component({
  selector: 'app-map-placeholder',
  templateUrl: './map-placeholder.html',
  styleUrl: './map-placeholder.scss',
})
export class MapPlaceholder {
  pins = input<MapPin[]>([]);
  height = input('320px');
  hint = input('');
  caption = input('แผนที่ตัวอย่าง · ArcGIS Maps SDK');
  /** แสดงจุดสีน้ำเงินของ "ตำแหน่งปัจจุบัน" */
  showMe = input(false);
  selectedId = input<number | null>(null);

  pinClick = output<number>();

  placed = computed(() =>
    this.pins().map((pin) => ({
      ...pin,
      left: clamp(((pin.longitude - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100),
      top: clamp((1 - (pin.latitude - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100),
    })),
  );
}

function clamp(value: number): number {
  return Math.min(94, Math.max(6, value));
}

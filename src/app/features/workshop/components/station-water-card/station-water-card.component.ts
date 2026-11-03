import { Component, input, output } from '@angular/core';
import { WaterStationItem } from '../../models/water-station.model';

export interface MapLocationPayload {
  lat: number;
  lng: number;
  name: string;
}

@Component({
  selector: 'app-station-water-card',
  imports: [],
  templateUrl: './station-water-card.component.html',
  styleUrl: './station-water-card.component.scss',
})
export class StationWaterCardComponent {
  // 📌 รับข้อมูลสถานีจาก Component แม่ด้วย Signal Input (input.required)
  readonly station = input.required<WaterStationItem>();

  // 📌 ส่งอีเวนต์พิกัดออกไปให้ Component แม่ด้วย output()
  readonly openMap = output<MapLocationPayload>();

  // TODO (ใน StationWaterCardComponent):
  // ส่งค่าพิกัด { lat, lng, name } ของสถานีออกไปผ่าน this.openMap.emit(...)
  onSelectMap(): void {
    const st = this.station();
    // this.openMap.emit({ lat: st.lat, lng: st.lng, name: st.name });
  }
}

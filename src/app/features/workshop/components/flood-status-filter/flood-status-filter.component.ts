import { Component, computed, signal } from '@angular/core';
// import { NgClass } from '../../../../../../node_modules/@angular/common/types/_common_module-chunk';

export type FloodRiskStatus = 'NORMAL' | 'WARNING' | 'CRITICAL';
export type FloodFilterType = 'ALL' | FloodRiskStatus;

export interface FloodStation {
  name: string;
  waterLevel: number;
  status: FloodRiskStatus;
}

@Component({
  selector: 'app-flood-status-filter',
  // imports: [NgClass],
  templateUrl: './flood-status-filter.component.html',
  styleUrl: './flood-status-filter.component.scss',
})
export class FloodStatusFilterComponent {
  // 📌 1. โค้ดตั้งต้น (Starter Code): Signal เก็บรายชื่อสถานีวัดน้ำ 4 แห่ง
  stations = signal<FloodStation[]>([
    { name: 'สถานีคลองเตย', waterLevel: 1.2, status: 'NORMAL' },
    { name: 'สถานีบางซื่อ', waterLevel: 2.8, status: 'WARNING' },
    { name: 'สถานีรังสิต', waterLevel: 3.5, status: 'CRITICAL' },
    { name: 'สถานีบางเขน', waterLevel: 1.5, status: 'NORMAL' },
  ]);

  // TODO 1: สร้าง Signal สำหรับเก็บสถานะปุ่มกรองที่เลือกอยู่ (เช่น 'ALL' | 'WARNING' | 'CRITICAL')
  // ตัวอย่าง: selectedFilter = signal<FloodFilterType>('ALL');
  selectedFilter = signal<FloodFilterType>('ALL');

  // TODO 2: สร้าง computed() สำหรับกรองข้อมูลสถานีตามปุ่มที่เลือก
  // - ถ้าเลือก 'ALL' ให้คืนค่าสถานีทั้งหมด
  // - ถ้าเลือกสถานะอื่น ให้กรองเฉพาะสถานีที่มี status ตรงกับที่เลือก
  // ตัวอย่าง:
  // filteredStations = computed(() => { ... });
  filteredStations = computed(() => {
    const filter = this.selectedFilter();
    if (filter === 'ALL') {
      return this.stations();
    }
    return this.stations().filter(station => station.status === filter);
  });

  // TODO 3: สร้างฟังก์ชันสำหรับเปลี่ยนค่า Filter เมื่อผู้ใช้กดปุ่ม
  // setFilter(filter: FloodFilterType): void { ... }
  setFilter(filter: FloodFilterType): void {
    this.selectedFilter.set(filter);
  }

  // =========================================================
  // 🧪 Helper สำหรับทดสอบกรณี @empty (เตรียมไว้ให้กดทดสอบหน้าเว็บ)
  // =========================================================
  simulateNormalSituation(): void {
    this.stations.set([
      { name: 'สถานีคลองเตย', waterLevel: 1.2, status: 'NORMAL' },
      { name: 'สถานีบางซื่อ', waterLevel: 1.4, status: 'NORMAL' },
      { name: 'สถานีรังสิต', waterLevel: 1.6, status: 'NORMAL' },
      { name: 'สถานีบางเขน', waterLevel: 1.5, status: 'NORMAL' },
    ]);
  }

  resetStations(): void {
    this.stations.set([
      { name: 'สถานีคลองเตย', waterLevel: 1.2, status: 'NORMAL' },
      { name: 'สถานีบางซื่อ', waterLevel: 2.8, status: 'WARNING' },
      { name: 'สถานีรังสิต', waterLevel: 3.5, status: 'CRITICAL' },
      { name: 'สถานีบางเขน', waterLevel: 1.5, status: 'NORMAL' },
    ]);
  }
}

import { Component, computed, signal } from '@angular/core';

export type FloodRiskStatus = 'NORMAL' | 'WARNING' | 'CRITICAL';
export type FloodFilterType = 'ALL' | FloodRiskStatus;

export interface FloodStation {
  name: string;
  waterLevel: number;
  status: FloodRiskStatus;
}

@Component({
  selector: 'app-flood-status-filter',
  imports: [],
  templateUrl: './flood-status-filter.component.html',
  styleUrl: './flood-status-filter.component.scss',
})
export class FloodStatusFilterComponent {
  // 1. Signal เก็บรายชื่อสถานีวัดน้ำ 4 แห่ง
  stations = signal<FloodStation[]>([
    { name: 'สถานีคลองเตย', waterLevel: 1.2, status: 'NORMAL' },
    { name: 'สถานีบางซื่อ', waterLevel: 2.8, status: 'WARNING' },
    { name: 'สถานีรังสิต', waterLevel: 3.5, status: 'CRITICAL' },
    { name: 'สถานีบางเขน', waterLevel: 1.5, status: 'NORMAL' },
  ]);

  // 2. Signal สำหรับเก็บสถานะปุ่มกรองที่เลือกอยู่ ('ALL' | 'WARNING' | 'CRITICAL')
  selectedFilter = signal<FloodFilterType>('ALL');

  // 3. computed() สำหรับกรองข้อมูลสถานีตามปุ่มที่เลือก
  filteredStations = computed(() => {
    const filter = this.selectedFilter();
    const allStations = this.stations();

    if (filter === 'ALL') {
      return allStations;
    }

    return allStations.filter((station) => station.status === filter);
  });

  // 4. ฟังก์ชันสำหรับเปลี่ยนค่า Filter เมื่อผู้ใช้กดปุ่ม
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


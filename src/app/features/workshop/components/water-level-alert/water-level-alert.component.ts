import { Component, DestroyRef, OnInit, effect, inject, signal } from '@angular/core';

@Component({
  selector: 'app-water-level-alert',
  imports: [],
  templateUrl: './water-level-alert.component.html',
  styleUrl: './water-level-alert.component.scss',
})
export class WaterLevelAlertComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  // 1. Signal เก็บระดับน้ำเริ่มต้น 1.0 เมตร
  waterLevel = signal(1.0);

  constructor() {
    // 2. effect() คอยเช็คว่า ถ้า waterLevel() เกิน 3.0 เมตร ให้พ่น console.error()
    effect(() => {
      const currentLevel = this.waterLevel();
      if (currentLevel > 3.0) {
        console.error('🚨 แจ้งเตือนภัยพิบัติระดับวิกฤต!', `(ระดับน้ำ: ${currentLevel} เมตร)`);
      }
    });
  }

  ngOnInit(): void {
    // 3. Timer (setInterval) จำลองการดึงค่าเซ็นเซอร์น้ำทุกๆ 5 วินาที
    const timer = setInterval(() => {
      console.log('📡 ดึงค่าเซ็นเซอร์น้ำล่าสุด:', this.waterLevel(), 'เมตร');
    }, 5000);

    // ลงทะเบียนเคลียร์ Timer เมื่อ Component ถูกทำลายเพื่อป้องกัน Memory Leak
    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      console.log('🧹 เคลียร์ Timer เซ็นเซอร์น้ำเรียบร้อย (DestroyRef)');
    });
  }

  // 1. ฟังก์ชันจำลองฝนตกหนัก เพิ่มระดับน้ำทีละ 0.5 เมตร
  addHeavyRain(): void {
    this.waterLevel.update((level) => +(level + 0.5).toFixed(1));
  }

  // 🧪 Helper สำหรับรีเซ็ตระดับน้ำกลับเป็น 1.0 เมตร
  resetWaterLevel(): void {
    this.waterLevel.set(1.0);
  }
}


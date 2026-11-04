import { Component, DestroyRef, OnInit, effect, inject, signal } from '@angular/core';

@Component({
  selector: 'app-water-level-alert',
  imports: [],
  templateUrl: './water-level-alert.component.html',
  styleUrl: './water-level-alert.component.scss',
})
export class WaterLevelAlertComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  // 📌 1. โค้ดตั้งต้น (Starter Code): Signal เก็บระดับน้ำเริ่มต้น 1.0 เมตร
  waterLevel = signal(1.0);

  constructor() {
    // TODO 2: เขียน effect() คอยเช็คว่า ถ้า waterLevel() เกิน 3.0 เมตร (> 3.0)
    // ให้พ่น console.error('🚨 แจ้งเตือนภัยพิบัติระดับวิกฤต!') ออกทาง Console
    // ตัวอย่าง:
    // effect(() => {
    //   if (this.waterLevel() > 3.0) {
    //     console.error('🚨 แจ้งเตือนภัยพิบัติระดับวิกฤต!');
    //   }
    // });
    effect(() => {
      if (this.waterLevel() > 3.0) {
        console.error('🚨 แจ้งเตือนภัยพิบัติระดับวิกฤต!');
      }
    });
  }

  ngOnInit(): void {
    // TODO 3: เขียน Timer (setInterval) จำลองการดึงค่าเซ็นเซอร์น้ำทุกๆ 5 วินาที (5000 ms)
    // พร้อมลงทะเบียน this.destroyRef.onDestroy(() => clearInterval(timer))
    // เพื่อป้องกัน Memory Leak ตอนเปลี่ยนหน้า
    // ตัวอย่าง:
    // const timer = setInterval(() => {
    //   console.log('📡 ดึงค่าเซ็นเซอร์น้ำล่าสุด:', this.waterLevel(), 'ม.');
    // }, 5000);
    //
    // this.destroyRef.onDestroy(() => {
    //   clearInterval(timer);
    //   console.log('🧹 เคลียร์ Timer เซ็นเซอร์น้ำเรียบร้อย (DestroyRef)');
    // });
    const timer = setInterval(() => {
      console.log('📡 ดึงค่าเซ็นเซอร์น้ำล่าสุด:', this.waterLevel(), 'ม.');
    }, 5000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      console.log('🧹 เคลียร์ Timer เซ็นเซอร์น้ำเรียบร้อย (DestroyRef)');
    });
  }

  // TODO 1: เขียนฟังก์ชันเพิ่มระดับน้ำทีละ 0.5 เมตร เมื่อกดปุ่ม "จำลองฝนตกหนัก"
  addHeavyRain(): void {
    // ใช้ this.waterLevel.update(...) หรือ this.waterLevel.set(...)
    this.waterLevel.update((currentLevel) => currentLevel + 0.5);
  }

  // 🧪 Helper สำหรับรีเซ็ตระดับน้ำกลับเป็น 1.0 เมตร
  resetWaterLevel(): void {
    this.waterLevel.set(1.0);
  }
}

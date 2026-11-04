import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-daily-forecast-card',
  imports: [],
  templateUrl: './daily-forecast-card.component.html',
  styleUrl: './daily-forecast-card.component.scss',
})
export class DailyForecastCardComponent {
  // 📌 รับข้อมูลรายวันจาก Component แม่ผ่าน input.required()
  readonly date = input.required<string>();
  readonly discharge = input.required<number>();
  readonly threshold = input.required<number>();

  /**
   * TODO 2 (Step 3): คำนวณสถานะความเสี่ยงด้วย computed()
   * คืนค่า true เมื่อ this.discharge() >= this.threshold()
   */
  readonly isWarning = computed(() => {
    if (this.discharge() >= this.threshold()) {
      return true
    }
    return false
  });
}


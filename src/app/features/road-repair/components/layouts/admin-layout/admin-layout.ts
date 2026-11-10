import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CURRENT_ADMIN_ID, MOCK_REQUESTS, findUser, thaiDateFull } from '../../../mock-data';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  readonly user = findUser(CURRENT_ADMIN_ID);
  readonly initial = this.user?.name.charAt(0) ?? '?';
  readonly today = thaiDateFull();

  /** จำนวนคำร้องที่รอแอดมินตรวจสอบ — ใช้เป็น badge ข้างเมนู */
  readonly pendingCount = MOCK_REQUESTS.filter((r) => r.status === 'Submitted').length;
}

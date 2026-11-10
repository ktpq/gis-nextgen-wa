import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CURRENT_TECHNICIAN_ID, findUser } from '../../../mock-data';

@Component({
  selector: 'app-technician-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './technician-layout.html',
  styleUrl: './technician-layout.scss',
})
export class TechnicianLayout {
  readonly user = findUser(CURRENT_TECHNICIAN_ID);
  readonly initial = this.user?.name.charAt(0) ?? '?';
}

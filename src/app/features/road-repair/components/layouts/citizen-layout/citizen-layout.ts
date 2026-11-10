import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CURRENT_CITIZEN_ID, findUser } from '../../../mock-data';

@Component({
  selector: 'app-citizen-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './citizen-layout.html',
  styleUrl: './citizen-layout.scss',
})
export class CitizenLayout {
  readonly user = findUser(CURRENT_CITIZEN_ID);
  readonly initial = this.user?.name.charAt(0) ?? '?';
}

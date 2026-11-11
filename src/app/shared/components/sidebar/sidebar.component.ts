import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideDroplets, LucideList, LucideMenu } from '@lucide/angular';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, LucideDroplets, LucideList, LucideMenu],
  templateUrl: './sidebar.component.html',
  host: { class: 'block' },
})
export class SidebarComponent {
  readonly isMenuOpen = signal(false);
}

import { Component } from '@angular/core';
import { LucideDroplets, LucideHouse, LucideMenu } from '@lucide/angular';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  imports: [LucideDroplets, LucideHouse, LucideMenu],
})
export class MainLayoutComponent {}


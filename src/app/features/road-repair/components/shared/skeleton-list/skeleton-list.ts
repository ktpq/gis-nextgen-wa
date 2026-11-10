import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-list',
  templateUrl: './skeleton-list.html',
  styleUrl: './skeleton-list.scss',
})
export class SkeletonList {
  count = input(4);
  rows = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { API_BASE_URL } from '../core/config/api-url.token';
import { CategoryReference } from '../types/category';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = `${inject(API_BASE_URL)}/categories`;
  private readonly categories$ = this.http
    .get<CategoryReference[]>(this.API_URL)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  getCategories(): Observable<CategoryReference[]> {
    return this.categories$;
  }
}

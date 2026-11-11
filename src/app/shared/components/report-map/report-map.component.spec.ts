import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ReportMapComponent } from './report-map.component';
import { PROVINCE_SERVICE_URL } from '../../../core/config/api-url.token';
import { PROVINCES } from '../../constants/water-report-reference';

const queries = vi.hoisted(() => ({ ids: vi.fn(), features: vi.fn() }));
vi.mock('@arcgis/map-components/components/arcgis-map', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-zoom', () => ({}));
vi.mock('@arcgis/core/layers/FeatureLayer.js', () => ({
  default: class {
    queryObjectIds = queries.ids;
    queryFeatures = queries.features;
    destroy() {}
  },
}));

describe('Report map province interactions', () => {
  beforeEach(async () => {
    queries.ids.mockReset().mockResolvedValue(PROVINCES.map((province) => province.id));
    queries.features
      .mockReset()
      .mockImplementation(async ({ objectIds }: { objectIds: number[] }) => ({
        features: PROVINCES.filter((province) => objectIds.includes(province.id)).map(
          (province) => ({
            attributes: {
              P_code: province.code === '97' ? '38' : province.code,
              P_Name_T: province.name,
            },
            geometry: {
              type: 'polygon',
              rings: [
                [
                  [100, 13],
                  [101, 13],
                  [101, 14],
                  [100, 13],
                ],
              ],
              spatialReference: { wkid: 4326 },
            },
          }),
        ),
      }));
    await TestBed.configureTestingModule({
      imports: [ReportMapComponent],
      providers: [{ provide: PROVINCE_SERVICE_URL, useValue: 'https://example.test/provinces' }],
    }).compileComponents();
  });

  async function renderMap() {
    const fixture = TestBed.createComponent(ReportMapComponent);
    fixture.componentRef.setInput('reportsLoaded', true);
    fixture.componentRef.setInput('reports', [
      { reportId: 1, provinceId: 1, categoryId: 2, latitude: 13.7, longitude: 100.5 },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const element = root.querySelector('arcgis-map') as HTMLElement & Record<string, any>;
    const layers: any[] = [];
    const openPopup = vi.fn().mockResolvedValue(undefined);
    const hitTest = vi.fn();
    Object.assign(element, {
      ready: true,
      map: {
        findLayerById: (id: string) => layers.find((layer) => layer.id === id),
        add: (layer: any, index?: number) => layers.splice(index ?? layers.length, 0, layer),
        remove: (layer: any) => layers.splice(layers.indexOf(layer), 1),
      },
      view: { hitTest, destroyed: false },
      openPopup,
      closePopup: vi.fn(),
    });
    element.dispatchEvent(new Event('arcgisViewReadyChange'));
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, root, element, layers, openPopup, hitTest };
  }

  it('keeps report points available when boundaries are incomplete and retries only boundaries', async () => {
    queries.ids.mockResolvedValueOnce([1]);
    const { fixture, root, layers } = await renderMap();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'ไม่สามารถโหลดขอบเขตจังหวัดครบ 77',
    );
    expect(layers.find((layer) => layer.id === 'reports-points').graphics.length).toBe(1);
    expect(layers.some((layer) => layer.id === 'province-boundaries')).toBe(false);
    [...root.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('ลองโหลดขอบเขต'))!
      .click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(layers.find((layer) => layer.id === 'province-boundaries').graphics.length).toBe(77);
  });

  it('prioritizes report points above polygons and honors layer visibility controls', async () => {
    const { fixture, root, element, layers, hitTest, openPopup } = await renderMap();
    const point = layers.find((layer) => layer.id === 'reports-points').graphics.getItemAt(0);
    const polygon = layers
      .find((layer) => layer.id === 'province-boundaries')
      .graphics.getItemAt(0);
    hitTest.mockResolvedValue({
      results: [
        { type: 'graphic', graphic: polygon },
        { type: 'graphic', graphic: point },
      ],
    });
    element.dispatchEvent(
      new CustomEvent('arcgisViewImmediateClick', {
        detail: { x: 50, y: 50, mapPoint: point.geometry },
      }),
    );
    await fixture.whenStable();
    expect(openPopup.mock.lastCall?.[0].features).toEqual([point]);
    const checkbox = root.querySelector('input[type="checkbox"]') as HTMLInputElement;
    checkbox.click();
    await fixture.whenStable();
    expect(layers.find((layer) => layer.id === 'reports-points').visible).toBe(false);
    openPopup.mockClear();
    element.dispatchEvent(
      new CustomEvent('arcgisViewImmediateClick', {
        detail: { x: 50, y: 50, mapPoint: point.geometry },
      }),
    );
    await fixture.whenStable();
    expect(openPopup.mock.lastCall?.[0].title).toBe(polygon.attributes.name);
  });

  it('ignores a late boundary response after leaving the map', async () => {
    let finish!: (ids: number[]) => void;
    queries.ids.mockReturnValueOnce(
      new Promise<number[]>((resolve) => {
        finish = resolve;
      }),
    );
    const { fixture, layers } = await renderMap();
    fixture.destroy();
    finish(PROVINCES.map((province) => province.id));
    // ปล่อยผล query ทั้งสอง batch กลับมาหลัง component ถูกทำลายแล้ว
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(layers.some((layer) => layer.id === 'province-boundaries')).toBe(false);
  });
});

import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import MapView from '@arcgis/core/views/MapView';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import MapImageLayer from '@arcgis/core/layers/MapImageLayer';
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import '@arcgis/map-components/components/arcgis-search';
import { ParcelService } from '../../services/parcel.service';
import {
  ParcelDeliveryResponse,
  ParcelHub,
  ParcelType,
} from '../../models/parcel.model';

type DestinationLocation = {
  lat: number;
  lon: number;
};

@Component({
  selector: 'app-parcel-delivery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './parcel-delivery.component.html',
  styleUrl: './parcel-delivery.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ParcelDeliveryComponent implements OnDestroy {
  private readonly parcelService = inject(ParcelService);

  destinationLocation = signal<DestinationLocation | null>(null);
  lastBooking = signal<ParcelDeliveryResponse | null>(null);
  allHubs = signal<ParcelHub[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  recipientName = '';
  recipientPhone = '';
  parcelType: ParcelType = 'BOX_SMALL';
  deliveryAddress = '';

  private view: MapView | null = null;
  private destinationGraphic: Graphic | null = null;
  private routeLineGraphic: Graphic | null = null;

  private readonly drrRoadLayer = new MapImageLayer({
    id: 'drr-road-layer',
    title: 'โครงข่ายถนน DRR',
    url: 'https://gis.drr.go.th/arcgis/rest/services/GISBaseMaps/DRR_Dynamic/MapServer',
    opacity: 0.55,
    sublayers: [
      { id: 7, visible: true },
      { id: 3, visible: true },
      { id: 2, visible: true },
    ],
  });

  private readonly bmaRoadLayer = new MapImageLayer({
    id: 'bma-road-layer',
    title: 'ถนนกรุงเทพมหานคร',
    url: 'https://district.bangkok.go.th/arcgis/rest/services/bma/SEDBasemap/MapServer',
    opacity: 0.45,
    sublayers: [
      { id: 20, visible: true },
    ],
  });

  onMapReady(event: Event): void {
    if (this.view) return;

    const mapElement = event.currentTarget as HTMLArcgisMapElement;
    this.view = mapElement.view;
    mapElement.map?.addMany([this.drrRoadLayer, this.bmaRoadLayer]);
    this.loadHubsOnMap();

    this.view.on('click', (event) => {
      if (!event.mapPoint) return;
      const lat = event.mapPoint.latitude != null ? Number(event.mapPoint.latitude.toFixed(6)) : 0;
      const lon = event.mapPoint.longitude != null ? Number(event.mapPoint.longitude.toFixed(6)) : 0;

      this.destinationLocation.set({ lat, lon });
      this.renderDestinationPin(event.mapPoint);
    });
  }

  private loadHubsOnMap(): void {
    this.parcelService.getAllHubs().subscribe({
      next: (hubs) => {
        this.allHubs.set(hubs);
        if (!this.view) return;

        hubs.forEach((hub) => {
          const pt = new Point({ longitude: hub.longitude, latitude: hub.latitude });
          const marker = new SimpleMarkerSymbol({
            style: 'square',
            color: '#1d4ed8',
            size: '14px',
            outline: { color: '#ffffff', width: 2 },
          });

          const graphic = new Graphic({
            geometry: pt,
            symbol: marker,
            popupTemplate: {
              title: hub.name,
              content: `
                <p><b>รหัสศูนย์:</b> ${hub.hubCode}</p>
                <p><b>ที่ตั้ง:</b> ${hub.locationName}</p>
                <p><b>เบอร์ติดต่อ:</b> ${hub.phone}</p>
              `,
            },
          });

          this.view?.graphics.add(graphic);
        });
      },
      error: () => {
        this.errorMessage.set('ไม่สามารถโหลดข้อมูลศูนย์กระจายพัสดุจากระบบหลังบ้านได้');
      },
    });
  }

  private renderDestinationPin(point: Point): void {
    if (!this.view) return;

    if (this.destinationGraphic) {
      this.view.graphics.remove(this.destinationGraphic);
    }

    const pinSymbol = new SimpleMarkerSymbol({
      style: 'circle',
      color: '#ea580c',
      size: '16px',
      outline: { color: '#ffffff', width: 2 },
    });

    const latText = point.latitude != null ? point.latitude.toFixed(4) : '';
    const lonText = point.longitude != null ? point.longitude.toFixed(4) : '';

    this.destinationGraphic = new Graphic({
      geometry: point,
      symbol: pinSymbol,
      popupTemplate: {
        title: 'ตำแหน่งปลายทางผู้รับพัสดุ',
        content: `พิกัด: <b>${latText}, ${lonText}</b>`,
      },
    });

    this.view.graphics.add(this.destinationGraphic);
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) {
      alert('อุปกรณ์ของคุณไม่รองรับการดึงพิกัด GPS');
      return;
    }

    this.isLoading.set(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lon = Number(position.coords.longitude.toFixed(6));

        this.destinationLocation.set({ lat, lon });

        if (this.view) {
          const pt = new Point({ longitude: lon, latitude: lat });
          this.renderDestinationPin(pt);
          this.view.goTo({ center: [lon, lat], zoom: 14 }, { duration: 800 });
        }

        this.isLoading.set(false);
      },
      (error) => {
        alert('ไม่สามารถดึงตำแหน่ง GPS ได้: ' + error.message);
        this.isLoading.set(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  onSubmitParcel(): void {
    const loc = this.destinationLocation();
    const recipientName = this.recipientName.trim();
    const recipientPhone = this.recipientPhone;

    this.errorMessage.set(null);

    if (!recipientName || !recipientPhone) {
      this.errorMessage.set('กรุณากรอกชื่อผู้รับและเบอร์โทรศัพท์ให้ครบถ้วน');
      return;
    }

    if (!/^0\d{9}$/.test(recipientPhone)) {
      this.errorMessage.set('กรุณากรอกเบอร์โทรศัพท์เป็นตัวเลข 10 หลักและขึ้นต้นด้วย 0 เช่น 0891234567');
      return;
    }

    if (!loc) {
      this.errorMessage.set('กรุณาเลือกตำแหน่งปลายทางบนแผนที่ หรือใช้ตำแหน่ง GPS');
      return;
    }

    this.recipientName = recipientName;
    this.recipientPhone = recipientPhone;

    this.isLoading.set(true);

    this.parcelService
      .createParcelDelivery({
        recipientName: this.recipientName,
        recipientPhone: this.recipientPhone,
        parcelType: this.parcelType,
        deliveryAddress: this.deliveryAddress,
        latitude: loc.lat,
        longitude: loc.lon,
      })
      .subscribe({
        next: (res) => {
          try {
            this.drawRouteFromBackend(res.routeCoordinates);
            this.lastBooking.set(res);
          } catch (error) {
            this.errorMessage.set(
              error instanceof Error ? error.message : 'ไม่สามารถคำนวณเส้นทางบนถนนได้'
            );
          } finally {
            this.isLoading.set(false);
          }
        },
        error: (err) => {
          this.errorMessage.set(this.getApiErrorMessage(err));
          this.isLoading.set(false);
        },
      });
  }

  private getApiErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ';
    }

    const response = error.error as { detail?: string; title?: string; errors?: Record<string, string[]> } | null;
    const validationMessages = response?.errors
      ? Object.values(response.errors).flat().join(' ')
      : '';
    const detail = response?.detail || validationMessages || response?.title || error.message;

    return `เกิดข้อผิดพลาด (${error.status}): ${detail}`;
  }

  private drawRouteFromBackend(routeCoordinates: number[][]): void {
    if (!this.view) return;
    if (routeCoordinates.length < 2) {
      throw new Error('Backend ไม่ได้ส่งข้อมูลเส้นทางกลับมา');
    }

    if (this.routeLineGraphic) {
      this.view.graphics.remove(this.routeLineGraphic);
    }

    const routeGraphic = new Graphic({
      geometry: new Polyline({ paths: [routeCoordinates] }),
      symbol: new SimpleLineSymbol({ color: [37, 99, 235, 0.9], width: 4, style: 'solid' }),
    });

    this.routeLineGraphic = routeGraphic;
    this.view.graphics.add(routeGraphic);

    if (routeGraphic.geometry?.extent) {
      this.view.goTo(routeGraphic.geometry.extent.expand(1.25), { duration: 800 });
    }
  }

  ngOnDestroy(): void {
    if (this.view) {
      this.view.destroy();
    }
  }
}

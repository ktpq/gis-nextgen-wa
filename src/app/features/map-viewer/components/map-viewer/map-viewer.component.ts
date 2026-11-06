import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

// Import Map Components
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

// Import Layer สำหรับจัดเก็บข้อมูลบนแผนที่
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicLayer from '@arcgis/core/layers/GraphicsLayer';

// Import Geometry และ Graphic
import Point from '@arcgis/core/geometry/Point';
import Polygon from '@arcgis/core/geometry/Polygon';
import Graphic from '@arcgis/core/Graphic';

// Import Symbol สำหรับกำหนดรูปแบบการแสดงผล
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';

// Import เครื่องมือ Identify สำหรับค้นหาข้อมูลจากตำแหน่งที่คลิก
import IdentifyParameters from '@arcgis/core/rest/support/IdentifyParameters';
import { identify } from '@arcgis/core/rest/identify';
@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MapViewerComponent {
  // URL หลักของ Map Service ขอบเขตการปกครอง และ URL ของ Layer ขอบเขตจังหวัด
  private readonly boundaryMapServiceUrl = 'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer';
  private readonly provinceMapUrl = `${this.boundaryMapServiceUrl}/2`;

  // ฟังก์ชันหลัก ทำงานเมื่อ ArcGIS Map พร้อมใช้งาน
  onArcgisViewReadyChange = async (event: CustomEvent) => {
    const mapElement = event.target as HTMLArcgisMapElement;

    // ป้องกันการสร้าง Layer และ Click Event ซ้ำ เมื่อ Map ส่ง Ready Event มากกว่าหนึ่งครั้ง
    if (mapElement.map?.findLayerById('province-boundaries')) {
      return;
    }

    // สร้าง Layer และ Graphic แต่ละประเภท
    const provFeatureLayer = this.createProvinceLayer();
    const graphicsLayer = this.createGraphicsLayer();
    const pointGraphic = this.createPointGraphic();
    const lineGraphic = this.createLineGraphic();
    const graphicPolygon = this.createPolygonGraphic();

    // Query และแสดงขอบเขตกรุงเทพมหานคร
    await this.addBangkokBoundary(provFeatureLayer, graphicsLayer);

    // เตรียมการทำงานเมื่อผู้ใช้คลิกบนแผนที่
    this.registerMapClickHandler(mapElement, graphicsLayer);

    // เพิ่ม Graphic เริ่มต้นลงใน GraphicsLayer
    graphicsLayer.add(lineGraphic);
    graphicsLayer.add(pointGraphic);
    graphicsLayer.add(graphicPolygon);

    // เพิ่ม Layer ขอบเขตจังหวัดและ GraphicsLayer ลงในแผนที่
    mapElement.map?.add(provFeatureLayer);
    mapElement.map?.add(graphicsLayer);
  };

  // สร้าง FeatureLayer สำหรับแสดงข้อมูลขอบเขตจังหวัดจาก Map Service
  private createProvinceLayer(): FeatureLayer {
    return new FeatureLayer({
      id: 'province-boundaries',
      url: this.provinceMapUrl,
    });
  }

  // สร้าง GraphicsLayer สำหรับเก็บ Point, Polyline และ Polygon ที่วาดขึ้นเอง
  private createGraphicsLayer(): GraphicLayer {
    return new GraphicLayer({
      id: 'graphics-layer',
    });
  }

  // สร้าง Point พร้อม Marker สีแดงที่ตำแหน่งเริ่มต้น
  private createPointGraphic(): Graphic {
    const point = new Point({
      latitude: 13.69992,
      longitude: 100.5408628,
    });

    const markerSymbol = new SimpleMarkerSymbol({
      color: 'red',
      size: '20px',
    });

    return new Graphic({
      geometry: point,
      symbol: markerSymbol,
    });
  }

  // สร้าง Polyline พร้อม Line Symbol สีน้ำเงิน
  private createLineGraphic(): Graphic {
    const lineSymbol = new SimpleLineSymbol({
      color: 'blue',
      width: 2,
    });

    return new Graphic({
      geometry: {
        type: 'polyline',
        paths: [
          [
            [100, 13],
            [101, 14],
            [100, 15],
          ],
        ],
      },
      symbol: lineSymbol,
    });
  }

  // สร้าง Polygon พร้อม Fill Symbol สำหรับแสดงพื้นที่ตัวอย่าง
  private createPolygonGraphic(): Graphic {
    const polygonSymbol = new Polygon({
      rings: [
        [
          [100, 13],
          [101, 14],
          [100, 15],
          [100, 13],
        ],
      ],
    });

    const fillSymbol = new SimpleFillSymbol();

    return new Graphic({
      geometry: polygonSymbol,
      symbol: fillSymbol,
    });
  }

  // Query ขอบเขตกรุงเทพมหานคร แล้วเพิ่มพื้นที่สีน้ำเงินลงใน GraphicsLayer
  private async addBangkokBoundary(
    provFeatureLayer: FeatureLayer,
    graphicsLayer: GraphicLayer,
  ): Promise<void> {
    const query = provFeatureLayer.createQuery();
    query.where = "P_code = '10'";
    query.returnGeometry = true;
    query.outFields = ['*'];

    const data = await provFeatureLayer.queryFeatures(query);
    console.log('data', data);

    // สร้าง Symbol สีน้ำเงินโปร่งใสสำหรับเน้นพื้นที่กรุงเทพมหานคร
    const symbol = new SimpleFillSymbol({
      color: [0, 0, 255, 0.5],
      outline: {
        color: [0, 0, 255],
      },
    });

    // ถ้าพบข้อมูล ให้นำ Geometry รายการแรกมาแสดงบน GraphicsLayer
    if (data.features.length > 0) {
      const geometry = data.features[0].geometry;
      const graphic = new Graphic({ geometry, symbol });
      graphicsLayer.add(graphic);
    }
  }

  // ลงทะเบียน Click Event เพื่อวาง Marker และ Identify จังหวัดจากจุดที่คลิก
  private registerMapClickHandler(
    mapElement: HTMLArcgisMapElement,
    graphicsLayer: GraphicLayer,
  ): void {
    const view = mapElement.view;

    view.on('click', async (event) => {
      const mapPoint = event.mapPoint;
      console.log('mapPoint', mapPoint);

      const currentGraphic = this.createClickedPointGraphic(mapPoint);
      await this.identifyProvince(view, mapPoint);

      // ลบ Graphic เดิมทั้งหมด แล้วแสดง Marker สีเขียวที่ตำแหน่งล่าสุด
      graphicsLayer.removeAll();
      graphicsLayer.add(currentGraphic);
    });
  }

  // สร้าง Marker สีเขียวสำหรับแสดงตำแหน่งล่าสุดที่ผู้ใช้คลิก
  private createClickedPointGraphic(mapPoint: Point): Graphic {
    return new Graphic({
      geometry: mapPoint,
      symbol: new SimpleMarkerSymbol({
        color: 'green',
        size: '15px',
      }),
    });
  }

  // ส่งตำแหน่งที่คลิกไปยัง Identify API เพื่อค้นหาข้อมูลจังหวัด
  private async identifyProvince(
    view: HTMLArcgisMapElement['view'],
    mapPoint: Point,
  ): Promise<void> {
    const idenParam = new IdentifyParameters();
    idenParam.tolerance = 3;
    idenParam.layerOption = 'all';
    idenParam.layerIds = [2];
    idenParam.mapExtent = view.extent;
    idenParam.width = view.width;
    idenParam.height = view.height;
    idenParam.geometry = mapPoint;

    const { results } = await identify(this.boundaryMapServiceUrl, idenParam);
    console.log('results', results);
  }
}

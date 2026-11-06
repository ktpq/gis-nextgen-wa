import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

// เรียกใช้ ArcGIS Map Components ที่แสดงแผนที่และปุ่มซูม
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

// Layer และ Graphic สำหรับแสดงขอบเขตตำบลกับพื้นที่ที่ถูกเลือก
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';

// Symbol และ Renderer สำหรับกำหนดรูปแบบเส้นขอบกับสี Highlight
import SimpleRenderer from '@arcgis/core/renderers/SimpleRenderer';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';

// รูปแบบข้อมูลพื้นที่ตำบลที่นำไปแสดงในกล่องรายละเอียด
interface SelectedSubDistrict {
  province: string;
  district: string;
  subDistrict: string;
}

@Component({
  selector: 'app-gis-map',
  templateUrl: './gis-map.component.html',
  styleUrl: './gis-map.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class GisMapComponent {
  // URL ของชั้นข้อมูลขอบเขตตำบลจาก GISTDA
  private readonly subDistrictUrl = 'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer/4';

  // ป้องกันการผูก pointer-move ซ้ำ เมื่อ Map ส่ง Ready Event มากกว่าหนึ่งครั้ง
  private firstMapLoad = false;

  // เก็บลำดับการคลิกล่าสุด เพื่อป้องกันผล hitTest ครั้งเก่ากลับมาทับผลครั้งใหม่
  private latestClickRequestId = 0;

  // เก็บค่าพิกัดล่าสุดของตำแหน่งเมาส์ เพื่อแสดงผลบนหน้าเว็บ
  readonly latitude = signal<number>(0);
  readonly longitude = signal<number>(0);

  // เก็บข้อมูลจังหวัด อำเภอ และตำบลของพื้นที่ที่ผู้ใช้เลือก
  readonly selectedSubDistrict = signal<SelectedSubDistrict | null>(null);

  onArcgisViewReadyChange = (event: CustomEvent): void => {
    if (this.firstMapLoad) {
      return;
    }

    this.firstMapLoad = true;

    // เข้าถึง Map Element และ View เพื่อรับ Event จากแผนที่
    const mapElement = event.target as HTMLArcgisMapElement;
    const view = mapElement.view;

    // สร้าง Layer ขอบเขตตำบล และ Layer สำหรับแสดง Highlight
    const subDistrictLayer = this.createSubDistrictLayer();
    const highlightLayer = this.createHighlightLayer();

    // เพิ่ม Layer ลงในแผนที่ โดยวาง Highlight ไว้บนขอบเขตตำบล
    mapElement.map?.addMany([subDistrictLayer, highlightLayer]);

    // เตรียม Click Event สำหรับเลือกและ Highlight ตำบล
    this.registerSubDistrictClickHandler(mapElement, subDistrictLayer, highlightLayer);

    // ติดตามตำแหน่งเมาส์ทุกครั้งที่เลื่อนผ่านบนแผนที่
    view.on('pointer-move', (pointerEvent) => {
      // แปลงตำแหน่งบนหน้าจอเป็นจุดพิกัดจริงบนแผนที่
      const mapPoint = view.toMap(pointerEvent);
      const latitude = mapPoint?.latitude ?? 0;
      const longitude = mapPoint?.longitude ?? 0;

      // อัปเดตค่าพิกัดที่นำไปแสดงบริเวณมุมขวาของแผนที่
      this.latitude.set(latitude);
      this.longitude.set(longitude);
    });
  };

  // สร้าง FeatureLayer สำหรับแสดงเส้นขอบของแต่ละตำบล
  private createSubDistrictLayer(): FeatureLayer {
    return new FeatureLayer({
      id: 'subdistrict-boundaries',
      title: 'ขอบเขตตำบล',
      url: this.subDistrictUrl,
      outFields: ['*'],
      popupEnabled: false,
      renderer: new SimpleRenderer({
        symbol: new SimpleFillSymbol({
          // ใช้สีพื้นโปร่งใส เพื่อให้ยังมองเห็น Basemap ด้านล่าง
          color: [255, 255, 255, 0.02],
          outline: {
            color: [51, 65, 85, 0.7],
            width: 0.75,
          },
        }),
      }),
    });
  }

  // สร้าง GraphicsLayer แยกไว้สำหรับแสดงตำบลที่ถูก Highlight เท่านั้น
  private createHighlightLayer(): GraphicsLayer {
    return new GraphicsLayer({
      id: 'subdistrict-highlight',
      title: 'ตำบลที่เลือก',
    });
  }

  // ผูก Click Event เพื่อค้นหาตำบลที่ถูกคลิกและจัดการ Highlight
  private registerSubDistrictClickHandler(
    mapElement: HTMLArcgisMapElement,
    subDistrictLayer: FeatureLayer,
    highlightLayer: GraphicsLayer,
  ): void {
    const view = mapElement.view;

    view.on('click', async (clickEvent) => {
      const clickRequestId = ++this.latestClickRequestId;

      // ลบ Highlight เดิมก่อนทุกครั้ง รวมถึงกรณีคลิกทะเลหรือพื้นที่ว่าง
      highlightLayer.removeAll();
      this.selectedSubDistrict.set(null);

      // ตรวจสอบว่าตำแหน่งที่คลิกโดนชิ้นข้อมูลใน Layer ตำบลหรือไม่
      const hitResponse = await view.hitTest(clickEvent, {
        include: subDistrictLayer,
      });
      const hitResult = hitResponse.results.find(
        (result) => result.type === 'graphic' && result.graphic.layer === subDistrictLayer,
      );

      // ถ้ามีการคลิกครั้งใหม่ระหว่างรอ hitTest ให้ยกเลิกผลจากคลิกครั้งเก่า
      if (clickRequestId !== this.latestClickRequestId) {
        return;
      }

      // ถ้าไม่พบตำบล ให้จบการทำงานโดยปล่อย Highlight Layer ว่างไว้
      if (hitResult?.type !== 'graphic') {
        return;
      }

      // สร้าง Graphic สีเขียวจาก Geometry ของตำบลที่ถูกคลิก
      const highlightGraphic = new Graphic({
        geometry: hitResult.graphic.geometry,
        attributes: hitResult.graphic.attributes,
        symbol: new SimpleFillSymbol({
          color: [34, 197, 94, 0.3],
          outline: {
            color: [22, 163, 74, 1],
            width: 2,
          },
        }),
      });

      highlightLayer.add(highlightGraphic);
      this.showSubDistrictInfo(hitResult.graphic);
    });
  } 

  // อ่าน Attributes จากชิ้นข้อมูลที่คลิก แล้วส่งไปแสดงในกล่องรายละเอียด
  private showSubDistrictInfo(graphic: Graphic): void {
    const attributes = graphic.attributes;

    this.selectedSubDistrict.set({
      province: String(attributes['P_Name_T'] ?? '-'),
      district: String(attributes['A_Name_T'] ?? '-'),
      subDistrict: String(attributes['T_Name_T'] ?? '-'),
    });
  }
}

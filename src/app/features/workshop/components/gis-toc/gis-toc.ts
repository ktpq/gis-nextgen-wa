import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';

@Component({
  selector: 'app-gis-toc',
  imports: [],
  templateUrl: './gis-toc.html',
  styleUrl: './gis-toc.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})

export class MapViewerComponent {
  readonly boundaryMapServiceUrl = 'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer';
  readonly importantPlaceMapServiceUrl ='https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%AA%E0%B8%96%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%AA%E0%B8%B3%E0%B8%84%E0%B8%B1%E0%B8%8D/MapServer';
  boundaryOpacity = 100;

  readonly provinceLayer = new FeatureLayer({
    id: 'province-layer',
    title: 'ขอบเขตจังหวัด',
    url: this.boundaryMapServiceUrl + '/2',
    visible: true,
    // labelsVisible: false,
    renderer: {
      type: 'simple',
      symbol: {
        type: 'simple-fill',
        color: [200, 239, 255, 80],
        outline: {
        color: '#324350',
        width: 2,
        },
      },
    },
  });

   readonly districtLayer = new FeatureLayer({
    id: 'district-layer',
    title: 'ขอบเขตอำเภอ',
    url: this.boundaryMapServiceUrl + '/3',
    visible: false,
    renderer: {
      type: 'simple',
      symbol: {
        type: 'simple-fill',
        color: [224, 247, 250, 35],
        outline: {
          color: '#0284c7',
          width: 1.5,
        },
      },
    },
  });

  readonly subdistrictLayer = new FeatureLayer({
    id: 'subdistrict-layer',
    title: 'ขอบเขตตำบล',
    url: this.boundaryMapServiceUrl + '/4',
    visible: false,
    renderer: {
      type: 'simple',
      symbol: {
        type: 'simple-fill',
        color: [0, 0, 0, 0],
        outline: {
          color: '#64748b',
          width: 0.8,
        },
      },
    },
  });


  readonly religiousPlaceLayer = new FeatureLayer({
    id: 'religious-place-layer',
    title: 'สถานที่ทางศาสนา',
    url: this.importantPlaceMapServiceUrl + '/1',
    visible: false,
  });

  readonly touristAttractionLayer = new FeatureLayer({
    id: 'touris-attraction-layer',
    title: 'สถานที่ท่องเที่ยว',
    url: this.importantPlaceMapServiceUrl + '/2',
    visible: false,
  });

  readonly hospitalLayer = new FeatureLayer({
    id: 'hospital-layer',
    title: 'โรงพยาบาล',
    url: this.importantPlaceMapServiceUrl + '/3',
    visible: false,
  });

  readonly schoolLayer = new FeatureLayer({
    id: 'school-layer',
    title: 'โรงเรียน',
    url: this.importantPlaceMapServiceUrl + '/4',
    visible: false,
  });

  toggleProvince(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.provinceLayer.visible = checkbox.checked;
  }

  toggleDistrict(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.districtLayer.visible = checkbox.checked;
  }

  toggleSubDistrict(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.subdistrictLayer.visible = checkbox.checked;
  }

  setBoundaryOpacity(event: Event) {
    const input = event.target as HTMLInputElement;
    const opacity = Number(input.value) / 100;

    this.boundaryOpacity = Number(input.value);

    this.provinceLayer.opacity = opacity;
    this.districtLayer.opacity = opacity;
    this.subdistrictLayer.opacity = opacity;
  }

  toggleReligiousPlace(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.religiousPlaceLayer.visible = checkbox.checked;
  }

  toggleTouristAttraction(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.touristAttractionLayer.visible = checkbox.checked;
  }

  toggleHospital(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.hospitalLayer.visible = checkbox.checked;
  }

  toggleSchool(event: Event) {
    const checkbox = event.target as HTMLInputElement;
    this.schoolLayer.visible = checkbox.checked;
  }
  

  onMapReady = async (event: Event) => {
    const mapElement = event.currentTarget as HTMLArcgisMapElement;
    const map = mapElement.map;

    if (!map) return;

    map.addMany([
      this.provinceLayer, 
      this.districtLayer, 
      this.subdistrictLayer,
      this.religiousPlaceLayer,
      this.touristAttractionLayer,
      this.hospitalLayer,
      this.schoolLayer,
    ]);
  }
}

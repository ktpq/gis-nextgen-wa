import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import Graphic from '@arcgis/core/Graphic';
import Polygon from '@arcgis/core/geometry/Polygon';
import Polyline from '@arcgis/core/geometry/Polyline';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol.js";
import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-zoom";
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import IdentifyParameters from '@arcgis/core/rest/support/IdentifyParameters';
import {identify} from '@arcgis/core/rest/identify';

@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})

export class MapViewerComponent {
  readonly pointer = signal<{ longitude: number; latitude: number } | null>(null);
  readonly subdistrictInfo = signal<Record<string, unknown> | null>(null);
  private firstLoad = true;

  onArcgisViewLayerviewCreate = async (e: CustomEvent) => {
    if (!this.firstLoad) return;

    // console.log(e);
    const mapElement = e.target as HTMLArcgisMapElement;
    const boundaryMapServiceUrl = 'https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer'
    const proviceMapUrl = boundaryMapServiceUrl + '/2';
    const districtUrl = boundaryMapServiceUrl + '/4'
    
    const provinceLayer = new FeatureLayer({
      id: 'prov-ft-lyr',
      url: proviceMapUrl,
    });
    
    const gpLayer = new GraphicLayer({
      id: 'gp-lyr',
    });

    
    // const gppoint = new Point({
    //   latitude: 13.699922,
    //   longitude: 100.5408628,
    // });

    const markerSymbol = new SimpleMarkerSymbol({
      color: [226, 119, 40],
      outline: {
        color: [255, 255, 255],
        width: 2
      }
    });

    // const lineSymbol = new SimpleLineSymbol({
    //   color: [255, 0, 0],
    //   width: 2
    // });

    // const gpline = new Graphic({
    //   geometry: {
    //     type: "polyline",
    //     paths: [
    //       [
    //         [100, 13],
    //         [101, 14],
    //         [100, 15]
    //     ]
    //     ]
    //   },
    //   symbol: lineSymbol
    // });

    // const polygon = new Polygon({
    //   rings: [
    //     [
    //       [100, 13],
    //       [101, 14],
    //       [100, 15],
    //     ]
    //   ]
    // })


    // const query = provinceLayer.createQuery();
    // query.where = "P_code = '10'";
    // query.returnGeometry = true;
    // query.outFields = ["*"];

    // const data = await provinceLayer.queryFeatures(query);
    const symbol = new SimpleFillSymbol({
        color: [255, 168, 0, 0.5],
        outline: { color: '#000' },
    });
    
    // if (data.features.length > 0) {
    //   data.features.forEach((gp) => {
    //     console.log(gp);
    //   const geometry = gp.geometry;
    //   const provGp = new Graphic({ geometry, symbol });
    //   gpLayer.add(provGp);
    //   });
    // }
    
    // const fillSymbol = new SimpleFillSymbol ({});

    // const gpPolygon = new Graphic({ geometry: polygon, symbol: fillSymbol })

    // const gpPoint = new Graphic({ geometry: gppoint, symbol: markerSymbol });
    
    // graphicsLayer.add(gpPoint);
    // graphicsLayer.add(gpline);
    // graphicsLayer.add(gpPolygon);
    // graphicsLayer.add(polylineGraphic);

    

    const view = mapElement.view;
    view.on('pointer-move', (event) => {
      const point = view.toMap({ x: event.x, y: event.y });

      if (point?.longitude != null && point.latitude != null) {
        this.pointer.set({
          longitude: point.longitude,
          latitude: point.latitude,
        });
      }
    });

    view.on("click", async (evt) => {
      gpLayer.removeAll();
      this.subdistrictInfo.set(null);

      const mapPoint = evt.mapPoint;
      // console.log(mapPoint);

      const idenParam = new IdentifyParameters();
      idenParam.tolerance = 3;
      idenParam.layerOption = "all";
      idenParam.layerIds = [0, 1, 2, 3, 4];
      idenParam.returnGeometry = true;
      idenParam.mapExtent = view.extent;
      idenParam.width = view.width;
      idenParam.height = view.height;
      idenParam.geometry = mapPoint;

      const { results = [] } = await identify(boundaryMapServiceUrl, idenParam);
      // console.log(results);
      const subDistrict = results.find(
        (results) =>
          results.layerId === 4
      );

      

      if (!subDistrict) return;

      this.subdistrictInfo.set(subDistrict.feature.attributes);

      const  highlightGP = new Graphic({
        geometry: subDistrict.feature.geometry,
        symbol: symbol
      });

      gpLayer.add(highlightGP)

      // const clickGP = new Graphic({geometry: mapPoint, symbol: markerSymbol});
      // gpLayer.add(clickGP); 
    });

    

    // mapElement.map?.add(provinceLayer);
    mapElement.map?.add(gpLayer);
    
  }
}

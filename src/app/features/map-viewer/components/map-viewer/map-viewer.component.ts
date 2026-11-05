import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-zoom";
// import "@arcgis/map-components/components/arcgis-feature";

import { Component, input, signal, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";

import Point from "@arcgis/core/geometry/Point";
import Polyline from "@arcgis/core/geometry/Polyline";

import Graphic from "@arcgis/core/Graphic";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol.js";
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol.js";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol";
import Polygon from "@arcgis/core/geometry/Polygon";

@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class MapViewerComponent {
    onArcgisViewReadyChange(event: CustomEvent){
      console.log(event);
      const mapElement = event.target as HTMLArcgisMapElement;
      const provinceMapUrl = "https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer/2"
      
      const provFtLayer = new FeatureLayer({ id: "prov-ft-lyr", url: provinceMapUrl })
      const graphicLayer = new GraphicsLayer({ id: "graphic-lyr" })

      const point = new Point({
        latitude: 13, longitude: 100
      })

      const markerSymbol = new SimpleMarkerSymbol({
        color: "red",
        size: "20px",  // pixels
      })

      const gpPoint = new Graphic({
        geometry: point,
        symbol: markerSymbol,
      })

      const polyline = {
        type: 'polyline',
        paths: [
          [100,13],
          [101,14],
          [100, 15]
        ]
      }

      const lineSymbol = new SimpleLineSymbol({
        color: "blue",
        width: "3px"
      })

      const gpLine = new Graphic({
        geometry: {
          type: 'polyline',
          paths: [
            [
              [100,13],
              [101,14],
              [100, 15]
            ]
          ]
        }
      })

      const polygon = new Polygon({
          rings: [
            [
              [100,13],
              [101,14],
              [100, 15],
              [100,13]
            ]
          ]
      })

      const fillSymbol = new SimpleFillSymbol()

      const gpPolygon = new Graphic({
        geometry: polygon,
        symbol: fillSymbol
      })

      graphicLayer.graphics.add(gpPoint)
      graphicLayer.graphics.add(gpLine)
      graphicLayer.graphics.add(gpPolygon)
      
      mapElement.map?.add(graphicLayer)
      mapElement.map?.add(provFtLayer)

      
    }
}


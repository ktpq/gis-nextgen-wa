import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-zoom";
// import "@arcgis/map-components/components/arcgis-feature";

import { Component, input, signal, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";

import Point from "@arcgis/core/geometry/Point";
import Polyline from "@arcgis/core/geometry/Polyline";
import Polygon from "@arcgis/core/geometry/Polygon";
import Graphic from "@arcgis/core/Graphic";

import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol.js";
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol.js";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol";

import { identify } from "@arcgis/core/rest/identify.js";
import IdentifyParameters from "@arcgis/core/rest/support/IdentifyParameters";

@Component({
  selector: 'app-map-viewer',
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class MapViewerComponent {
    // private firstLoad = true;
    currentPoint = signal<Point>(new Point({ x: 0, y: 0 }));
    onArcgisViewReadyChange = async (event: CustomEvent) => {
      // if (!this.firstLoad) return;
      // console.log(event);
      const mapElement = event.target as HTMLArcgisMapElement;
      const boundaryMapServiceUrl = "https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer"
      const provinceMapUrl = boundaryMapServiceUrl + "/2";
      const tamMapUrl = boundaryMapServiceUrl + "/4";
      
      
      const graphicLayer = new GraphicsLayer({ id: "graphic-lyr" });
      const provFtLayer = new FeatureLayer({ id: "prov-ft-lyr", url: provinceMapUrl });
      const tamFtLayer = new FeatureLayer({ id: "tam-ft-lyr", url: tamMapUrl });

      

      // const query = provFtLayer.createQuery();
      // query.where = "P_code = '10'";
      // query.returnGeometry = true;
      // query.outFields = ['*'];

      // const data = await provFtLayer.queryFeatures(query);
      // console.log("Data from Map service", data);

      const symbol = new SimpleFillSymbol({
          color: "orange",
          outline: {
            color: "#000000"
          }
        })

      const pointSymbol = new SimpleMarkerSymbol({
          color: "blue",
          outline: {
            color: "#000000"
          }
        })

      // if (data.features.length > 0){
      //   const features = data.features;
        
      //   features.forEach((feature) => {
      //     const geometry = feature.geometry;
      //     const gp = new Graphic({ geometry: geometry, symbol })
      //     graphicLayer.add(gp);

      //   })
      // }

      // ------------

      const view = mapElement.view;
      
      view.on("pointer-move", (event) => {
        const mapPoint = view.toMap(event);
        this.currentPoint.set(mapPoint);
      })
      
      view.on("click", async (event) => {
          event.stopPropagation();
          const mapPoint = event.mapPoint;

          const idenParam = new IdentifyParameters({
            width: view.width,
            height: view.height,
            geometry: mapPoint,
            mapExtent: view.extent,
            layerIds: [4],
            returnGeometry: true,
            tolerance: 3,
           });

          identify(boundaryMapServiceUrl, idenParam).then((res) => {
            console.log(res.results);

            if (!res.results || res.results.length === 0) {
              graphicLayer.removeAll();
              view.closePopup();
              return;
            }

            const feature = res.results[0].feature
            const geometry = feature.geometry;
            const attr = feature.attributes;
            
            const polygonSymbol = new SimpleFillSymbol({
              color: [255, 0, 0, 0.5],
            })

            const tam = new Graphic({
              geometry: geometry,
              symbol: polygonSymbol,
            })

            graphicLayer.removeAll();
            graphicLayer.add(tam);
            
            view.openPopup({
              title: "Detail",
              location: mapPoint,
              content: `จังหวัด: ${attr.P_Name_T} \nอำเภอ: ${attr.A_Name_T} \nตำบล: ${attr.T_Name_T}`
            })

            console.log("ถึงแล้ว");
          })
          
      })

      

  
      
      // mapElement.map?.add(provFtLayer)
      mapElement.map?.add(graphicLayer)
      mapElement.map?.add(tamFtLayer);

      // this.firstLoad = false;
    }
    
}


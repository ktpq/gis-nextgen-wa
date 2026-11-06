import "@arcgis/map-components/components/arcgis-map";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import SimpleRenderer from "@arcgis/core/renderers/SimpleRenderer";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol";
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol";

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

import { MAP_CATALOG } from "../../map-catalog";

import type { Map, Layer } from "../../map-catalog";
import { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";

@Component({
  selector: 'app-layer-control',
  imports: [],
  templateUrl: './layer-control.html',
  styleUrl: './layer-control.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class LayerControl {

  mapCatalog = signal<Map[]>(MAP_CATALOG);
  mapComponent?: ArcgisMap;
  onMapLoad(event: CustomEvent){
    // variable declares

    this.mapComponent = event.target as ArcgisMap;
    const mapView = this.mapComponent.view;

    this.initMapAndLayer(this.mapComponent, this.mapCatalog());
    
  }

  setMenuVisible(mapId: string){
    this.mapCatalog.update(maps => 
      maps.map(m => 
        m.id !== mapId 
        ? m 
        : { ...m, isOpen: !m.isOpen })
    )
  }

  toggleMap(mapId: string){
    this.mapCatalog.update(maps => 
      maps.map(m => 
        m.id !== mapId 
        ? m 
        : { ...m, status: !m.status })
    )
    this.initMapAndLayer(this.mapComponent!, this.mapCatalog());
  }

  toggleLayer(mapId: string, layerId: string) {
    this.mapCatalog.update(maps =>
      maps.map(m =>
        m.id !== mapId
          ? m
          : { ...m, layers: m.layers.map(l => l.id === layerId ? { ...l, status: !l.status } : l) }
        )
      );
      this.initMapAndLayer(this.mapComponent!, this.mapCatalog());
  }

  setOpacity(mapId: string, layerId: string, value: string) {
    const opacity = Number(value);
    this.mapCatalog.update(maps =>
      maps.map(m =>
        m.id !== mapId
          ? m
          : { ...m, layers: m.layers.map(l => l.id === layerId ? { ...l, opacity } : l) }
      )
      );

      const featureLayer = this.mapComponent?.map?.findLayerById("layer-" + layerId);
      if (featureLayer) featureLayer.opacity = opacity / 100;
  }

  initMapAndLayer(mapComponent: HTMLArcgisMapElement, mapCatalog: Map[]){

    if (!mapComponent) return

    mapComponent.map?.removeAll();
    mapCatalog.forEach((map) => {
      if (!map.status) return
      map.layers.forEach((layer) => {
        if (!layer.status) return

        const featureLayer = new FeatureLayer({
          url: `${map.url + layer.url}`,
          id: "layer-" + layer.id,
          opacity: layer.opacity / 100,
          renderer: this.buildRenderer(layer),
        })

        mapComponent.map?.add(featureLayer);
      })
    })
  }

  buildRenderer(layer: Layer) {
    switch (layer.geometryType) {
      case 'point':
        return new SimpleRenderer({
          symbol: new SimpleMarkerSymbol({
            color: layer.color,
            size: 8,
            outline: { color: 'white', width: 1 },
          }),
        });
      case 'polyline':
        return new SimpleRenderer({
          symbol: new SimpleLineSymbol({ color: layer.color, width: 2 }),
        });
      case 'polygon':
        return new SimpleRenderer({
          symbol: new SimpleFillSymbol({
            color: layer.color,
            outline: { color: "black", width: 1.5 },
          }),
        });
    }
  }
}

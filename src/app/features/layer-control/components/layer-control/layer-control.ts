import "@arcgis/map-components/components/arcgis-map";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

import { MAP_CATALOG } from "../../map-catalog";

import type { Map } from "../../map-catalog";

@Component({
  selector: 'app-layer-control',
  imports: [],
  templateUrl: './layer-control.html',
  styleUrl: './layer-control.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class LayerControl {

  
  mapCatalog = signal<Map[]>(MAP_CATALOG);

  onMapLoad(event: CustomEvent){
    // variable declares

    const mapComponent = event.target as HTMLArcgisMapElement;
    const mapView = mapComponent.view;
  }

  setLayerVisible(mapId: string){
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
  }

  toggleLayer(mapId: string, layerId: string) {
    this.mapCatalog.update(maps =>
      maps.map(m =>
        m.id !== mapId
          ? m
          : { ...m, layers: m.layers.map(l => l.id === layerId ? { ...l, status: !l.status } : l) }
        )
      );
      console.log(this.mapCatalog());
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
}
}

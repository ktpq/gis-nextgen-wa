import "@arcgis/map-components/components/arcgis-map";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

import { MAP_CATALOG } from "../../map-catalog";

import type { Map } from "../../map-catalog";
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
      this.initMapAndLayer(this.mapComponent!, this.mapCatalog());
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
          opacity: layer.opacity,
        })
        console.log(featureLayer);

        mapComponent.map?.add(featureLayer);
      })
    })
  }
}

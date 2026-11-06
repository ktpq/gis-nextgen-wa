import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-zoom";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import SimpleRenderer from "@arcgis/core/renderers/SimpleRenderer";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol";
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol";
import SimpleFillSymbol from "@arcgis/core/symbols/SimpleFillSymbol";

import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MAP_CATALOG } from "../../map-catalog";

import type { Map, Layer } from "../../map-catalog";
import { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";

@Component({
  selector: 'app-layer-control',
  imports: [RouterLink],
  templateUrl: './layer-control.html',
  styleUrl: './layer-control.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class LayerControl {

  mapCatalog = signal<Map[]>(MAP_CATALOG);
  mapComponent?: ArcgisMap;

  activeLayers = computed(() =>
    this.mapCatalog().flatMap(m => m.status ? m.layers.filter(l => l.status) : [])
  );
  onMapLoad(event: CustomEvent){
    // variable declares

    this.mapComponent = event.target as ArcgisMap;
    const mapView = this.mapComponent.view;

    this.initMapAndLayer(this.mapComponent, this.mapCatalog());
    
  }

  clearAll() {
    this.mapCatalog.update(maps =>
      maps.map(m => ({ ...m, status: false, layers: m.layers.map(l => ({ ...l, status: false })) }))
    );
    this.initMapAndLayer(this.mapComponent!, this.mapCatalog());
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

    const myMap = mapComponent?.map;
    if (!myMap) return

    // เพิ่ม/ลบเฉพาะส่วนที่ต่างจากที่อยู่บนแผนที่ ตัวที่เปิดอยู่แล้วไม่ถูกแตะ
    mapCatalog.forEach((map) => {
      map.layers.forEach((layer) => {
        const shouldShow = map.status && layer.status;
        const existing = myMap.findLayerById("layer-" + layer.id);

        if (shouldShow && !existing) {
          myMap.add(new FeatureLayer({
            url: `${map.url + layer.url}`,
            id: "layer-" + layer.id,
            opacity: layer.opacity / 100,
            renderer: this.buildRenderer(layer),
          }));
        } else if (!shouldShow && existing) {
          myMap.remove(existing);
        }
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

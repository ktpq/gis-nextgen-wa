import "@arcgis/map-components/components/arcgis-map";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import Feature from "@arcgis/core/widgets/Feature";

@Component({
  selector: 'app-layer-control',
  imports: [],
  templateUrl: './layer-control.html',
  styleUrl: './layer-control.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class LayerControl {

  onMapLoad(event: CustomEvent){
    // variable declares

    const mapComponent = event.target as HTMLArcgisMapElement;
    const mapView = mapComponent.view;
    

    
    
  }
}

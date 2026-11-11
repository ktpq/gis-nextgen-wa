export interface ParcelHub {
  hubId: number;
  hubCode: string;
  name: string;
  locationName: string;
  phone: string;
  latitude: number;
  longitude: number;
}

export type ParcelType = 'DOCUMENT' | 'BOX_SMALL' | 'BOX_MEDIUM' | 'BOX_LARGE' | 'FRAGILE';

export interface CreateParcelRequest {
  recipientName: string;
  recipientPhone: string;
  parcelType: ParcelType;
  deliveryAddress?: string;
  latitude: number;
  longitude: number;
}

export interface ParcelDeliveryResponse {
  parcelId: number;
  trackingNumber: string;
  recipientName: string;
  recipientPhone: string;
  parcelType: string;
  assignedHubId: number;
  assignedHubName: string;
  hubLatitude: number;
  hubLongitude: number;
  distanceKm: number;
  distanceMeters: number;
  estimatedShippingFee: number;
  status: string;
  createdAt: string;
  routeCoordinates: number[][];
}


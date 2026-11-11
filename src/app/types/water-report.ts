export interface WaterReport {
  reportId: number;
  provinceId: number;
  categoryId: number;
  provinceCode: string;
  provinceName: string;
  region: string | null;
  categoryName: string;
  title: string;
  description: string | null;
  latitude: number;
  longitude: number;
  waterLevelCentimeters: number;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface WaterReportSearchParams {
  keyword?: string;
  provinceId?: number;
  categoryId?: number;
  status?: string;
}

export interface CreateWaterReportRequest {
  provinceId: number;
  categoryId: number;
  title: string;
  description: string | null;
  latitude: number;
  longitude: number;
  waterLevelCentimeters: number;
}

export interface CreateWaterReportResponse {
  reportId: number;
}

export interface UpdateWaterReportRequest extends CreateWaterReportRequest {
  status: 'Pending' | 'InProgress' | 'Resolved';
}

export interface WaterReport {
  reportId: number;
  provinceId: number;
  categoryId: number;
  provinceCode: string;
  provinceName: string;
  region: string;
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

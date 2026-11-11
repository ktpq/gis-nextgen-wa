export interface ProvinceReference {
  provinceId: number;
  provinceCode: string;
  provinceName: string;
  region?: string | null;
  areaKm2?: number | null;
}

export interface ProvinceQueryResponse {
  features?: Array<{ attributes: { P_code: string; P_Name_T?: string } }>;
  error?: { message?: string };
}

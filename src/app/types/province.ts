export interface ProvinceReference {
  id: number;
  code: string;
  name: string;
}

export interface ProvinceQueryResponse {
  features?: Array<{ attributes: { P_code: string; P_Name_T?: string } }>;
  error?: { message?: string };
}

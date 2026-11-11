import { PROVINCES } from '../constants/water-report-reference';

// GISTDA ใช้รหัสทางการ 38; backend seed ของโครงการใช้ 97 สำหรับบึงกาฬ
export function provinceForBoundary(code: string, name?: string) {
  const backendCode = code.trim() === '38' ? '97' : code.trim();
  const province = PROVINCES.find((item) => item.code === backendCode);
  if (!province) return undefined;
  if (name !== undefined && name.replace(/^จังหวัด/, '').trim() !== province.name) return undefined;
  return province;
}

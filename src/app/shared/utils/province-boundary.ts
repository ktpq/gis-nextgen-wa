import { PROVINCES } from '../constants/water-report-reference';
import { ProvinceReference } from '../../types/province';

// GISTDA ใช้รหัสทางการ 38; backend seed ของโครงการใช้ 97 สำหรับบึงกาฬ
export function provinceForBoundary(
  code: string,
  name?: string,
  references: readonly ProvinceReference[] = PROVINCES.map((province) => ({
    provinceId: province.id,
    provinceCode: province.code,
    provinceName: province.name,
  })),
): ProvinceReference | undefined {
  const backendCode = code.trim() === '38' ? '97' : code.trim();
  const province = references.find((item) => item.provinceCode === backendCode);
  if (!province) return undefined;
  if (name !== undefined && name.replace(/^จังหวัด/, '').trim() !== province.provinceName) return undefined;
  return province;
}

export interface WaterStationItem {
  id: number;
  code: string;
  name: string;
  province: string;
  amphoe: string;
  basin: string;
  agency: string;
  lat: number;
  lng: number;
  waterLevelMsl: number | null;
  minBank: number | null;
  storagePercent: number | null;
  situationLevel: number; // 1 ถึง 5 (1=น้ำน้อยวิกฤต, 2=น้ำน้อย, 3=น้ำปกติ, 4=น้ำมากเฝ้าระวัง, 5=น้ำล้นตลิ่งวิกฤต)
  updatedAt: string;
}

export interface ThaiWaterRawItem {
  id?: number;
  waterlevel_datetime?: string;
  waterlevel_msl?: string | number | null;
  storage_percent?: string | number | null;
  situation_level?: number | string | null;
  station?: {
    id?: number;
    tele_station_name?: { th?: string; en?: string };
    tele_station_oldcode?: string;
    tele_station_lat?: string | number;
    tele_station_long?: string | number;
    min_bank?: number | string | null;
  };
  geocode?: {
    province_name?: { th?: string };
    amphoe_name?: { th?: string };
  };
  basin?: {
    basin_name?: { th?: string };
  };
  agency?: {
    agency_name?: { th?: string };
    agency_shortname?: { th?: string };
  };
}

export interface ThaiWaterRawResponse {
  waterlevel_data?: {
    result?: string;
    data?: ThaiWaterRawItem[];
  };
}

/**
 * ฟังก์ชันช่วยแปลงข้อมูลดิบจาก ThaiWater API ให้เป็นโครงสร้างแบนเรียบใช้ง่าย
 */
export function mapThaiWaterResponse(rawResponse: ThaiWaterRawResponse | null | undefined): WaterStationItem[] {
  const rawList: ThaiWaterRawItem[] = rawResponse?.waterlevel_data?.data ?? [];

  return rawList
    .filter((item) => Boolean(item?.station?.tele_station_name?.th))
    .map((item, index) => ({
      id: Number(item.id || item.station?.id || index + 1),
      code: item.station?.tele_station_oldcode || '-',
      name: item.station?.tele_station_name?.th || 'ไม่ระบุชื่อสถานี',
      province: item.geocode?.province_name?.th || '-',
      amphoe: item.geocode?.amphoe_name?.th || '-',
      basin: item.basin?.basin_name?.th || '-',
      agency: item.agency?.agency_shortname?.th || item.agency?.agency_name?.th || '-',
      lat: Number(item.station?.tele_station_lat) || 13.7563,
      lng: Number(item.station?.tele_station_long) || 100.5018,
      waterLevelMsl: item.waterlevel_msl != null && item.waterlevel_msl !== '' ? Number(item.waterlevel_msl) : null,
      minBank: item.station?.min_bank != null && item.station?.min_bank !== '' ? Number(item.station.min_bank) : null,
      storagePercent: item.storage_percent != null && item.storage_percent !== '' ? Number(item.storage_percent) : null,
      situationLevel: Number(item.situation_level) || 3,
      updatedAt: item.waterlevel_datetime || '-',
    }));
}

/**
 * ข้อมูลจำลองสำรอง (Fallback Mock Data) 8 สถานีทั่วไทย
 * ใช้กรณีอินเทอร์เน็ตขัดข้องหรือติด CORS
 */
export const FALLBACK_MOCK_STATIONS: WaterStationItem[] = [
  {
    id: 1001,
    code: 'P.1',
    name: 'สะพานนวรัฐ',
    province: 'เชียงใหม่',
    amphoe: 'เมืองเชียงใหม่',
    basin: 'ลุ่มน้ำปิง',
    agency: 'ชป.',
    lat: 18.7883,
    lng: 99.0044,
    waterLevelMsl: 304.85,
    minBank: 304.2,
    storagePercent: 108.5,
    situationLevel: 5,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1002,
    code: 'C.2',
    name: 'ค่ายจิรประวัติ',
    province: 'นครสวรรค์',
    amphoe: 'เมืองนครสวรรค์',
    basin: 'ลุ่มน้ำเจ้าพระยา',
    agency: 'ชป.',
    lat: 15.6852,
    lng: 100.1254,
    waterLevelMsl: 25.1,
    minBank: 26.2,
    storagePercent: 89.4,
    situationLevel: 4,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1003,
    code: 'C.13',
    name: 'ท้ายเขื่อนเจ้าพระยา',
    province: 'ชัยนาท',
    amphoe: 'สรรพยา',
    basin: 'ลุ่มน้ำเจ้าพระยา',
    agency: 'ชป.',
    lat: 15.1606,
    lng: 100.18,
    waterLevelMsl: 16.45,
    minBank: 16.34,
    storagePercent: 102.1,
    situationLevel: 5,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1004,
    code: 'C.29A',
    name: 'ศูนย์ศิลปาชีพบางไทร',
    province: 'พระนครศรีอยุธยา',
    amphoe: 'บางไทร',
    basin: 'ลุ่มน้ำเจ้าพระยา',
    agency: 'ชป.',
    lat: 14.2051,
    lng: 100.5067,
    waterLevelMsl: 3.85,
    minBank: 4.1,
    storagePercent: 91.2,
    situationLevel: 4,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1005,
    code: 'M.7',
    name: 'สะพานเสรีประชาธิปไตย',
    province: 'อุบลราชธานี',
    amphoe: 'เมืองอุบลราชธานี',
    basin: 'ลุ่มน้ำมูล',
    agency: 'ชป.',
    lat: 15.2244,
    lng: 104.8588,
    waterLevelMsl: 112.4,
    minBank: 112.0,
    storagePercent: 104.3,
    situationLevel: 5,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1006,
    code: 'E.1',
    name: 'บ้านท่าพระ',
    province: 'ขอนแก่น',
    amphoe: 'เมืองขอนแก่น',
    basin: 'ลุ่มน้ำชี',
    agency: 'สสน.',
    lat: 16.3315,
    lng: 102.8112,
    waterLevelMsl: 147.2,
    minBank: 150.0,
    storagePercent: 64.5,
    situationLevel: 3,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1007,
    code: 'N.1',
    name: 'หน้าสำนักงานป่าไม้',
    province: 'น่าน',
    amphoe: 'เมืองน่าน',
    basin: 'ลุ่มน้ำน่าน',
    agency: 'ชป.',
    lat: 18.7745,
    lng: 100.7811,
    waterLevelMsl: 194.1,
    minBank: 198.5,
    storagePercent: 25.0,
    situationLevel: 2,
    updatedAt: '2026-11-03 16:00',
  },
  {
    id: 1008,
    code: 'X.37A',
    name: 'คลองท่าตะเภา',
    province: 'ชุมพร',
    amphoe: 'เมืองชุมพร',
    basin: 'ลุ่มน้ำภาคใต้ฝั่งตะวันออก',
    agency: 'ชป.',
    lat: 10.493,
    lng: 99.18,
    waterLevelMsl: 4.2,
    minBank: 8.5,
    storagePercent: 8.5,
    situationLevel: 1,
    updatedAt: '2026-11-03 16:00',
  },
];

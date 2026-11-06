export interface Map {
    id: string;
    name: string;
    isOpen: boolean;
    status: boolean;
    url: string
    layers: Layer[]
}

export interface Layer {
    id: string;
    name: string;
    color: string;
    geometryType: 'point' | 'polyline' | 'polygon';
    status: boolean;
    opacity: number
    url: string
}

export const MAP_CATALOG: Map[] = [
    {
        id: "ข้อมูลเขตการปกครอง",
        name: "ข้อมูลเขตการปกครอง",
        isOpen: true,
        status: true,
        url: "https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer",
        layers: [
            {
                id: "ตำแหน่งองค์กรปกครองส่วนท้องถิ่น",
                name: "ตำแหน่งองค์กรปกครองส่วนท้องถิ่น",
                color: "green",
                geometryType: "point",
                status: false,
                opacity: 70,
                url: "/0"
            },
            {
                id: "ตำแหน่งหมู่บ้าน",
                name: "ตำแหน่งหมู่บ้าน",
                color: "red",
                geometryType: "point",
                status: false,
                opacity: 30,
                url: "/1"
            },
            {
                id: "ขอบเขตจังหวัด",
                name: "ขอบเขตจังหวัด",
                color: "yellow",
                geometryType: "polygon",
                status: false,
                opacity: 50,
                url: "/2"
            },
            {
                id: "ขอบเขตอำเภอ",
                name: "ขอบเขตอำเภอ",
                color: "blue",
                geometryType: "polygon",
                status: false,
                opacity: 40,
                url: "/3"
            },
            {
                id: "ขอบเขตตำบล",
                name: "ขอบเขตตำบล",
                color: "purple",
                geometryType: "polygon",
                status: false,
                opacity: 20,
                url: "/4"
            }
        ]
    },
    {
        id: "สถานที่สำคัญ",
        name: "สถานที่สำคัญ",
        isOpen: true,
        status: true,
        url: "https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%AA%E0%B8%96%E0%B8%B2%E0%B8%99%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%AA%E0%B8%B3%E0%B8%84%E0%B8%B1%E0%B8%8D/MapServer",
        layers: [
            // {
            //     id: "สถานที่สำคัญ",
            //     name: "สถานที่สำคัญ",
            //     color: "green",
            //     geometryType: "point",
            //     status: false,
            //     opacity: 50,
            //     url: "/0"
            // },
            {
                id: "สถานที่ทางศาสนา",
                name: "สถานที่ทางศาสนา ",
                color: "red",
                geometryType: "point",
                status: false,
                opacity: 50,
                url: "/1"
            },
            {
                id: "สถานที่ท่องเที่ยว",
                name: "สถานที่ท่องเที่ยว",
                color: "yellow",
                geometryType: "point",
                status: false,
                opacity: 50,
                url: "/2"
            },
            {
                id: "โรงพยาบาล",
                name: "โรงพยาบาล",
                color: "blue",
                geometryType: "point",
                status: false,
                opacity: 50,
                url: "/3"
            },
            {
                id: "โรงเรียน",
                name: " โรงเรียน",
                color: "purple",
                geometryType: "point",
                status: false,
                opacity: 50,
                url: "/4"
            }
        ]
    },
]
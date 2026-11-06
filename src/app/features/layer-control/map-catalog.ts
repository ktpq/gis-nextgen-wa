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
    status: boolean;
    opacity: number
    url: string
}

export const MAP_CATALOG: Map[] = [
    {
        id: "ข้อมูลเขตการปกครอง",
        name: "ข้อมูลเขตการปกครอง",
        isOpen: true,
        status: false,
        url: "https://gistdaportal.gistda.or.th/arcgis/rest/services/%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B9%80%E0%B8%82%E0%B8%95%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%81%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%87/MapServer",
        layers: [
            {
                id: "ตำแหน่งองค์กรปกครองส่วนท้องถิ่น",
                name: "ตำแหน่งองค์กรปกครองส่วนท้องถิ่น",
                color: "green",
                status: true,
                opacity: 70,
                url: "/0"
            },
            {
                id: "ตำแหน่งหมู่บ้าน",
                name: "ตำแหน่งหมู่บ้าน",
                color: "red",
                status: false,
                opacity: 30,
                url: "/1"
            },
            {
                id: "ขอบเขตจังหวัด",
                name: "ขอบเขตจังหวัด",
                color: "yellow",
                status: true,
                opacity: 50,
                url: "/2"
            },
            {
                id: "ขอบเขตอำเภอ",
                name: "ขอบเขตอำเภอ",
                color: "blue",
                status: false,
                opacity: 40,
                url: "/3"
            },
            {
                id: "ขอบเขตตำบล",
                name: "ขอบเขตตำบล",
                color: "purple",
                status: false,
                opacity: 20,
                url: "/4"
            }
        ]
    }
]
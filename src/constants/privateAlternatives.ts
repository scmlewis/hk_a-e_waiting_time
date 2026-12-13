export interface PrivateAlternativeClinic {
  id: string
  region: 'hk-island' | 'kowloon' | 'nt'
  nameEn: string
  nameZh: string
  districtEn: string
  districtZh: string
  hoursEn: string
  hoursZh: string
  feeRangeEn: string
  feeRangeZh: string
  phoneDisplay: string
  dialHref: string
  mapsUrl: string
}

export const PRIVATE_ALTERNATIVES: PrivateAlternativeClinic[] = [
  {
    id: 'hksh-opc',
    region: 'hk-island',
    nameEn: 'HK Sanatorium & Hospital (24h OPC)',
    nameZh: '養和醫院 24 小時門診部',
    districtEn: 'Happy Valley',
    districtZh: '跑馬地',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$500–900',
    feeRangeZh: '診金約 HK$500–900 起',
    phoneDisplay: '2835 8600',
    dialHref: 'tel:+85228358600',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Hong+Kong+Sanatorium+and+Hospital+Happy+Valley',
  },
  {
    id: 'gleneagles-ae',
    region: 'hk-island',
    nameEn: 'Gleneagles Hospital (24h A&E)',
    nameZh: '港怡醫院 24 小時急症室',
    districtEn: 'Wong Chuk Hang',
    districtZh: '黃竹坑',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$480–850',
    feeRangeZh: '診金約 HK$480–850 起',
    phoneDisplay: '3153 9000',
    dialHref: 'tel:+85231539000',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gleneagles+Hospital+Hong+Kong',
  },
  {
    id: 'baptist-opc',
    region: 'kowloon',
    nameEn: 'HK Baptist Hospital (24h OPC)',
    nameZh: '香港浸信會醫院 24 小時門診',
    districtEn: 'Kowloon Tong',
    districtZh: '九龍塘',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$380–750',
    feeRangeZh: '診金約 HK$380–750 起',
    phoneDisplay: '2339 8941',
    dialHref: 'tel:+85223398941',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Hong+Kong+Baptist+Hospital',
  },
  {
    id: 'st-teresa-opc',
    region: 'kowloon',
    nameEn: "St. Teresa's Hospital (24h OPC)",
    nameZh: '聖德肋撒醫院 24 小時門診',
    districtEn: 'Kowloon City',
    districtZh: '九龍城',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$350–700',
    feeRangeZh: '診金約 HK$350–700 起',
    phoneDisplay: '2200 3102',
    dialHref: 'tel:+85222003102',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=St+Teresas+Hospital+Hong+Kong',
  },
  {
    id: 'union-em',
    region: 'nt',
    nameEn: 'Union Hospital (24h Emergency Medicine)',
    nameZh: '仁安醫院 24 小時急症門診中心',
    districtEn: 'Sha Tin / Tai Wai',
    districtZh: '沙田大圍',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$420–850',
    feeRangeZh: '診金約 HK$420–850 起',
    phoneDisplay: '2608 3355',
    dialHref: 'tel:+85226083355',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Union+Hospital+Shatin',
  },
  {
    id: 'adventist-tw',
    region: 'nt',
    nameEn: 'HK Adventist Hospital — Tsuen Wan (24h Urgent Care)',
    nameZh: '香港港安醫院—荃灣 24 小時急診中心',
    districtEn: 'Tsuen Wan',
    districtZh: '荃灣',
    hoursEn: '24 Hours',
    hoursZh: '24 小時',
    feeRangeEn: 'From HK$400–800',
    feeRangeZh: '診金約 HK$400–800 起',
    phoneDisplay: '2275 6888',
    dialHref: 'tel:+85222756888',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Hong+Kong+Adventist+Hospital+Tsuen+Wan',
  },
]

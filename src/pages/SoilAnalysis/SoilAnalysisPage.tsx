import { useEffect, useMemo, useState } from 'react';
import MobileWheelPicker from '../../components/MobileWheelPicker';
import {
  analyzeSoilReport,
  findNearbySoilLabs,
  getSoilAnalysisFileUrl,
  listSoilAnalyses,
  loadDistrictOptions,
  loadProvinceOptions,
  type SoilAnalysisRecord,
  type SoilLabResult,
} from '../../lib/soilAnalysisService';
import soilHero from '../../assets/soil/soil-hero.png';
import soilStep1 from '../../assets/soil/soil-step-1.png';
import soilStep2 from '../../assets/soil/soil-step-2.png';
import soilStep3 from '../../assets/soil/soil-step-3.png';
import soilStep4 from '../../assets/soil/soil-step-4.png';
import './soilAnalysis.css';
import { addPoints } from '../../gamification/useGamificationStore';

type Field = {
  id: string | number;
  name: string;
  crop?: string;
  area?: number;
  ada?: string | number;
  parsel?: string | number;
  city?: string;
  district?: string;
  village?: string;
  latitude?: number | null;
  longitude?: number | null;
  parcelCentroidLat?: number | null;
  parcelCentroidLng?: number | null;
};

type MenuItem = {
  screen: string;
  label: string;
  badge?: string;
};

type Props = {
  fields: Field[];
  selectedFieldId: string;
  onFieldChange: (id: string) => void;
  onBack: () => void;

  // Global Layout entegrasyonu için opsiyonel.
  onNavigate?: (screen: string) => void;
  desktopMenuItems?: MenuItem[];
  sideMenuOpen?: boolean;
  setSideMenuOpen?: (open: boolean) => void;
};

type LocationOption = {
  id: number;
  name: string;
};

type DisplayLab = SoilLabResult & {
  city?: string;
  district?: string;
  officialLabel?: string;
  region?: string;
};

type AppIconName =
  | 'brand'
  | 'back'
  | 'home'
  | 'field'
  | 'ai'
  | 'calendar'
  | 'more'
  | 'soil'
  | 'upload'
  | 'pin'
  | 'lab'
  | 'map'
  | 'phone'
  | 'check'
  | 'refresh'
  | 'file'
  | 'close'
  | 'chevron'
  | 'menu';

function AppIcon({
  name,
  size = 18,
}: {
  name: AppIconName;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (name) {
    case 'brand':
      return (
        <svg {...common}>
          <path d="M12 21c4.2-2.8 7-6.7 7-11.2C19 6 16 3 12 3S5 6 5 9.8C5 14.3 7.8 18.2 12 21Z" />
          <path d="M12 17V8" />
          <path d="M12 12c-2.5-.1-4.2-1.2-5.2-3M12 9.8c2.4-.1 4.1-1.1 5.1-2.8" />
        </svg>
      );
    case 'back':
      return (
        <svg {...common}>
          <path d="m15 18-6-6 6-6M9 12h10" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="m3.5 10.5 8.5-7 8.5 7M5.5 9.5V20h13V9.5M9.5 20v-6h5v6" />
        </svg>
      );
    case 'field':
      return (
        <svg {...common}>
          <path d="M4 19c4-5 8-8 16-10M4 15c4-3 8-5 16-7M4 11c4-2 8-3.2 16-4M5 20h14" />
        </svg>
      );
    case 'ai':
      return (
        <svg {...common}>
          <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Z" />
          <path d="m18.2 13 .7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1Z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="4" y="5.5" width="16" height="14" rx="2" />
          <path d="M8 3v5M16 3v5M4 10h16" />
        </svg>
      );
    case 'more':
      return (
        <svg {...common}>
          <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'soil':
      return (
        <svg {...common}>
          <path d="M4 8h16M4 12h16M4 16h16M7 6v4M12 10v4M17 14v4" />
        </svg>
      );
    case 'upload':
      return (
        <svg {...common}>
          <path d="M12 16V4m0 0-4 4m4-4 4 4M5 20h14" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...common}>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case 'lab':
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v5l-5 9a2.5 2.5 0 0 0 2.2 3.7h9.6A2.5 2.5 0 0 0 19 17l-5-9V3" />
          <path d="M7.2 15h9.6" />
        </svg>
      );
    case 'map':
      return (
        <svg {...common}>
          <path d="m4 6 5-2 6 2 5-2v14l-5 2-6-2-5 2V6Z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
      );
    case 'phone':
      return (
        <svg {...common}>
          <path d="M6.5 3.5 9 3l1.3 4-2 1.3a14.4 14.4 0 0 0 7.4 7.4l1.3-2L21 15l-.5 2.5A4 4 0 0 1 16.6 21C9 20.2 3.8 15 3 7.4A4 4 0 0 1 6.5 3.5Z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16 9" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 7v5h-5M19 12a7 7 0 1 0-1.4 4.2" />
        </svg>
      );
    case 'file':
      return (
        <svg {...common}>
          <path d="M6 3h8l4 4v14H6V3Z" />
          <path d="M14 3v5h5M9 12h6M9 16h6" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="m7 7 10 10M17 7 7 17" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      );
    default:
      return null;
  }
}

const SAMPLE_STEPS = [
  {
    no: '1',
    image: soilStep1,
    title: 'Tarlayı temsil edecek noktaları seç',
    short: 'Zikzak yürüyüş ile farklı noktalardan alt numune al.',
    details:
      'Tarlayı zikzak şekilde dolaş. Aynı özellikteki alanlardan 15–20 noktaya kadar alt numune al; yol kenarı, gübre yığını ve sıra dışı alanları genel numuneye karıştırma.',
  },
  {
    no: '2',
    image: soilStep2,
    title: 'Yüzeyi temizle ve uygun derinliğe in',
    short: 'Tarla bitkilerinde genel olarak 0–20/30 cm.',
    details:
      'Yüzeydeki bitki artığını ve taşları uzaklaştır. Kürek veya toprak burgusu ile laboratuvarın istediği derinlikten numune al.',
  },
  {
    no: '3',
    image: soilStep3,
    title: 'Alt numuneleri temiz kovada karıştır',
    short: 'Homojen bir birleşik numune hazırla.',
    details:
      'Aynı derinlikten aldığın numuneleri temiz ve kuru plastik kovada iyice karıştır. Numunenin başka gübre veya kimyasallarla temas etmemesine dikkat et.',
  },
  {
    no: '4',
    image: soilStep4,
    title: 'Yaklaşık 1 kg numuneyi torbala ve etiketle',
    short: 'Tarla, ürün, tarih ve derinlik bilgisini yaz.',
    details:
      'Karışımdan laboratuvarın istediği miktarı ayır, temiz numune torbasına koy ve bilgilerini okunaklı biçimde etiketle.',
  },
];

const OFFICIAL_FALLBACK_LABS: DisplayLab[] = [
  {
    name: 'Toprak, Gübre ve Su Kaynakları Merkez Araştırma Enstitüsü',
    address:
      'Gayret Mah. Fatih Sultan Mehmet Bulvarı No:32, Yenimahalle / Ankara',
    phone: '0 312 315 65 60',
    latitude: 39.9540711,
    longitude: 32.8130008,
    city: 'Ankara',
    district: 'Yenimahalle',
    region: 'İç Anadolu',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Toprak%20G%C3%BCbre%20ve%20Su%20Kaynaklar%C4%B1%20Merkez%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC',
  },
  {
    name: 'Atatürk Toprak, Su ve Tarımsal Meteoroloji Araştırma Enstitüsü',
    address:
      'Pınar Mah. Babaeski Yolu Cad. No:121/1, Merkez / Kırklareli',
    phone: '0 288 214 29 44',
    latitude: 41.728,
    longitude: 27.214,
    city: 'Kırklareli',
    district: 'Merkez',
    region: 'Marmara',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Atat%C3%BCrk%20Toprak%20Su%20ve%20Tar%C4%B1msal%20Meteoroloji%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC',
  },
  {
    name: 'Karadeniz Tarımsal Araştırma Enstitüsü Toprak, Su ve Bitki Analiz Laboratuvarı',
    address:
      'Çiftlik Mah. Atatürk Bulvarı No:313, Gelemen, Tekkeköy / Samsun',
    phone: '0 362 256 05 14',
    latitude: 41.221,
    longitude: 36.462,
    city: 'Samsun',
    district: 'Tekkeköy',
    region: 'Karadeniz',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Karadeniz%20Tar%C4%B1msal%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC',
  },
  {
    name: 'Doğu Anadolu Tarımsal Araştırma Enstitüsü Toprak ve Bitki Besleme Laboratuvarı',
    address:
      'Aziziye (Ilıca) Mah. E80 Bulvarı 301D, Aziziye / Erzurum',
    phone: '0 442 327 14 40',
    latitude: 39.945,
    longitude: 41.108,
    city: 'Erzurum',
    district: 'Aziziye',
    region: 'Doğu Anadolu',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Do%C4%9Fu%20Anadolu%20Tar%C4%B1msal%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC',
  },
  {
    name: 'Uluslararası Tarımsal Araştırma ve Eğitim Merkezi',
    address: 'Camikebir Mah. Maltepe Yolu No:27/1, Menemen / İzmir',
    phone: '0 232 831 10 52',
    latitude: 38.607,
    longitude: 27.069,
    city: 'İzmir',
    district: 'Menemen',
    region: 'Ege',
    officialLabel: 'Resmî araştırma kurumu',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Uluslararas%C4%B1%20Tar%C4%B1msal%20Ara%C5%9Ft%C4%B1rma%20ve%20E%C4%9Fitim%20Merkezi%20Menemen',
  },
  {
    name: 'Alata Bahçe Kültürleri Araştırma Enstitüsü Toprak Analiz Laboratuvarı',
    address:
      'Alparslan Türkeş Bulvarı No:492, Erdemli / Mersin',
    phone: '0 324 518 00 52',
    latitude: 36.605,
    longitude: 34.306,
    city: 'Mersin',
    district: 'Erdemli',
    region: 'Akdeniz',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=Alata%20Bah%C3%A7e%20K%C3%BClt%C3%BCrleri%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC',
  },
  {
    name: 'GAP Tarımsal Araştırma Enstitüsü Laboratuvarı',
    address:
      'Paşabağı Mah. Recep Tayyip Erdoğan Bulvarı No:106, Haliliye / Şanlıurfa',
    phone: '0 414 313 28 83',
    latitude: 37.167,
    longitude: 38.795,
    city: 'Şanlıurfa',
    district: 'Haliliye',
    region: 'Güneydoğu Anadolu',
    officialLabel: 'Resmî laboratuvar',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=GAP%20Tar%C4%B1msal%20Ara%C5%9Ft%C4%B1rma%20Enstit%C3%BCs%C3%BC%20%C5%9Eanl%C4%B1urfa',
  },
];

function normalize(value: unknown) {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR');
}

function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function fallbackLabsFor(
  city?: string,
  district?: string,
  lat?: number | null,
  lng?: number | null,
): DisplayLab[] {
  const cityName = normalize(city);
  const districtName = normalize(district);
  const hasCoords =
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  return OFFICIAL_FALLBACK_LABS.map((lab) => {
    const next = { ...lab };

    if (
      hasCoords &&
      Number.isFinite(Number(lab.latitude)) &&
      Number.isFinite(Number(lab.longitude))
    ) {
      next.distanceKm = calculateDistanceKm(
        Number(lat),
        Number(lng),
        Number(lab.latitude),
        Number(lab.longitude),
      );
    }

    return next;
  }).sort((a, b) => {
    const aCity = normalize(a.city);
    const bCity = normalize(b.city);
    const aDistrict = normalize(a.district);
    const bDistrict = normalize(b.district);

    const aLocal =
      (cityName && aCity === cityName ? 4 : 0) +
      (districtName && aDistrict === districtName ? 2 : 0);
    const bLocal =
      (cityName && bCity === cityName ? 4 : 0) +
      (districtName && bDistrict === districtName ? 2 : 0);

    if (aLocal !== bLocal) return bLocal - aLocal;

    const aDistance = a.distanceKm ?? Number.POSITIVE_INFINITY;
    const bDistance = b.distanceKm ?? Number.POSITIVE_INFINITY;
    return aDistance - bDistance;
  });
}

function navIcon(screen: string, label: string): AppIconName {
  const lower = normalize(label);

  if (screen === 'soilAnalysisHub') return 'soil';
  if (screen === 'home') return 'home';
  if (lower.includes('takvim')) return 'calendar';
  if (lower.includes('ai')) return 'ai';
  if (lower.includes('tarla')) return 'field';

  return 'chevron';
}



async function prepareSoilReportFile(file: File): Promise<File> {
  const mime = String(file.type || '').toLowerCase();
  const extension = file.name.split('.').pop()?.toLowerCase();

  // Supabase Edge Function / Gemini rapor akışında WEBP bazı sürümlerde
  // non-2xx hatasına yol açabiliyor. Backend promptuna dokunmadan
  // tarayıcıda JPEG'e dönüştürüp aynı analiz fonksiyonuna gönderiyoruz.
  if (mime !== 'image/webp' && extension !== 'webp') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();

      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error('WEBP rapor görseli okunamadı.'));
      img.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, image.naturalWidth || image.width);
    canvas.height = Math.max(1, image.naturalHeight || image.height);

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Görsel dönüştürme alanı oluşturulamadı.');
    }

    // JPEG şeffaflığı desteklemediği için beyaz taban kullan.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('WEBP raporu JPEG formatına çevrilemedi.'));
          }
        },
        'image/jpeg',
        0.92,
      );
    });

    const baseName =
      file.name.replace(/\.[^/.]+$/, '').trim() || 'soil-report';

    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: file.lastModified || Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

type NormalizedSoilAiResult = {
  soilSummary: string;
  cropInterpretation: string;
  attentionPoints: string[];
  recommendations: string[];
};

function normalizeSoilAiResult(value: unknown): NormalizedSoilAiResult | null {
  let raw = value;

  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      return raw.trim()
        ? {
            soilSummary: raw.trim(),
            cropInterpretation: '',
            attentionPoints: [],
            recommendations: [],
          }
        : null;
    }
  }

  if (!raw || typeof raw !== 'object') return null;

  const source = raw as Record<string, any>;
  const nested =
    source.ai_result ??
    source.aiResult ??
    source.result ??
    source.analysis ??
    source;

  if (!nested || typeof nested !== 'object') return null;

  const soilSummary = String(
    nested.soilSummary ??
      nested.soil_summary ??
      nested.summary ??
      '',
  ).trim();

  const cropInterpretation = String(
    nested.cropInterpretation ??
      nested.crop_interpretation ??
      nested.cropComment ??
      '',
  ).trim();

  const attentionRaw =
    nested.attentionPoints ??
    nested.attention_points ??
    nested.warnings ??
    [];

  const recommendationsRaw =
    nested.recommendations ??
    nested.suggestions ??
    nested.actions ??
    [];

  const attentionPoints = Array.isArray(attentionRaw)
    ? attentionRaw
        .map((item) => String(item ?? '').trim())
        .filter(Boolean)
    : [];

  const recommendations = Array.isArray(recommendationsRaw)
    ? recommendationsRaw
        .map((item) => String(item ?? '').trim())
        .filter(Boolean)
    : [];

  if (
    !soilSummary &&
    !cropInterpretation &&
    attentionPoints.length === 0 &&
    recommendations.length === 0
  ) {
    return null;
  }

  return {
    soilSummary,
    cropInterpretation,
    attentionPoints,
    recommendations,
  };
}

export default function SoilAnalysisPage({
  fields,
  selectedFieldId,
  onFieldChange,
  onBack,
  onNavigate,
  desktopMenuItems = [],
  sideMenuOpen = false,
  setSideMenuOpen = () => undefined,
}: Props) {
  const navigate = (screen: string) => {
    if (onNavigate) {
      onNavigate(screen);
      return;
    }

    if (screen === 'home') {
      onBack();
    }
  };

  const realFields = fields.filter(
    (field) => !String(field.id).startsWith('demo'),
  );

  const selectedField =
    fields.find((field) => String(field.id) === selectedFieldId) ??
    realFields[0] ??
    fields[0];

  const selectedFieldIsDemo = Boolean(
    selectedField && String(selectedField.id).startsWith('demo'),
  );

  useEffect(() => {
    if (selectedFieldIsDemo && realFields.length > 0) {
      onFieldChange(String(realFields[0].id));
    }
  }, [onFieldChange, realFields, selectedFieldIsDemo]);

  const [reportFile, setReportFile] = useState<File | null>(null);

  const [deviceLocation, setDeviceLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');

  const [provinces, setProvinces] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [provinceId, setProvinceId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [locationOptionsLoading, setLocationOptionsLoading] = useState(false);

  const [labsLoading, setLabsLoading] = useState(false);
  const [labsMessage, setLabsMessage] = useState('');
  const [labs, setLabs] = useState<DisplayLab[]>([]);

  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState('');

  const [latestAnalysis, setLatestAnalysis] =
    useState<SoilAnalysisRecord | null>(null);

  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState<SoilAnalysisRecord[]>([]);

  const resolvedAiResult = normalizeSoilAiResult(
    (latestAnalysis as any)?.ai_result ??
      (latestAnalysis as any)?.aiResult ??
      (latestAnalysis as any)?.analysis_result ??
      null,
  );

  const fieldLat =
    selectedField?.parcelCentroidLat ?? selectedField?.latitude ?? null;

  const fieldLng =
    selectedField?.parcelCentroidLng ?? selectedField?.longitude ?? null;

  const hasFieldLocation =
    Number.isFinite(Number(fieldLat)) &&
    Number.isFinite(Number(fieldLng));

  const province = provinces.find(
    (item) => String(item.id) === provinceId,
  );

  const district = districts.find(
    (item) => String(item.id) === districtId,
  );

  const effectiveLocation = useMemo(() => {
    if (deviceLocation) {
      return {
        source: 'device' as const,
        lat: deviceLocation.lat,
        lng: deviceLocation.lng,
        city: selectedField?.city ?? province?.name ?? '',
        district: selectedField?.district ?? district?.name ?? '',
        label: 'Cihaz konumu',
      };
    }

    if (hasFieldLocation) {
      return {
        source: 'field' as const,
        lat: Number(fieldLat),
        lng: Number(fieldLng),
        city: selectedField?.city ?? '',
        district: selectedField?.district ?? '',
        label: `${selectedField?.name ?? 'Seçili tarla'} konumu`,
      };
    }

    return {
      source: 'manual' as const,
      lat: null,
      lng: null,
      city: province?.name ?? selectedField?.city ?? '',
      district: district?.name ?? selectedField?.district ?? '',
      label:
        district?.name && province?.name
          ? `${district.name} / ${province.name}`
          : province?.name ||
            [selectedField?.district, selectedField?.city]
              .filter(Boolean)
              .join(' / ') ||
            'Türkiye geneli',
    };
  }, [
    deviceLocation,
    district?.name,
    fieldLat,
    fieldLng,
    hasFieldLocation,
    province?.name,
    selectedField?.city,
    selectedField?.district,
    selectedField?.name,
  ]);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        setLocationOptionsLoading(true);
        const data = await loadProvinceOptions();

        if (mounted) setProvinces(data);
      } catch (error) {
        console.error('İller yüklenemedi:', error);
      } finally {
        if (mounted) setLocationOptionsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!provinceId) {
      setDistricts([]);
      setDistrictId('');
      return;
    }

    let mounted = true;

    void (async () => {
      try {
        setLocationOptionsLoading(true);
        const data = await loadDistrictOptions(Number(provinceId));

        if (mounted) {
          setDistricts(data);
          setDistrictId('');
        }
      } catch (error) {
        console.error('İlçeler yüklenemedi:', error);
      } finally {
        if (mounted) setLocationOptionsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [provinceId]);

  useEffect(() => {
    if (
      !selectedField?.id ||
      String(selectedField.id).startsWith('demo')
    ) {
      setHistory([]);
      return;
    }

    let mounted = true;

    void (async () => {
      try {
        setHistoryLoading(true);
        const rows = await listSoilAnalyses(String(selectedField.id));

        if (mounted) {
          setHistory(rows);
          setLatestAnalysis(rows[0] ?? null);
        }
      } catch (error) {
        console.warn('Toprak analiz geçmişi yüklenemedi:', error);
      } finally {
        if (mounted) setHistoryLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [selectedField?.id]);

  // Liste hiçbir zaman tamamen boş kalmasın.
  useEffect(() => {
    setLabs(
      fallbackLabsFor(
        selectedField?.city,
        selectedField?.district,
        hasFieldLocation ? Number(fieldLat) : null,
        hasFieldLocation ? Number(fieldLng) : null,
      ),
    );
    setLabsMessage(
      'Resmî araştırma enstitülerinden doğrulanmış genel öneriler gösteriliyor.',
    );
  }, [
    selectedField?.id,
    selectedField?.city,
    selectedField?.district,
    hasFieldLocation,
    fieldLat,
    fieldLng,
  ]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setDeviceLocation(null);
      setLocationMessage(
        hasFieldLocation
          ? 'Cihaz konumu desteklenmiyor. Seçili tarlanın konumu kullanılacak.'
          : 'Cihaz konumu desteklenmiyor. İl/ilçe veya Türkiye geneli öneriler kullanılacak.',
      );
      return;
    }

    setLocationLoading(true);
    setLocationMessage('Konum alınıyor...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setDeviceLocation(nextLocation);
        setLocationLoading(false);
        setLocationMessage('Cihaz konumu hazır.');

        setLabs(
          fallbackLabsFor(
            selectedField?.city,
            selectedField?.district,
            nextLocation.lat,
            nextLocation.lng,
          ),
        );
      },
      () => {
        setDeviceLocation(null);
        setLocationLoading(false);
        setLocationMessage(
          hasFieldLocation
            ? 'Konum izni verilmedi. Otomatik olarak seçili tarlanın konumu kullanılacak.'
            : 'Konum izni verilmedi. İl/ilçe seçimi veya Türkiye geneli öneriler kullanılacak.',
        );

        setLabs(
          fallbackLabsFor(
            selectedField?.city,
            selectedField?.district,
            hasFieldLocation ? Number(fieldLat) : null,
            hasFieldLocation ? Number(fieldLng) : null,
          ),
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      },
    );
  };

  const handleFindLabs = async () => {
    try {
      setLabsLoading(true);
      setLabsMessage('');

      const canQueryApi =
        effectiveLocation.lat != null ||
        Boolean(effectiveLocation.city) ||
        Boolean(effectiveLocation.district);

      const results = canQueryApi
        ? await findNearbySoilLabs({
            latitude: effectiveLocation.lat,
            longitude: effectiveLocation.lng,
            city: effectiveLocation.city,
            district: effectiveLocation.district,
          })
        : [];

      if (results.length > 0) {
        const normalizedResults: DisplayLab[] = results.map((lab) => ({
          ...lab,
          city: effectiveLocation.city,
          district: effectiveLocation.district,
          officialLabel: 'Yakın sonuç',
        }));

        setLabs(normalizedResults);
        setLabsMessage(
          `${results.length} yakın analiz/laboratuvar sonucu bulundu. Gitmeden önce toprak analizi hizmetini telefonla doğrulaman önerilir.`,
        );
        return;
      }

      const fallback = fallbackLabsFor(
        effectiveLocation.city,
        effectiveLocation.district,
        effectiveLocation.lat,
        effectiveLocation.lng,
      );

      setLabs(fallback);
      setLabsMessage(
        'Yakın API sonucu bulunamadı. Resmî araştırma enstitülerinden bölgeye göre sıralanmış öneriler gösteriliyor.',
      );
    } catch (error) {
      console.warn('Yakın laboratuvar araması başarısız:', error);

      const fallback = fallbackLabsFor(
        effectiveLocation.city,
        effectiveLocation.district,
        effectiveLocation.lat,
        effectiveLocation.lng,
      );

      setLabs(fallback);
      setLabsMessage(
        'Yakın arama servisine ulaşılamadı. Bunun yerine resmî laboratuvar önerileri gösteriliyor.',
      );
    } finally {
      setLabsLoading(false);
    }
  };

  // GEMINI / BACKEND AKIŞI KORUNDU.
  const handleAnalyze = async () => {
    if (!selectedField) {
      setAnalysisMessage('Önce analizin ait olduğu tarlayı seç.');
      return;
    }

    if (String(selectedField.id).startsWith('demo')) {
      setAnalysisMessage(
        'Bu örnek tarla yalnızca önizleme içindir. Analiz sonucunu kaydedebilmek için Tarlalarım bölümünde kayıtlı gerçek bir tarla seçmelisin.',
      );
      return;
    }

    if (!reportFile) {
      setAnalysisMessage(
        'Önce PDF veya fotoğraf olarak analiz raporunu yükle.',
      );
      return;
    }

    try {
      setAnalysisLoading(true);
      setAnalysisMessage(
        'Rapor yükleniyor ve Toprak Analizi AI tarafından yorumlanıyor...',
      );

      const preparedReportFile =
        await prepareSoilReportFile(reportFile);

      if (preparedReportFile !== reportFile) {
        setAnalysisMessage(
          'WEBP raporu uyumlu JPEG formatına dönüştürüldü. AI analizi başlatılıyor...',
        );
      }

      const record = await analyzeSoilReport({
        file: preparedReportFile,
        field: {
          id: String(selectedField.id),
          name: selectedField.name,
          crop: selectedField.crop ?? '',
          area: selectedField.area ?? null,
          ada: selectedField.ada ?? null,
          parsel: selectedField.parsel ?? null,
          city: selectedField.city ?? '',
          district: selectedField.district ?? '',
          village: selectedField.village ?? '',
        },
      });

      // Edge Function başarılı döndükten sonra bazı sürümlerde
      // ai_result ilk response içinde değil, DB kaydında bulunabiliyor.
      // Backend/prompt akışına dokunmadan kaydı bir kez tekrar okuyup
      // ekranda gösterilecek en güncel kaydı seçiyoruz.
      let finalRecord = record;

      if (
        !normalizeSoilAiResult(
          (record as any)?.ai_result ??
            (record as any)?.aiResult ??
            (record as any)?.analysis_result ??
            null,
        )
      ) {
        try {
          const refreshedHistory = await listSoilAnalyses(
            String(selectedField.id),
          );

          const savedRecord =
            refreshedHistory.find(
              (item) => String(item.id) === String(record.id),
            ) ??
            refreshedHistory[0] ??
            null;

          if (savedRecord) {
            finalRecord = savedRecord;
          }
        } catch (refreshError) {
          console.warn(
            'AI sonucu kayıttan tekrar okunamadı:',
            refreshError,
          );
        }
      }

      setLatestAnalysis(finalRecord);
      setHistory((current) => [
        finalRecord,
        ...current.filter(
          (item) => String(item.id) !== String(finalRecord.id),
        ),
      ]);

      const hasVisibleResult = Boolean(
        normalizeSoilAiResult(
          (finalRecord as any)?.ai_result ??
            (finalRecord as any)?.aiResult ??
            (finalRecord as any)?.analysis_result ??
            null,
        ),
      );

      let pointMessage = '';

      try {
        const reward = await addPoints('ADD_SOIL_ANALYSIS', {
          dedupeKey: `soil-analysis:${String(finalRecord.id)}`,
          metadata: {
            source: 'soil_analysis',
            analysisId: String(finalRecord.id),
            fieldId: String(selectedField.id),
            fieldName: selectedField.name,
          },
          toastTitle: 'Toprak analizi ödülü',
        });

        if (reward.awarded && reward.awardedPoints > 0) {
          pointMessage = ` +${reward.awardedPoints} Puan kazandın.`;
        }
      } catch (pointError) {
        console.warn(
          'Toprak analizi puanı verilemedi; analiz kaydı korunuyor:',
          pointError,
        );
      }

      setAnalysisMessage(
        hasVisibleResult
          ? `AI yorumu hazır, sisteme kaydedildi ve PDF raporu oluşturuldu.${pointMessage}`
          : `Analiz kaydı oluşturuldu ancak AI yorum içeriği henüz kayıtta görünmüyor. Birkaç saniye sonra geçmişten tekrar açabilirsin.${pointMessage}`,
      );

      if (hasVisibleResult) {
        window.setTimeout(() => {
          document
            .getElementById('soil-ai-result')
            ?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
        }, 80);
      }
    } catch (error) {
      setAnalysisMessage(
        error instanceof Error
          ? error.message
          : 'Toprak analizi yorumlanamadı.',
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  const openStoredFile = async (
    path: string | null | undefined,
    kind: 'report' | 'pdf',
  ) => {
    if (!path) return;

    try {
      const url = await getSoilAnalysisFileUrl(path);

      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setAnalysisMessage(
        error instanceof Error
          ? error.message
          : `${kind === 'pdf' ? 'PDF' : 'Rapor'} açılamadı.`,
      );
    }
  };

  const canAnalyze =
    Boolean(reportFile) &&
    Boolean(selectedField) &&
    !selectedFieldIsDemo &&
    !analysisLoading;

  const sidebarItems = desktopMenuItems.filter((item) => {
    const label = normalize(item.label);

    if (!item.screen || item.screen === 'adminHub') return false;
    if (label.includes('tarlalarım')) return false;

    return true;
  });

  const goFields = () => {
    navigate('home');

    window.setTimeout(() => {
      document
        .querySelector('.tp-homev3-fields-section, .fieldsSection')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <div className="soil-page">
      {sidebarItems.length > 0 && (
        <aside className="soil-sidebar">
          <div className="soil-sidebar-brand">
            <span>
              <AppIcon name="brand" size={22} />
            </span>
            <div>
              <strong>TarlaPusula</strong>
              <small>Akıllı tarla yönetimi</small>
            </div>
          </div>

          <nav>
            {sidebarItems.map((item, index) => {
              const active = item.screen === 'soilAnalysisHub';

              return (
                <button
                  type="button"
                  className={active ? 'active' : ''}
                  key={`${item.screen}-${item.label}-${index}`}
                  onClick={() => navigate(item.screen)}
                >
                  <span>
                    <AppIcon
                      name={navIcon(item.screen, item.label)}
                      size={18}
                    />
                  </span>
                  <strong>{item.label}</strong>
                  {item.badge && <i>{item.badge}</i>}
                </button>
              );
            })}
          </nav>
        </aside>
      )}

      <div
        className={`soil-page-content ${
          sidebarItems.length > 0 ? 'with-sidebar' : ''
        }`}
      >
        <header className="soil-topbar">
          <button
            type="button"
            onClick={onBack}
            aria-label="Ana sayfaya dön"
          >
            <AppIcon name="back" size={18} />
          </button>

          <div>
            <strong>Toprak Analizi</strong>
            <small>Rapor · laboratuvar · numune · AI yorum · geçmiş</small>
          </div>

          <button
            type="button"
            className="soil-mobile-menu"
            onClick={() => setSideMenuOpen(true)}
            aria-label="Menüyü aç"
          >
            <AppIcon name="menu" size={18} />
          </button>
        </header>

        <main className="soil-main">
          <section
            className="soil-hero"
            style={{ backgroundImage: `url(${soilHero})` }}
          >
            <div className="soil-hero-shade" />

            <div className="soil-hero-copy">
              <span className="soil-kicker">
                TOPRAĞINI TANI · DOĞRU KARAR VER
              </span>

              <h1>
                Toprak analizini tarlan ve ürününle birlikte değerlendir.
              </h1>

              <p>
                Laboratuvar raporunu tarlaya bağla, doğru numune alma
                adımlarını gör, yakın analiz yerlerini bul ve mevcut Gemini
                altyapısıyla raporunu yorumlat.
              </p>

              <div className="soil-hero-tags">
                <span>
                  <AppIcon name="file" size={13} />
                  Rapor Geçmişi
                </span>
                <span>
                  <AppIcon name="pin" size={13} />
                  Yakın Laboratuvar
                </span>
                <span>
                  <AppIcon name="ai" size={13} />
                  AI + PDF
                </span>
              </div>
            </div>
          </section>

          <section className="soil-section">
            <div className="soil-section-heading">
              <span>RAPOR & AI</span>
              <h2>Analiz Raporunu Yükle</h2>
              <p>
                Raporu seç, ait olduğu tarlayı doğrula ve tek butonla AI
                yorumunu başlat.
              </p>
            </div>

            <article className="soil-card soil-upload-card">
              <label
                className={`soil-upload ${reportFile ? 'has-file' : ''}`}
              >
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setReportFile(file);
                    setAnalysisMessage('');
                  }}
                />

                <span>
                  <AppIcon
                    name={reportFile ? 'check' : 'upload'}
                    size={23}
                  />
                </span>

                <strong>
                  {reportFile?.name ||
                    'PDF veya fotoğraf olarak analiz raporunu seç'}
                </strong>

                <small>
                  {reportFile
                    ? `${Math.max(
                        1,
                        Math.round(reportFile.size / 1024),
                      )} KB · dosya seçildi`
                    : 'PDF · JPG · PNG · WEBP'}
                </small>
              </label>

              <div className="soil-field-select">
                <span>BU RAPOR HANGİ TARLAYA AİT?</span>

                <MobileWheelPicker
                  title="Analizin ait olduğu tarla"
                  value={String(selectedField?.id ?? '')}
                  onChange={onFieldChange}
                  searchable
                  options={[
                    ...realFields,
                    ...fields.filter((field) =>
                      String(field.id).startsWith('demo'),
                    ),
                  ].map((field) => {
                    const isDemo = String(field.id).startsWith('demo');

                    return {
                      value: String(field.id),
                      label: `${field.name}${
                        field.crop ? ` · ${field.crop}` : ''
                      }${isDemo ? ' · ÖRNEK' : ''}`,
                      subtitle: isDemo
                        ? 'Önizleme tarlası · analiz kaydedilemez'
                        : field.area != null
                          ? `${field.area.toLocaleString('tr-TR')} da · ${
                              field.ada ?? '-'
                            } Ada / ${field.parsel ?? '-'} Parsel`
                          : '',
                    };
                  })}
                />

                {selectedField && !selectedFieldIsDemo && (
                  <p>
                    AI yorumu ve PDF{' '}
                    <strong>{selectedField.name}</strong> kaydına
                    bağlanacak.
                  </p>
                )}

                {selectedFieldIsDemo && (
                  <div className="soil-demo-warning">
                    <strong>Örnek tarla seçili</strong>
                    <span>
                      Kalıcı AI kaydı ve PDF için gerçek bir tarla seçmelisin.
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="soil-ai-button"
                disabled={!canAnalyze}
                onClick={handleAnalyze}
              >
                {analysisLoading ? (
                  <>
                    <span className="soil-spinner" />
                    Rapor yükleniyor ve AI yorumluyor...
                  </>
                ) : (
                  <>
                    <AppIcon name="ai" size={16} />
                    Raporu Yükle ve AI ile Yorumla
                  </>
                )}
              </button>

              {analysisMessage && (
                <div className="soil-ai-message">{analysisMessage}</div>
              )}
            </article>
          </section>

          {latestAnalysis && resolvedAiResult && (
            <section
              className="soil-section"
              id="soil-ai-result"
            >
              <div className="soil-section-heading">
                <span>GEMINI AI SONUCU</span>
                <h2>Toprak Analizi Yorumu</h2>
                <p>
                  Mevcut Gemini backend, kayıt ve PDF üretim akışı korunmuştur.
                </p>
              </div>

              <article className="soil-ai-result">
                <div className="soil-ai-result-head">
                  <div>
                    <span>SON AI YORUMU</span>
                    <h3>
                      {latestAnalysis.summary || 'Toprak analizi yorumu'}
                    </h3>
                  </div>

                  <strong
                    className={`soil-status soil-status-${
                      latestAnalysis.status ?? 'unknown'
                    }`}
                  >
                    {latestAnalysis.status_label || 'Değerlendirildi'}
                  </strong>
                </div>

                <div className="soil-ai-result-grid">
                  <div>
                    <h4>Toprak Özeti</h4>
                    <p>
                      {resolvedAiResult.soilSummary ||
                        'Toprak özeti oluşturuldu.'}
                    </p>
                  </div>

                  <div>
                    <h4>Ürüne Göre Yorum</h4>
                    <p>
                      {resolvedAiResult.cropInterpretation ||
                        'Ürüne göre ek yorum bulunmuyor.'}
                    </p>
                  </div>

                  <div>
                    <h4>Dikkat Gerekenler</h4>
                    {resolvedAiResult.attentionPoints.length > 0 ? (
                      <ul>
                        {resolvedAiResult.attentionPoints.map(
                          (item, index) => (
                            <li key={`${item}-${index}`}>{item}</li>
                          ),
                        )}
                      </ul>
                    ) : (
                      <p>Öne çıkan ek bir uyarı bulunmuyor.</p>
                    )}
                  </div>

                  <div>
                    <h4>Öneriler</h4>
                    {resolvedAiResult.recommendations.length > 0 ? (
                      <ul>
                        {resolvedAiResult.recommendations.map(
                          (item, index) => (
                            <li key={`${item}-${index}`}>{item}</li>
                          ),
                        )}
                      </ul>
                    ) : (
                      <p>Ek öneri bulunmuyor.</p>
                    )}
                  </div>
                </div>

                <div className="soil-ai-result-actions">
                  <button
                    type="button"
                    disabled={!latestAnalysis.report_path}
                    onClick={() =>
                      void openStoredFile(
                        latestAnalysis.report_path,
                        'report',
                      )
                    }
                  >
                    Orijinal Rapor
                  </button>

                  <button
                    type="button"
                    className="primary"
                    disabled={!latestAnalysis.pdf_path}
                    onClick={() =>
                      void openStoredFile(latestAnalysis.pdf_path, 'pdf')
                    }
                  >
                    AI PDF Raporunu Aç
                  </button>
                </div>
              </article>
            </section>
          )}

          <section className="soil-section">
            <div className="soil-section-heading">
              <span>RESMÎ / YETKİLİ ÖNERİLER</span>
              <h2>Yakındaki Laboratuvarlar</h2>
              <p>
                Öncelik: cihaz konumu → tarla konumu → il/ilçe → Türkiye
                geneli.
              </p>
            </div>

            <article className="soil-card soil-location-card">
              <div className="soil-location-current">
                <span>
                  <AppIcon name="pin" size={19} />
                </span>

                <div>
                  <small>Aktif konum</small>
                  <strong>{effectiveLocation.label}</strong>
                </div>
              </div>

              <div className="soil-location-actions">
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={locationLoading}
                >
                  <AppIcon name="pin" size={17} />
                  <div>
                    <strong>
                      {locationLoading
                        ? 'Konum alınıyor...'
                        : 'Cihaz Konumunu Kullan'}
                    </strong>
                    <small>İzin varsa ilk tercih</small>
                  </div>
                </button>

                <button
                  type="button"
                  className={hasFieldLocation ? 'available' : ''}
                  disabled={!hasFieldLocation}
                  onClick={() => {
                    setDeviceLocation(null);
                    setLocationMessage(
                      hasFieldLocation
                        ? `${selectedField?.name ?? 'Seçili tarla'} konumu kullanılacak.`
                        : '',
                    );
                  }}
                >
                  <AppIcon name="field" size={17} />
                  <div>
                    <strong>Tarla Konumunu Kullan</strong>
                    <small>
                      {hasFieldLocation
                        ? `${selectedField?.name ?? 'Tarla'} hazır`
                        : 'Seçili tarlada koordinat yok'}
                    </small>
                  </div>
                </button>
              </div>

              {!deviceLocation && !hasFieldLocation && (
                <div className="soil-location-pickers">
                  <span>KONUMU İL / İLÇE İLE SEÇ</span>

                  <div>
                    <MobileWheelPicker
                      title="İl seç"
                      value={provinceId}
                      onChange={setProvinceId}
                      options={provinces.map((item) => ({
                        value: String(item.id),
                        label: item.name,
                      }))}
                      placeholder={
                        locationOptionsLoading
                          ? 'İller yükleniyor...'
                          : 'İl seç'
                      }
                    />

                    <MobileWheelPicker
                      title="İlçe seç"
                      value={districtId}
                      onChange={setDistrictId}
                      options={districts.map((item) => ({
                        value: String(item.id),
                        label: item.name,
                      }))}
                      disabled={!provinceId || locationOptionsLoading}
                      placeholder={
                        !provinceId
                          ? 'Önce il seç'
                          : locationOptionsLoading
                            ? 'İlçeler yükleniyor...'
                            : 'İlçe seç'
                      }
                    />
                  </div>
                </div>
              )}

              {locationMessage && (
                <p className="soil-location-message">{locationMessage}</p>
              )}

              <button
                type="button"
                className="soil-find-labs-button"
                onClick={handleFindLabs}
                disabled={labsLoading}
              >
                {labsLoading ? (
                  <>
                    <span className="soil-spinner dark" />
                    Laboratuvarlar aranıyor...
                  </>
                ) : (
                  <>
                    <AppIcon name="lab" size={16} />
                    Yakındaki Laboratuvarları Bul
                  </>
                )}
              </button>

              {labsMessage && (
                <p className="soil-labs-message">{labsMessage}</p>
              )}

              <div className="soil-labs-list">
                {labs.map((lab, index) => (
                  <article
                    key={`${lab.name}-${lab.latitude}-${lab.longitude}-${index}`}
                  >
                    <span className="soil-lab-icon">
                      <AppIcon name="lab" size={19} />
                    </span>

                    <div className="soil-lab-copy">
                      <div className="soil-lab-title">
                        <strong>{lab.name}</strong>
                        <i>{lab.officialLabel ?? 'Laboratuvar'}</i>
                      </div>

                      <small>
                        {[lab.district, lab.city].filter(Boolean).join(' / ') ||
                          lab.address ||
                          'Konum bilgisi'}
                      </small>

                      <p>{lab.address || 'Adres bilgisi sınırlı'}</p>

                      <div className="soil-lab-meta">
                        {lab.distanceKm != null && (
                          <span>
                            Yaklaşık {lab.distanceKm.toFixed(1)} km
                          </span>
                        )}

                        {lab.phone && (
                          <a href={`tel:${lab.phone.replace(/\s/g, '')}`}>
                            <AppIcon name="phone" size={12} />
                            {lab.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    {lab.mapUrl && (
                      <a
                        className="soil-map-link"
                        href={lab.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <AppIcon name="map" size={14} />
                        Haritada Aç
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </article>
          </section>

          <section className="soil-section">
            <div className="soil-section-heading">
              <span>DOĞRU NUMUNE · DOĞRU ANALİZ</span>
              <h2>Numune Nasıl Alınır?</h2>
              <p>Genel tarla numunesi için dört temel adım.</p>
            </div>

            <div className="soil-steps">
              {SAMPLE_STEPS.map((step) => (
                <article className="soil-step-card" key={step.no}>
                  <div className="soil-step-photo">
                    <img src={step.image} alt={step.title} />
                    <span>{step.no}</span>
                  </div>

                  <div className="soil-step-copy">
                    <strong>{step.title}</strong>
                    <em>{step.short}</em>
                    <p>{step.details}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="soil-sample-note">
              <strong>Not:</strong>{' '}
              Numune derinliği ve miktarı analiz türüne göre değişebilir.
              Laboratuvarın numune kabul talimatı varsa onu esas al.
            </div>
          </section>

          <section className="soil-section soil-history">
            <div className="soil-history-head">
              <div>
                <span>ANALİZ GEÇMİŞİ</span>
                <h2>{selectedField?.name ?? 'Seçili Tarla'}</h2>
              </div>

              <small>{history.length} kayıt</small>
            </div>

            {historyLoading ? (
              <div className="soil-empty">Analiz geçmişi yükleniyor...</div>
            ) : history.length === 0 ? (
              <div className="soil-empty">
                <span>
                  <AppIcon name="file" size={28} />
                </span>
                <strong>Henüz kayıtlı toprak analizi yok</strong>
                <p>
                  İlk AI yorumunu oluşturduğunda rapor, yorum ve PDF bu
                  tarlanın geçmişine kaydedilecek.
                </p>
              </div>
            ) : (
              <div className="soil-history-list">
                {history.map((item) => (
                  <article key={item.id}>
                    <div>
                      <span>
                        {new Date(item.created_at).toLocaleDateString(
                          'tr-TR',
                        )}
                      </span>
                      <strong>{item.summary || 'Toprak Analizi'}</strong>
                      <small>
                        {item.crop ? `${item.crop} · ` : ''}
                        {item.status_label || 'Değerlendirildi'}
                      </small>
                    </div>

                    <div className="soil-history-actions">
                      <button
                        type="button"
                        onClick={() => setLatestAnalysis(item)}
                      >
                        Yorumu Gör
                      </button>

                      <button
                        type="button"
                        disabled={!item.pdf_path}
                        onClick={() =>
                          void openStoredFile(item.pdf_path, 'pdf')
                        }
                      >
                        PDF
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {sideMenuOpen && (
        <div className="soil-drawer-layer">
          <button
            type="button"
            className="soil-drawer-backdrop"
            onClick={() => setSideMenuOpen(false)}
            aria-label="Menüyü kapat"
          />

          <aside className="soil-drawer">
            <div className="soil-drawer-head">
              <div>
                <AppIcon name="brand" size={22} />
                <strong>TarlaPusula</strong>
              </div>

              <button
                type="button"
                onClick={() => setSideMenuOpen(false)}
                aria-label="Menüyü kapat"
              >
                <AppIcon name="close" size={18} />
              </button>
            </div>

            <nav>
              {sidebarItems.map((item, index) => (
                <button
                  type="button"
                  className={
                    item.screen === 'soilAnalysisHub' ? 'active' : ''
                  }
                  key={`${item.screen}-${item.label}-drawer-${index}`}
                  onClick={() => {
                    navigate(item.screen);
                    setSideMenuOpen(false);
                  }}
                >
                  <span>
                    <AppIcon
                      name={navIcon(item.screen, item.label)}
                      size={18}
                    />
                  </span>
                  <strong>{item.label}</strong>
                  <AppIcon name="chevron" size={14} />
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <nav className="soil-bottom-nav">
        <button type="button" onClick={() => navigate('home')}>
          <AppIcon name="home" size={19} />
          <span>Ana Sayfa</span>
        </button>

        <button type="button" onClick={goFields}>
          <AppIcon name="field" size={19} />
          <span>Tarlalarım</span>
        </button>

        <button
          type="button"
          className="soil-bottom-ai"
          onClick={() => navigate('aiAnalysis')}
        >
          <span>
            <AppIcon name="ai" size={21} />
          </span>
          <b>AI Analiz</b>
        </button>

        <button type="button" onClick={() => navigate('calendar')}>
          <AppIcon name="calendar" size={19} />
          <span>Takvim</span>
        </button>

        <button type="button" onClick={() => setSideMenuOpen(true)}>
          <AppIcon name="more" size={19} />
          <span>Daha Fazla</span>
        </button>
      </nav>
    </div>
  );
}

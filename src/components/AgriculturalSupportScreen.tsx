import {
  useMemo,
  useState,
} from 'react';
import type { Field, Screen } from '../types';
import './AgriculturalSupportScreen.css';

type MenuItem = {
  screen: Screen | string;
  icon?: string;
  label: string;
  badge?: string;
};

export interface AgriculturalSupportScreenProps {
  fields: Field[];
  selectedFieldId?: string;
  screen?: Screen | string;
  desktopMenuItems?: MenuItem[];
  sideMenuOpen?: boolean;
  setScreen?: (screen: Screen) => void;
  setSideMenuOpen?: (open: boolean) => void;
}

interface CropSupportRate {
  id: string;
  name: string;
  category: string;
  baseRatePerDekar: number;
  plannedRatePerDekar: number;
  waterScarcityRatePerDekar: number;
  certifiedSeedRatePerDekar: number;
  certifiedFidanRatePerDekar: number;
  waterScarcityExclusion?: boolean;
}

interface SupportCalculationItem {
  id: string;
  cropId: string;
  dekar: number;
  source?: 'manual' | 'field';
  fieldName?: string;
}

interface ConditionalSupports {
  plannedProduction: boolean;
  certifiedSeed: boolean;
  organicFarming: boolean;
  goodFarming: boolean;
  youngOrWomanFarmer: boolean;
  waterScarcityZone: boolean;
}

type CertificateMode = 'individual' | 'group';
type SupportProductGroup = 'group1' | 'group2' | 'group3';
type GoodFarmingMode = 'open' | 'covered';

type IconName =
  | 'brand'
  | 'back'
  | 'menu'
  | 'home'
  | 'field'
  | 'ai'
  | 'calendar'
  | 'more'
  | 'calendarBadge'
  | 'pin'
  | 'weather'
  | 'crop'
  | 'calculator'
  | 'plus'
  | 'trash'
  | 'check'
  | 'seed'
  | 'organic'
  | 'shield'
  | 'person'
  | 'water'
  | 'info'
  | 'bell'
  | 'close'
  | 'chevron';

const SUPPORT_COEFFICIENT_VALUE = 310;

const CROP_SUPPORT_RATES: CropSupportRate[] = [
  {
    id: 'wheat',
    name: 'Buğday',
    category: '2. Kategori · Tahıllar',
    baseRatePerDekar: 403,
    plannedRatePerDekar: 403,
    waterScarcityRatePerDekar: 434,
    certifiedSeedRatePerDekar: 173.6,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'barley',
    name: 'Arpa',
    category: '2. Kategori · Tahıllar',
    baseRatePerDekar: 403,
    plannedRatePerDekar: 403,
    waterScarcityRatePerDekar: 434,
    certifiedSeedRatePerDekar: 173.6,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'corn',
    name: 'Mısır (dane)',
    category: '2. Kategori · Dane Mısır',
    baseRatePerDekar: 403,
    plannedRatePerDekar: 403,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 186,
    certifiedFidanRatePerDekar: 0,
    waterScarcityExclusion: true,
  },
  {
    id: 'rice',
    name: 'Çeltik',
    category: '4. Kategori',
    baseRatePerDekar: 697.5,
    plannedRatePerDekar: 0,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 173.6,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'cotton',
    name: 'Pamuk (kütlü)',
    category: '4. Kategori',
    baseRatePerDekar: 697.5,
    plannedRatePerDekar: 697.5,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 0,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'sunflower',
    name: 'Ayçiçeği (yağlık)',
    category: '3. Kategori',
    baseRatePerDekar: 465,
    plannedRatePerDekar: 465,
    waterScarcityRatePerDekar: 372,
    certifiedSeedRatePerDekar: 186,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'soy',
    name: 'Soya',
    category: '3. Kategori',
    baseRatePerDekar: 465,
    plannedRatePerDekar: 465,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 186,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'canola',
    name: 'Kolza (kanola)',
    category: '3. Kategori',
    baseRatePerDekar: 465,
    plannedRatePerDekar: 465,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 62,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'dry-bean',
    name: 'Fasulye (kuru)',
    category: '3. Kategori',
    baseRatePerDekar: 465,
    plannedRatePerDekar: 465,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 173.6,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'safflower',
    name: 'Aspir',
    category: '1. Kategori',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 310,
    waterScarcityRatePerDekar: 248,
    certifiedSeedRatePerDekar: 62,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'chickpea',
    name: 'Nohut',
    category: '1. Kategori',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 310,
    waterScarcityRatePerDekar: 248,
    certifiedSeedRatePerDekar: 124,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'lentil',
    name: 'Mercimek',
    category: '1. Kategori',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 310,
    waterScarcityRatePerDekar: 248,
    certifiedSeedRatePerDekar: 124,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'potato',
    name: 'Patates',
    category: '1. Kategori',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 310,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 682,
    certifiedFidanRatePerDekar: 0,
    waterScarcityExclusion: true,
  },
  {
    id: 'dry-onion',
    name: 'Soğan (kuru)',
    category: '1. Kategori',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 310,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 0,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'almond',
    name: 'Badem Bahçesi',
    category: 'Diğer Ürünler · Temel destek',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 0,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 0,
    certifiedFidanRatePerDekar: 1550,
  },
  {
    id: 'other',
    name: 'Diğer Ürünler',
    category: '1. Kategori / Diğer Ürünler',
    baseRatePerDekar: 310,
    plannedRatePerDekar: 0,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 0,
    certifiedFidanRatePerDekar: 0,
  },
  {
    id: 'fallow',
    name: 'Nadas',
    category: 'Nadas',
    baseRatePerDekar: 93,
    plannedRatePerDekar: 0,
    waterScarcityRatePerDekar: 0,
    certifiedSeedRatePerDekar: 0,
    certifiedFidanRatePerDekar: 0,
  },
];

const ORGANIC_RATES: Record<
  SupportProductGroup,
  Record<CertificateMode, number>
> = {
  group1: { individual: 372, group: 186 },
  group2: { individual: 186, group: 93 },
  group3: { individual: 124, group: 62 },
};

const GOOD_FARMING_RATES: Record<
  SupportProductGroup,
  {
    individual: number;
    group: number;
    coveredIndividual?: number;
    coveredGroup?: number;
  }
> = {
  group1: {
    individual: 217,
    group: 108.5,
    coveredIndividual: 527,
    coveredGroup: 263.5,
  },
  group2: {
    individual: 186,
    group: 93,
  },
  group3: {
    individual: 124,
    group: 62,
  },
};

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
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
          <path d="M12 21c4.4-3 7-6.6 7-11.1C19 6 16 3 12 3S5 6 5 9.9C5 14.4 7.6 18 12 21Z" />
          <path d="M12 17V8" />
          <path d="M12 12c-2.5-.2-4.1-1.3-5-3M12 10c2.3-.1 4-1 5-2.6" />
        </svg>
      );
    case 'back':
      return <svg {...common}><path d="m15 18-6-6 6-6" /></svg>;
    case 'menu':
      return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 11 9-7 9 7" />
          <path d="M5 10v10h14V10M9 20v-6h6v6" />
        </svg>
      );
    case 'field':
      return (
        <svg {...common}>
          <path d="M4 20c4-7 8-11 16-16" />
          <path d="M4 15c4 0 7 1 10 5M9 8c3 0 5 1 7 3" />
        </svg>
      );
    case 'ai':
      return (
        <svg {...common}>
          <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Z" />
          <path d="m18.5 13 .7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3Z" />
        </svg>
      );
    case 'calendar':
    case 'calendarBadge':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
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
    case 'pin':
      return (
        <svg {...common}>
          <path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" />
          <circle cx="12" cy="10" r="2" />
        </svg>
      );
    case 'weather':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="3" />
          <path d="M8 2V1M8 15v-1M2 8H1M15 8h-1" />
          <path d="M8 19h10a3 3 0 0 0 0-6 5 5 0 0 0-9.4 1.2A2.7 2.7 0 0 0 8 19Z" />
        </svg>
      );
    case 'crop':
      return (
        <svg {...common}>
          <path d="M12 21V5M12 9c-3 0-5-2-5-5 3 0 5 2 5 5ZM12 13c3 0 5-2 5-5-3 0-5 2-5 5Z" />
          <path d="M12 17c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
        </svg>
      );
    case 'calculator':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2" />
        </svg>
      );
    case 'plus':
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16 9" />
        </svg>
      );
    case 'seed':
      return (
        <svg {...common}>
          <path d="M12 20v-8M12 13c-4 0-7-3-7-7 4 0 7 3 7 7ZM12 15c4 0 7-3 7-7-4 0-7 3-7 7Z" />
        </svg>
      );
    case 'organic':
      return (
        <svg {...common}>
          <path d="M20 4c-8 0-14 4-14 10 0 3 2 5 5 5 6 0 9-7 9-15Z" />
          <path d="M5 20c2-5 6-8 11-11" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'person':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'water':
      return (
        <svg {...common}>
          <path d="M12 3s6 6 6 11a6 6 0 1 1-12 0c0-5 6-11 6-11Z" />
        </svg>
      );
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7h.01" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
        </svg>
      );
    case 'close':
      return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    case 'chevron':
      return <svg {...common}><path d="m9 6 6 6-6 6" /></svg>;
  }
}

function normalizeText(value: string) {
  return String(value ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

function menuIcon(item: MenuItem): IconName {
  const label = normalizeText(item.label);

  if (item.screen === 'home') return 'home';
  if (label.includes('takvim')) return 'calendar';
  if (label.includes('ai')) return 'ai';
  if (label.includes('tarla')) return 'field';
  if (label.includes('destek')) return 'calculator';

  return 'chevron';
}

function numberTr(value: number, max = 2) {
  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: max,
    minimumFractionDigits: max === 2 ? 2 : 0,
  }).format(value);
}

function money(value: number) {
  return `${new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 0,
  }).format(Math.round(value))} TL`;
}

function matchCropRate(cropName: string): CropSupportRate {
  const normalized = normalizeText(cropName);

  const direct =
    CROP_SUPPORT_RATES.find(
      (crop) => normalizeText(crop.name) === normalized,
    ) ??
    CROP_SUPPORT_RATES.find((crop) => {
      const candidate = normalizeText(crop.name);
      return (
        normalized.includes(candidate) ||
        candidate.includes(normalized)
      );
    });

  if (direct) return direct;

  if (normalized.includes('badem')) {
    return CROP_SUPPORT_RATES.find((crop) => crop.id === 'almond')!;
  }

  if (normalized.includes('bugday')) {
    return CROP_SUPPORT_RATES.find((crop) => crop.id === 'wheat')!;
  }

  if (normalized.includes('arpa')) {
    return CROP_SUPPORT_RATES.find((crop) => crop.id === 'barley')!;
  }

  return CROP_SUPPORT_RATES.find((crop) => crop.id === 'other')!;
}

function organicRate(
  group: SupportProductGroup,
  certificate: CertificateMode,
) {
  return ORGANIC_RATES[group][certificate];
}

function goodFarmingRate(
  group: SupportProductGroup,
  certificate: CertificateMode,
  mode: GoodFarmingMode,
) {
  const row = GOOD_FARMING_RATES[group];

  if (group === 'group1' && mode === 'covered') {
    return certificate === 'individual'
      ? row.coveredIndividual ?? row.individual
      : row.coveredGroup ?? row.group;
  }

  return certificate === 'individual'
    ? row.individual
    : row.group;
}

export default function AgriculturalSupportScreen({
  fields,
  selectedFieldId = '',
  screen = 'supportHub',
  desktopMenuItems = [],
  sideMenuOpen = false,
  setScreen,
  setSideMenuOpen = () => undefined,
}: AgriculturalSupportScreenProps) {
  const realFields = useMemo(
    () => fields.filter((field) => !field.demo),
    [fields],
  );

  const selectedField = useMemo(
    () =>
      realFields.find(
        (field) => String(field.id) === String(selectedFieldId),
      ) ??
      realFields[0] ??
      null,
    [realFields, selectedFieldId],
  );

  const [entryMode, setEntryMode] = useState<'manual' | 'fields'>(
    'manual',
  );

  const [items, setItems] = useState<SupportCalculationItem[]>([
    {
      id: 'support-row-1',
      cropId: 'wheat',
      dekar: 50,
      source: 'manual',
    },
  ]);

  const [conditional, setConditional] =
    useState<ConditionalSupports>({
      plannedProduction: false,
      certifiedSeed: false,
      organicFarming: false,
      goodFarming: false,
      youngOrWomanFarmer: false,
      waterScarcityZone: false,
    });

  const [organicGroup, setOrganicGroup] =
    useState<SupportProductGroup>('group1');
  const [organicCertificate, setOrganicCertificate] =
    useState<CertificateMode>('individual');

  const [goodFarmingGroup, setGoodFarmingGroup] =
    useState<SupportProductGroup>('group1');
  const [goodFarmingCertificate, setGoodFarmingCertificate] =
    useState<CertificateMode>('individual');
  const [goodFarmingMode, setGoodFarmingMode] =
    useState<GoodFarmingMode>('open');

  const [calculationVersion, setCalculationVersion] = useState(0);
  const [noticeEnabled, setNoticeEnabled] = useState(() => {
    try {
      return (
        window.localStorage.getItem('tp_support_decision_notices') ===
        'true'
      );
    } catch {
      return false;
    }
  });

  const locationLabel =
    [selectedField?.city, selectedField?.district]
      .filter(Boolean)
      .join(' / ') || 'Türkiye Geneli';

  const totalEnteredDekar = items.reduce(
    (sum, item) =>
      sum + (Number.isFinite(item.dekar) ? Math.max(0, item.dekar) : 0),
    0,
  );

  const calculatedRows = useMemo(() => {
    return items.map((item) => {
      const crop =
        CROP_SUPPORT_RATES.find(
          (rate) => rate.id === item.cropId,
        ) ?? CROP_SUPPORT_RATES[0];

      const dekar =
        Number.isFinite(Number(item.dekar)) && Number(item.dekar) > 0
          ? Number(item.dekar)
          : 0;

      const supportParts: Array<{
        name: string;
        rate: number;
      }> = [];

      const blockedByWaterScarcity =
        conditional.waterScarcityZone &&
        Boolean(crop.waterScarcityExclusion);

      if (!blockedByWaterScarcity) {
        if (crop.baseRatePerDekar > 0) {
          supportParts.push({
            name: 'Temel Destek',
            rate: crop.baseRatePerDekar,
          });
        }

        if (
          conditional.plannedProduction &&
          crop.plannedRatePerDekar > 0
        ) {
          supportParts.push({
            name: 'Planlı Üretim',
            rate: crop.plannedRatePerDekar,
          });
        }

        if (conditional.certifiedSeed) {
          const seedOrFidanRate =
            crop.certifiedSeedRatePerDekar ||
            crop.certifiedFidanRatePerDekar;

          if (seedOrFidanRate > 0) {
            supportParts.push({
              name:
                crop.certifiedFidanRatePerDekar > 0
                  ? 'Sertifikalı Fidan'
                  : 'Sertifikalı Tohum',
              rate: seedOrFidanRate,
            });
          }
        }

        if (
          conditional.waterScarcityZone &&
          crop.waterScarcityRatePerDekar > 0
        ) {
          supportParts.push({
            name: 'Su Kısıtı',
            rate: crop.waterScarcityRatePerDekar,
          });
        }
      }

      if (conditional.organicFarming && dekar > 0) {
        supportParts.push({
          name: 'Organik Tarım*',
          rate: organicRate(
            organicGroup,
            organicCertificate,
          ),
        });
      }

      if (conditional.goodFarming && dekar > 0) {
        supportParts.push({
          name: 'İyi Tarım*',
          rate: goodFarmingRate(
            goodFarmingGroup,
            goodFarmingCertificate,
            goodFarmingMode,
          ),
        });
      }

      if (
        conditional.youngOrWomanFarmer &&
        dekar > 0 &&
        !blockedByWaterScarcity
      ) {
        supportParts.push({
          name: 'KOBÜKS Genç/Kadın İlavesi*',
          rate: SUPPORT_COEFFICIENT_VALUE * 3,
        });
      }

      const unitRate = supportParts.reduce(
        (sum, part) => sum + part.rate,
        0,
      );

      return {
        ...item,
        crop,
        dekar,
        supportParts,
        unitRate,
        total: unitRate * dekar,
        blockedByWaterScarcity,
      };
    });
  }, [
    items,
    conditional,
    organicGroup,
    organicCertificate,
    goodFarmingGroup,
    goodFarmingCertificate,
    goodFarmingMode,
    calculationVersion,
  ]);

  const totalSupport = calculatedRows.reduce(
    (sum, row) => sum + row.total,
    0,
  );

  const totalBase = calculatedRows.reduce((sum, row) => {
    if (row.blockedByWaterScarcity) return sum;

    return sum + row.crop.baseRatePerDekar * row.dekar;
  }, 0);

  const conditionalTotal = Math.max(
    0,
    totalSupport - totalBase,
  );

  const importFields = () => {
    if (!realFields.length) {
      setEntryMode('fields');
      return;
    }

    setEntryMode('fields');
    setItems(
      realFields.map((field, index) => {
        const crop = matchCropRate(field.crop ?? '');

        return {
          id: `field-${String(field.id)}-${index}`,
          cropId: crop.id,
          dekar: Number(field.area ?? 0) || 0,
          source: 'field',
          fieldName: field.name,
        };
      }),
    );
  };

  const switchManual = () => {
    setEntryMode('manual');

    if (!items.length || items.every((item) => item.source === 'field')) {
      setItems([
        {
          id: `manual-${Date.now()}`,
          cropId: 'wheat',
          dekar: 0,
          source: 'manual',
        },
      ]);
    }
  };

  const addRow = () => {
    setItems((current) => [
      ...current,
      {
        id: `support-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`,
        cropId: 'barley',
        dekar: 0,
        source: 'manual',
      },
    ]);
  };

  const removeRow = (id: string) => {
    setItems((current) => {
      const next = current.filter((item) => item.id !== id);

      return next.length
        ? next
        : [
            {
              id: `support-${Date.now()}`,
              cropId: 'wheat',
              dekar: 0,
              source: 'manual',
            },
          ];
    });
  };

  const updateRow = (
    id: string,
    patch: Partial<SupportCalculationItem>,
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    );
  };

  const toggleConditional = (
    key: keyof ConditionalSupports,
  ) => {
    setConditional((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const navigate = (next: Screen) => {
    setScreen?.(next);
    setSideMenuOpen(false);
  };

  const sidebarItems = desktopMenuItems.filter(
    (item) => item.screen !== 'adminHub',
  );

  const toggleDecisionNotices = () => {
    const next = !noticeEnabled;
    setNoticeEnabled(next);

    try {
      window.localStorage.setItem(
        'tp_support_decision_notices',
        String(next),
      );
    } catch {
      // localStorage kapalıysa sadece bu oturumda tutulur.
    }
  };

  return (
    <div className="tp-support-page">
      <aside className="tp-support-sidebar">
        <div className="tp-support-brand">
          <span><Icon name="brand" size={21} /></span>
          <div>
            <strong>TarlaPusula</strong>
            <small>Akıllı üretici paneli</small>
          </div>
        </div>

        <nav>
          {sidebarItems.map((item, index) => (
            <button
              key={`${item.screen}-${item.label}-${index}`}
              type="button"
              className={
                item.screen === screen ? 'active' : ''
              }
              onClick={() => navigate(item.screen as Screen)}
            >
              <span>
                <Icon name={menuIcon(item)} size={17} />
              </span>
              <strong>{item.label}</strong>
              {item.badge && <i>{item.badge}</i>}
            </button>
          ))}
        </nav>
      </aside>

      <div className="tp-support-content">
        <header className="tp-support-topbar">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Ana sayfaya dön"
          >
            <Icon name="back" size={18} />
          </button>

          <div>
            <strong>Tarımsal Destek Hesaplama</strong>
            <small>
              2026 üretim yılı · tahmini destek hesaplayıcı
            </small>
          </div>

          <button
            type="button"
            className="tp-support-mobile-menu"
            onClick={() => setSideMenuOpen(true)}
            aria-label="Menüyü aç"
          >
            <Icon name="menu" size={18} />
          </button>
        </header>

        <main className="tp-support-main">
          <section className="tp-support-page-heading">
            <div>
              <span>2026 BİTKİSEL ÜRETİM DESTEKLERİ</span>
              <h1>
                Tarımsal Destek Hesaplama
                <em>
                  Güncel Bakanlık birim fiyatlarına göre tahmini
                  hesaplama yapın
                </em>
              </h1>
            </div>

            <div className="tp-support-heading-widgets">
              <article>
                <Icon name="calendarBadge" size={16} />
                <div>
                  <small>DESTEK YILI</small>
                  <strong>2026 Üretim Yılı</strong>
                  <span>Destek katsayı değeri: 310 TL/da</span>
                </div>
              </article>

              <article>
                <Icon name="pin" size={16} />
                <div>
                  <small>KONUM</small>
                  <strong>{locationLabel}</strong>
                  <span>
                    ÇKS / havza şartı kesin hak edişte kontrol edilir
                  </span>
                </div>
              </article>

              <article>
                <Icon name="weather" size={16} />
                <div>
                  <small>SAHA KOŞULLARI</small>
                  <strong>Hava modülü</strong>
                  <span>Üretim planı ile birlikte değerlendirin</span>
                </div>
              </article>
            </div>
          </section>

          <section className="tp-support-upper-grid">
            <article className="tp-support-card tp-support-input-card">
              <div className="tp-support-card-head">
                <div>
                  <span>HESAPLAMA BİLGİLERİ</span>
                  <h2>Üretim Alanları</h2>
                </div>

                <div className="tp-support-entry-tabs">
                  <button
                    type="button"
                    className={
                      entryMode === 'manual' ? 'active' : ''
                    }
                    onClick={switchManual}
                  >
                    Manuel Giriş
                  </button>
                  <button
                    type="button"
                    className={
                      entryMode === 'fields' ? 'active' : ''
                    }
                    onClick={importFields}
                  >
                    Kayıtlı Tarlalarımdan Seç
                  </button>
                </div>
              </div>

              {entryMode === 'fields' && realFields.length === 0 && (
                <div className="tp-support-inline-note">
                  <Icon name="info" size={15} />
                  <span>
                    Aktarılabilecek gerçek tarla kaydı bulunamadı.
                    Manuel giriş kullanabilirsin.
                  </span>
                </div>
              )}

              <div className="tp-support-product-list">
                {items.map((item, index) => {
                  const crop =
                    CROP_SUPPORT_RATES.find(
                      (rate) => rate.id === item.cropId,
                    ) ?? CROP_SUPPORT_RATES[0];

                  return (
                    <article
                      className="tp-support-product-row"
                      key={item.id}
                    >
                      <div className="tp-support-row-top">
                        <label>
                          <span>
                            Ürün {index + 1}
                            {item.fieldName
                              ? ` · ${item.fieldName}`
                              : ''}
                          </span>
                          <select
                            value={item.cropId}
                            onChange={(event) =>
                              updateRow(item.id, {
                                cropId: event.target.value,
                                source: 'manual',
                              })
                            }
                          >
                            {CROP_SUPPORT_RATES.map((rate) => (
                              <option
                                value={rate.id}
                                key={rate.id}
                              >
                                {rate.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          <span>Alan (dekar)</span>
                          <input
                            inputMode="decimal"
                            value={
                              Number.isFinite(item.dekar)
                                ? item.dekar
                                : ''
                            }
                            onChange={(event) =>
                              updateRow(item.id, {
                                dekar:
                                  Number(
                                    event.target.value.replace(
                                      ',',
                                      '.',
                                    ),
                                  ) || 0,
                                source: 'manual',
                              })
                            }
                            placeholder="Örn. 68,2"
                          />
                        </label>

                        <button
                          type="button"
                          className="tp-support-delete-row"
                          onClick={() => removeRow(item.id)}
                          aria-label="Satırı sil"
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>

                      <div className="tp-support-rate-hint">
                        <span>
                          Destek Kategorisi: {crop.category}
                        </span>
                        <strong>
                          Temel Destek:{' '}
                          {numberTr(
                            crop.baseRatePerDekar,
                            crop.baseRatePerDekar % 1 ? 2 : 0,
                          )}{' '}
                          TL/da
                        </strong>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="tp-support-input-actions">
                <button
                  type="button"
                  onClick={addRow}
                >
                  <Icon name="plus" size={15} />
                  Başka Ürün Ekle
                </button>

                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    setCalculationVersion(
                      (current) => current + 1,
                    )
                  }
                >
                  <Icon name="calculator" size={16} />
                  2026 Desteğini Hesapla
                </button>
              </div>
            </article>

            <article className="tp-support-card tp-support-result-card">
              <div className="tp-support-total-box">
                <small>TOPLAM TAHMİNİ DESTEK TUTARI</small>
                <strong>{money(totalSupport)}</strong>
                <span>
                  {numberTr(totalEnteredDekar, 1)} da toplam üretim
                  alanı
                </span>
              </div>

              <div className="tp-support-result-summary">
                <div>
                  <small>Temel Destek</small>
                  <strong>{money(totalBase)}</strong>
                </div>
                <div>
                  <small>İlave / Şartlı</small>
                  <strong>{money(conditionalTotal)}</strong>
                </div>
              </div>

              <div className="tp-support-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ürün / Kullanım</th>
                      <th>Alan</th>
                      <th>Destek Türü</th>
                      <th>Birim</th>
                      <th>Tahmini Tutar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculatedRows.map((row) => (
                      <tr key={`result-${row.id}`}>
                        <td>
                          <strong>{row.crop.name}</strong>
                          {row.fieldName && (
                            <small>{row.fieldName}</small>
                          )}
                          {row.blockedByWaterScarcity && (
                            <small className="danger">
                              Su kısıtı kuralı nedeniyle hesap dışı
                            </small>
                          )}
                        </td>
                        <td>
                          {numberTr(row.dekar, 1)} da
                        </td>
                        <td>
                          {row.supportParts.length
                            ? row.supportParts
                                .map((part) => part.name)
                                .join(' + ')
                            : 'Uygun destek bulunamadı'}
                        </td>
                        <td>
                          {numberTr(
                            row.unitRate,
                            row.unitRate % 1 ? 2 : 0,
                          )}{' '}
                          TL/da
                        </td>
                        <td className="money">
                          {money(row.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4}>
                        Toplam Tahmini Destek
                      </td>
                      <td>{money(totalSupport)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </article>
          </section>

          <section className="tp-support-lower-grid">
            <article className="tp-support-card tp-support-conditional-card">
              <div className="tp-support-card-head">
                <div>
                  <span>İLAVE / ŞARTLI DESTEKLER</span>
                  <h2>Uygunluk Varsayımlarını Seç</h2>
                </div>
              </div>

              <p className="tp-support-card-description">
                Bu seçimler yalnızca tahmini hesaplama içindir. Kesin
                uygunluk; ÇKS/ÖKS/KOBÜKS, üretim planlaması, havza,
                sulama durumu, sertifika ve başvuru kayıtlarına göre
                Bakanlık tarafından belirlenir.
              </p>

              <div className="tp-support-check-grid">
                <label
                  className={
                    conditional.plannedProduction
                      ? 'selected'
                      : ''
                  }
                >
                  <input
                    type="checkbox"
                    checked={conditional.plannedProduction}
                    onChange={() =>
                      toggleConditional('plannedProduction')
                    }
                  />
                  <span className="icon">
                    <Icon name="calendarBadge" size={18} />
                  </span>
                  <span>
                    <strong>Planlı Üretim Desteği</strong>
                    <small>
                      Uygun planlı ürünlerde kategori tutarı kadar
                      ilave hesaplar.
                    </small>
                  </span>
                </label>

                <label
                  className={
                    conditional.certifiedSeed ? 'selected' : ''
                  }
                >
                  <input
                    type="checkbox"
                    checked={conditional.certifiedSeed}
                    onChange={() =>
                      toggleConditional('certifiedSeed')
                    }
                  />
                  <span className="icon">
                    <Icon name="seed" size={18} />
                  </span>
                  <span>
                    <strong>
                      Sertifikalı Tohum / Fidan Kullanımı
                    </strong>
                    <small>
                      Ürüne özel 2026 tohum veya sertifikalı fidan
                      birim fiyatını uygular.
                    </small>
                  </span>
                </label>

                <label
                  className={
                    conditional.waterScarcityZone
                      ? 'selected'
                      : ''
                  }
                >
                  <input
                    type="checkbox"
                    checked={conditional.waterScarcityZone}
                    onChange={() =>
                      toggleConditional('waterScarcityZone')
                    }
                  />
                  <span className="icon">
                    <Icon name="water" size={18} />
                  </span>
                  <span>
                    <strong>Su Kısıtı Desteği</strong>
                    <small>
                      Bakanlıkça belirlenen havza ve uygun ürün
                      varsayımıyla ilave tutarı hesaplar.
                    </small>
                  </span>
                </label>

                <label
                  className={
                    conditional.youngOrWomanFarmer
                      ? 'selected'
                      : ''
                  }
                >
                  <input
                    type="checkbox"
                    checked={conditional.youngOrWomanFarmer}
                    onChange={() =>
                      toggleConditional(
                        'youngOrWomanFarmer',
                      )
                    }
                  />
                  <span className="icon">
                    <Icon name="person" size={18} />
                  </span>
                  <span>
                    <strong>
                      KOBÜKS Genç / Kadın Üretici İlavesi
                    </strong>
                    <small>
                      Yalnız KOBÜKS kayıtlı kapalı ortam alanı
                      şartını sağlıyorsanız seçin.
                    </small>
                  </span>
                </label>

                <div
                  className={`tp-support-expandable ${
                    conditional.organicFarming
                      ? 'selected'
                      : ''
                  }`}
                >
                  <label>
                    <input
                      type="checkbox"
                      checked={conditional.organicFarming}
                      onChange={() =>
                        toggleConditional('organicFarming')
                      }
                    />
                    <span className="icon">
                      <Icon name="organic" size={18} />
                    </span>
                    <span>
                      <strong>Organik Tarım Desteği</strong>
                      <small>
                        Sertifika türü ve destek ürün grubuna göre
                        hesaplanır.
                      </small>
                    </span>
                  </label>

                  {conditional.organicFarming && (
                    <div className="tp-support-extra-controls">
                      <select
                        value={organicGroup}
                        onChange={(event) =>
                          setOrganicGroup(
                            event.target
                              .value as SupportProductGroup,
                          )
                        }
                      >
                        <option value="group1">
                          1. Grup Ürün
                        </option>
                        <option value="group2">
                          2. Grup Ürün
                        </option>
                        <option value="group3">
                          3. Grup Ürün
                        </option>
                      </select>

                      <select
                        value={organicCertificate}
                        onChange={(event) =>
                          setOrganicCertificate(
                            event.target
                              .value as CertificateMode,
                          )
                        }
                      >
                        <option value="individual">
                          Bireysel Sertifika
                        </option>
                        <option value="group">
                          Grup Sertifikası
                        </option>
                      </select>
                    </div>
                  )}
                </div>

                <div
                  className={`tp-support-expandable ${
                    conditional.goodFarming
                      ? 'selected'
                      : ''
                  }`}
                >
                  <label>
                    <input
                      type="checkbox"
                      checked={conditional.goodFarming}
                      onChange={() =>
                        toggleConditional('goodFarming')
                      }
                    />
                    <span className="icon">
                      <Icon name="shield" size={18} />
                    </span>
                    <span>
                      <strong>
                        İyi Tarım Uygulamaları Desteği
                      </strong>
                      <small>
                        Ürün grubu, üretim şekli ve sertifikaya göre
                        hesaplanır.
                      </small>
                    </span>
                  </label>

                  {conditional.goodFarming && (
                    <div className="tp-support-extra-controls">
                      <select
                        value={goodFarmingGroup}
                        onChange={(event) =>
                          setGoodFarmingGroup(
                            event.target
                              .value as SupportProductGroup,
                          )
                        }
                      >
                        <option value="group1">
                          1. Grup Ürün
                        </option>
                        <option value="group2">
                          2. Grup Ürün
                        </option>
                        <option value="group3">
                          3. Grup Ürün
                        </option>
                      </select>

                      <select
                        value={goodFarmingCertificate}
                        onChange={(event) =>
                          setGoodFarmingCertificate(
                            event.target
                              .value as CertificateMode,
                          )
                        }
                      >
                        <option value="individual">
                          Bireysel Sertifika
                        </option>
                        <option value="group">
                          Grup Sertifikası
                        </option>
                      </select>

                      {goodFarmingGroup === 'group1' && (
                        <select
                          value={goodFarmingMode}
                          onChange={(event) =>
                            setGoodFarmingMode(
                              event.target
                                .value as GoodFarmingMode,
                            )
                          }
                        >
                          <option value="open">
                            Açıkta Üretim
                          </option>
                          <option value="covered">
                            Örtüaltı / Kapalı Ortam
                          </option>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {conditional.waterScarcityZone &&
                calculatedRows.some(
                  (row) => row.blockedByWaterScarcity,
                ) && (
                  <div className="tp-support-rule-warning">
                    <Icon name="info" size={16} />
                    <p>
                      Su kısıtı ilan edilen havzalarda dane mısır ve
                      patates ekilişlerine temel, planlı üretim ve
                      üretimi geliştirme destekleri ödenmez. Bu
                      satırlar tahmini toplamda otomatik olarak
                      dışarıda bırakıldı.
                    </p>
                  </div>
                )}
            </article>

            <aside className="tp-support-side-stack">
              <article className="tp-support-card tp-support-rate-card">
                <div className="tp-support-card-head">
                  <div>
                    <span>2026 BİRİM FİYATLARI</span>
                    <h2>Temel Destek</h2>
                  </div>
                </div>

                <div className="tp-support-rate-list">
                  <div>
                    <span>Arpa, Buğday, Dane Mısır</span>
                    <strong>403 TL/da</strong>
                  </div>
                  <div>
                    <span>Çeltik, Pamuk (kütlü)</span>
                    <strong>697,50 TL/da</strong>
                  </div>
                  <div>
                    <span>1. Kategori / Diğer Ürünler</span>
                    <strong>310 TL/da</strong>
                  </div>
                  <div>
                    <span>
                      Ayçiçeği, Fındık, Kanola, Kuru Fasulye,
                      Soya, Çay
                    </span>
                    <strong>465 TL/da</strong>
                  </div>
                  <div>
                    <span>Nadas</span>
                    <strong>93 TL/da</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="tp-support-source-button"
                  onClick={() =>
                    window.open(
                      'https://www.tarimorman.gov.tr/BUGEM/Belgeler/Tar%C4%B1m%20Havzalar%C4%B1/2026%20Y%C4%B1l%C4%B1%20Destekleme%20Birim%20Fiyatlar%C4%B1.pdf',
                      '_blank',
                      'noopener,noreferrer',
                    )
                  }
                >
                  Resmî 2026 Birim Fiyatlarını Aç
                </button>
              </article>

              <article className="tp-support-info-card">
                <div>
                  <Icon name="info" size={18} />
                  <div>
                    <small>ÖNEMLİ BİLGİ</small>
                    <h2>Bu tutar tahminidir</h2>
                  </div>
                </div>
                <p>
                  Kesin destek hak edişi; ÇKS/ÖKS/KOBÜKS kaydı,
                  ürün-havza eşleşmesi, sulama durumu, sertifika,
                  başvuru takvimi ve İl/İlçe Tarım ve Orman
                  Müdürlüğü kontrollerine göre belirlenir.
                </p>
              </article>

              <article className="tp-support-notice-card">
                <div>
                  <Icon name="bell" size={18} />
                  <div>
                    <small>DESTEK KARARLARI</small>
                    <h2>Değişiklikleri kaçırma</h2>
                  </div>
                </div>

                <p>
                  Yeni destekleme kararı veya başvuru dönemi
                  yayınlandığında hatırlatma tercihini açık tut.
                </p>

                <button
                  type="button"
                  className={noticeEnabled ? 'enabled' : ''}
                  onClick={toggleDecisionNotices}
                >
                  <Icon name={noticeEnabled ? 'check' : 'bell'} size={15} />
                  {noticeEnabled
                    ? 'Bildirim Tercihi Açık'
                    : 'Destekleme Bildirimlerini Aç'}
                </button>
              </article>
            </aside>
          </section>
        </main>
      </div>

      <nav className="tp-support-bottom-nav">
        <button type="button" onClick={() => navigate('home')}>
          <Icon name="home" size={18} />
          <span>Ana Sayfa</span>
        </button>

        <button type="button" onClick={() => navigate('home')}>
          <Icon name="field" size={18} />
          <span>Tarlalarım</span>
        </button>

        <button
          type="button"
          className="tp-support-bottom-ai"
          onClick={() => navigate('aiAnalysis')}
        >
          <b><Icon name="ai" size={19} /></b>
          <span>AI Analiz</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('calendar')}
        >
          <Icon name="calendar" size={18} />
          <span>Takvim</span>
        </button>

        <button
          type="button"
          onClick={() => setSideMenuOpen(true)}
        >
          <Icon name="more" size={18} />
          <span>Daha Fazla</span>
        </button>
      </nav>

      {sideMenuOpen && (
        <div className="tp-support-drawer-layer">
          <button
            type="button"
            className="tp-support-drawer-backdrop"
            onClick={() => setSideMenuOpen(false)}
            aria-label="Menüyü kapat"
          />

          <aside className="tp-support-drawer">
            <div className="tp-support-drawer-head">
              <div>
                <Icon name="brand" size={19} />
                <strong>TarlaPusula</strong>
              </div>

              <button
                type="button"
                onClick={() => setSideMenuOpen(false)}
                aria-label="Menüyü kapat"
              >
                <Icon name="close" size={17} />
              </button>
            </div>

            <nav>
              {sidebarItems.map((item, index) => (
                <button
                  type="button"
                  className={
                    item.screen === screen ? 'active' : ''
                  }
                  key={`drawer-${item.screen}-${index}`}
                  onClick={() =>
                    navigate(item.screen as Screen)
                  }
                >
                  <span>
                    <Icon name={menuIcon(item)} size={16} />
                  </span>
                  <strong>{item.label}</strong>
                  <Icon name="chevron" size={13} />
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </div>
  );
}

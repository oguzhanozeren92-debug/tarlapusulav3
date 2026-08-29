import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { Field, Screen } from '../types';
import {
  fetchMarketData,
  type CropBorsaPrice,
  type FertilizerPrice,
  type MarketData,
  type MarketLocation,
  type PriceTrendData,
} from '../services/marketPricesService';
import './MarketPricesScreen.css';

type MenuItem = {
  screen: Screen | string;
  icon?: string;
  label: string;
  badge?: string;
};

type Props = {
  fields: Field[];
  selectedFieldId?: string;
  productionCostPerKg?: number;
  screen?: Screen | string;
  desktopMenuItems?: MenuItem[];
  sideMenuOpen?: boolean;
  setScreen?: (screen: Screen) => void;
  setSideMenuOpen?: (open: boolean) => void;
};

type IconName =
  | 'brand'
  | 'back'
  | 'menu'
  | 'home'
  | 'field'
  | 'ai'
  | 'calendar'
  | 'more'
  | 'crop'
  | 'fuel'
  | 'fertilizer'
  | 'pin'
  | 'weather'
  | 'trend'
  | 'bell'
  | 'box'
  | 'close'
  | 'chevron';

const CROP_OPTIONS = [
  'Buğday (Ekmeklik)',
  'Arpa',
  'Mısır (Sarı)',
  'Pamuk',
  'Ayçiçeği',
];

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
          <path d="M12 21c4.3-2.9 7-6.6 7-11.1C19 6 16 3 12 3S5 6 5 9.9C5 14.4 7.7 18.1 12 21Z" />
          <path d="M12 17V8" />
          <path d="M12 12c-2.5-.2-4.1-1.3-5-3M12 10c2.3-.1 4-1 5-2.6" />
        </svg>
      );
    case 'back':
      return (
        <svg {...common}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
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
    case 'crop':
      return (
        <svg {...common}>
          <path d="M12 21V5M12 9c-3 0-5-2-5-5 3 0 5 2 5 5ZM12 13c3 0 5-2 5-5-3 0-5 2-5 5Z" />
          <path d="M12 17c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
        </svg>
      );
    case 'fuel':
      return (
        <svg {...common}>
          <path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" />
          <path d="M7 7h7v5H7zM3 21h15M16 8h2l2 2v7a2 2 0 0 1-4 0v-3" />
        </svg>
      );
    case 'fertilizer':
      return (
        <svg {...common}>
          <path d="M8 3h8l1 4 3 4-2 10H6L4 11l3-4 1-4Z" />
          <path d="M8 7h8M9 14c2-2 4-2 6 0" />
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
          <path d="M8 2V1M8 15v-1M2 8H1M15 8h-1M3.8 3.8l-.7-.7M12.2 3.8l.7-.7" />
          <path d="M8 19h10a3 3 0 0 0 0-6 5 5 0 0 0-9.4 1.2A2.7 2.7 0 0 0 8 19Z" />
        </svg>
      );
    case 'trend':
      return (
        <svg {...common}>
          <path d="m4 17 5-5 4 3 7-8" />
          <path d="M15 7h5v5" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
        </svg>
      );
    case 'box':
      return (
        <svg {...common}>
          <path d="m4 7 8-4 8 4-8 4-8-4Z" />
          <path d="M4 7v10l8 4 8-4V7M12 11v10" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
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
    .replace(/ç/g, 'c');
}

function menuIcon(item: MenuItem): IconName {
  const label = normalizeText(item.label);

  if (item.screen === 'home') return 'home';
  if (label.includes('takvim')) return 'calendar';
  if (label.includes('ai')) return 'ai';
  if (label.includes('tarla')) return 'field';
  if (label.includes('piyasa')) return 'trend';
  if (label.includes('depo')) return 'box';

  return 'chevron';
}

function formatTl(value: number, digits = 2) {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  }).format(date);
}

function percentChange(data: PriceTrendData[]) {
  if (data.length < 2) return 0;

  const first = data[0]?.price ?? 0;
  const last = data[data.length - 1]?.price ?? 0;

  if (!first) return 0;

  return ((last - first) / first) * 100;
}

function getDeviceLocation(): Promise<{
  latitude: number;
  longitude: number;
}> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Konum servisi desteklenmiyor.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(error),
      {
        enableHighAccuracy: false,
        timeout: 6500,
        maximumAge: 10 * 60 * 1000,
      },
    );
  });
}

function resolveFieldLocation(
  field?: Field | null,
): MarketLocation | null {
  if (!field) return null;

  const latitude =
    field.parcelCentroidLat ?? field.latitude ?? null;
  const longitude =
    field.parcelCentroidLng ?? field.longitude ?? null;

  if (
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude))
  ) {
    return {
      source: 'field',
      latitude: Number(latitude),
      longitude: Number(longitude),
      city: field.city,
      district: field.district,
      label:
        [field.city, field.district].filter(Boolean).join(' / ') ||
        field.name,
    };
  }

  if (field.city || field.district) {
    return {
      source: 'manual',
      city: field.city,
      district: field.district,
      label:
        [field.city, field.district].filter(Boolean).join(' / ') ||
        field.name,
    };
  }

  return null;
}

function Skeleton() {
  return (
    <div className="tp-market-skeleton-grid" aria-label="Piyasa verileri yükleniyor">
      <div className="tp-market-skeleton large" />
      <div className="tp-market-skeleton large" />
      <div className="tp-market-skeleton wide" />
      <div className="tp-market-skeleton side" />
    </div>
  );
}

function TrendChart({
  data,
  positive,
}: {
  data: PriceTrendData[];
  positive: boolean;
}) {
  return (
    <div className="tp-market-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient
              id={positive ? 'marketPositive' : 'marketNegative'}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="5%"
                stopColor={positive ? '#4ADE80' : '#F87171'}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={positive ? '#4ADE80' : '#F87171'}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>

          <Tooltip
            contentStyle={{
              background: '#0C120E',
              border: '1px solid #23352B',
              borderRadius: 10,
              color: '#E6E1D5',
              fontSize: 11,
            }}
            formatter={(value: number) => [
              `${formatTl(Number(value))} TL/L`,
              'Motorin',
            ]}
            labelStyle={{ color: '#A3B3A7' }}
          />

          <Area
            type="monotone"
            dataKey="price"
            stroke={positive ? '#4ADE80' : '#F87171'}
            strokeWidth={2}
            fill={`url(#${
              positive ? 'marketPositive' : 'marketNegative'
            })`}
            dot={false}
            activeDot={{ r: 3 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function MarketPricesScreen({
  fields,
  selectedFieldId = '',
  productionCostPerKg = 6.42,
  screen = 'marketHub',
  desktopMenuItems = [],
  sideMenuOpen = false,
  setScreen,
  setSideMenuOpen = () => undefined,
}: Props) {
  const selectedField = useMemo(() => {
    const realFields = fields.filter((field) => !field.demo);

    return (
      realFields.find(
        (field) => String(field.id) === String(selectedFieldId),
      ) ??
      realFields[0] ??
      null
    );
  }, [fields, selectedFieldId]);

  const [location, setLocation] = useState<MarketLocation>({
    source: 'turkey',
    label: 'Türkiye Geneli',
  });
  const [locationLoading, setLocationLoading] = useState(true);
  const [data, setData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [selectedCrop, setSelectedCrop] =
    useState('Buğday (Ekmeklik)');
  const [activeTab, setActiveTab] =
    useState<'crop' | 'fuel' | 'fertilizer'>('crop');

  const [alarmOpen, setAlarmOpen] = useState(false);
  const [alarmProduct, setAlarmProduct] =
    useState('Buğday (Ekmeklik)');
  const [alarmTarget, setAlarmTarget] = useState('');
  const [alarmMessage, setAlarmMessage] = useState('');

  const cropRef = useRef<HTMLElement | null>(null);
  const fuelRef = useRef<HTMLElement | null>(null);
  const fertilizerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;

    const resolveLocation = async () => {
      setLocationLoading(true);

      try {
        const device = await getDeviceLocation();

        if (!active) return;

        setLocation({
          source: 'device',
          latitude: device.latitude,
          longitude: device.longitude,
          city: selectedField?.city,
          district: selectedField?.district,
          label:
            [selectedField?.city, selectedField?.district]
              .filter(Boolean)
              .join(' / ') || 'Cihaz Konumu',
        });
      } catch {
        if (!active) return;

        const fieldLocation = resolveFieldLocation(selectedField);

        if (fieldLocation) {
          setLocation(fieldLocation);
        } else {
          setLocation({
            source: 'turkey',
            label: 'Türkiye Geneli',
          });
        }
      } finally {
        if (active) setLocationLoading(false);
      }
    };

    void resolveLocation();

    return () => {
      active = false;
    };
  }, [selectedField]);

  useEffect(() => {
    if (locationLoading) return;

    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        setMessage('');

        const result = await fetchMarketData(location);

        if (!active) return;

        setData(result);

        if (result.dataSource === 'fallback') {
          setMessage(
            'Canlı Supabase piyasa tablolarında uygun veri bulunamadı; ekran örnek/fallback piyasa verisiyle gösteriliyor.',
          );
        }
      } catch (error) {
        if (!active) return;

        setMessage(
          error instanceof Error
            ? error.message
            : 'Piyasa verileri alınamadı.',
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [location, locationLoading]);

  const cropPrices = useMemo(() => {
    if (!data) return [];

    const normalizedSelected = normalizeText(selectedCrop);

    const exact = data.cropPrices.filter(
      (row) => normalizeText(row.product) === normalizedSelected,
    );

    if (exact.length) return exact.slice(0, 5);

    return data.cropPrices.slice(0, 5);
  }, [data, selectedCrop]);

  const nearestCropAverage =
    cropPrices.length > 0
      ? cropPrices.reduce((sum, row) => sum + row.avgPrice, 0) /
        cropPrices.length
      : 0;

  const profitDifference =
    nearestCropAverage - productionCostPerKg;

  const currentFuel = useMemo(() => {
    if (!data?.fuelPrices.length) return null;

    return (
      data.fuelPrices.find(
        (item) =>
          location.city &&
          normalizeText(item.city) === normalizeText(location.city),
      ) ?? data.fuelPrices[0]
    );
  }, [data, location.city]);

  const trend7 = data?.fuelTrend30.slice(-7) ?? [];
  const trend30 = data?.fuelTrend30 ?? [];
  const change7 = percentChange(trend7);
  const change30 = percentChange(trend30);

  const seasonLiters = 820;
  const seasonAvgPurchasePrice = 43;
  const currentFuelPrice = currentFuel?.price ?? 0;
  const seasonCurrentValue = seasonLiters * currentFuelPrice;

  const ureaRow = data?.fertilizerPrices.find(
    (row) => normalizeText(row.name).includes('ure'),
  );

  const smartRecommendation = useMemo(() => {
    if (!ureaRow) {
      return 'Gübre fiyatları ve depo stoğu yüklendiğinde alım planı için özet burada görünecek.';
    }

    const direction =
      ureaRow.change30DaysPercent >= 0 ? 'arttı' : 'geriledi';

    if (ureaRow.myStockKg < 300) {
      return `Üre gübresi fiyatı son 30 günde %${formatTl(
        Math.abs(ureaRow.change30DaysPercent),
        2,
      )} ${direction}. Deponuzdaki ${formatTl(
        ureaRow.myStockKg,
        0,
      )} kg stok düşük görünüyor. Yaklaşan uygulamalar için alım planını ve stok ihtiyacını kontrol edebilirsiniz.`;
    }

    return `Üre gübresi fiyatı son 30 günde %${formatTl(
      Math.abs(ureaRow.change30DaysPercent),
      2,
    )} ${direction}. Deponuzdaki ${formatTl(
      ureaRow.myStockKg,
      0,
    )} kg stok şu an için daha güçlü bir tampon sağlıyor; alım zamanını fiyat eğilimiyle birlikte izleyebilirsiniz.`;
  }, [ureaRow]);

  const navigate = (next: Screen) => {
    setScreen?.(next);
    setSideMenuOpen(false);
  };

  const scrollTab = (
    tab: 'crop' | 'fuel' | 'fertilizer',
  ) => {
    setActiveTab(tab);

    const target =
      tab === 'crop'
        ? cropRef.current
        : tab === 'fuel'
          ? fuelRef.current
          : fertilizerRef.current;

    target?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const saveAlarm = () => {
    const target = Number(alarmTarget.replace(',', '.'));

    if (!Number.isFinite(target) || target <= 0) {
      setAlarmMessage('Geçerli bir hedef fiyat gir.');
      return;
    }

    try {
      const raw =
        window.localStorage.getItem('tp_market_price_alarms_v1') ??
        '[]';
      const existing = JSON.parse(raw);
      const next = Array.isArray(existing) ? existing : [];

      next.unshift({
        id: `alarm-${Date.now()}`,
        product: alarmProduct,
        targetPrice: target,
        createdAt: new Date().toISOString(),
      });

      window.localStorage.setItem(
        'tp_market_price_alarms_v1',
        JSON.stringify(next),
      );

      setAlarmMessage(
        'Fiyat alarmı cihazına kaydedildi. Sunucu bildirimleri bağlandığında bu kayıt push bildirime dönüştürülebilir.',
      );
    } catch {
      setAlarmMessage('Fiyat alarmı kaydedilemedi.');
    }
  };

  const sidebarItems = desktopMenuItems.filter(
    (item) => item.screen !== 'adminHub',
  );

  const sourceLabel =
    data?.dataSource === 'supabase'
      ? 'Supabase piyasa akışı'
      : 'Fallback piyasa verisi';

  return (
    <div className="tp-market-page">
      <aside className="tp-market-sidebar">
        <div className="tp-market-brand">
          <span>
            <Icon name="brand" size={21} />
          </span>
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

      <div className="tp-market-content">
        <header className="tp-market-topbar">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Ana sayfaya dön"
          >
            <Icon name="back" size={18} />
          </button>

          <div>
            <strong>Piyasa Fiyatları</strong>
            <small>
              Ürün, mazot ve gübre fiyatlarını takip edin
            </small>
          </div>

          <button
            type="button"
            className="tp-market-mobile-menu"
            onClick={() => setSideMenuOpen(true)}
            aria-label="Menüyü aç"
          >
            <Icon name="menu" size={18} />
          </button>
        </header>

        <main className="tp-market-main">
          <section className="tp-market-heading">
            <div className="tp-market-title">
              <span>PİYASA MERKEZİ</span>
              <h1>
                Piyasa Fiyatları
                <em>
                  Ürün, mazot ve gübre fiyatlarını takip edin
                </em>
              </h1>
            </div>

            <div className="tp-market-widgets">
              <article>
                <Icon name="pin" size={16} />
                <div>
                  <small>KONUMUNUZ</small>
                  <strong>
                    {locationLoading
                      ? 'Konum belirleniyor...'
                      : location.label}
                  </strong>
                  <span>
                    {location.source === 'device'
                      ? 'Cihaz konumu'
                      : location.source === 'field'
                        ? 'Seçili tarla'
                        : location.source === 'manual'
                          ? 'Tarla il/ilçe'
                          : 'Türkiye geneli'}
                  </span>
                </div>
              </article>

              <article>
                <Icon name="weather" size={16} />
                <div>
                  <small>SAHA HAVASI</small>
                  <strong>Üretim koşulları</strong>
                  <span>Hava modülüyle birlikte değerlendirin</span>
                </div>
              </article>
            </div>
          </section>

          <div className="tp-market-tabs">
            <button
              type="button"
              className={activeTab === 'crop' ? 'active' : ''}
              onClick={() => scrollTab('crop')}
            >
              <Icon name="crop" size={15} />
              Ürün Fiyatları
            </button>

            <button
              type="button"
              className={activeTab === 'fuel' ? 'active' : ''}
              onClick={() => scrollTab('fuel')}
            >
              <Icon name="fuel" size={15} />
              Mazot Fiyatları
            </button>

            <button
              type="button"
              className={
                activeTab === 'fertilizer' ? 'active' : ''
              }
              onClick={() => scrollTab('fertilizer')}
            >
              <Icon name="fertilizer" size={15} />
              Gübre Fiyatları
            </button>

            <div>
              <span
                className={
                  data?.dataSource === 'supabase'
                    ? 'live'
                    : 'fallback'
                }
              />
              {sourceLabel}
            </div>
          </div>

          {message && (
            <div className="tp-market-message">{message}</div>
          )}

          {loading ? (
            <Skeleton />
          ) : (
            <>
              <section className="tp-market-upper-grid">
                <article
                  className="tp-market-card"
                  ref={cropRef as any}
                >
                  <div className="tp-market-card-head">
                    <div>
                      <span>YAKIN / BÖLGESEL BORSALAR</span>
                      <h2>Ürün Fiyatları</h2>
                    </div>

                    <select
                      value={selectedCrop}
                      onChange={(event) =>
                        setSelectedCrop(event.target.value)
                      }
                    >
                      {CROP_OPTIONS.map((crop) => (
                        <option key={crop} value={crop}>
                          {crop}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="tp-market-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Borsa Adı</th>
                          <th>En Düşük</th>
                          <th>Ortalama</th>
                          <th>En Yüksek</th>
                          <th>Tarih</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cropPrices.map((row: CropBorsaPrice) => (
                          <tr key={row.id}>
                            <td>
                              <strong>{row.borsaName}</strong>
                              <small>
                                {row.distanceKm < 9999
                                  ? `Yaklaşık ${formatTl(
                                      row.distanceKm,
                                      0,
                                    )} km`
                                  : row.city}
                              </small>
                            </td>
                            <td>{formatTl(row.minPrice)} TL/kg</td>
                            <td className="strong">
                              {formatTl(row.avgPrice)} TL/kg
                            </td>
                            <td>{formatTl(row.maxPrice)} TL/kg</td>
                            <td>{formatDate(row.date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="tp-market-profit-card">
                    <div>
                      <small>Kayıtlı Üretim Maliyetiniz</small>
                      <strong>
                        {formatTl(productionCostPerKg)} TL/kg
                      </strong>
                    </div>

                    <div>
                      <small>Yakın Borsa Ortalama Fiyatı</small>
                      <strong>
                        {formatTl(nearestCropAverage)} TL/kg
                      </strong>
                    </div>

                    <div>
                      <small>Maliyetine Göre Fark</small>
                      <strong
                        className={
                          profitDifference >= 0
                            ? 'positive'
                            : 'negative'
                        }
                      >
                        {profitDifference >= 0 ? '+' : ''}
                        {formatTl(profitDifference)} TL/kg
                        <span>
                          {profitDifference >= 0
                            ? 'Kârda'
                            : 'Maliyetin altında'}
                        </span>
                      </strong>
                    </div>
                  </div>
                </article>

                <article
                  className="tp-market-card tp-market-fuel-card"
                  ref={fuelRef as any}
                >
                  <div className="tp-market-card-head">
                    <div>
                      <span>MOTORİN / MAZOT</span>
                      <h2>
                        {currentFuel?.city ||
                          location.city ||
                          'Türkiye'}{' '}
                        Güncel Fiyatı
                      </h2>
                    </div>

                    <div className="tp-market-current-price">
                      <strong>
                        {formatTl(currentFuelPrice)}
                      </strong>
                      <span>TL/L</span>
                      <small>
                        {formatDate(
                          currentFuel?.date ??
                            data?.updatedAt ??
                            '',
                        )}
                      </small>
                    </div>
                  </div>

                  <div className="tp-market-trend-grid">
                    <div>
                      <header>
                        <span>7 Günlük Değişim</span>
                        <strong
                          className={
                            change7 >= 0 ? 'positive' : 'negative'
                          }
                        >
                          {change7 >= 0 ? '+' : ''}
                          %{formatTl(change7)}
                        </strong>
                      </header>
                      <TrendChart
                        data={trend7}
                        positive={change7 >= 0}
                      />
                    </div>

                    <div>
                      <header>
                        <span>30 Günlük Değişim</span>
                        <strong
                          className={
                            change30 >= 0
                              ? 'positive'
                              : 'negative'
                          }
                        >
                          {change30 >= 0 ? '+' : ''}
                          %{formatTl(change30)}
                        </strong>
                      </header>
                      <TrendChart
                        data={trend30}
                        positive={change30 >= 0}
                      />
                    </div>
                  </div>

                  <div className="tp-market-nearby-fuel">
                    <span>ÇEVRE İLLER / KARŞILAŞTIRMA</span>

                    <div>
                      {data?.fuelPrices
                        .slice(0, 5)
                        .map((fuel) => (
                          <article key={fuel.id}>
                            <strong>{fuel.city}</strong>
                            <span>
                              {formatTl(fuel.price)} TL/L
                            </span>
                          </article>
                        ))}
                    </div>
                  </div>

                  <div className="tp-market-season-summary">
                    <div>
                      <small>Bu Sezon Tüketiminiz</small>
                      <strong>{seasonLiters} L</strong>
                    </div>
                    <div>
                      <small>Ort. Alış Fiyatınız</small>
                      <strong>
                        {formatTl(seasonAvgPurchasePrice)} TL/L
                      </strong>
                    </div>
                    <div>
                      <small>
                        Bugünkü Fiyatla Tahmini Karşılığı
                      </small>
                      <strong>
                        {new Intl.NumberFormat('tr-TR', {
                          maximumFractionDigits: 0,
                        }).format(seasonCurrentValue)}{' '}
                        TL
                      </strong>
                    </div>
                  </div>
                </article>
              </section>

              <section className="tp-market-lower-grid">
                <article
                  className="tp-market-card"
                  ref={fertilizerRef as any}
                >
                  <div className="tp-market-card-head tp-market-fertilizer-head">
                    <div>
                      <span>GÜBRE PİYASASI</span>
                      <h2>Gübre Fiyatları & Depo Kıyaslaması</h2>
                    </div>

                    <div className="tp-market-filters">
                      <select defaultValue="region">
                        <option value="region">
                          {location.city
                            ? `${location.city} Bölgesi`
                            : 'Türkiye Geneli'}
                        </option>
                      </select>
                      <select defaultValue="30">
                        <option value="30">30 Gün</option>
                      </select>
                    </div>
                  </div>

                  <div className="tp-market-table-wrap fertilizer">
                    <table>
                      <thead>
                        <tr>
                          <th>Gübre Tipi</th>
                          <th>Birim</th>
                          <th>En Düşük</th>
                          <th>Ortalama</th>
                          <th>En Yüksek</th>
                          <th>30 Gün</th>
                          <th>Deponuzdaki Stok</th>
                          <th>Sizin Alış Fiyatınız</th>
                          <th>Durum</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data?.fertilizerPrices.map(
                          (row: FertilizerPrice) => (
                            <tr key={row.name}>
                              <td className="strong">
                                {row.name}
                              </td>
                              <td>{row.unit}</td>
                              <td>
                                {new Intl.NumberFormat(
                                  'tr-TR',
                                ).format(row.minPrice)}{' '}
                                TL
                              </td>
                              <td className="strong">
                                {new Intl.NumberFormat(
                                  'tr-TR',
                                ).format(row.avgPrice)}{' '}
                                TL
                              </td>
                              <td>
                                {new Intl.NumberFormat(
                                  'tr-TR',
                                ).format(row.maxPrice)}{' '}
                                TL
                              </td>
                              <td>
                                <span
                                  className={`tp-market-change ${
                                    row.change30DaysPercent >= 0
                                      ? 'up'
                                      : 'down'
                                  }`}
                                >
                                  {row.change30DaysPercent >= 0
                                    ? '+'
                                    : ''}
                                  %
                                  {formatTl(
                                    row.change30DaysPercent,
                                  )}
                                </span>
                              </td>
                              <td>{row.myStock}</td>
                              <td>{row.myAvgPurchasePrice}</td>
                              <td>
                                <span
                                  className={`tp-market-status ${row.status}`}
                                >
                                  {row.status === 'advantageous'
                                    ? 'Sizin için avantajlı'
                                    : row.status ===
                                        'out_of_stock'
                                      ? 'Stokta yok'
                                      : 'Piyasanın üzerinde'}
                                </span>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                </article>

                <aside className="tp-market-side-stack">
                  <article className="tp-market-ai-card">
                    <div>
                      <span>
                        <Icon name="ai" size={20} />
                      </span>
                      <div>
                        <small>AKILLI ÖNERİ</small>
                        <h2>Piyasa + Depo Özeti</h2>
                      </div>
                    </div>

                    <p>{smartRecommendation}</p>

                    <button
                      type="button"
                      onClick={() => navigate('inventoryHub')}
                    >
                      <Icon name="box" size={15} />
                      Planı ve Stoğu Gör
                    </button>
                  </article>

                  <article className="tp-market-alarm-card">
                    <div>
                      <span>
                        <Icon name="bell" size={19} />
                      </span>
                      <div>
                        <small>FİYAT ALARMI</small>
                        <h2>Hedef fiyatı takip et</h2>
                      </div>
                    </div>

                    <p>
                      Takip ettiğiniz ürünlerde hedef fiyat değişim
                      bildirimi alın.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setAlarmMessage('');
                        setAlarmOpen(true);
                      }}
                    >
                      <Icon name="bell" size={15} />
                      Fiyat Alarmı Ayarla
                    </button>
                  </article>
                </aside>
              </section>
            </>
          )}
        </main>
      </div>

      <nav className="tp-market-bottom-nav">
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
          className="tp-market-bottom-ai"
          onClick={() => navigate('aiAnalysis')}
        >
          <b>
            <Icon name="ai" size={19} />
          </b>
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
        <div className="tp-market-drawer-layer">
          <button
            type="button"
            className="tp-market-drawer-backdrop"
            onClick={() => setSideMenuOpen(false)}
            aria-label="Menüyü kapat"
          />

          <aside className="tp-market-drawer">
            <div className="tp-market-drawer-head">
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
                    <Icon
                      name={menuIcon(item)}
                      size={16}
                    />
                  </span>
                  <strong>{item.label}</strong>
                  <Icon name="chevron" size={13} />
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {alarmOpen && (
        <div className="tp-market-modal-layer">
          <button
            type="button"
            className="tp-market-modal-backdrop"
            onClick={() => setAlarmOpen(false)}
            aria-label="Alarm penceresini kapat"
          />

          <section
            className="tp-market-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Fiyat alarmı ayarla"
          >
            <div className="tp-market-modal-head">
              <div>
                <small>FİYAT ALARMI</small>
                <h2>Hedef fiyat belirle</h2>
              </div>

              <button
                type="button"
                onClick={() => setAlarmOpen(false)}
                aria-label="Kapat"
              >
                <Icon name="close" size={17} />
              </button>
            </div>

            <label>
              <span>Takip edilecek ürün</span>
              <select
                value={alarmProduct}
                onChange={(event) =>
                  setAlarmProduct(event.target.value)
                }
              >
                {CROP_OPTIONS.map((crop) => (
                  <option value={crop} key={crop}>
                    {crop}
                  </option>
                ))}
                <option value="Motorin">Motorin</option>
                <option value="Üre %46">Üre %46</option>
                <option value="DAP">DAP</option>
              </select>
            </label>

            <label>
              <span>Hedef fiyat (TL)</span>
              <input
                inputMode="decimal"
                value={alarmTarget}
                onChange={(event) =>
                  setAlarmTarget(event.target.value)
                }
                placeholder="Örn. 9,50"
              />
            </label>

            {alarmMessage && (
              <div className="tp-market-message">
                {alarmMessage}
              </div>
            )}

            <div className="tp-market-modal-actions">
              <button
                type="button"
                onClick={() => setAlarmOpen(false)}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className="primary"
                onClick={saveAlarm}
              >
                Alarmı Kaydet
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

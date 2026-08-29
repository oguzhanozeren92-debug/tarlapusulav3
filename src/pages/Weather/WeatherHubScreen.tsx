import { useEffect } from 'react';
import type { Field, FieldWeatherState, Screen } from '../../types';

type Setter<T> = (value: T) => void;

type DesktopMenuItem = {
  screen: Screen;
  icon?: string;
  label: string;
  badge?: string;
};

type WeatherHubScreenProps = {
  cmsRuntimeCss?: string;
  cmsPageFor?: (pageKey: string) => any;
  cmsBlockFor?: (pageKey: string, blockKey: string) => any;
  cmsText?: (block: any, fallback: string) => string;

  realFields?: Field[];
  demoField?: Field;
  DEMO_FIELD?: Field;
  fieldWeather?: Record<string, FieldWeatherState>;
  weatherHubFieldId?: string;

  sideMenuOpen?: boolean;
  screen?: Screen;
  desktopMenuItems?: DesktopMenuItem[];

  setScreen?: Setter<Screen>;
  setSideMenuOpen?: Setter<boolean>;
  setWeatherHubFieldId?: Setter<string>;

  loadFieldWeather?: (field: Field) => void | Promise<void>;
  weatherDayLabel?: (index: number) => string;
  weatherIcon?: (condition?: string) => string;
};

type IconName =
  | 'brand'
  | 'home'
  | 'field'
  | 'weather'
  | 'tractor'
  | 'soil'
  | 'bug'
  | 'package'
  | 'calendar'
  | 'bell'
  | 'settings'
  | 'menu'
  | 'sparkles'
  | 'wind'
  | 'drop'
  | 'thermo'
  | 'refresh'
  | 'chevron'
  | 'cloud'
  | 'sun'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'fog'
  | 'briefcase'
  | 'book'
  | 'more';

function Icon({
  name,
  size = 20,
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
    strokeWidth: 1.75,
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
          <path d="M12 12c-2.5-.1-4.2-1.2-5.2-3" />
          <path d="M12 9.8c2.4-.1 4.1-1.1 5.1-2.8" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="m3.5 10.5 8.5-7 8.5 7" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case 'field':
      return (
        <svg {...common}>
          <path d="M4 19c4-5 8-8 16-10" />
          <path d="M4 15c4-3 8-5 16-7" />
          <path d="M4 11c4-2 8-3.2 16-4" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'weather':
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M7 18h10.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 7.5 9.5 4.25 4.25 0 0 0 7 18Z" />
          <path d="M8.5 6.3a4 4 0 0 1 6.2-1.5" />
        </svg>
      );
    case 'tractor':
      return (
        <svg {...common}>
          <circle cx="7" cy="17" r="2.7" />
          <circle cx="18" cy="17" r="2" />
          <path d="M9.7 17h6.3l-1.5-6H9V7H6.5" />
          <path d="M12 7h3l2 4h-7" />
        </svg>
      );
    case 'soil':
      return (
        <svg {...common}>
          <path d="M4 8h16M4 12h16M4 16h16" />
          <path d="M7 6v4M12 10v4M17 14v4" />
        </svg>
      );
    case 'bug':
      return (
        <svg {...common}>
          <path d="M8 9h8v6a4 4 0 0 1-8 0V9Z" />
          <path d="M9 7.5a3 3 0 0 1 6 0V9" />
          <path d="M5 10h3M16 10h3M5 14h3M16 14h3M7 18l-2 2M17 18l2 2" />
        </svg>
      );
    case 'package':
      return (
        <svg {...common}>
          <path d="m4 7 8-4 8 4-8 4-8-4Z" />
          <path d="M4 7v10l8 4 8-4V7" />
          <path d="M12 11v10" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="4" y="5.5" width="16" height="14" rx="2" />
          <path d="M8 3v5M16 3v5M4 10h16" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M6.5 16.5h11l-1.5-2V10a4 4 0 0 0-8 0v4l-1.5 2.5Z" />
          <path d="M10 19a2.2 2.2 0 0 0 4 0" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19 13.5v-3l-2-.7-.7-1.7.9-1.9-2.1-2.1-1.9.9-1.7-.7L10.5 2h-3l-.7 2.3-1.7.7-1.9-.9L1.1 6.2 2 8.1l-.7 1.7-2 .7v3l2 .7.7 1.7-.9 1.9 2.1 2.1 1.9-.9 1.7.7.7 2.3h3l.7-2.3 1.7-.7 1.9.9 2.1-2.1-.9-1.9.7-1.7 2-.7Z" transform="translate(2 0) scale(.83)" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Z" />
          <path d="m18.2 13 .7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1Z" />
          <path d="m5.5 13 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />
        </svg>
      );
    case 'wind':
      return (
        <svg {...common}>
          <path d="M4 8h9a2.5 2.5 0 1 0-2.2-3.7" />
          <path d="M4 12h14a2.5 2.5 0 1 1-2.2 3.7" />
          <path d="M4 16h7" />
        </svg>
      );
    case 'drop':
      return (
        <svg {...common}>
          <path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z" />
        </svg>
      );
    case 'thermo':
      return (
        <svg {...common}>
          <path d="M10 14.2V5a2 2 0 1 1 4 0v9.2a4 4 0 1 1-4 0Z" />
          <path d="M12 8v8" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 7v5h-5" />
          <path d="M19 12a7 7 0 1 0-1.4 4.2" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'rain':
      return (
        <svg {...common}>
          <path d="M7 15h10.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 7.5 6.5 4.25 4.25 0 0 0 7 15Z" />
          <path d="m8 18-1 2M12 18l-1 2M16 18l-1 2" />
        </svg>
      );
    case 'storm':
      return (
        <svg {...common}>
          <path d="M7 14h10.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 7.5 5.5 4.25 4.25 0 0 0 7 14Z" />
          <path d="m13 15-3 4h3l-2 3" />
        </svg>
      );
    case 'snow':
      return (
        <svg {...common}>
          <path d="M7 13h10.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 7.5 4.5 4.25 4.25 0 0 0 7 13Z" />
          <path d="M8 17h.01M12 18h.01M16 17h.01M10 21h.01M14 21h.01" />
        </svg>
      );
    case 'fog':
      return (
        <svg {...common}>
          <path d="M5 8h14M3 12h18M6 16h12" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...common}>
          <rect x="3.5" y="7" width="17" height="12" rx="2" />
          <path d="M9 7V5h6v2M3.5 12h17" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 5.5A3.5 3.5 0 0 1 7.5 4H12v16H7.5A3.5 3.5 0 0 0 4 21.5v-16Z" />
          <path d="M20 5.5A3.5 3.5 0 0 0 16.5 4H12v16h4.5a3.5 3.5 0 0 1 3.5 1.5v-16Z" />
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
    default:
      return null;
  }
}

function navIcon(screen?: string, label?: string): IconName {
  const normalized = String(label ?? '').toLocaleLowerCase('tr-TR');

  if (screen === 'home' && normalized.includes('tarla')) return 'field';
  if (screen === 'home') return 'home';
  if (screen === 'weatherHub') return 'weather';
  if (screen === 'fieldControlHub') return 'tractor';
  if (screen === 'soilAnalysisHub') return 'soil';
  if (screen === 'pestGuideHub') return 'bug';
  if (screen === 'inventoryHub') return 'package';
  if (screen === 'agendaHub' || screen === 'calendar') return 'calendar';
  if (screen === 'notificationsHub') return 'bell';
  if (screen === 'settingsHub') return 'settings';
  if (screen === 'marketHub') return 'briefcase';
  if (screen === 'fieldNotebookHub') return 'book';

  return 'field';
}

function weatherGlyph(condition?: string): IconName {
  const value = String(condition ?? '').toLocaleLowerCase('tr-TR');

  if (
    value.includes('fırt') ||
    value.includes('thunder') ||
    value.includes('şimş')
  ) {
    return 'storm';
  }

  if (value.includes('kar') || value.includes('snow')) return 'snow';
  if (value.includes('yağ') || value.includes('rain')) return 'rain';
  if (value.includes('sis') || value.includes('fog')) return 'fog';
  if (value.includes('bulut') || value.includes('cloud')) return 'cloud';

  return 'sun';
}

function safeNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatTemp(value: unknown) {
  const number = safeNumber(value);
  return number === null ? '—' : `${Math.round(number)}°`;
}

function providerDisplayName(name: string | undefined, index: number) {
  const expected = ['ECMWF', 'GFS', 'DWD ICON'];
  const clean = String(name ?? '').trim();

  if (!clean || /^kaynak\s*\d+$/i.test(clean)) {
    return expected[index] ?? `Kaynak ${index + 1}`;
  }

  return clean;
}

export default function WeatherHubScreen(props: WeatherHubScreenProps) {
  const {
    cmsRuntimeCss = '',
    cmsPageFor = () => null,
    cmsBlockFor = () => null,
    cmsText = (_block, fallback) => fallback,
    realFields = [],
    demoField,
    DEMO_FIELD,
    fieldWeather = {},
    weatherHubFieldId = '',
    sideMenuOpen = false,
    desktopMenuItems = [],
    setScreen = () => undefined,
    setSideMenuOpen = () => undefined,
    setWeatherHubFieldId = () => undefined,
    loadFieldWeather = () => undefined,
    weatherDayLabel = (index) =>
      ['Bugün', 'Yarın', '3. Gün', '4. Gün', '5. Gün'][index] ?? `${index + 1}. Gün`,
  } = props;

  const weatherPage = cmsPageFor('weatherHub');
  const weatherHeroBlock = cmsBlockFor('weatherHub', 'hero');

  const safeFields = Array.isArray(realFields) ? realFields : [];
  const fallbackField = safeFields[0] ?? demoField ?? DEMO_FIELD ?? null;
  const weatherField =
    safeFields.find((field) => String(field.id) === String(weatherHubFieldId)) ??
    fallbackField;

  const weatherKey = weatherField ? String(weatherField.id) : '';
  const weatherState =
    (weatherKey ? fieldWeather?.[weatherKey] : null) ??
    ({
      status: 'idle',
      forecast: [],
      providers: [],
    } as FieldWeatherState);

  const consensus = Array.isArray(weatherState?.forecast)
    ? weatherState.forecast.slice(0, 5)
    : [];

  const providers = Array.isArray(weatherState?.providers)
    ? weatherState.providers.slice(0, 3)
    : [];

  const tableSources = [0, 1, 2].map((index) => {
    const provider = providers[index];

    return {
      name: providerDisplayName(provider?.name, index),
      forecast: Array.isArray(provider?.forecast)
        ? provider.forecast.slice(0, 5)
        : [],
      available: Boolean(provider?.forecast?.length),
    };
  });

  const firstDay = consensus[0] ?? providers[0]?.forecast?.[0];
  const windSpeed = safeNumber(firstDay?.windSpeed);
  const rainChance = safeNumber(firstDay?.precipitationProbability) ?? 0;
  const tempMax = safeNumber(firstDay?.tempMax);
  const tempMin = safeNumber(firstDay?.tempMin);
  const humidity = safeNumber(firstDay?.humidity);

  const rainyDays = consensus.filter((day: any) => {
    const probability = safeNumber(day?.precipitationProbability) ?? 0;
    const precipitation = safeNumber(day?.precipitation) ?? 0;
    return probability >= 40 || precipitation > 0;
  }).length;

  const windStatus =
    windSpeed === null
      ? { label: 'Veri bekleniyor', tone: 'neutral' }
      : windSpeed >= 35
        ? { label: 'Saha işi için riskli', tone: 'warning' }
        : windSpeed >= 20
          ? { label: 'Dikkatli çalış', tone: 'attention' }
          : { label: 'Uygun', tone: 'good' };

  const irrigationStatus =
    rainChance >= 60
      ? { label: 'Sulamayı ertele', tone: 'good' }
      : rainChance >= 30
        ? { label: 'Yağışı kontrol et', tone: 'attention' }
        : { label: 'Toprak nemini kontrol et', tone: 'neutral' };

  const heatStatus =
    tempMax === null
      ? { label: 'Veri bekleniyor', tone: 'neutral' }
      : tempMax >= 36
        ? { label: 'Sıcaklık stresi', tone: 'warning' }
        : tempMax >= 30
          ? { label: 'Öğle saatlerine dikkat', tone: 'attention' }
          : { label: 'Uygun', tone: 'good' };

  const summaryText =
    consensus.length === 0
      ? 'Seçili tarla için tahmin verileri yüklendiğinde saha planı özeti burada oluşturulacak.'
      : rainyDays >= 3
        ? 'Önümüzdeki beş günde yağışlı gün sayısı yüksek. İlaçlama, gübreleme ve hasat gibi işlemleri yağış aralıklarına göre planlamak daha güvenli olur.'
        : rainyDays > 0
          ? 'Tahminlerde bazı günlerde yağış ihtimali var. Sulama ve ilaçlama kararından önce günlük yağış ve rüzgâr değerlerini kontrol et.'
          : windSpeed !== null && windSpeed >= 30
            ? 'Yağış riski düşük görünse de rüzgâr kuvvetli. Özellikle ilaçlama ve yaprak uygulamalarını daha sakin saatlere bırakmak uygun olur.'
            : 'Önümüzdeki günler genel olarak saha çalışmasına uygun görünüyor. Sulama kararını toprak nemi ve ürün ihtiyacıyla birlikte değerlendir.';

  useEffect(() => {
    if (!weatherField || !weatherKey) return;
    if (weatherState.status !== 'idle') return;

    void loadFieldWeather(weatherField);
    // İlk açılışta yalnızca seçili tarla değiştiğinde otomatik yükle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weatherKey]);

  const goFields = () => {
    setScreen('home' as Screen);

    window.setTimeout(() => {
      document
        .querySelector('.tp-homev3-fields-section, .fieldsSection')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const visibleMenuItems = desktopMenuItems.filter(
    (item) => item?.screen && item.screen !== 'adminHub',
  );

  if (!weatherField) {
    return (
      <div className="tp-wxv2-page">
        <style>{cmsRuntimeCss + WEATHER_STYLES}</style>
        <main className="tp-wxv2-empty-page">
          <div className="tp-wxv2-empty-card">
            <Icon name="weather" size={34} />
            <h1>Hava Durumu</h1>
            <p>Hava tahmini göstermek için önce bir tarla eklemelisin.</p>
            <button type="button" onClick={() => setScreen('home' as Screen)}>
              Ana Sayfaya Dön
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="tp-wxv2-page">
      <style>{cmsRuntimeCss + WEATHER_STYLES}</style>

      <aside className="tp-wxv2-desktop-sidebar">
        <div className="tp-wxv2-sidebar-brand">
          <span>
            <Icon name="brand" size={24} />
          </span>
          <div>
            <strong>TarlaPusula</strong>
            <small>Akıllı tarla yönetimi</small>
          </div>
        </div>

        <nav className="tp-wxv2-sidebar-nav">
          {visibleMenuItems.map((item, index) => {
            const active = item.screen === 'weatherHub';

            return (
              <button
                type="button"
                key={`${item.screen}-${item.label}-${index}`}
                className={active ? 'active' : ''}
                onClick={() => {
                  const label = String(item.label || '').toLocaleLowerCase('tr-TR');

                  if (label.includes('tarlalarım')) {
                    goFields();
                    return;
                  }

                  setScreen(item.screen);
                }}
                title={item.label}
              >
                <span className="tp-wxv2-nav-icon">
                  <Icon name={navIcon(item.screen, item.label)} size={19} />
                </span>
                <span className="tp-wxv2-nav-label">{item.label}</span>
                {item.badge && <i>{item.badge}</i>}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="tp-wxv2-content">
        <header className="tp-wxv2-mobile-top">
          <button
            type="button"
            className="tp-wxv2-icon-button"
            onClick={() => setSideMenuOpen(true)}
            aria-label="Menüyü aç"
          >
            <Icon name="menu" size={19} />
          </button>

          <div className="tp-wxv2-mobile-brand">
            <Icon name="brand" size={21} />
            <strong>TARLAPUSULA</strong>
          </div>

          <button
            type="button"
            className="tp-wxv2-icon-button"
            onClick={() => setScreen('notificationsHub' as Screen)}
            aria-label="Bildirimler"
          >
            <Icon name="bell" size={18} />
          </button>
        </header>

        <main className="tp-wxv2-main">
          <section className="tp-wxv2-hero">
            <div className="tp-wxv2-hero-overlay" />

            <div className="tp-wxv2-hero-copy">
              <span className="tp-wxv2-eyebrow">TARLAN İÇİN HAVA TAKİBİ</span>
              <h1>
                {cmsText(
                  weatherHeroBlock,
                  weatherPage?.title || 'Hava Durumu',
                )}
              </h1>
              <p>
                Tarlana özel tahminleri karşılaştır, saha çalışmalarını daha
                güvenli planla.
              </p>
            </div>

            <div className="tp-wxv2-current">
              <span className="tp-wxv2-current-icon">
                <Icon
                  name={weatherGlyph(firstDay?.condition)}
                  size={30}
                />
              </span>
              <div>
                <small>BUGÜN</small>
                <strong>{formatTemp(tempMax)}</strong>
                <span>
                  {firstDay?.condition || 'Tahmin hazırlanıyor'}
                </span>
              </div>
            </div>
          </section>

          <section className="tp-wxv2-field-card">
            <div className="tp-wxv2-field-copy">
              <span className="tp-wxv2-kicker">SEÇİLİ TARLA</span>
              <strong>{weatherField.name}</strong>
              <p>
                {[weatherField.village, weatherField.district, weatherField.city]
                  .filter(Boolean)
                  .join(' / ') ||
                  weatherState.locationLabel ||
                  'Konum bilgisi'}
              </p>
            </div>

            <div className="tp-wxv2-field-meta">
              <span>
                <b>{weatherField.crop}</b>
                <small>Ürün</small>
              </span>
              <span>
                <b>{weatherField.area.toLocaleString('tr-TR')} da</b>
                <small>Alan</small>
              </span>
            </div>

            {safeFields.length > 1 && (
              <label className="tp-wxv2-select-wrap">
                <span>Tarla değiştir</span>
                <select
                  value={String(weatherField.id)}
                  onChange={(event) => {
                    const value = event.target.value;
                    setWeatherHubFieldId(value);

                    const selected = safeFields.find(
                      (field) => String(field.id) === value,
                    );

                    if (selected) {
                      void loadFieldWeather(selected);
                    }
                  }}
                >
                  {safeFields.map((field) => (
                    <option value={String(field.id)} key={field.id}>
                      {field.name} — {field.crop}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              className="tp-wxv2-refresh"
              disabled={weatherState.status === 'loading'}
              onClick={() => void loadFieldWeather(weatherField)}
            >
              <Icon name="refresh" size={16} />
              <span>
                {weatherState.status === 'loading'
                  ? 'Güncelleniyor'
                  : 'Tahmini Güncelle'}
              </span>
            </button>
          </section>

          <section className="tp-wxv2-section">
            <div className="tp-wxv2-section-heading">
              <div>
                <span>SAHA PLANI</span>
                <h2>Bugünün Saha Çalışma Koşulları</h2>
              </div>
              <p>Seçili tarlanın güncel hava verilerine göre.</p>
            </div>

            <div className="tp-wxv2-condition-grid">
              <article className={`tp-wxv2-condition ${windStatus.tone}`}>
                <span className="tp-wxv2-condition-icon">
                  <Icon name="wind" size={21} />
                </span>
                <div>
                  <small>RÜZGÂR</small>
                  <strong>
                    {windSpeed === null
                      ? '—'
                      : `${Math.round(windSpeed)} km/sa`}
                  </strong>
                  <p>{windStatus.label}</p>
                </div>
              </article>

              <article className={`tp-wxv2-condition ${irrigationStatus.tone}`}>
                <span className="tp-wxv2-condition-icon">
                  <Icon name="drop" size={21} />
                </span>
                <div>
                  <small>SULAMA</small>
                  <strong>%{Math.round(rainChance)}</strong>
                  <p>{irrigationStatus.label}</p>
                </div>
              </article>

              <article className={`tp-wxv2-condition ${heatStatus.tone}`}>
                <span className="tp-wxv2-condition-icon">
                  <Icon name="thermo" size={21} />
                </span>
                <div>
                  <small>SICAKLIK</small>
                  <strong>
                    {tempMin === null && tempMax === null
                      ? '—'
                      : `${formatTemp(tempMin)} / ${formatTemp(tempMax)}`}
                  </strong>
                  <p>{heatStatus.label}</p>
                </div>
              </article>
            </div>
          </section>

          <section className="tp-wxv2-section">
            <div className="tp-wxv2-section-heading tp-wxv2-table-heading">
              <div>
                <span>5 GÜNLÜK KARŞILAŞTIRMA</span>
                <h2>Hava Modeli Karşılaştırması</h2>
              </div>
              <div className="tp-wxv2-source-pills">
                <i>ECMWF</i>
                <i>GFS</i>
                <i>DWD ICON</i>
              </div>
            </div>

            {weatherState.status === 'loading' &&
              providers.length === 0 &&
              consensus.length === 0 && (
                <div className="tp-wxv2-state-card">
                  <span className="tp-wxv2-spinner" />
                  <strong>Hava modelleri karşılaştırılıyor</strong>
                  <p>5 günlük tahmin hazırlanıyor.</p>
                </div>
              )}

            {weatherState.status === 'error' &&
              providers.length === 0 &&
              consensus.length === 0 && (
                <div className="tp-wxv2-state-card error">
                  <Icon name="cloud" size={27} />
                  <strong>Hava verileri alınamadı</strong>
                  <p>
                    {weatherState.message ||
                      'Bağlantıyı kontrol edip tekrar deneyebilirsin.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadFieldWeather(weatherField)}
                  >
                    Tekrar Dene
                  </button>
                </div>
              )}

            {weatherState.status === 'idle' && (
              <div className="tp-wxv2-state-card">
                <Icon name="weather" size={28} />
                <strong>Tahmin yükleniyor</strong>
                <p>Seçili tarla için hava verileri hazırlanıyor.</p>
              </div>
            )}

            {(providers.length > 0 || consensus.length > 0) && (
              <div className="tp-wxv2-table-card">
                <div className="tp-wxv2-table-scroll">
                  <table className="tp-wxv2-table">
                    <thead>
                      <tr>
                        <th>Model</th>
                        {[0, 1, 2, 3, 4].map((index) => (
                          <th key={index}>{weatherDayLabel(index)}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {tableSources.map((source, sourceIndex) => (
                        <tr key={`${source.name}-${sourceIndex}`}>
                          <td>
                            <div className="tp-wxv2-provider">
                              <span />
                              <strong>{source.name}</strong>
                              {!source.available && <small>bekleniyor</small>}
                            </div>
                          </td>

                          {[0, 1, 2, 3, 4].map((dayIndex) => {
                            const day = source.forecast[dayIndex];

                            return (
                              <td key={dayIndex}>
                                {day ? (
                                  <div className="tp-wxv2-day">
                                    <span className="tp-wxv2-day-icon">
                                      <Icon
                                        name={weatherGlyph(day.condition)}
                                        size={21}
                                      />
                                    </span>
                                    <strong>{formatTemp(day.tempMax)}</strong>
                                    <small>
                                      {formatTemp(day.tempMin)} min
                                    </small>
                                    <i>
                                      %
                                      {Math.round(
                                        safeNumber(
                                          day.precipitationProbability,
                                        ) ?? 0,
                                      )}
                                    </i>
                                  </div>
                                ) : (
                                  <span className="tp-wxv2-no-data">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="tp-wxv2-consensus-strip">
                  <span>
                    <Icon name="sparkles" size={17} />
                  </span>
                  <div>
                    <strong>Ortak görünüm</strong>
                    <p>
                      {rainyDays > 0
                        ? `5 günlük periyotta ${rainyDays} gün için yağış riski öne çıkıyor.`
                        : '5 günlük görünümde belirgin yağış riski öne çıkmıyor.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="tp-wxv2-ai-summary">
            <div className="tp-wxv2-ai-title">
              <span>
                <Icon name="sparkles" size={22} />
              </span>
              <div>
                <small>TARLAPUSULA</small>
                <h2>AI Üretici Özeti</h2>
              </div>
            </div>

            <p>{summaryText}</p>

            <div className="tp-wxv2-summary-metrics">
              <span>
                <small>Nem</small>
                <strong>
                  {humidity === null ? '—' : `%${Math.round(humidity)}`}
                </strong>
              </span>
              <span>
                <small>Yağışlı gün</small>
                <strong>{consensus.length ? `${rainyDays}/5` : '—'}</strong>
              </span>
              <span>
                <small>Rüzgâr</small>
                <strong>
                  {windSpeed === null ? '—' : `${Math.round(windSpeed)} km/sa`}
                </strong>
              </span>
            </div>
          </section>
        </main>
      </div>

      {sideMenuOpen && (
        <div className="tp-wxv2-drawer-layer">
          <button
            type="button"
            className="tp-wxv2-drawer-backdrop"
            onClick={() => setSideMenuOpen(false)}
            aria-label="Menüyü kapat"
          />

          <aside className="tp-wxv2-drawer">
            <div className="tp-wxv2-drawer-head">
              <div>
                <Icon name="brand" size={24} />
                <strong>TarlaPusula</strong>
              </div>
              <button
                type="button"
                onClick={() => setSideMenuOpen(false)}
                aria-label="Menüyü kapat"
              >
                ×
              </button>
            </div>

            <nav>
              {visibleMenuItems.map((item, index) => {
                const active = item.screen === 'weatherHub';

                return (
                  <button
                    type="button"
                    key={`${item.screen}-${item.label}-drawer-${index}`}
                    className={active ? 'active' : ''}
                    onClick={() => {
                      const label = String(item.label || '').toLocaleLowerCase(
                        'tr-TR',
                      );

                      if (label.includes('tarlalarım')) {
                        goFields();
                      } else {
                        setScreen(item.screen);
                      }

                      setSideMenuOpen(false);
                    }}
                  >
                    <span>
                      <Icon
                        name={navIcon(item.screen, item.label)}
                        size={18}
                      />
                    </span>
                    <strong>{item.label}</strong>
                    <Icon name="chevron" size={15} />
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <nav className="tp-wxv2-bottom-nav">
        <button type="button" onClick={() => setScreen('home' as Screen)}>
          <Icon name="home" size={19} />
          <span>Ana Sayfa</span>
        </button>

        <button type="button" onClick={goFields}>
          <Icon name="field" size={19} />
          <span>Tarlalarım</span>
        </button>

        <button
          type="button"
          className="tp-wxv2-ai-nav"
          onClick={() => setScreen('aiAnalysis' as Screen)}
        >
          <span>
            <Icon name="sparkles" size={21} />
          </span>
          <b>AI Analiz</b>
        </button>

        <button
          type="button"
          onClick={() => setScreen('calendar' as Screen)}
        >
          <Icon name="calendar" size={19} />
          <span>Takvim</span>
        </button>

        <button type="button" onClick={() => setSideMenuOpen(true)}>
          <Icon name="more" size={19} />
          <span>Daha Fazla</span>
        </button>
      </nav>
    </div>
  );
}

const WEATHER_STYLES = `
  :root {
    --wx-bg-main: #0A0F0D;
    --wx-bg-deep: #0C120E;
    --wx-bg-card: #121A15;
    --wx-bg-active: #1B2920;
    --wx-border: #1F2E25;
    --wx-border-input: #23352B;
    --wx-sage: #D2E7D6;
    --wx-sage-soft: #AFC7B5;
    --wx-heading: #E6E1D5;
    --wx-secondary: #A3B3A7;
    --wx-muted: #708176;
    --wx-neon: #00FF88;
    --wx-good: #82D995;
    --wx-warning: #E5C158;
    --wx-info: #64B5F6;
  }

  .tp-wxv2-page,
  .tp-wxv2-page * {
    box-sizing: border-box;
  }

  .tp-wxv2-page {
    min-height: 100vh;
    min-height: 100svh;
    background: var(--wx-bg-main);
    color: var(--wx-secondary);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .tp-wxv2-desktop-sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 80;
    width: 214px;
    padding: 18px 12px;
    border-right: 1px solid var(--wx-border);
    background:
      radial-gradient(circle at 10% 4%, rgba(111, 151, 120, .08), transparent 28%),
      #0B100D;
  }

  .tp-wxv2-sidebar-brand {
    min-height: 54px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 8px 15px;
    border-bottom: 1px solid rgba(31, 46, 37, .7);
  }

  .tp-wxv2-sidebar-brand > span {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border: 1px solid #26392d;
    border-radius: 12px;
    background: #121d16;
    color: var(--wx-sage);
  }

  .tp-wxv2-sidebar-brand strong {
    display: block;
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
    font-size: 15px;
    font-weight: 600;
  }

  .tp-wxv2-sidebar-brand small {
    display: block;
    margin-top: 2px;
    color: #68796d;
    font-size: 8px;
  }

  .tp-wxv2-sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 14px;
    max-height: calc(100vh - 88px);
    overflow-y: auto;
    scrollbar-width: none;
  }

  .tp-wxv2-sidebar-nav::-webkit-scrollbar {
    display: none;
  }

  .tp-wxv2-sidebar-nav button {
    width: 100%;
    min-height: 40px;
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    border: 1px solid transparent;
    border-radius: 12px;
    padding: 5px 9px;
    background: transparent;
    color: #819187;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .tp-wxv2-sidebar-nav button:hover {
    border-color: #1b2a21;
    background: rgba(18, 26, 21, .72);
    color: #b3c3b8;
  }

  .tp-wxv2-sidebar-nav button.active {
    border-color: #26382c;
    background: var(--wx-bg-active);
    color: var(--wx-sage);
  }

  .tp-wxv2-nav-icon {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    background: rgba(255, 255, 255, .018);
  }

  .tp-wxv2-sidebar-nav button.active .tp-wxv2-nav-icon {
    background: rgba(210, 231, 214, .08);
  }

  .tp-wxv2-nav-label {
    overflow: hidden;
    font-size: 10px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tp-wxv2-sidebar-nav i {
    border-radius: 999px;
    padding: 2px 5px;
    background: rgba(0, 255, 136, .1);
    color: var(--wx-neon);
    font-size: 7px;
    font-style: normal;
  }

  .tp-wxv2-content {
    min-height: 100vh;
    margin-left: 214px;
    background:
      radial-gradient(circle at 84% 12%, rgba(85, 121, 93, .04), transparent 25%),
      var(--wx-bg-main);
  }

  .tp-wxv2-mobile-top {
    display: none;
  }

  .tp-wxv2-main {
    width: min(1120px, calc(100% - 42px));
    margin: 0 auto;
    padding: 24px 0 70px;
  }

  .tp-wxv2-hero {
    position: relative;
    min-height: 270px;
    overflow: hidden;
    border: 1px solid var(--wx-border);
    border-radius: 22px;
    background:
      linear-gradient(180deg, rgba(10, 15, 13, .35) 0%, #0A0F0D 100%),
      linear-gradient(90deg, rgba(10,15,13,.78), rgba(10,15,13,.24)),
      url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=82");
    background-position: center;
    background-size: cover;
  }

  .tp-wxv2-hero-overlay {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(180deg, rgba(10, 15, 13, .12) 0%, rgba(10, 15, 13, .18) 42%, #0A0F0D 100%),
      linear-gradient(90deg, rgba(9, 14, 11, .76) 0%, rgba(9, 14, 11, .34) 58%, rgba(9, 14, 11, .12) 100%);
  }

  .tp-wxv2-hero-copy {
    position: absolute;
    left: 34px;
    bottom: 34px;
    z-index: 2;
    max-width: 650px;
  }

  .tp-wxv2-eyebrow,
  .tp-wxv2-kicker {
    display: block;
    color: #91a798;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: .14em;
  }

  .tp-wxv2-hero h1 {
    margin: 8px 0 7px;
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
    font-size: clamp(32px, 4.2vw, 54px);
    line-height: .98;
    font-weight: 500;
    letter-spacing: -.035em;
  }

  .tp-wxv2-hero p {
    max-width: 520px;
    margin: 0;
    color: #99aaa0;
    font-size: 11px;
    line-height: 1.55;
  }

  .tp-wxv2-current {
    position: absolute;
    right: 26px;
    bottom: 30px;
    z-index: 2;
    min-width: 185px;
    display: grid;
    grid-template-columns: 48px 1fr;
    align-items: center;
    gap: 12px;
    border: 1px solid rgba(92, 119, 100, .3);
    border-radius: 16px;
    padding: 12px 14px;
    background: rgba(9, 15, 11, .72);
    backdrop-filter: blur(14px);
  }

  .tp-wxv2-current-icon {
    width: 46px;
    height: 46px;
    display: grid;
    place-items: center;
    border: 1px solid #2a3c30;
    border-radius: 14px;
    background: rgba(210, 231, 214, .055);
    color: var(--wx-sage);
  }

  .tp-wxv2-current small {
    display: block;
    color: #718277;
    font-size: 7px;
    font-weight: 800;
    letter-spacing: .1em;
  }

  .tp-wxv2-current strong {
    display: block;
    margin: 1px 0;
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
    font-size: 26px;
    font-weight: 500;
  }

  .tp-wxv2-current div > span {
    display: block;
    max-width: 100px;
    overflow: hidden;
    color: #9aaba0;
    font-size: 8px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tp-wxv2-field-card {
    display: grid;
    grid-template-columns: minmax(180px, 1.2fr) auto minmax(170px, .7fr) auto;
    align-items: center;
    gap: 18px;
    margin-top: 14px;
    border: 1px solid var(--wx-border);
    border-radius: 20px;
    padding: 18px 20px;
    background: var(--wx-bg-card);
  }

  .tp-wxv2-field-copy strong {
    display: block;
    margin-top: 5px;
    color: var(--wx-heading);
    font-size: 15px;
    font-weight: 750;
  }

  .tp-wxv2-field-copy p {
    margin: 4px 0 0;
    color: var(--wx-muted);
    font-size: 8px;
  }

  .tp-wxv2-field-meta {
    display: flex;
    gap: 8px;
  }

  .tp-wxv2-field-meta > span {
    min-width: 84px;
    border: 1px solid var(--wx-border-input);
    border-radius: 12px;
    padding: 8px 10px;
    background: var(--wx-bg-deep);
  }

  .tp-wxv2-field-meta b,
  .tp-wxv2-field-meta small {
    display: block;
  }

  .tp-wxv2-field-meta b {
    color: #cfd9d1;
    font-size: 9px;
  }

  .tp-wxv2-field-meta small {
    margin-top: 2px;
    color: #5f7064;
    font-size: 7px;
  }

  .tp-wxv2-select-wrap {
    min-width: 0;
  }

  .tp-wxv2-select-wrap > span {
    display: block;
    margin-bottom: 5px;
    color: #6e8074;
    font-size: 7px;
    font-weight: 800;
    letter-spacing: .08em;
    text-transform: uppercase;
  }

  .tp-wxv2-select-wrap select {
    width: 100%;
    min-height: 38px;
    border: 1px solid var(--wx-border-input);
    border-radius: 11px;
    padding: 0 11px;
    outline: 0;
    background: var(--wx-bg-deep);
    color: #c1cec4;
    font: inherit;
    font-size: 9px;
  }

  .tp-wxv2-select-wrap select:focus {
    border-color: #4c6754;
    box-shadow: 0 0 0 3px rgba(210, 231, 214, .05);
  }

  .tp-wxv2-refresh {
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border: 0;
    border-radius: 12px;
    padding: 0 14px;
    background: var(--wx-sage);
    color: var(--wx-bg-deep);
    font: inherit;
    font-size: 8.5px;
    font-weight: 850;
    cursor: pointer;
  }

  .tp-wxv2-refresh:disabled {
    opacity: .55;
    cursor: wait;
  }

  .tp-wxv2-section {
    margin-top: 28px;
  }

  .tp-wxv2-section-heading {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px;
    margin: 0 2px 12px;
  }

  .tp-wxv2-section-heading > div > span {
    color: #617366;
    font-size: 7.5px;
    font-weight: 850;
    letter-spacing: .13em;
  }

  .tp-wxv2-section-heading h2,
  .tp-wxv2-ai-title h2 {
    margin: 4px 0 0;
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
    font-size: 22px;
    line-height: 1.1;
    font-weight: 500;
    letter-spacing: -.02em;
  }

  .tp-wxv2-section-heading > p {
    margin: 0 0 2px;
    color: #627368;
    font-size: 8px;
  }

  .tp-wxv2-condition-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }

  .tp-wxv2-condition {
    min-height: 116px;
    display: grid;
    grid-template-columns: 42px 1fr;
    align-items: center;
    gap: 12px;
    border: 1px solid var(--wx-border);
    border-radius: 18px;
    padding: 17px;
    background: var(--wx-bg-card);
  }

  .tp-wxv2-condition-icon {
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    border: 1px solid var(--wx-border-input);
    border-radius: 13px;
    background: var(--wx-bg-deep);
    color: #8fa296;
  }

  .tp-wxv2-condition small {
    display: block;
    color: #607166;
    font-size: 7px;
    font-weight: 850;
    letter-spacing: .1em;
  }

  .tp-wxv2-condition strong {
    display: block;
    margin: 4px 0 3px;
    color: #d7ddd8;
    font-size: 15px;
  }

  .tp-wxv2-condition p {
    margin: 0;
    color: #7e8f84;
    font-size: 8px;
  }

  .tp-wxv2-condition.good .tp-wxv2-condition-icon {
    border-color: rgba(130, 217, 149, .18);
    color: var(--wx-good);
  }

  .tp-wxv2-condition.attention .tp-wxv2-condition-icon {
    border-color: rgba(229, 193, 88, .18);
    color: var(--wx-warning);
  }

  .tp-wxv2-condition.warning {
    border-color: rgba(229, 193, 88, .18);
  }

  .tp-wxv2-condition.warning .tp-wxv2-condition-icon {
    color: var(--wx-warning);
  }

  .tp-wxv2-source-pills {
    display: flex;
    gap: 5px;
  }

  .tp-wxv2-source-pills i {
    border: 1px solid var(--wx-border);
    border-radius: 999px;
    padding: 5px 8px;
    background: var(--wx-bg-deep);
    color: #77897c;
    font-size: 7px;
    font-style: normal;
    font-weight: 800;
  }

  .tp-wxv2-table-card {
    overflow: hidden;
    border: 1px solid var(--wx-border);
    border-radius: 20px;
    background: var(--wx-bg-card);
  }

  .tp-wxv2-table-scroll {
    overflow-x: auto;
  }

  .tp-wxv2-table {
    width: 100%;
    min-width: 760px;
    border-collapse: collapse;
  }

  .tp-wxv2-table th {
    height: 44px;
    border-bottom: 1px solid rgba(31, 46, 37, .75);
    padding: 0 12px;
    background: var(--wx-bg-deep);
    color: #7c8d82;
    font-size: 8px;
    font-weight: 800;
    text-align: center;
  }

  .tp-wxv2-table th:first-child {
    min-width: 135px;
    text-align: left;
  }

  .tp-wxv2-table td {
    height: 78px;
    border-bottom: 1px solid rgba(31, 46, 37, .48);
    padding: 9px 12px;
    text-align: center;
  }

  .tp-wxv2-table tr:last-child td {
    border-bottom: 0;
  }

  .tp-wxv2-table td:first-child {
    text-align: left;
  }

  .tp-wxv2-provider {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .tp-wxv2-provider > span {
    width: 6px;
    height: 6px;
    flex: 0 0 auto;
    border-radius: 999px;
    background: var(--wx-good);
    box-shadow: 0 0 0 4px rgba(130, 217, 149, .05);
  }

  .tp-wxv2-provider strong {
    color: #c5d0c8;
    font-size: 9px;
  }

  .tp-wxv2-provider small {
    color: #526358;
    font-size: 7px;
  }

  .tp-wxv2-day {
    min-width: 70px;
    display: grid;
    grid-template-columns: 23px auto;
    align-items: center;
    justify-content: center;
    gap: 1px 7px;
  }

  .tp-wxv2-day-icon {
    grid-row: 1 / 3;
    color: #9fb0a4;
  }

  .tp-wxv2-day strong {
    color: var(--wx-heading);
    font-size: 11px;
    text-align: left;
  }

  .tp-wxv2-day small {
    color: #66776c;
    font-size: 7px;
    text-align: left;
  }

  .tp-wxv2-day i {
    grid-column: 1 / 3;
    justify-self: center;
    margin-top: 4px;
    border: 1px solid rgba(100, 181, 246, .12);
    border-radius: 999px;
    padding: 2px 6px;
    background: rgba(100, 181, 246, .055);
    color: var(--wx-info);
    font-size: 7px;
    font-style: normal;
    font-weight: 800;
  }

  .tp-wxv2-no-data {
    color: #435248;
  }

  .tp-wxv2-consensus-strip {
    display: grid;
    grid-template-columns: 34px 1fr;
    gap: 10px;
    align-items: center;
    border-top: 1px solid var(--wx-border);
    padding: 13px 16px;
    background: linear-gradient(90deg, rgba(210,231,214,.035), transparent);
  }

  .tp-wxv2-consensus-strip > span {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: rgba(210, 231, 214, .06);
    color: var(--wx-sage);
  }

  .tp-wxv2-consensus-strip strong {
    display: block;
    color: #cbd5cd;
    font-size: 9px;
  }

  .tp-wxv2-consensus-strip p {
    margin: 2px 0 0;
    color: #718277;
    font-size: 8px;
  }

  .tp-wxv2-state-card {
    min-height: 190px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--wx-border);
    border-radius: 20px;
    padding: 24px;
    background: var(--wx-bg-card);
    color: #84958a;
    text-align: center;
  }

  .tp-wxv2-state-card strong {
    margin-top: 10px;
    color: #c6d0c8;
    font-size: 11px;
  }

  .tp-wxv2-state-card p {
    margin: 5px 0 0;
    color: #68796d;
    font-size: 8.5px;
  }

  .tp-wxv2-state-card button {
    margin-top: 12px;
    border: 0;
    border-radius: 10px;
    padding: 9px 12px;
    background: var(--wx-sage);
    color: var(--wx-bg-deep);
    font: inherit;
    font-size: 8px;
    font-weight: 850;
    cursor: pointer;
  }

  .tp-wxv2-spinner {
    width: 28px;
    height: 28px;
    border: 2px solid #26382d;
    border-top-color: var(--wx-sage);
    border-radius: 999px;
    animation: tp-wx-spin .8s linear infinite;
  }

  @keyframes tp-wx-spin {
    to { transform: rotate(360deg); }
  }

  .tp-wxv2-ai-summary {
    display: grid;
    grid-template-columns: minmax(180px, .72fr) minmax(260px, 1.5fr) auto;
    align-items: center;
    gap: 22px;
    margin-top: 30px;
    border: 1px solid #27392d;
    border-radius: 20px;
    padding: 22px 24px;
    background:
      radial-gradient(circle at 4% 50%, rgba(210, 231, 214, .055), transparent 28%),
      var(--wx-bg-card);
  }

  .tp-wxv2-ai-title {
    display: flex;
    align-items: center;
    gap: 11px;
  }

  .tp-wxv2-ai-title > span {
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    border: 1px solid #2d4334;
    border-radius: 13px;
    background: #101a13;
    color: var(--wx-sage);
  }

  .tp-wxv2-ai-title small {
    color: #6d7f73;
    font-size: 7px;
    font-weight: 850;
    letter-spacing: .11em;
  }

  .tp-wxv2-ai-title h2 {
    font-size: 18px;
  }

  .tp-wxv2-ai-summary > p {
    margin: 0;
    color: #91a196;
    font-size: 9px;
    line-height: 1.65;
  }

  .tp-wxv2-summary-metrics {
    display: flex;
    gap: 7px;
  }

  .tp-wxv2-summary-metrics > span {
    min-width: 72px;
    border: 1px solid var(--wx-border);
    border-radius: 11px;
    padding: 8px 9px;
    background: var(--wx-bg-deep);
  }

  .tp-wxv2-summary-metrics small,
  .tp-wxv2-summary-metrics strong {
    display: block;
  }

  .tp-wxv2-summary-metrics small {
    color: #617267;
    font-size: 7px;
  }

  .tp-wxv2-summary-metrics strong {
    margin-top: 2px;
    color: #cbd6ce;
    font-size: 9px;
  }

  .tp-wxv2-drawer-layer {
    position: fixed;
    inset: 0;
    z-index: 400;
  }

  .tp-wxv2-drawer-backdrop {
    position: absolute;
    inset: 0;
    border: 0;
    background: rgba(0,0,0,.58);
    backdrop-filter: blur(2px);
  }

  .tp-wxv2-drawer {
    position: absolute;
    inset: 0 auto 0 0;
    width: min(82vw, 310px);
    padding: 16px 12px;
    border-right: 1px solid var(--wx-border);
    background: #0c120e;
    box-shadow: 20px 0 60px rgba(0,0,0,.35);
  }

  .tp-wxv2-drawer-head {
    min-height: 50px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--wx-border);
    padding: 0 4px 13px;
  }

  .tp-wxv2-drawer-head > div {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--wx-sage);
  }

  .tp-wxv2-drawer-head strong {
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
    font-size: 15px;
  }

  .tp-wxv2-drawer-head > button {
    width: 34px;
    height: 34px;
    border: 1px solid var(--wx-border);
    border-radius: 10px;
    background: var(--wx-bg-card);
    color: #96a69b;
    font-size: 20px;
  }

  .tp-wxv2-drawer nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 13px;
  }

  .tp-wxv2-drawer nav button {
    min-height: 42px;
    display: grid;
    grid-template-columns: 32px 1fr 18px;
    align-items: center;
    gap: 7px;
    border: 1px solid transparent;
    border-radius: 12px;
    padding: 5px 9px;
    background: transparent;
    color: #829389;
    font: inherit;
    text-align: left;
  }

  .tp-wxv2-drawer nav button.active {
    border-color: #283a2e;
    background: var(--wx-bg-active);
    color: var(--wx-sage);
  }

  .tp-wxv2-drawer nav button > span {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
  }

  .tp-wxv2-drawer nav strong {
    font-size: 10px;
  }

  .tp-wxv2-bottom-nav {
    display: none;
  }

  .tp-wxv2-empty-page {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 20px;
  }

  .tp-wxv2-empty-card {
    width: min(100%, 420px);
    border: 1px solid var(--wx-border);
    border-radius: 20px;
    padding: 28px;
    background: var(--wx-bg-card);
    color: #809187;
    text-align: center;
  }

  .tp-wxv2-empty-card > svg {
    color: var(--wx-sage);
  }

  .tp-wxv2-empty-card h1 {
    margin: 12px 0 6px;
    color: var(--wx-heading);
    font-family: Georgia, Cambria, "Times New Roman", serif;
  }

  .tp-wxv2-empty-card p {
    font-size: 10px;
  }

  .tp-wxv2-empty-card button {
    margin-top: 10px;
    border: 0;
    border-radius: 11px;
    padding: 10px 14px;
    background: var(--wx-sage);
    color: var(--wx-bg-deep);
    font-weight: 800;
  }

  @media (max-width: 980px) and (min-width: 761px) {
    .tp-wxv2-desktop-sidebar {
      width: 70px;
      padding-inline: 9px;
    }

    .tp-wxv2-sidebar-brand {
      justify-content: center;
      padding-inline: 0;
    }

    .tp-wxv2-sidebar-brand > div,
    .tp-wxv2-nav-label,
    .tp-wxv2-sidebar-nav i {
      display: none;
    }

    .tp-wxv2-sidebar-nav button {
      grid-template-columns: 1fr;
      justify-items: center;
      padding-inline: 5px;
    }

    .tp-wxv2-content {
      margin-left: 70px;
    }

    .tp-wxv2-main {
      width: min(100% - 28px, 900px);
    }

    .tp-wxv2-field-card {
      grid-template-columns: 1fr auto;
    }

    .tp-wxv2-select-wrap {
      grid-column: 1;
    }

    .tp-wxv2-refresh {
      grid-column: 2;
    }

    .tp-wxv2-ai-summary {
      grid-template-columns: 1fr 1.5fr;
    }

    .tp-wxv2-summary-metrics {
      grid-column: 1 / 3;
    }
  }

  @media (max-width: 760px) {
    .tp-wxv2-desktop-sidebar {
      display: none;
    }

    .tp-wxv2-content {
      margin-left: 0;
    }

    .tp-wxv2-mobile-top {
      position: sticky;
      top: 0;
      z-index: 60;
      height: 54px;
      display: grid;
      grid-template-columns: 38px 1fr 38px;
      align-items: center;
      gap: 8px;
      padding: 0 12px;
      border-bottom: 1px solid rgba(31, 46, 37, .8);
      background: rgba(10, 15, 13, .94);
      backdrop-filter: blur(14px);
    }

    .tp-wxv2-icon-button {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border: 1px solid var(--wx-border);
      border-radius: 11px;
      background: var(--wx-bg-card);
      color: #91a297;
    }

    .tp-wxv2-mobile-brand {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      color: var(--wx-sage);
    }

    .tp-wxv2-mobile-brand strong {
      color: #cfd8d1;
      font-size: 10px;
      letter-spacing: .1em;
    }

    .tp-wxv2-main {
      width: min(100% - 20px, 620px);
      padding: 10px 0 92px;
    }

    .tp-wxv2-hero {
      min-height: 230px;
      border-radius: 18px;
    }

    .tp-wxv2-hero-copy {
      left: 18px;
      right: 18px;
      bottom: 20px;
      max-width: none;
    }

    .tp-wxv2-hero h1 {
      max-width: 76%;
      font-size: 34px;
    }

    .tp-wxv2-hero p {
      max-width: 78%;
      font-size: 9px;
    }

    .tp-wxv2-current {
      right: 13px;
      top: 13px;
      bottom: auto;
      min-width: 132px;
      grid-template-columns: 36px 1fr;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 13px;
    }

    .tp-wxv2-current-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
    }

    .tp-wxv2-current strong {
      font-size: 18px;
    }

    .tp-wxv2-field-card {
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      border-radius: 17px;
      padding: 14px;
    }

    .tp-wxv2-field-copy {
      grid-column: 1 / 3;
    }

    .tp-wxv2-field-meta {
      grid-column: 1 / 3;
    }

    .tp-wxv2-field-meta > span {
      flex: 1;
      min-width: 0;
    }

    .tp-wxv2-select-wrap {
      grid-column: 1 / 3;
    }

    .tp-wxv2-refresh {
      grid-column: 1 / 3;
    }

    .tp-wxv2-section {
      margin-top: 22px;
    }

    .tp-wxv2-section-heading {
      align-items: flex-start;
      flex-direction: column;
      gap: 5px;
    }

    .tp-wxv2-section-heading h2,
    .tp-wxv2-ai-title h2 {
      font-size: 19px;
    }

    .tp-wxv2-section-heading > p {
      display: none;
    }

    .tp-wxv2-condition-grid {
      grid-template-columns: 1fr;
      gap: 7px;
    }

    .tp-wxv2-condition {
      min-height: 82px;
      grid-template-columns: 40px 1fr;
      padding: 12px 14px;
    }

    .tp-wxv2-condition-icon {
      width: 38px;
      height: 38px;
    }

    .tp-wxv2-condition strong {
      font-size: 13px;
    }

    .tp-wxv2-table-heading {
      flex-direction: row;
      align-items: flex-end;
    }

    .tp-wxv2-source-pills {
      display: none;
    }

    .tp-wxv2-table-card {
      border-radius: 17px;
    }

    .tp-wxv2-ai-summary {
      grid-template-columns: 1fr;
      gap: 13px;
      margin-top: 22px;
      border-radius: 17px;
      padding: 17px;
    }

    .tp-wxv2-summary-metrics {
      width: 100%;
    }

    .tp-wxv2-summary-metrics > span {
      flex: 1;
      min-width: 0;
    }

    .tp-wxv2-bottom-nav {
      position: fixed;
      inset: auto 0 0 0;
      z-index: 100;
      min-height: 68px;
      display: grid;
      grid-template-columns: 1fr 1fr 1.2fr 1fr 1fr;
      align-items: end;
      border-top: 1px solid rgba(31, 46, 37, .9);
      padding:
        7px 5px
        calc(7px + env(safe-area-inset-bottom));
      background: rgba(10, 15, 13, .97);
      backdrop-filter: blur(16px);
    }

    .tp-wxv2-bottom-nav > button {
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      border: 0;
      background: transparent;
      color: #65766b;
      font: inherit;
      font-size: 7px;
      cursor: pointer;
    }

    .tp-wxv2-bottom-nav > button > span {
      white-space: nowrap;
    }

    .tp-wxv2-ai-nav {
      transform: translateY(-8px);
    }

    .tp-wxv2-ai-nav > span {
      width: 46px;
      height: 46px;
      display: grid;
      place-items: center;
      border: 1px solid #465e4c;
      border-radius: 999px;
      background: var(--wx-sage);
      color: var(--wx-bg-deep);
      box-shadow: 0 8px 24px rgba(0,0,0,.28);
    }

    .tp-wxv2-ai-nav b {
      color: #9cac9f;
      font-size: 7px;
      font-weight: 700;
    }
  }

  @media (max-width: 390px) {
    .tp-wxv2-main {
      width: calc(100% - 14px);
    }

    .tp-wxv2-hero {
      min-height: 212px;
    }

    .tp-wxv2-hero h1 {
      font-size: 30px;
    }

    .tp-wxv2-current {
      min-width: 118px;
    }

    .tp-wxv2-table {
      min-width: 700px;
    }

    .tp-wxv2-summary-metrics {
      gap: 5px;
    }

    .tp-wxv2-summary-metrics > span {
      padding-inline: 7px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tp-wxv2-spinner {
      animation: none;
    }
  }
`;


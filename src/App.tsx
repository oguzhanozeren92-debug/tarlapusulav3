import { supabase } from './supabaseClient';
import { analyzeFieldSatellite } from './lib/satelliteService';
import SoilAnalysisPage from './pages/SoilAnalysis/SoilAnalysisPage';
import PestStoreScreen from './components/PestStoreScreen';
import AgriculturalSupportScreen from './components/AgriculturalSupportScreen';
import AgriNewsScreen from './components/AgriNewsScreen';
import PlantNutritionScreen from './components/PlantNutritionScreen';
import ProducerMarketScreen from './components/ProducerMarketScreen';
import PestGuideScreen from './components/PestGuideScreen';
import AdminPageBuilder from './pages/Admin/AdminPageBuilder';
import AuthScreens from './pages/Auth/AuthScreens';
import OnboardingScreen from './pages/Onboarding/OnboardingScreen';
import ReadyScreen from './pages/Onboarding/ReadyScreen';
import HomeScreen from './pages/Home/HomeScreen';
import CalendarScreen from './pages/Calendar/CalendarScreen';
import AiAnalysisScreen from './pages/AiAnalysis/AiAnalysisScreen';
import AddFieldScreen from './pages/AddFieldScreen';
import WeatherHubScreen from './pages/Weather/WeatherHubScreen';
import PlaceholderScreen from './pages/Placeholder/PlaceholderScreen';
import FieldControlScreen from './pages/FieldControlScreen';
import FieldDetailScreen from './pages/FieldDetailScreen';
import { lookupParcel } from './lib/parcelService';
import { useEffect, useState, type FormEvent } from 'react';
import { TURKEY_CROPS } from './data/crops';
import { onboardingQuestions } from './data/onboarding';
import { DEMO_FIELD } from './data/demoField';
import { FALLBACK_DESKTOP_MENU_ITEMS, BASE_PLACEHOLDER_META, weatherDayLabel, weatherIcon } from './data/navigation';
import { sortTurkishLocationOptions, getDistrictDisplayName, getDistrictLookupName } from './utils/locationUtils';
import { getCropEmoji, getWeatherIcon, formatWeatherDay, getWeatherRecommendation } from './utils/displayUtils';
import { SatelliteIcon, WeatherIcon, CameraCheckIcon, ClipboardIcon } from './components/AppIcons';
import { blobToBase64, urlBase64ToUint8Array } from './utils/fileUtils';
import { cmsBlockStyle, cmsPageFor as findCmsPage, cmsBlockFor as findCmsBlock, cmsMenuFor as findCmsMenu, cmsText, cmsSub } from './utils/cmsUtils';
import { fetchUserFields, createUserField } from './services/fieldService';
import { fetchProvinceOptions, fetchDistrictOptions, fetchVillageOptions } from './services/locationService';
import { normalizeAiAccessStatus } from './utils/aiAccessUtils';
import {
  addPoints,
  getNextFieldGate,
  startGamificationSession,
} from './gamification/useGamificationStore';
import {
  geocodeFieldLocation,
  fetchOpenMeteoForecast,
  resolveHomeWeatherLocation,
} from './services/weatherService';
import type {
  Screen,
  FieldStatus,
  CropCycle,
  LocationOption,
  Field,
  FieldSection,
  FieldSeason,
  PerennialYield,
  AiFieldAnalysis,
  AiAccessStatus,
  CalendarReminder,
  FieldActivity,
  WeatherForecastDay,
  WeatherProviderResult,
  FieldWeatherState,
  FieldSatelliteState,
  CmsPageRow,
  CmsBlockRow,
  CmsMenuRow,
} from './types';














































export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cmsPages, setCmsPages] = useState<CmsPageRow[]>([]);
  const [cmsBlocks, setCmsBlocks] = useState<CmsBlockRow[]>([]);
  const [cmsMenus, setCmsMenus] = useState<CmsMenuRow[]>([]);
  const [cmsTheme, setCmsTheme] = useState<Record<string, any>>({});
  const [favoriteFieldId, setFavoriteFieldId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('tp_favorite_field_id') ?? '';
    } catch {
      return '';
    }
  });
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [otherProduct, setOtherProduct] = useState('');
  const [openField, setOpenField] = useState<number | string | null>('demo-field');
  const [demoVisible, setDemoVisible] = useState(true);
  const [fieldQuickViews, setFieldQuickViews] = useState<
    Record<string, 'satellite' | 'weather' | 'check'>
  >({});

  // Merkezi puan motorunu bir kez başlat.
  // Oturum varsa günlük giriş ödülünü de server-side limit kontrolüyle dener.
  useEffect(() => {
    return startGamificationSession();
  }, []);

  useEffect(() => {
    let active = true;

    const checkAdminRole = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          setIsAdmin(false);
          return;
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.error('Admin rolü kontrol edilemedi:', error);
          setIsAdmin(false);
          return;
        }

        setIsAdmin(data?.role === 'admin');
      } catch (error) {
        console.error('Admin rolü kontrol edilemedi:', error);
        if (active) setIsAdmin(false);
      }
    };

    if (!supabase) {
      console.error('Supabase client oluşturulamadı.');
      setIsAdmin(false);
      return;
    }
    
    checkAdminRole();
    
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkAdminRole();
    });
    
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      console.error('Supabase client oluşturulamadı.');
      return;
    }

    const loadCmsConfig = async () => {
      try {
        const [pageRes, blockRes, menuRes, themeRes] = await Promise.all([
          supabase.from('app_pages').select('*').order('menu_order'),
          supabase.from('app_blocks').select('*').order('position'),
          supabase.from('app_menu_items').select('*').order('position'),
          supabase.from('app_theme_settings').select('setting_value').eq('setting_key', 'global').maybeSingle(),
        ]);

        if (!active) return;
        if (pageRes.error) console.error('CMS pages okunamadı:', pageRes.error);
        else setCmsPages((pageRes.data ?? []) as CmsPageRow[]);

        if (blockRes.error) console.error('CMS blocks okunamadı:', blockRes.error);
        else setCmsBlocks((blockRes.data ?? []) as CmsBlockRow[]);

        if (menuRes.error) console.error('CMS menu okunamadı:', menuRes.error);
        else setCmsMenus((menuRes.data ?? []) as CmsMenuRow[]);

        if (themeRes.error) console.error('CMS theme okunamadı:', themeRes.error);
        else setCmsTheme((themeRes.data?.setting_value ?? {}) as Record<string, any>);
      } catch (error) {
        console.error('CMS ayarları yüklenemedi:', error);
      }
    };

    const handleCmsUpdated = () => { void loadCmsConfig(); };
    window.addEventListener('tp-cms-updated', handleCmsUpdated);

    const channel = supabase
      .channel('tp-cms-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_pages' }, handleCmsUpdated)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_blocks' }, handleCmsUpdated)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_menu_items' }, handleCmsUpdated)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_theme_settings' }, handleCmsUpdated)
      .subscribe();

    void loadCmsConfig();

    return () => {
      active = false;
      window.removeEventListener('tp-cms-updated', handleCmsUpdated);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new Event('tp-cms-updated'));
  }, [screen]);

  useEffect(() => {
    const pageKey = screen;
    const refreshActivePageCms = async () => {
      try {
        const [pageRes, blockRes] = await Promise.all([
          supabase.from('app_pages').select('*').eq('page_key', pageKey).maybeSingle(),
          supabase.from('app_blocks').select('*').eq('page_key', pageKey).order('position'),
        ]);

        if (pageRes.error) {
          console.error('Aktif sayfa CMS kaydı okunamadı:', pageRes.error);
        } else if (pageRes.data) {
          setCmsPages((prev) => [
            ...prev.filter((item) => item.page_key !== pageKey),
            pageRes.data as CmsPageRow,
          ]);
        }

        if (blockRes.error) {
          console.error('Aktif sayfa CMS blokları okunamadı:', blockRes.error);
        } else {
          const nextBlocks = (blockRes.data ?? []) as CmsBlockRow[];
          setCmsBlocks((prev) => [
            ...prev.filter((item) => item.page_key !== pageKey),
            ...nextBlocks,
          ]);
          console.log(
            '[TarlaPusula CMS]',
            pageKey,
            nextBlocks.map((item) => ({
              block_key: item.block_key,
              title: item.title,
              is_visible: item.is_visible,
            })),
          );
        }
      } catch (error) {
        console.error('Aktif sayfa CMS yenileme hatası:', error);
      }
    };

    void refreshActivePageCms();
  }, [screen]);

  const cmsRuntimeCss = `
    :root{
      --tp-cms-radius:${Number(cmsTheme.borderRadius ?? 18)}px;
      --tp-cms-gap:${Number(cmsTheme.cardGap ?? 16)}px;
      --tp-cms-max:${Number(cmsTheme.contentMaxWidth ?? 1440)}px;
      --tp-cms-sidebar:${Number(cmsTheme.sidebarWidth ?? 260)}px;
      --tp-cms-bottom:${Number(cmsTheme.mobileBottomNavHeight ?? 72)}px;
      --tp-cms-font-scale:${Number(cmsTheme.fontScale ?? 1)};
    }
    .content,.tp-content,.tp-placeholder-main,.tp-admin-main{max-width:var(--tp-cms-max);}
    .tp-desktop-sidebar{width:var(--tp-cms-sidebar)!important;}
    .bottomNav{min-height:var(--tp-cms-bottom)!important;}
    .tp-home-panel,.tp-placeholder-cards article,.fieldCard,.card,.weatherCard{border-radius:var(--tp-cms-radius)!important;}
    .tp-home-dashboard,.tp-placeholder-cards{gap:var(--tp-cms-gap)!important;}
    .app,.tp-desktop-shell{font-size:calc(1em * var(--tp-cms-font-scale));}
  `;

  

  // CMS yardımcılarını mevcut state dizilerine bağla.
  // Ekran bileşenleri cmsPageFor('home') / cmsBlockFor('home','hero')
  // şeklinde çağırıyor; raw util fonksiyonları ise önce dizi bekliyor.
  const cmsPageFor = (pageKey: string) => findCmsPage(cmsPages, pageKey);
  const cmsBlockFor = (pageKey: string, blockKey: string) =>
    findCmsBlock(cmsBlocks, pageKey, blockKey);
  const cmsMenuFor = (menuKey: string) => findCmsMenu(cmsMenus, menuKey);

  const getFieldQuickView = (fieldId: string | number) =>
    fieldQuickViews[String(fieldId)] ?? 'satellite';

  const setFieldQuickView = (
    fieldId: string | number,
    view: 'satellite' | 'weather' | 'check',
  ) => {
    setFieldQuickViews((current) => ({
      ...current,
      [String(fieldId)]: view,
    }));
  };

  


  const handleFieldCropSelection = (cropName: string) => {
    const crop = TURKEY_CROPS.find((item) => item.name === cropName);

    setFieldCrop(cropName);

    if (!crop) return;

    setFieldCropCycle(crop.cycle);

    if (crop.cycle === 'annual') {
      setFieldPlantingYear('');
      setFieldBearing(true);
    }
  };

  

  

  

  



  

  

  const loadHomeWeather = async (field?: Field | null) => {
    const key = '__home__';

    setFieldWeather((current) => ({
      ...current,
      [key]: {
        status: 'loading',
        forecast: current[key]?.forecast ?? [],
        providers: current[key]?.providers ?? [],
        locationLabel: current[key]?.locationLabel,
      },
    }));

    try {
      const location = await resolveHomeWeatherLocation(field);
      const forecast = await fetchOpenMeteoForecast(
        location.latitude,
        location.longitude,
      );

      setFieldWeather((current) => ({
        ...current,
        [key]: {
          status: 'ready',
          forecast,
          providers: [{ name: 'Open-Meteo', forecast }],
          locationLabel: location.label,
        },
      }));
    } catch (error) {
      console.error('Ana sayfa hava durumu yüklenemedi:', error);
      setFieldWeather((current) => ({
        ...current,
        [key]: {
          status: 'error',
          forecast: current[key]?.forecast ?? [],
          providers: current[key]?.providers ?? [],
          locationLabel: current[key]?.locationLabel ?? 'Elazığ',
          message:
            error instanceof Error ? error.message : 'Hava tahmini alınamadı.',
        },
      }));
    }
  };

  const loadFieldWeather = async (field: Field) => {
    const key = String(field.id);

    if (fieldWeather[key]?.status === 'loading') return;

    setFieldWeather((current) => ({
      ...current,
      [key]: {
        status: 'loading',
        forecast: current[key]?.forecast ?? [],
        providers: current[key]?.providers ?? [],
        locationLabel: current[key]?.locationLabel,
      },
    }));

    try {
      if (!supabase) {
        throw new Error('Hava servisine bağlanılamadı.');
      }

      const location = await geocodeFieldLocation(field);

      if (!location) {
        throw new Error(
          'Bu tarla için hava tahmini göstermek üzere il veya ilçe bilgisi gerekli.',
        );
      }

      const { data, error } = await supabase.functions.invoke('weather-compare', {
        body: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
      });

      if (error) throw error;

      const forecast = Array.isArray(data?.forecast)
        ? (data.forecast as WeatherForecastDay[]).slice(0, 5)
        : [];

      const rawProviders = Array.isArray(data?.providers)
        ? data.providers
        : Array.isArray(data?.sources)
          ? data.sources
          : Array.isArray(data?.results)
            ? data.results
            : [];

      const providers: WeatherProviderResult[] = rawProviders
        .map((provider: any, index: number) => {
          const providerForecast = Array.isArray(provider?.forecast)
            ? provider.forecast.slice(0, 5)
            : Array.isArray(provider?.days)
              ? provider.days.slice(0, 5)
              : [];

          return {
            name:
              String(
                provider?.name ??
                  provider?.provider ??
                  provider?.source ??
                  `Kaynak ${index + 1}`,
              ).trim() || `Kaynak ${index + 1}`,
            forecast: providerForecast,
          };
        })
        .filter((provider: WeatherProviderResult) => provider.forecast.length > 0)
        .slice(0, 3);

      if (!forecast.length && providers.length === 0) {
        setFieldWeather((current) => ({
          ...current,
          [key]: {
            status: 'error',
            forecast: [],
            providers: [],
            locationLabel: location.label,
            message: data?.message ?? 'Hava tahmini güncelleniyor.',
          },
        }));
        return;
      }

      setFieldWeather((current) => ({
        ...current,
        [key]: {
          status: 'ready',
          forecast: forecast.length ? forecast : providers[0]?.forecast ?? [],
          providers,
          locationLabel: location.label,
        },
      }));
    } catch (error) {
      console.error('Tarla hava durumu yüklenemedi:', error);

      setFieldWeather((current) => ({
        ...current,
        [key]: {
          status: 'error',
          forecast: current[key]?.forecast ?? [],
          providers: current[key]?.providers ?? [],
          locationLabel: current[key]?.locationLabel,
          message:
            error instanceof Error
              ? error.message
              : 'Hava tahmini güncelleniyor.',
        },
      }));
    }
  };


  const loadFieldSatellite = async (field: Field, force = false) => {
    const key = String(field.id);
    const currentState = satelliteByField[key];

    if (currentState?.status === 'loading') return;
    if (!force && currentState?.status === 'ready') return;

    if (!field.parcelGeometry) {
      setSatelliteByField((current) => ({
        ...current,
        [key]: {
          status: 'error',
          message: 'Uydu analizi için önce gerçek ada/parsel sınırı bulunmalı.',
        },
      }));
      return;
    }

    setSatelliteByField((current) => ({
      ...current,
      [key]: {
        status: 'loading',
        data: current[key]?.data,
      },
    }));

    try {
      const data = await analyzeFieldSatellite(field.parcelGeometry);

      setSatelliteByField((current) => ({
        ...current,
        [key]: {
          status: 'ready',
          data,
        },
      }));
    } catch (error) {
      setSatelliteByField((current) => ({
        ...current,
        [key]: {
          status: 'error',
          data: current[key]?.data,
          message:
            error instanceof Error
              ? error.message
              : 'Uydu analizi yüklenemedi.',
        },
      }));
    }
  };


  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [verificationEmail, setVerificationEmail] = useState('');



  const [realFields, setRealFields] = useState<Field[]>([]);
  const [selectedField, setSelectedField] = useState<Field | null>(null);
  const [fieldsLoading, setFieldsLoading] = useState(false);
  const [fieldWeather, setFieldWeather] = useState<Record<string, FieldWeatherState>>({});
  const [weatherHubFieldId, setWeatherHubFieldId] = useState('');
  const [satelliteByField, setSatelliteByField] = useState<Record<string, FieldSatelliteState>>({});
  const [fieldControlFieldId, setFieldControlFieldId] = useState('');
  const [soilFieldId, setSoilFieldId] = useState('');
  const [fieldFormLoading, setFieldFormLoading] = useState(false);
  const [fieldFormMessage, setFieldFormMessage] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [fieldCity, setFieldCity] = useState('');
  const [fieldDistrict, setFieldDistrict] = useState('');
  const [fieldVillage, setFieldVillage] = useState('');

  const [provinceOptions, setProvinceOptions] = useState<LocationOption[]>([]);
  const [districtOptions, setDistrictOptions] = useState<LocationOption[]>([]);
  const [villageOptions, setVillageOptions] = useState<LocationOption[]>([]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<number | null>(null);
  const [locationOptionsLoading, setLocationOptionsLoading] = useState(false);
  const [locationOptionsMessage, setLocationOptionsMessage] = useState('');
  const [fieldAda, setFieldAda] = useState('');
  const [fieldParcel, setFieldParcel] = useState('');
  const [fieldLatitude, setFieldLatitude] = useState<number | null>(null);
  const [fieldLongitude, setFieldLongitude] = useState<number | null>(null);
  const [parcelLocationLoading, setParcelLocationLoading] = useState(false);
  const [parcelLocationMessage, setParcelLocationMessage] = useState('');
  const [showSatellitePreview, setShowSatellitePreview] = useState(false);
  const [parcelLookupLoading, setParcelLookupLoading] = useState(false);
  const [parcelLookupMessage, setParcelLookupMessage] = useState('');
  const [parcelGeometry, setParcelGeometry] = useState<any | null>(null);
  const [parcelLookupSource, setParcelLookupSource] = useState('');
  const [fieldArea, setFieldArea] = useState('');
  const [fieldCrop, setFieldCrop] = useState('');
  const [fieldSeason, setFieldSeason] = useState(String(new Date().getFullYear()));
  const [fieldCropCycle, setFieldCropCycle] = useState<CropCycle>('annual');
  const [fieldPlantingYear, setFieldPlantingYear] = useState('');
  const [fieldBearing, setFieldBearing] = useState(true);

  const [fieldSections, setFieldSections] = useState<FieldSection[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionFormOpen, setSectionFormOpen] = useState(false);
  const [sectionFormLoading, setSectionFormLoading] = useState(false);
  const [sectionFormMessage, setSectionFormMessage] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [sectionCrop, setSectionCrop] = useState('');
  const [sectionArea, setSectionArea] = useState('');

  const [annualSeasons, setAnnualSeasons] = useState<FieldSeason[]>([]);
  const [perennialYields, setPerennialYields] = useState<PerennialYield[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyMessage, setHistoryMessage] = useState('');

  const [annualFormOpen, setAnnualFormOpen] = useState(false);
  const [annualFormLoading, setAnnualFormLoading] = useState(false);
  const [annualYear, setAnnualYear] = useState(String(new Date().getFullYear()));
  const [annualCrop, setAnnualCrop] = useState('');
  const [annualPlantingDate, setAnnualPlantingDate] = useState('');
  const [annualHarvestDate, setAnnualHarvestDate] = useState('');
  const [annualNotes, setAnnualNotes] = useState('');

  const [yieldFormOpen, setYieldFormOpen] = useState(false);
  const [yieldFormLoading, setYieldFormLoading] = useState(false);
  const [yieldYear, setYieldYear] = useState(String(new Date().getFullYear()));
  const [yieldKg, setYieldKg] = useState('');
  const [yieldHarvestDate, setYieldHarvestDate] = useState('');
  const [yieldNotes, setYieldNotes] = useState('');

  const [productionProfileOpen, setProductionProfileOpen] = useState(false);
  const [productionProfileLoading, setProductionProfileLoading] = useState(false);
  const [productionProfileMessage, setProductionProfileMessage] = useState('');
  const [detailCropCycle, setDetailCropCycle] = useState<CropCycle>('annual');
  const [detailPlantingYear, setDetailPlantingYear] = useState('');
  const [detailBearing, setDetailBearing] = useState(true);

  const [activities, setActivities] = useState<FieldActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activityFormOpen, setActivityFormOpen] = useState(false);
  const [activityFormLoading, setActivityFormLoading] = useState(false);
  const [activityMessage, setActivityMessage] = useState('');
  const [activityType, setActivityType] = useState('Saha Kontrolü');
  const [activityDate, setActivityDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [activityProductName, setActivityProductName] = useState('');
  const [activityQuantity, setActivityQuantity] = useState('');
  const [activityUnit, setActivityUnit] = useState('');
  const [activityDoseMode, setActivityDoseMode] = useState<'per_decare' | 'total'>('per_decare');
  const [activityWaterM3, setActivityWaterM3] = useState('');
  const [activityDurationHours, setActivityDurationHours] = useState('');
  const [activityCost, setActivityCost] = useState('');
  const [activityNotes, setActivityNotes] = useState('');
  const [activityPhoto, setActivityPhoto] = useState<File | null>(null);
  const [activityPhotoPreview, setActivityPhotoPreview] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<AiFieldAnalysis | null>(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysisError, setAiAnalysisError] = useState('');
  const [aiAccessStatus, setAiAccessStatus] = useState<AiAccessStatus | null>(null);
  const [aiAccessLoading, setAiAccessLoading] = useState(false);

  const [calendarReminders, setCalendarReminders] = useState<CalendarReminder[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [reminderFormOpen, setReminderFormOpen] = useState(false);
  const [reminderFormLoading, setReminderFormLoading] = useState(false);
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderFieldId, setReminderFieldId] = useState('');
  const [reminderType, setReminderType] = useState('Saha Kontrolü');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState(new Date().toISOString().slice(0,10));
  const [reminderTime, setReminderTime] = useState('');
  const [reminderNotes, setReminderNotes] = useState('');

  const [pushSupported, setPushSupported] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushMessage, setPushMessage] = useState('');
  const [fieldFabOpen, setFieldFabOpen] = useState(false);

  const statusInfo = {
    good: {
      label: 'İyi',
      color: '#2f7d32',
      bg: '#edf7ed',
    },
    check: {
      label: 'Kontrol Et',
      color: '#d58b00',
      bg: '#fff7df',
    },
    urgent: {
      label: 'İlgilen',
      color: '#d8453a',
      bg: '#fff0ee',
    },
  };

  const currentQuestion = onboardingQuestions[onboardingStep];

  const selectAnswer = (value: string) => {
    const current = answers[onboardingStep] || [];

    if (currentQuestion.multi) {
      const exists = current.includes(value);

      setAnswers({
        ...answers,
        [onboardingStep]: exists
          ? current.filter((item) => item !== value)
          : [...current, value],
      });

      if (value === 'Diğer ürün' && exists) {
        setOtherProduct('');
      }
    } else {
      setAnswers({
        ...answers,
        [onboardingStep]: [value],
      });
    }
  };

  const startOnboarding = () => {
    setOnboardingStep(0);
    setAnswers({});
    setOtherProduct('');
    setAuthMessage('');
    setScreen('onboarding');
  };

  // Kayıtlı Supabase oturumunu uygulama açılışında geri yükle.
  // "Oturumumu açık tut" açıksa kullanıcı tekrar giriş yapmak zorunda kalmaz.
  useEffect(() => {
    let active = true;

    if (!supabase) {
      return;
    }

    const restoreRememberedSession = async () => {
      try {
        let rememberSession = true;

        try {
          rememberSession =
            window.localStorage.getItem('tp_remember_session') !== 'false';
        } catch {
          rememberSession = true;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (sessionError) {
          console.error('Kayıtlı oturum okunamadı:', sessionError);
          return;
        }

        if (!session?.user) {
          return;
        }

        // Kullanıcı bu seçeneği kapattıysa kalıcı Supabase oturumunu kullanma.
        if (!rememberSession) {
          await supabase.auth.signOut();
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!active) return;

        if (profileError) {
          console.error(
            'Kayıtlı oturum profil bilgisi okunamadı:',
            profileError,
          );
          return;
        }

        if (profile?.onboarding_completed) {
          setScreen('home');
        } else {
          startOnboarding();
        }
      } catch (error) {
        console.error('Kayıtlı oturum geri yüklenemedi:', error);
      }
    };

    void restoreRememberedSession();

    return () => {
      active = false;
    };
  }, []);

  const saveOnboarding = async () => {
    if (!supabase) {
      setAuthMessage('Supabase bağlantısı hazır değil.');
      return false;
    }

    setAuthLoading(true);
    setAuthMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        setScreen('ready');
        return true;
      }

      const { error: onboardingError } = await supabase
        .from('onboarding_answers')
        .upsert(
          {
            user_id: user.id,
            usage_type: answers[0]?.[0] ?? null,
            production_types: answers[1] ?? [],
            products: answers[2] ?? [],
            other_product: otherProduct.trim() || null,
            production_area: answers[3]?.[0] ?? null,
            interests: answers[4] ?? [],
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        );

      if (onboardingError) {
        throw onboardingError;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (profileError) {
        throw profileError;
      }

      setScreen('ready');
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Onboarding kaydedilemedi.';
      console.error('Onboarding kayıt hatası:', error);
      setAuthMessage(message);
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const nextOnboardingStep = async () => {
    if (onboardingStep === onboardingQuestions.length - 1) {
      await saveOnboarding();
      return;
    }

    setOnboardingStep(onboardingStep + 1);
  };

  const skipOnboardingStep = async () => {
    await nextOnboardingStep();
  };

  const handleEmailRegister = async (e: FormEvent) => {
    e.preventDefault();

    if (!supabase) {
      setAuthMessage('Supabase bağlantısı hazır değil.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();

    if (!cleanEmail || !cleanUsername || !password) {
      setAuthMessage('Lütfen tüm alanları doldur.');
      return;
    }

    if (cleanUsername.length < 3) {
      setAuthMessage('Kullanıcı adı en az 3 karakter olmalı.');
      return;
    }

    setAuthLoading(true);
    setAuthMessage('');

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
          },
        },
      });

      if (error) {
        throw error;
      }

      if (data.session && data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            username: cleanUsername,
            updated_at: new Date().toISOString(),
          })
          .eq('id', data.user.id);

        if (profileError) {
          throw profileError;
        }

        startOnboarding();
        return;
      }

      setVerificationEmail(cleanEmail);
      setScreen('emailVerification');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Hesap oluşturulamadı.';
      console.error('Kayıt hatası:', error);
      setAuthMessage(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();

    if (!supabase) {
      setAuthMessage('Supabase bağlantısı hazır değil.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setAuthMessage('E-posta ve şifreni gir.');
      return;
    }

    setAuthLoading(true);
    setAuthMessage('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        throw error;
      }

      const metadataUsername =
        typeof data.user.user_metadata?.username === 'string'
          ? data.user.user_metadata.username.trim()
          : '';

      if (metadataUsername) {
        const { error: usernameError } = await supabase
          .from('profiles')
          .update({
            username: metadataUsername,
            updated_at: new Date().toISOString(),
          })
          .eq('id', data.user.id)
          .is('username', null);

        if (usernameError && usernameError.code !== '23505') {
          console.warn('Kullanıcı adı profile aktarılamadı:', usernameError);
        }
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        throw profileError;
      }

      if (profile?.onboarding_completed) {
        setScreen('home');
      } else {
        startOnboarding();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Giriş yapılamadı.';
      console.error('Giriş hatası:', error);
      setAuthMessage(message);
    } finally {
      setAuthLoading(false);
    }
  };


  const loadFields = async () => {
    setFieldsLoading(true);

    try {
      const normalized = await fetchUserFields();

      setRealFields(normalized);
      setDemoVisible(normalized.length === 0);

      if (screen === 'home') {
        const preferredHomeField =
          normalized.find((field) => String(field.id) === favoriteFieldId) ??
          normalized[0] ??
          null;
        void loadHomeWeather(preferredHomeField);
      }
    } catch (error) {
      console.error('Tarlalar yüklenemedi:', error);
    } finally {
      setFieldsLoading(false);
    }
  };

  const loadProvinceOptions = async () => {
    setLocationOptionsLoading(true);
    setLocationOptionsMessage('');

    try {
      setProvinceOptions(await fetchProvinceOptions());
    } catch (error) {
      console.error('İl listesi yüklenemedi:', error);
      setLocationOptionsMessage('İl listesi yüklenemedi.');
    } finally {
      setLocationOptionsLoading(false);
    }
  };

  const loadDistrictOptions = async (provinceId: number) => {
    setLocationOptionsLoading(true);
    setLocationOptionsMessage('');

    try {
      setDistrictOptions(await fetchDistrictOptions(provinceId));
    } catch (error) {
      console.error('İlçe listesi yüklenemedi:', error);
      setDistrictOptions([]);
      setLocationOptionsMessage('İlçe listesi yüklenemedi.');
    } finally {
      setLocationOptionsLoading(false);
    }
  };

  const loadVillageOptions = async (districtId: number) => {
    setLocationOptionsLoading(true);
    setLocationOptionsMessage('');

    try {
      setVillageOptions(await fetchVillageOptions(districtId));
    } catch (error) {
      console.error('Köy / mahalle listesi yüklenemedi:', error);
      setVillageOptions([]);
      setLocationOptionsMessage('Köy / mahalle listesi yüklenemedi.');
    } finally {
      setLocationOptionsLoading(false);
    }
  };

  const handleProvinceSelection = (value: string) => {
    const provinceId = value ? Number(value) : null;
    const province = provinceOptions.find((item) => item.id === provinceId);

    setSelectedProvinceId(provinceId);
    setFieldCity(province?.name ?? '');

    setSelectedDistrictId(null);
    setFieldDistrict('');
    setFieldVillage('');
    setDistrictOptions([]);
    setVillageOptions([]);

    if (provinceId !== null) {
      void loadDistrictOptions(provinceId);
    }
  };

  const handleDistrictSelection = (value: string) => {
    const districtId = value ? Number(value) : null;
    const district = districtOptions.find((item) => item.id === districtId);

    setSelectedDistrictId(districtId);
    setFieldDistrict(district?.name ?? '');

    setFieldVillage('');
    setVillageOptions([]);

    if (districtId !== null) {
      void loadVillageOptions(districtId);
    }
  };

  const handleVillageSelection = (value: string) => {
    const villageId = value ? Number(value) : null;
    const village = villageOptions.find((item) => item.id === villageId);
    setFieldVillage(village?.name ?? '');
  };

  useEffect(() => {
    if (screen === 'addField' && provinceOptions.length === 0) {
      void loadProvinceOptions();
    }
  }, [screen]);

  const handleParcelLookup = async () => {
    setParcelLookupMessage('');

    if (
      !fieldCity.trim() ||
      !fieldDistrict.trim() ||
      !fieldVillage.trim() ||
      !fieldAda.trim() ||
      !fieldParcel.trim()
    ) {
      setParcelLookupMessage(
        'Önce il, ilçe, köy / mahalle, ada ve parsel bilgilerini doldur.',
      );
      return;
    }

    setParcelLookupLoading(true);

    try {
      const result = await lookupParcel({
        province: fieldCity,
        district: getDistrictLookupName(fieldDistrict, provinceOptions, selectedProvinceId, fieldCity),
        village: fieldVillage,
        ada: fieldAda,
        parcel: fieldParcel,
      });

      if (!result.found || !result.geometry) {
        setParcelGeometry(null);
        setParcelLookupSource('');
        setShowSatellitePreview(false);
        setParcelLookupMessage(
          result.message ?? 'Bu bilgilerle eşleşen parsel bulunamadı.',
        );
        return;
      }

      setParcelGeometry(result.geometry);
      setParcelLookupSource(result.source ?? '');

      if (result.centroid) {
        setFieldLatitude(result.centroid.latitude);
        setFieldLongitude(result.centroid.longitude);
      }

      if (
        result.areaDecare !== null &&
        result.areaDecare !== undefined &&
        Number.isFinite(result.areaDecare)
      ) {
        setFieldArea(
          result.areaDecare.toLocaleString('tr-TR', {
            maximumFractionDigits: 3,
          }),
        );
      }

      setShowSatellitePreview(true);
      setParcelLookupMessage(
        `Parsel bulundu${result.areaDecare ? ` • ${result.areaDecare.toLocaleString('tr-TR', { maximumFractionDigits: 3 })} da` : ''}.`,
      );
    } catch (error) {
      console.error('Parsel sorgulanamadı:', error);
      setParcelGeometry(null);
      setParcelLookupSource('');
      setShowSatellitePreview(false);
      setParcelLookupMessage(
        error instanceof Error
          ? error.message
          : 'Parsel sorgulanamadı.',
      );
    } finally {
      setParcelLookupLoading(false);
    }
  };

  const captureParcelLocation = () => {
    setParcelLocationMessage('');

    if (!navigator.geolocation) {
      setParcelLocationMessage('Bu cihaz konum bilgisini desteklemiyor.');
      return;
    }

    setParcelLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFieldLatitude(position.coords.latitude);
        setFieldLongitude(position.coords.longitude);
        setShowSatellitePreview(true);
        setParcelLocationMessage(
          `Konum eklendi • yaklaşık ±${Math.round(position.coords.accuracy)} m doğruluk`,
        );
        setParcelLocationLoading(false);
      },
      (error) => {
        console.error('Parsel konumu alınamadı:', error);
        setParcelLocationMessage(
          error.code === 1
            ? 'Konum izni verilmedi. Tarayıcıdan konum iznine izin verip tekrar dene.'
            : 'Konum alınamadı. Açık alanda veya konum servisi açıkken tekrar dene.',
        );
        setParcelLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  };

  const openOfficialParcelQuery = () => {
    window.open('https://parselsorgu.tkgm.gov.tr/', '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    if (screen === 'home') {
      void loadFields();
    }
  }, [screen]);

  const openAddField = () => {
    const gate = getNextFieldGate(realFields.length);

    if (!gate.allowed) {
      const message =
        gate.reason === 'configured_limit'
          ? 'Şimdilik en fazla 3 tarla hakkı tanımlı.'
          : `${gate.nextFieldNumber}. tarla için ${Number(
              gate.requiredPoints ?? 0,
            ).toLocaleString('tr-TR')} toplam puan gerekiyor. ${Number(
              gate.remainingPoints ?? 0,
            ).toLocaleString('tr-TR')} puan daha kazanmalısın.`;

      setFieldFormMessage(message);

      try {
        window.sessionStorage.setItem(
          'tp_field_gate_notice',
          JSON.stringify({
            nextFieldNumber: gate.nextFieldNumber,
            requiredPoints: gate.requiredPoints,
            remainingPoints: gate.remainingPoints,
            reason: gate.reason,
          }),
        );
      } catch {
        // sessionStorage kapalıysa yalnızca ana ekrana dön.
      }

      setScreen('home');
      return;
    }

    setFieldFormMessage('');
    setScreen('addField');
  };

  const resetFieldForm = () => {
    setFieldName('');
    setFieldCity('');
    setFieldDistrict('');
    setFieldVillage('');
    setSelectedProvinceId(null);
    setSelectedDistrictId(null);
    setDistrictOptions([]);
    setVillageOptions([]);
    setLocationOptionsMessage('');
    setFieldAda('');
    setFieldParcel('');
    setFieldLatitude(null);
    setFieldLongitude(null);
    setParcelLocationLoading(false);
    setParcelLocationMessage('');
    setShowSatellitePreview(false);
    setParcelLookupLoading(false);
    setParcelLookupMessage('');
    setParcelGeometry(null);
    setParcelLookupSource('');
    setFieldArea('');
    setFieldCrop('');
    setFieldSeason(String(new Date().getFullYear()));
    setFieldCropCycle('annual');
    setFieldPlantingYear('');
    setFieldBearing(true);
    setFieldFormMessage('');
  };

  const handleAddField = async (e: FormEvent) => {
    e.preventDefault();

    const gate = getNextFieldGate(realFields.length);

    if (!gate.allowed) {
      setFieldFormMessage(
        gate.reason === 'configured_limit'
          ? 'Şimdilik en fazla 3 tarla hakkı tanımlı.'
          : `${gate.nextFieldNumber}. tarla için ${Number(
              gate.requiredPoints ?? 0,
            ).toLocaleString('tr-TR')} toplam puan gerekiyor. ${Number(
              gate.remainingPoints ?? 0,
            ).toLocaleString('tr-TR')} puan daha kazanmalısın.`,
      );
      return;
    }

    if (!supabase) {
      setFieldFormMessage('Supabase bağlantısı hazır değil.');
      return;
    }

    if (
      !fieldName.trim() ||
      !fieldCity.trim() ||
      !fieldDistrict.trim() ||
      !fieldVillage.trim() ||
      !fieldAda.trim() ||
      !fieldParcel.trim() ||
      !fieldArea.trim() ||
      !fieldCrop.trim()
    ) {
      setFieldFormMessage(
        'İl, ilçe, köy / mahalle, tarla adı, ada, parsel, alan ve ürün bilgilerini doldur.',
      );
      return;
    }

    const areaValue = Number(fieldArea.replace(',', '.'));
    const seasonValue = Number(fieldSeason);
    const plantingYearValue = fieldPlantingYear.trim()
      ? Number(fieldPlantingYear)
      : null;

    if (!Number.isFinite(areaValue) || areaValue <= 0) {
      setFieldFormMessage('Alan bilgisini geçerli bir dekar değeri olarak gir.');
      return;
    }

    if (!Number.isInteger(seasonValue) || seasonValue < 2000 || seasonValue > 2100) {
      setFieldFormMessage('Üretim yılı geçerli değil.');
      return;
    }

    if (
      fieldCropCycle === 'perennial' &&
      plantingYearValue !== null &&
      (!Number.isInteger(plantingYearValue) ||
        plantingYearValue < 1900 ||
        plantingYearValue > new Date().getFullYear())
    ) {
      setFieldFormMessage('Dikim yılı geçerli değil.');
      return;
    }

    setFieldFormLoading(true);
    setFieldFormMessage('');

    try {
      await createUserField({
        name: fieldName,
        city: fieldCity,
        district: fieldDistrict,
        village: fieldVillage,
        ada: fieldAda,
        parcel: fieldParcel,
        latitude: fieldLatitude,
        longitude: fieldLongitude,
        parcelGeometry,
        parcelLookupSource,
        areaDecare: areaValue,
        crop: fieldCrop,
        season: seasonValue,
        cropCycle: fieldCropCycle,
        plantingYear: plantingYearValue,
        bearing: fieldBearing,
      });

      resetFieldForm();
      setDemoVisible(false);
      setScreen('home');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Tarla kaydedilemedi.';
      console.error('Tarla kayıt hatası:', error);
      setFieldFormMessage(message);
    } finally {
      setFieldFormLoading(false);
    }
  };

  const openFieldDetail = (field: Field) => {
    setFieldFabOpen(false);
    setSelectedField(field);
    setSectionFormOpen(false);
    setSectionFormMessage('');
    setAnnualFormOpen(false);
    setYieldFormOpen(false);
    setHistoryMessage('');
    setProductionProfileOpen(false);
    setProductionProfileMessage('');
    setActivityFormOpen(false);
    setActivityMessage('');
    setDetailCropCycle(field.cropCycle ?? 'annual');
    setDetailPlantingYear(
      field.plantingYear === null || field.plantingYear === undefined
        ? ''
        : String(field.plantingYear),
    );
    setDetailBearing(field.bearing ?? true);
    setScreen('fieldDetail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetSectionForm = () => {
    setSectionName('');
    setSectionCrop('');
    setSectionArea('');
    setSectionFormMessage('');
  };

  const clearActivityPhoto = () => {
    if (activityPhotoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(activityPhotoPreview);
    }

    setActivityPhoto(null);
    setActivityPhotoPreview('');
    setAiAnalysis(null);
    setAiAnalysisError('');
  };

  const handleActivityPhotoChange = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setActivityMessage('Lütfen bir fotoğraf dosyası seç.');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setActivityMessage('Fotoğraf 12 MB’dan küçük olmalı.');
      return;
    }

    clearActivityPhoto();
    setActivityPhoto(file);
    setActivityPhotoPreview(URL.createObjectURL(file));
    setAiAnalysis(null);
    setAiAnalysisError('');
    setActivityMessage('');
  };

  const compressActivityPhoto = async (file: File): Promise<Blob> => {
    const image = await createImageBitmap(file);
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      image.close();
      throw new Error('Fotoğraf hazırlanamadı.');
    }

    context.drawImage(image, 0, 0, width, height);
    image.close();

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Fotoğraf sıkıştırılamadı.'));
        },
        'image/jpeg',
        0.82,
      );
    });
  };

  

  

  const loadAiAccessStatus = async () => {
    if (!supabase) return;

    setAiAccessLoading(true);

    try {
      const { data, error } = await supabase.rpc('get_ai_access_status');

      if (error) throw error;

      const row = Array.isArray(data) ? data[0] : data;
      setAiAccessStatus(normalizeAiAccessStatus(row));
    } catch (error) {
      console.error('AI kullanım hakkı yüklenemedi:', error);
    } finally {
      setAiAccessLoading(false);
    }
  };

  

  const savePushSubscription = async (subscription: PushSubscription) => {
    if (!supabase) throw new Error('Supabase bağlantısı hazır değil.');

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error('Bildirimleri açmak için giriş yapmalısın.');

    const { error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          user_id: user.id,
          endpoint: subscription.endpoint,
          subscription: subscription.toJSON(),
          user_agent: navigator.userAgent,
          enabled: true,
          last_seen_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' },
      );

    if (error) throw error;
  };

  const checkPushNotificationStatus = async () => {
    const supported =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;

    setPushSupported(supported);

    if (!supported) {
      setPushEnabled(false);
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        setPushEnabled(Notification.permission === 'granted');
        await savePushSubscription(subscription);
      } else {
        setPushEnabled(false);
      }
    } catch (error) {
      console.warn('Push bildirim durumu kontrol edilemedi:', error);
    }
  };

  const enablePushNotifications = async () => {
    setPushLoading(true);
    setPushMessage('');

    try {
      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim();

      if (!vapidPublicKey) {
        throw new Error(
          'VITE_VAPID_PUBLIC_KEY .env dosyasında bulunamadı.',
        );
      }

      if (
        !('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !('Notification' in window)
      ) {
        setPushSupported(false);
        throw new Error('Bu tarayıcı push bildirimlerini desteklemiyor.');
      }

      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        throw new Error(
          permission === 'denied'
            ? 'Bildirim izni reddedildi. Tarayıcı ayarlarından TarlaPusula bildirimlerine izin ver.'
            : 'Bildirim izni verilmedi.',
        );
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      await savePushSubscription(subscription);

      setPushEnabled(true);
      setPushMessage(
        'Telefon bildirimleri açık. Hatırlatma zamanı geldiğinde TarlaPusula bildirim gönderebilir.',
      );

      await registration.showNotification('TarlaPusula bildirimleri açık', {
        body: 'Tarla hatırlatmalarını artık telefonunda görebilirsin.',
        tag: 'tarlapusula-push-enabled',
        data: { url: window.location.origin },
      });
    } catch (error) {
      console.error('Push bildirim açılamadı:', error);
      setPushEnabled(false);
      setPushMessage(
        error instanceof Error
          ? error.message
          : 'Telefon bildirimi açılamadı.',
      );
    } finally {
      setPushLoading(false);
    }
  };

  const disablePushNotifications = async () => {
    if (!supabase) return;

    setPushLoading(true);
    setPushMessage('');

    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();

      if (subscription) {
        const { error } = await supabase
          .from('push_subscriptions')
          .update({
            enabled: false,
            updated_at: new Date().toISOString(),
          })
          .eq('endpoint', subscription.endpoint);

        if (error) throw error;

        await subscription.unsubscribe();
      }

      setPushEnabled(false);
      setPushMessage('Telefon bildirimleri kapatıldı.');
    } catch (error) {
      setPushMessage(
        error instanceof Error
          ? error.message
          : 'Bildirimler kapatılamadı.',
      );
    } finally {
      setPushLoading(false);
    }
  };

  const sendTestPushNotification = async () => {
    if (!supabase || !pushEnabled) return;

    setPushLoading(true);
    setPushMessage('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'send-due-reminders',
        {
          body: { test: true },
        },
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setPushMessage(
        'Test bildirimi gönderildi. Birkaç saniye içinde görünmeli.',
      );
    } catch (error) {
      setPushMessage(
        error instanceof Error
          ? error.message
          : 'Test bildirimi gönderilemedi.',
      );
    } finally {
      setPushLoading(false);
    }
  };

  const resetReminderForm = (field?: Field | null) => {
    setReminderFieldId(field ? String(field.id) : '');
    setReminderType('Saha Kontrolü');
    setReminderTitle('');
    setReminderDate(new Date().toISOString().slice(0, 10));
    setReminderTime('');
    setReminderNotes('');
    setReminderMessage('');
  };

  const loadCalendarReminders = async () => {
    if (!supabase) return;
    setCalendarLoading(true);
    setReminderMessage('');
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) { setCalendarReminders([]); return; }
      const { data, error } = await supabase
        .from('calendar_reminders')
        .select('id, field_id, reminder_type, title, reminder_date, reminder_time, notes, completed, fields(name)')
        .eq('user_id', user.id)
        .order('reminder_date', { ascending: true })
        .order('reminder_time', { ascending: true, nullsFirst: false });
      if (error) throw error;
      setCalendarReminders((data ?? []).map((item:any)=>({
        id:String(item.id), fieldId:String(item.field_id), fieldName:item.fields?.name ?? 'Tarla',
        reminderType:item.reminder_type ?? 'Diğer', title:item.title ?? item.reminder_type ?? 'Hatırlatma',
        reminderDate:item.reminder_date, reminderTime:item.reminder_time ?? null, notes:item.notes ?? null,
        completed:Boolean(item.completed),
      })));
    } catch(error) {
      console.error('Takvim yüklenemedi:', error);
      setReminderMessage(error instanceof Error ? error.message : 'Takvim yüklenemedi.');
    } finally { setCalendarLoading(false); }
  };

  const openCalendarScreen = () => {
    setScreen('calendar');
    void loadCalendarReminders();
    void checkPushNotificationStatus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReminderModal = (field?: Field | null) => {
    const targetField = field ?? selectedField ?? realFields[0] ?? null;
    resetReminderForm(targetField);
    setReminderFormOpen(true);
  };

  const handleAddReminder = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!reminderFieldId) { setReminderMessage('Hatırlatmanın ait olduğu tarlayı seç.'); return; }
    if (!reminderDate) { setReminderMessage('Hatırlatma tarihini seç.'); return; }
    setReminderFormLoading(true); setReminderMessage('');
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');
      const { error } = await supabase.from('calendar_reminders').insert({
        user_id:user.id, field_id:reminderFieldId, reminder_type:reminderType,
        title:reminderTitle.trim() || `${reminderType} hatırlatması`, reminder_date:reminderDate,
        reminder_time: reminderTime || null,
        notes: reminderNotes.trim() || null,
        completed: false,
        notification_enabled: true,
        timezone:
          Intl.DateTimeFormat().resolvedOptions().timeZone ||
          'Europe/Istanbul',
      });
      if (error) throw error;
      setReminderFormOpen(false); resetReminderForm(); await loadCalendarReminders();
    } catch(error) {
      setReminderMessage(error instanceof Error ? error.message : 'Hatırlatma kaydedilemedi.');
    } finally { setReminderFormLoading(false); }
  };

  const handleToggleReminder = async (reminder: CalendarReminder) => {
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from('calendar_reminders').update({
      completed:!reminder.completed,
      completed_at:!reminder.completed ? new Date().toISOString() : null,
      updated_at:new Date().toISOString(),
    }).eq('id', reminder.id).eq('user_id', user.id);
    if (error) setReminderMessage(error.message); else await loadCalendarReminders();
  };

  const handleDeleteReminder = async (id:string) => {
    if (!supabase || !window.confirm('Bu hatırlatmayı silmek istiyor musun?')) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from('calendar_reminders').delete().eq('id',id).eq('user_id',user.id);
    if (error) setReminderMessage(error.message); else await loadCalendarReminders();
  };

  const openAiAnalysisScreen = () => {
    setActivityType('Saha Kontrolü');
    setActivityDate(new Date().toISOString().slice(0, 10));
    setActivityNotes('');
    setActivityMessage('');
    clearActivityPhoto();
    setAiAnalysis(null);
    setAiAnalysisError('');

    if (!selectedField && realFields.length > 0) {
      setSelectedField(realFields[0]);
    }

    setScreen('aiAnalysis');
    void loadAiAccessStatus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAiAnalyzeActivityPhoto = async () => {
    if (!supabase || !selectedField || !activityPhoto) {
      setAiAnalysisError('Önce analiz edilecek bir fotoğraf seç.');
      return;
    }

    setAiAnalyzing(true);
    setAiAnalysisError('');
    setAiAnalysis(null);

    try {
      const compressedPhoto = await compressActivityPhoto(activityPhoto);

      let photoRewardHash = `${activityPhoto.name}:${activityPhoto.size}:${activityPhoto.lastModified}`;

      try {
        if (globalThis.crypto?.subtle) {
          const digest = await globalThis.crypto.subtle.digest(
            'SHA-256',
            await compressedPhoto.arrayBuffer(),
          );

          photoRewardHash = Array.from(new Uint8Array(digest))
            .map((value) => value.toString(16).padStart(2, '0'))
            .join('');
        }
      } catch (hashError) {
        console.warn('AI analiz fotoğraf hash değeri üretilemedi:', hashError);
      }

      const imageBase64 = await blobToBase64(compressedPhoto);

      const { data, error } = await supabase.functions.invoke(
        'analyze-field-image',
        {
          body: {
            imageBase64,
            mimeType: 'image/jpeg',
            crop: selectedField.crop,
            fieldName: selectedField.name,
            notes: activityNotes.trim() || null,
          },
        },
      );

      if (error) throw error;

      if (data?.access) {
        setAiAccessStatus(normalizeAiAccessStatus(data.access));
      }

      if (data?.limitReached) {
        throw new Error(
          data?.message ??
            'Bugünkü ücretsiz AI analiz hakkını kullandın.',
        );
      }

      if (!data?.analysis) {
        throw new Error('AI analiz sonucu alınamadı.');
      }

      const result = data.analysis as AiFieldAnalysis;
      let rewardSuffix = '';

      try {
        const reward = await addPoints('PEST_ANALYSIS', {
          dedupeKey: `pest-analysis:${String(selectedField.id)}:${photoRewardHash}`,
          metadata: {
            source: 'ai_analysis',
            fieldId: String(selectedField.id),
            crop: selectedField.crop ?? null,
            photoHash: photoRewardHash,
          },
          toastTitle: 'AI fotoğraf analizi ödülü',
        });

        if (reward.awarded && reward.awardedPoints > 0) {
          rewardSuffix = ` · +${reward.awardedPoints} Puan`;
        }
      } catch (pointError) {
        console.warn(
          'AI analiz puanı verilemedi; analiz sonucu korunuyor:',
          pointError,
        );
      }

      setAiAnalysis({
        status: result.status ?? 'uncertain',
        headline: `${result.headline ?? 'Analiz tamamlandı'}${rewardSuffix}`,
        possibleIssue: result.possibleIssue ?? 'Belirsiz',
        confidence: Math.max(
          0,
          Math.min(100, Number(result.confidence ?? 0)),
        ),
        observations: Array.isArray(result.observations)
          ? result.observations
          : [],
        recommendations: Array.isArray(result.recommendations)
          ? result.recommendations
          : [],
        disclaimer:
          result.disclaimer ??
          'Bu sonuç yalnızca fotoğrafa dayalı ön değerlendirmedir.',
      });

      void loadAiAccessStatus();
    } catch (error) {
      console.error('AI saha analizi hatası:', error);
      setAiAnalysisError(
        error instanceof Error
          ? error.message
          : 'Fotoğraf AI ile analiz edilemedi.',
      );
    } finally {
      setAiAnalyzing(false);
    }
  };

  const resetActivityForm = (type = 'Saha Kontrolü') => {
    setActivityType(type);
    setActivityDate(new Date().toISOString().slice(0, 10));
    setActivityProductName('');
    setActivityQuantity('');
    setActivityUnit('');
    setActivityDoseMode(
      type === 'Gübreleme' || type === 'İlaçlama' ? 'per_decare' : 'total',
    );
    setActivityWaterM3('');
    setActivityDurationHours('');
    setActivityCost('');
    setActivityNotes('');
    clearActivityPhoto();
    setAiAnalysis(null);
    setAiAnalysisError('');
    setActivityMessage('');
  };

  const loadFieldActivities = async (field: Field) => {
    const supabaseClient = supabase;

    if (!supabaseClient || field.demo) {
      setActivities([]);
      return;
    }

    setActivitiesLoading(true);
    setActivityMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabaseClient.auth.getUser();

      if (userError) throw userError;
      if (!user) {
        setActivities([]);
        return;
      }

      const { data, error } = await supabaseClient
        .from('activities')
        .select(
          'id, activity_type, title, activity_date, product_name, quantity, unit, cost, notes, photo_path, ai_analysis',
        )
        .eq('field_id', String(field.id))
        .eq('user_id', user.id)
        .order('activity_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mappedActivities = await Promise.all(
        (data ?? []).map(async (item) => {
          let photoUrl: string | null = null;

          if (item.photo_path) {
            const { data: signedData } = await supabaseClient.storage
              .from('field-activity-photos')
              .createSignedUrl(item.photo_path, 60 * 60);

            photoUrl = signedData?.signedUrl ?? null;
          }

          return {
            id: String(item.id),
            type: item.activity_type ?? 'Diğer',
            title: item.title ?? item.activity_type ?? 'Tarla işlemi',
            activityDate: item.activity_date,
            productName: item.product_name ?? null,
            quantity:
              item.quantity === null || item.quantity === undefined
                ? null
                : Number(item.quantity),
            unit: item.unit ?? null,
            cost:
              item.cost === null || item.cost === undefined
                ? null
                : Number(item.cost),
            notes: item.notes ?? null,
            photoPath: item.photo_path ?? null,
            photoUrl,
            aiAnalysis: item.ai_analysis
              ? (item.ai_analysis as AiFieldAnalysis)
              : null,
          } satisfies FieldActivity;
        }),
      );

      setActivities(mappedActivities);
    } catch (error) {
      console.error('Tarla işlemleri yüklenemedi:', error);
      setActivityMessage(
        error instanceof Error ? error.message : 'Tarla işlemleri yüklenemedi.',
      );
    } finally {
      setActivitiesLoading(false);
    }
  };

  const openActivityForm = (type: string) => {
    if (!selectedField || selectedField.demo) {
      alert('Örnek tarlaya gerçek işlem kaydı eklenmez.');
      return;
    }

    resetActivityForm(type);
    setActivityFormOpen(true);
    setTimeout(() => {
      document
        .querySelector('.tp-activity-form')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const handleAddActivity = async (e?: FormEvent) => {
    e?.preventDefault();

    if (!supabase || !selectedField || selectedField.demo) return;

    const quantityValue = activityQuantity.trim()
      ? Number(activityQuantity.replace(',', '.'))
      : null;
    const costValue = activityCost.trim()
      ? Number(activityCost.replace(',', '.'))
      : null;
    const waterM3Value = activityWaterM3.trim()
      ? Number(activityWaterM3.replace(',', '.'))
      : null;
    const durationHoursValue = activityDurationHours.trim()
      ? Number(activityDurationHours.replace(',', '.'))
      : null;

    const isDoseActivity =
      activityType === 'Gübreleme' || activityType === 'İlaçlama';

    const calculatedTotalQuantity =
      isDoseActivity &&
      quantityValue !== null &&
      activityDoseMode === 'per_decare' &&
      selectedField.area > 0
        ? quantityValue * selectedField.area
        : quantityValue;

    const calculatedPerDecare =
      isDoseActivity &&
      quantityValue !== null &&
      activityDoseMode === 'total' &&
      selectedField.area > 0
        ? quantityValue / selectedField.area
        : quantityValue;

    if (
      quantityValue !== null &&
      (!Number.isFinite(quantityValue) || quantityValue < 0)
    ) {
      setActivityMessage('Miktar geçerli bir sayı olmalı.');
      return;
    }

    if (costValue !== null && (!Number.isFinite(costValue) || costValue < 0)) {
      setActivityMessage('Maliyet geçerli bir sayı olmalı.');
      return;
    }

    if (waterM3Value !== null && (!Number.isFinite(waterM3Value) || waterM3Value < 0)) {
      setActivityMessage('Sulama suyu miktarı geçerli bir sayı olmalı.');
      return;
    }

    if (
      durationHoursValue !== null &&
      (!Number.isFinite(durationHoursValue) || durationHoursValue < 0)
    ) {
      setActivityMessage('Sulama süresi geçerli bir sayı olmalı.');
      return;
    }

    setActivityFormLoading(true);
    setActivityMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      let uploadedPhotoPath: string | null = null;

      if (activityPhoto) {
        setActivityMessage('Fotoğraf hazırlanıyor...');

        const compressedPhoto = await compressActivityPhoto(activityPhoto);
        uploadedPhotoPath = `${user.id}/${selectedField.id}/${Date.now()}-${crypto.randomUUID()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('field-activity-photos')
          .upload(uploadedPhotoPath, compressedPhoto, {
            contentType: 'image/jpeg',
            upsert: false,
            cacheControl: '3600',
          });

        if (uploadError) throw uploadError;
        setActivityMessage('');
      }

      const automaticDetails: string[] = [];

      if (isDoseActivity && quantityValue !== null) {
        if (activityDoseMode === 'per_decare') {
          automaticDetails.push(
            `Dekara uygulama: ${quantityValue} ${activityUnit || ''}/da`,
          );
          automaticDetails.push(
            `Toplam kullanılan: ${calculatedTotalQuantity} ${activityUnit || ''}`,
          );
        } else {
          automaticDetails.push(
            `Toplam kullanılan: ${quantityValue} ${activityUnit || ''}`,
          );
          automaticDetails.push(
            `Dekara uygulama: ${calculatedPerDecare !== null ? calculatedPerDecare.toFixed(2) : '0.00'} ${activityUnit || ''}/da`,
          );
        }
      }

      if (activityType === 'Sulama') {
        if (waterM3Value !== null) {
          automaticDetails.push(`Toplam sulama suyu: ${waterM3Value} m³`);
          if (selectedField.area > 0) {
            automaticDetails.push(
              `Dekara sulama suyu: ${(waterM3Value / selectedField.area).toFixed(2)} m³/da`,
            );
          }
        }
        if (durationHoursValue !== null) {
          automaticDetails.push(`Sulama süresi: ${durationHoursValue} saat`);
        }
      }

      const combinedNotes = [
        ...automaticDetails,
        activityNotes.trim(),
      ]
        .filter(Boolean)
        .join(' • ');

      const { error } = await supabase.from('activities').insert({
        user_id: user.id,
        field_id: String(selectedField.id),
        field_section_id: null,
        activity_type: activityType,
        title: activityType,
        activity_date: activityDate,
        product_name: activityProductName.trim() || null,
        quantity: isDoseActivity ? calculatedTotalQuantity : quantityValue,
        unit:
          activityType === 'Sulama' && waterM3Value !== null
            ? 'm³'
            : activityUnit.trim() || null,
        cost: costValue,
        notes: combinedNotes || null,
        photo_path: uploadedPhotoPath,
        ai_analysis: aiAnalysis,
        ai_analyzed_at: aiAnalysis ? new Date().toISOString() : null,
      });

      if (error) {
        if (uploadedPhotoPath) {
          await supabase.storage
            .from('field-activity-photos')
            .remove([uploadedPhotoPath]);
        }
        throw error;
      }

      resetActivityForm();
      setActivityFormOpen(false);
      await loadFieldActivities(selectedField);
    } catch (error) {
      console.error('Tarla işlemi kaydedilemedi:', error);
      setActivityMessage(
        error instanceof Error ? error.message : 'Tarla işlemi kaydedilemedi.',
      );
    } finally {
      setActivityFormLoading(false);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    if (!supabase || !selectedField || selectedField.demo) return;
    if (!window.confirm('Bu işlem kaydını silmek istiyor musun?')) return;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const activityToDelete = activities.find((item) => item.id === id);

      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;

      if (activityToDelete?.photoPath) {
        await supabase.storage
          .from('field-activity-photos')
          .remove([activityToDelete.photoPath]);
      }

      await loadFieldActivities(selectedField);
    } catch (error) {
      setActivityMessage(
        error instanceof Error ? error.message : 'İşlem kaydı silinemedi.',
      );
    }
  };

  const resetAnnualForm = () => {
    setAnnualYear(String(new Date().getFullYear()));
    setAnnualCrop(selectedField?.crop ?? '');
    setAnnualPlantingDate('');
    setAnnualHarvestDate('');
    setAnnualNotes('');
    setHistoryMessage('');
  };

  const resetYieldForm = () => {
    setYieldYear(String(new Date().getFullYear()));
    setYieldKg('');
    setYieldHarvestDate('');
    setYieldNotes('');
    setHistoryMessage('');
  };

  const loadProductionHistory = async (field: Field) => {
    if (!supabase || field.demo) {
      setAnnualSeasons([]);
      setPerennialYields([]);
      return;
    }

    setHistoryLoading(true);
    setHistoryMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) {
        setAnnualSeasons([]);
        setPerennialYields([]);
        return;
      }

      const [seasonResult, yieldResult] = await Promise.all([
        supabase
          .from('field_seasons')
          .select('id, year, crop, planting_date, harvest_date, notes')
          .eq('field_id', String(field.id))
          .eq('user_id', user.id)
          .order('year', { ascending: false }),
        supabase
          .from('perennial_yields')
          .select('id, year, yield_kg, harvest_date, notes')
          .eq('field_id', String(field.id))
          .eq('user_id', user.id)
          .is('field_section_id', null)
          .order('year', { ascending: false }),
      ]);

      if (seasonResult.error) throw seasonResult.error;
      if (yieldResult.error) throw yieldResult.error;

      setAnnualSeasons(
        (seasonResult.data ?? []).map((item) => ({
          id: String(item.id),
          year: Number(item.year),
          crop: item.crop ?? 'Ürün belirtilmedi',
          plantingDate: item.planting_date ?? null,
          harvestDate: item.harvest_date ?? null,
          notes: item.notes ?? null,
        })),
      );

      setPerennialYields(
        (yieldResult.data ?? []).map((item) => ({
          id: String(item.id),
          year: Number(item.year),
          yieldKg:
            item.yield_kg === null || item.yield_kg === undefined
              ? null
              : Number(item.yield_kg),
          harvestDate: item.harvest_date ?? null,
          notes: item.notes ?? null,
        })),
      );
    } catch (error) {
      console.error('Üretim geçmişi yüklenemedi:', error);
      setHistoryMessage(
        error instanceof Error ? error.message : 'Üretim geçmişi yüklenemedi.',
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSaveProductionProfile = async () => {
    if (!supabase || !selectedField || selectedField.demo) return;

    const parsedPlantingYear = detailPlantingYear.trim()
      ? Number(detailPlantingYear)
      : null;

    if (
      detailCropCycle === 'perennial' &&
      parsedPlantingYear !== null &&
      (!Number.isInteger(parsedPlantingYear) ||
        parsedPlantingYear < 1900 ||
        parsedPlantingYear > new Date().getFullYear())
    ) {
      setProductionProfileMessage('Dikim yılı geçerli değil.');
      return;
    }

    setProductionProfileLoading(true);
    setProductionProfileMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase
        .from('fields')
        .update({
          crop_cycle: detailCropCycle,
          planting_year:
            detailCropCycle === 'perennial' ? parsedPlantingYear : null,
          bearing: detailCropCycle === 'perennial' ? detailBearing : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', String(selectedField.id))
        .eq('user_id', user.id);

      if (error) throw error;

      const updatedField: Field = {
        ...selectedField,
        cropCycle: detailCropCycle,
        plantingYear:
          detailCropCycle === 'perennial' ? parsedPlantingYear : null,
        bearing: detailCropCycle === 'perennial' ? detailBearing : null,
      };

      setSelectedField(updatedField);
      setRealFields((current) =>
        current.map((field) =>
          String(field.id) === String(updatedField.id) ? updatedField : field,
        ),
      );
      setProductionProfileOpen(false);
      setProductionProfileMessage('Ürün tipi güncellendi.');
      await loadProductionHistory(updatedField);
    } catch (error) {
      console.error('Ürün tipi güncellenemedi:', error);
      setProductionProfileMessage(
        error instanceof Error ? error.message : 'Ürün tipi güncellenemedi.',
      );
    } finally {
      setProductionProfileLoading(false);
    }
  };

  const handleAddAnnualSeason = async (e: FormEvent) => {
    e.preventDefault();

    if (!supabase || !selectedField || selectedField.demo) return;

    const year = Number(annualYear);
    const crop = annualCrop.trim();

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setHistoryMessage('Sezon yılı geçerli değil.');
      return;
    }

    if (!crop) {
      setHistoryMessage('Sezonda yetiştirilen ürünü yaz.');
      return;
    }

    setAnnualFormLoading(true);
    setHistoryMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase.from('field_seasons').insert({
        field_id: String(selectedField.id),
        user_id: user.id,
        year,
        crop,
        planting_date: annualPlantingDate || null,
        harvest_date: annualHarvestDate || null,
        notes: annualNotes.trim() || null,
      });

      if (error) throw error;

      resetAnnualForm();
      setAnnualFormOpen(false);
      await loadProductionHistory(selectedField);
    } catch (error) {
      console.error('Sezon kaydedilemedi:', error);
      setHistoryMessage(
        error instanceof Error ? error.message : 'Sezon kaydedilemedi.',
      );
    } finally {
      setAnnualFormLoading(false);
    }
  };

  const handleDeleteAnnualSeason = async (id: string) => {
    if (!supabase || !selectedField || selectedField.demo) return;
    if (!window.confirm('Bu sezon kaydını silmek istiyor musun?')) return;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase
        .from('field_seasons')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      await loadProductionHistory(selectedField);
    } catch (error) {
      setHistoryMessage(
        error instanceof Error ? error.message : 'Sezon silinemedi.',
      );
    }
  };

  const handleAddPerennialYield = async (e: FormEvent) => {
    e.preventDefault();

    if (!supabase || !selectedField || selectedField.demo) return;

    const year = Number(yieldYear);
    const yieldValue = yieldKg.trim()
      ? Number(yieldKg.replace(',', '.'))
      : null;

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setHistoryMessage('Verim yılı geçerli değil.');
      return;
    }

    if (
      yieldValue !== null &&
      (!Number.isFinite(yieldValue) || yieldValue < 0)
    ) {
      setHistoryMessage('Ürün miktarı geçerli değil.');
      return;
    }

    setYieldFormLoading(true);
    setHistoryMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { data: existing, error: existingError } = await supabase
        .from('perennial_yields')
        .select('id')
        .eq('field_id', String(selectedField.id))
        .eq('user_id', user.id)
        .eq('year', year)
        .is('field_section_id', null)
        .maybeSingle();

      if (existingError) throw existingError;

      if (existing?.id) {
        const { error } = await supabase
          .from('perennial_yields')
          .update({
            yield_kg: yieldValue,
            harvest_date: yieldHarvestDate || null,
            notes: yieldNotes.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('perennial_yields').insert({
          field_id: String(selectedField.id),
          user_id: user.id,
          field_section_id: null,
          year,
          yield_kg: yieldValue,
          harvest_date: yieldHarvestDate || null,
          notes: yieldNotes.trim() || null,
        });

        if (error) throw error;
      }

      resetYieldForm();
      setYieldFormOpen(false);
      await loadProductionHistory(selectedField);
    } catch (error) {
      console.error('Yıllık verim kaydedilemedi:', error);
      setHistoryMessage(
        error instanceof Error ? error.message : 'Yıllık verim kaydedilemedi.',
      );
    } finally {
      setYieldFormLoading(false);
    }
  };

  const handleDeletePerennialYield = async (id: string) => {
    if (!supabase || !selectedField || selectedField.demo) return;
    if (!window.confirm('Bu yıllık verim kaydını silmek istiyor musun?')) return;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase
        .from('perennial_yields')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      await loadProductionHistory(selectedField);
    } catch (error) {
      setHistoryMessage(
        error instanceof Error ? error.message : 'Verim kaydı silinemedi.',
      );
    }
  };

  const loadFieldSections = async (field: Field) => {
    if (!supabase || field.demo) {
      setFieldSections([]);
      return;
    }

    setSectionsLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) {
        setFieldSections([]);
        return;
      }

      const { data, error } = await supabase
        .from('field_sections')
        .select('id, field_id, name, crop, area_decare')
        .eq('field_id', String(field.id))
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setFieldSections(
        (data ?? []).map((item) => ({
          id: String(item.id),
          fieldId: String(item.field_id),
          name: item.name?.trim() || 'İsimsiz bölüm',
          crop: item.crop?.trim() || 'Ürün belirtilmedi',
          area:
            item.area_decare === null || item.area_decare === undefined
              ? null
              : Number(item.area_decare),
        })),
      );
    } catch (error) {
      console.error('Tarla bölümleri yüklenemedi:', error);
      setSectionFormMessage(
        error instanceof Error ? error.message : 'Tarla bölümleri yüklenemedi.',
      );
    } finally {
      setSectionsLoading(false);
    }
  };

  const handleAddFieldSection = async (e: FormEvent) => {
    e.preventDefault();

    if (!supabase || !selectedField || selectedField.demo) {
      setSectionFormMessage('Bu işlem gerçek bir tarla kaydı gerektirir.');
      return;
    }

    const cleanName = sectionName.trim();
    const cleanCrop = sectionCrop.trim();
    const parsedArea = sectionArea.trim()
      ? Number(sectionArea.replace(',', '.'))
      : null;

    if (!cleanName || !cleanCrop) {
      setSectionFormMessage('Bölüm adı ve ürün bilgisini doldur.');
      return;
    }

    if (parsedArea !== null && (!Number.isFinite(parsedArea) || parsedArea <= 0)) {
      setSectionFormMessage('Bölüm alanı geçerli bir sayı olmalı.');
      return;
    }

    const otherSectionsArea = fieldSections.reduce(
      (total, item) => total + (item.area ?? 0),
      0,
    );

    if (
      parsedArea !== null &&
      otherSectionsArea + parsedArea > selectedField.area + 0.0001
    ) {
      setSectionFormMessage(
        `Bölümlerin toplam alanı tarla alanını (${selectedField.area.toLocaleString(
          'tr-TR',
        )} da) geçemez.`,
      );
      return;
    }

    setSectionFormLoading(true);
    setSectionFormMessage('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase.from('field_sections').insert({
        field_id: String(selectedField.id),
        user_id: user.id,
        name: cleanName,
        crop: cleanCrop,
        area_decare: parsedArea,
      });

      if (error) throw error;

      resetSectionForm();
      setSectionFormOpen(false);
      await loadFieldSections(selectedField);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Tarla bölümü kaydedilemedi.';
      console.error('Tarla bölümü kayıt hatası:', error);
      setSectionFormMessage(message);
    } finally {
      setSectionFormLoading(false);
    }
  };

  const handleDeleteFieldSection = async (sectionId: string) => {
    if (!supabase || !selectedField || selectedField.demo) return;

    const confirmed = window.confirm('Bu tarla bölümünü silmek istiyor musun?');
    if (!confirmed) return;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Oturum bulunamadı.');

      const { error } = await supabase
        .from('field_sections')
        .delete()
        .eq('id', sectionId)
        .eq('user_id', user.id);

      if (error) throw error;

      await loadFieldSections(selectedField);
    } catch (error) {
      console.error('Tarla bölümü silinemedi:', error);
      setSectionFormMessage(
        error instanceof Error ? error.message : 'Tarla bölümü silinemedi.',
      );
    }
  };

  useEffect(() => {
    if (screen === 'fieldDetail' && selectedField) {
      void loadFieldSections(selectedField);
      void loadProductionHistory(selectedField);
      void loadFieldActivities(selectedField);
      setDetailCropCycle(selectedField.cropCycle ?? 'annual');
      setDetailPlantingYear(
        selectedField.plantingYear === null ||
          selectedField.plantingYear === undefined
          ? ''
          : String(selectedField.plantingYear),
      );
      setDetailBearing(selectedField.bearing ?? true);
    }
  }, [screen, selectedField?.id]);

  









  const goodFieldCount = realFields.filter((field) => field.status === 'good').length;
  const checkFieldCount = realFields.filter((field) => field.status === 'check').length;
  const urgentFieldCount = realFields.filter((field) => field.status === 'urgent').length;

  if (screen === 'calendar') {
    return (
      <CalendarScreen
        cmsRuntimeCss={cmsRuntimeCss}
        cmsPageFor={cmsPageFor}
        cmsBlockFor={cmsBlockFor}
        cmsMenuFor={cmsMenuFor}
        cmsText={cmsText}
        cmsSub={cmsSub}
        cmsBlockStyle={cmsBlockStyle}
        calendarReminders={calendarReminders}
        calendarLoading={calendarLoading}
        pushEnabled={pushEnabled}
        pushSupported={pushSupported}
        pushMessage={pushMessage}
        pushLoading={pushLoading}
        reminderMessage={reminderMessage}
        reminderFormOpen={reminderFormOpen}
        reminderFieldId={reminderFieldId}
        reminderType={reminderType}
        reminderTitle={reminderTitle}
        reminderDate={reminderDate}
        reminderTime={reminderTime}
        reminderNotes={reminderNotes}
        reminderFormLoading={reminderFormLoading}
        realFields={realFields}
        setScreen={setScreen}
        setReminderFormOpen={setReminderFormOpen}
        setReminderMessage={setReminderMessage}
        setReminderFieldId={setReminderFieldId}
        setReminderType={setReminderType}
        setReminderTitle={setReminderTitle}
        setReminderDate={setReminderDate}
        setReminderTime={setReminderTime}
        setReminderNotes={setReminderNotes}
        openReminderModal={openReminderModal}
        handleAddReminder={handleAddReminder}
        handleToggleReminder={handleToggleReminder}
        handleDeleteReminder={handleDeleteReminder}
        enablePushNotifications={enablePushNotifications}
        disablePushNotifications={disablePushNotifications}
        sendTestPushNotification={sendTestPushNotification}
        openAiAnalysisScreen={openAiAnalysisScreen}
      />
    );
  }

  if (screen === 'aiAnalysis') {
    return (
      <AiAnalysisScreen
        cmsRuntimeCss={cmsRuntimeCss}
        cmsPageFor={cmsPageFor}
        cmsBlockFor={cmsBlockFor}
        cmsText={cmsText}
        cmsSub={cmsSub}
        aiAccessStatus={aiAccessStatus}
        aiAccessLoading={aiAccessLoading}
        realFields={realFields}
        selectedField={selectedField}
        setSelectedField={setSelectedField}
        activityPhotoPreview={activityPhotoPreview}
        activityPhoto={activityPhoto}
        activityNotes={activityNotes}
        setActivityNotes={setActivityNotes}
        aiAnalyzing={aiAnalyzing}
        aiAnalysisError={aiAnalysisError}
        aiAnalysis={aiAnalysis}
        activityFormLoading={activityFormLoading}
        setScreen={setScreen}
        clearActivityPhoto={clearActivityPhoto}
        handleActivityPhotoChange={handleActivityPhotoChange}
        handleAiAnalyzeActivityPhoto={handleAiAnalyzeActivityPhoto}
        handleAddActivity={handleAddActivity}
        openAddField={openAddField}
        openCalendarScreen={openCalendarScreen}
      />
    );
  }

  if (
    screen === 'welcome' ||
    screen === 'login' ||
    screen === 'emailRegister' ||
    screen === 'emailLogin' ||
    screen === 'emailVerification'
  ) {
    return (
      <AuthScreens
        screen={screen}
        setScreen={setScreen}
        cmsRuntimeCss={cmsRuntimeCss}
        email={email}
        setEmail={setEmail}
        username={username}
        setUsername={setUsername}
        password={password}
        setPassword={setPassword}
        authLoading={authLoading}
        authMessage={authMessage}
        setAuthMessage={setAuthMessage}
        verificationEmail={verificationEmail}
        handleEmailRegister={handleEmailRegister}
        handleEmailLogin={handleEmailLogin}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <OnboardingScreen
        cmsRuntimeCss={cmsRuntimeCss}
        onboardingStep={onboardingStep}
        answers={answers}
        otherProduct={otherProduct}
        authMessage={authMessage}
        authLoading={authLoading}
        onOtherProductChange={setOtherProduct}
        onBack={() => {
          if (onboardingStep === 0) {
            setScreen('login');
          } else {
            setOnboardingStep(onboardingStep - 1);
          }
        }}
        onSelectAnswer={selectAnswer}
        onSkip={skipOnboardingStep}
        onNext={nextOnboardingStep}
      />
    );
  }

  if (screen === 'addField') {
    return (
      <AddFieldScreen
        cmsRuntimeCss={cmsRuntimeCss}
        setScreen={setScreen}
        fieldName={fieldName}
        setFieldName={setFieldName}
        selectedProvinceId={selectedProvinceId}
        selectedDistrictId={selectedDistrictId}
        provinceOptions={provinceOptions}
        districtOptions={districtOptions}
        villageOptions={villageOptions}
        fieldVillage={fieldVillage}
        locationOptionsLoading={locationOptionsLoading}
        locationOptionsMessage={locationOptionsMessage}
        fieldAda={fieldAda}
        setFieldAda={setFieldAda}
        fieldParcel={fieldParcel}
        setFieldParcel={setFieldParcel}
        parcelLookupLoading={parcelLookupLoading}
        parcelLookupMessage={parcelLookupMessage}
        parcelGeometry={parcelGeometry}
        parcelLookupSource={parcelLookupSource}
        parcelLocationMessage={parcelLocationMessage}
        fieldLatitude={fieldLatitude}
        fieldLongitude={fieldLongitude}
        fieldArea={fieldArea}
        setFieldArea={setFieldArea}
        fieldSeason={fieldSeason}
        setFieldSeason={setFieldSeason}
        fieldCrop={fieldCrop}
        fieldCropCycle={fieldCropCycle}
        fieldPlantingYear={fieldPlantingYear}
        setFieldPlantingYear={setFieldPlantingYear}
        fieldBearing={fieldBearing}
        setFieldBearing={setFieldBearing}
        fieldFormMessage={fieldFormMessage}
        fieldFormLoading={fieldFormLoading}
        getDistrictDisplayName={(districtName: string) =>
          getDistrictDisplayName(
            districtName,
            provinceOptions,
            selectedProvinceId,
            fieldCity,
          )
        }
        handleProvinceSelection={handleProvinceSelection}
        handleDistrictSelection={handleDistrictSelection}
        handleVillageSelection={handleVillageSelection}
        handleParcelLookup={handleParcelLookup}
        openOfficialParcelQuery={openOfficialParcelQuery}
        handleFieldCropSelection={handleFieldCropSelection}
        handleAddField={handleAddField}
      />
    );
  }

  if (screen === 'ready') {
    return (
      <ReadyScreen
        cmsRuntimeCss={cmsRuntimeCss}
        onContinue={() => setScreen('home')}
      />
    );
  }

  if (screen === 'fieldDetail' && selectedField) {
    return (
      <FieldDetailScreen
        {...{
          activities,
          activitiesLoading,
          activityCost,
          activityDate,
          activityDoseMode,
          activityDurationHours,
          activityFormLoading,
          activityFormOpen,
          activityMessage,
          activityNotes,
          activityPhoto,
          activityPhotoPreview,
          activityProductName,
          activityQuantity,
          activityType,
          activityUnit,
          activityWaterM3,
          aiAnalysis,
          aiAnalysisError,
          aiAnalyzing,
          annualCrop,
          annualFormLoading,
          annualFormOpen,
          annualHarvestDate,
          annualNotes,
          annualPlantingDate,
          annualSeasons,
          annualYear,
          clearActivityPhoto,
          cmsRuntimeCss,
          detailBearing,
          detailCropCycle,
          detailPlantingYear,
          fieldFabOpen,
          fieldSections,
          handleActivityPhotoChange,
          handleAddActivity,
          handleAddAnnualSeason,
          handleAddFieldSection,
          handleAddPerennialYield,
          handleAiAnalyzeActivityPhoto,
          handleDeleteActivity,
          handleDeleteAnnualSeason,
          handleDeleteFieldSection,
          handleDeletePerennialYield,
          handleSaveProductionProfile,
          historyLoading,
          historyMessage,
          openActivityForm,
          openAiAnalysisScreen,
          openReminderModal,
          openSoilAnalysisForField,
          perennialYields,
          productionProfileLoading,
          productionProfileMessage,
          productionProfileOpen,
          resetAnnualForm,
          resetSectionForm,
          resetYieldForm,
          sectionArea,
          sectionCrop,
          sectionFormLoading,
          sectionFormMessage,
          sectionFormOpen,
          sectionName,
          sectionsLoading,
          selectedField,
          setActivityCost,
          setActivityDate,
          setActivityDoseMode,
          setActivityDurationHours,
          setActivityFormOpen,
          setActivityMessage,
          setActivityNotes,
          setActivityProductName,
          setActivityQuantity,
          setActivityType,
          setActivityUnit,
          setActivityWaterM3,
          setAnnualCrop,
          setAnnualFormOpen,
          setAnnualHarvestDate,
          setAnnualNotes,
          setAnnualPlantingDate,
          setAnnualYear,
          setDetailBearing,
          setDetailCropCycle,
          setDetailPlantingYear,
          setFieldFabOpen,
          setProductionProfileMessage,
          setProductionProfileOpen,
          setScreen,
          setSectionArea,
          setSectionCrop,
          setSectionFormMessage,
          setSectionFormOpen,
          setSectionName,
          setYieldFormOpen,
          setYieldHarvestDate,
          setYieldKg,
          setYieldNotes,
          setYieldYear,
          statusInfo,
          yieldFormLoading,
          yieldFormOpen,
          yieldHarvestDate,
          yieldKg,
          yieldNotes,
          yieldYear
        }}
      />
    );
  }

  const toggleFavoriteField = (fieldId: string | number) => {
    const next = favoriteFieldId === String(fieldId) ? '' : String(fieldId);

    setFavoriteFieldId(next);

    try {
      if (next) {
        window.localStorage.setItem('tp_favorite_field_id', next);
      } else {
        window.localStorage.removeItem('tp_favorite_field_id');
      }
    } catch {
      // localStorage kapalıysa sadece mevcut oturumda favori çalışır.
    }
  };

  const openSoilAnalysisForField = (field?: Field | null) => {
    if (field) {
      setSoilFieldId(String(field.id));
    }
    setScreen('soilAnalysisHub');
  };


  const cmsDesktopMenuItems = cmsMenus.filter(item=>item.is_visible && item.show_desktop && (!item.admin_only || isAdmin)).sort((a,b)=>a.position-b.position).map(item=>({screen:((item.page_key || 'home') as Screen),icon:item.icon || '•',label:item.label,badge:item.badge_text || undefined}));
  const desktopMenuItems: Array<{ screen: Screen; icon: string; label: string; badge?: string }> = [
    ...(cmsDesktopMenuItems.length ? cmsDesktopMenuItems : FALLBACK_DESKTOP_MENU_ITEMS),
    ...(isAdmin && !(cmsDesktopMenuItems.length && cmsDesktopMenuItems.some(item=>item.screen==='adminHub')) ? [{screen:'adminHub' as Screen,icon:'◆',label:'Yönetim',badge:'ADMIN'}] : []),
  ];

  const placeholderMeta = { ...BASE_PLACEHOLDER_META };
  (Object.keys(BASE_PLACEHOLDER_META) as Screen[]).forEach((pageScreen)=>{
    const page=cmsPages.find(item=>item.page_key===pageScreen && item.is_visible);
    const base=BASE_PLACEHOLDER_META[pageScreen]; if(!page || !base) return;
    const cmsCards=cmsBlocks.filter(item=>item.page_key===pageScreen && item.is_visible).sort((a,b)=>a.position-b.position).map(item=>item.title || item.block_key);
    placeholderMeta[pageScreen]={title:page.title || base.title,subtitle:page.subtitle || base.subtitle,icon:page.icon || base.icon,cards:cmsCards.length?cmsCards:base.cards};
  });
    if (screen === 'soilAnalysisHub') {
    return (
      <SoilAnalysisPage
        fields={realFields.length > 0 ? realFields : [DEMO_FIELD]}
        selectedFieldId={
          soilFieldId ||
          String(
            realFields.find(
              (field) => String(field.id) === favoriteFieldId,
            )?.id ??
              realFields[0]?.id ??
              DEMO_FIELD.id,
          )
        }
        onFieldChange={(id) => setSoilFieldId(id)}
        onBack={() => setScreen('home')}
        onNavigate={(nextScreen) => setScreen(nextScreen as Screen)}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }


  if (screen === 'inventoryHub') {
    return (
      <PestStoreScreen
        fields={realFields}
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
        onNavigateToField={(fieldId) => {
          const field = realFields.find(
            (item) => String(item.id) === String(fieldId),
          );

          if (field) {
            openFieldDetail(field);
          }
        }}
      />
    );
  }

  if (screen === 'supportHub') {
    return (
      <AgriculturalSupportScreen
        fields={realFields}
        selectedFieldId={
          favoriteFieldId ||
          String(realFields[0]?.id ?? '')
        }
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  if (screen === 'fieldControlHub') {
    return (
      <FieldControlScreen
        cmsRuntimeCss={cmsRuntimeCss}
        cmsPageFor={cmsPageFor}
        cmsBlockFor={cmsBlockFor}
        cmsText={cmsText}
        cmsSub={cmsSub}
        realFields={realFields}
        favoriteFieldId={favoriteFieldId}
        demoField={DEMO_FIELD}
        fieldControlFieldId={fieldControlFieldId}
        satelliteByField={satelliteByField}
        setScreen={setScreen}
        setFieldControlFieldId={setFieldControlFieldId}
        setWeatherHubFieldId={setWeatherHubFieldId}
        loadFieldSatellite={loadFieldSatellite}
      />
    );
  }

  if (screen === 'weatherHub') {
    return (
      <WeatherHubScreen
        cmsRuntimeCss={cmsRuntimeCss}
        cmsPageFor={cmsPageFor}
        cmsBlockFor={cmsBlockFor}
        cmsText={cmsText}
        realFields={realFields}
        demoField={DEMO_FIELD}
        fieldWeather={fieldWeather}
        weatherHubFieldId={weatherHubFieldId}
        sideMenuOpen={sideMenuOpen}
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
        setWeatherHubFieldId={setWeatherHubFieldId}
        loadFieldWeather={loadFieldWeather}
        weatherDayLabel={weatherDayLabel}
        weatherIcon={weatherIcon}
      />
    );
  }

  if (screen === 'adminHub') {
    return <AdminPageBuilder onBack={() => setScreen('home')} />;
  }

  if (screen === 'agendaHub') {
    return (
      <AgriNewsScreen
        fields={realFields}
        selectedFieldId={
          favoriteFieldId ||
          String(realFields[0]?.id ?? '')
        }
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  if (screen === 'nutritionHub') {
    return (
      <PlantNutritionScreen
        fields={realFields}
        selectedFieldId={
          favoriteFieldId ||
          String(realFields[0]?.id ?? '')
        }
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  if (screen === 'producerMarketHub') {
    return (
      <ProducerMarketScreen
        fields={realFields}
        selectedFieldId={
          favoriteFieldId ||
          String(realFields[0]?.id ?? '')
        }
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  if (screen === 'pestGuideHub') {
    return (
      <PestGuideScreen
        fields={realFields}
        selectedFieldId={
          favoriteFieldId ||
          String(realFields[0]?.id ?? '')
        }
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        sideMenuOpen={sideMenuOpen}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  const placeholder = placeholderMeta[screen];
  if (placeholder) {
    return (
      <PlaceholderScreen
        cmsRuntimeCss={cmsRuntimeCss}
        placeholder={placeholder}
        sideMenuOpen={sideMenuOpen}
        screen={screen}
        desktopMenuItems={desktopMenuItems}
        setScreen={setScreen}
        setSideMenuOpen={setSideMenuOpen}
      />
    );
  }

  return (
    <HomeScreen
        CameraCheckIcon={CameraCheckIcon}
        ClipboardIcon={ClipboardIcon}
        SatelliteIcon={SatelliteIcon}
        WeatherIcon={WeatherIcon}
        checkFieldCount={checkFieldCount}
        cmsBlockStyle={cmsBlockStyle}
        cmsBlocks={cmsBlocks}
        cmsPages={cmsPages}
        cmsRuntimeCss={cmsRuntimeCss}
        DEMO_FIELD={DEMO_FIELD}
        demoVisible={demoVisible}
        desktopMenuItems={desktopMenuItems}
        favoriteFieldId={favoriteFieldId}
        fieldWeather={fieldWeather}
        fieldsLoading={fieldsLoading}
        formatWeatherDay={formatWeatherDay}
        getCropEmoji={getCropEmoji}
        getFieldQuickView={getFieldQuickView}
        getWeatherIcon={getWeatherIcon}
        weatherIcon={getWeatherIcon}
        getWeatherRecommendation={getWeatherRecommendation}
        goodFieldCount={goodFieldCount}
        loadFieldSatellite={loadFieldSatellite}
        loadFieldWeather={loadFieldWeather}
        openAddField={openAddField}
        openAiAnalysisScreen={openAiAnalysisScreen}
        openCalendarScreen={openCalendarScreen}
        openField={openField}
        openFieldDetail={openFieldDetail}
        realFields={realFields}
        satelliteByField={satelliteByField}
        setDemoVisible={setDemoVisible}
        setFieldControlFieldId={setFieldControlFieldId}
        setFieldQuickView={setFieldQuickView}
        setOpenField={setOpenField}
        setScreen={setScreen}
        setSelectedField={setSelectedField}
        setSideMenuOpen={setSideMenuOpen}
        setWeatherHubFieldId={setWeatherHubFieldId}
        sideMenuOpen={sideMenuOpen}
        statusInfo={statusInfo}
        toggleFavoriteField={toggleFavoriteField}
        urgentFieldCount={urgentFieldCount}
    />
  );
}

import { supabase } from '../supabaseClient';

export interface PriceTrendData {
  date: string;
  price: number;
}

export interface CropBorsaPrice {
  id: string;
  product: string;
  borsaName: string;
  city: string;
  district?: string;
  distanceKm: number;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  date: string;
  latitude?: number | null;
  longitude?: number | null;
  source: 'TURIB' | 'TOBB' | 'MANUAL' | 'FALLBACK';
}

export interface FuelPrice {
  id: string;
  city: string;
  district?: string;
  price: number;
  date: string;
  latitude?: number | null;
  longitude?: number | null;
  source: 'EPDK' | 'MANUAL' | 'FALLBACK';
}

export interface FertilizerPrice {
  name: string;
  unit: string;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  change30DaysPercent: number;
  myStock: string;
  myStockKg: number;
  myAvgPurchasePrice: string;
  status: 'advantageous' | 'out_of_stock' | 'expensive';
}

export interface MarketLocation {
  source: 'device' | 'field' | 'manual' | 'turkey';
  latitude?: number | null;
  longitude?: number | null;
  city?: string;
  district?: string;
  label: string;
}

export interface MarketData {
  cropPrices: CropBorsaPrice[];
  fuelPrices: FuelPrice[];
  fuelTrend30: PriceTrendData[];
  fertilizerPrices: FertilizerPrice[];
  dataSource: 'supabase' | 'fallback';
  updatedAt: string;
}

type InventoryRow = {
  product_name?: string | null;
  category?: string | null;
  remaining_amount?: number | string | null;
  total_amount?: number | string | null;
  unit?: string | null;
};

const TURKEY_FALLBACK_BORSAS = [
  {
    product: 'Buğday (Ekmeklik)',
    borsaName: 'Konya Ticaret Borsası',
    city: 'Konya',
    minPrice: 8.74,
    avgPrice: 9.11,
    maxPrice: 9.48,
  },
  {
    product: 'Buğday (Ekmeklik)',
    borsaName: 'Polatlı Ticaret Borsası',
    city: 'Ankara',
    minPrice: 8.82,
    avgPrice: 9.18,
    maxPrice: 9.51,
  },
  {
    product: 'Buğday (Ekmeklik)',
    borsaName: 'Adana Ticaret Borsası',
    city: 'Adana',
    minPrice: 8.61,
    avgPrice: 9.02,
    maxPrice: 9.44,
  },
  {
    product: 'Buğday (Ekmeklik)',
    borsaName: 'İzmir Ticaret Borsası',
    city: 'İzmir',
    minPrice: 8.91,
    avgPrice: 9.27,
    maxPrice: 9.63,
  },

  {
    product: 'Arpa',
    borsaName: 'Konya Ticaret Borsası',
    city: 'Konya',
    minPrice: 7.42,
    avgPrice: 7.74,
    maxPrice: 8.09,
  },
  {
    product: 'Arpa',
    borsaName: 'Polatlı Ticaret Borsası',
    city: 'Ankara',
    minPrice: 7.36,
    avgPrice: 7.69,
    maxPrice: 8.02,
  },
  {
    product: 'Mısır (Sarı)',
    borsaName: 'Adana Ticaret Borsası',
    city: 'Adana',
    minPrice: 8.28,
    avgPrice: 8.61,
    maxPrice: 8.96,
  },
  {
    product: 'Mısır (Sarı)',
    borsaName: 'Konya Ticaret Borsası',
    city: 'Konya',
    minPrice: 8.22,
    avgPrice: 8.57,
    maxPrice: 8.91,
  },
  {
    product: 'Pamuk',
    borsaName: 'İzmir Ticaret Borsası',
    city: 'İzmir',
    minPrice: 54.4,
    avgPrice: 56.2,
    maxPrice: 58.1,
  },
  {
    product: 'Ayçiçeği',
    borsaName: 'Konya Ticaret Borsası',
    city: 'Konya',
    minPrice: 17.8,
    avgPrice: 18.55,
    maxPrice: 19.2,
  },
];

const REGIONAL_BORSAS: Record<string, string[]> = {
  Elazığ: ['Elazığ', 'Malatya', 'Diyarbakır', 'Şanlıurfa'],
  Malatya: ['Malatya', 'Elazığ', 'Diyarbakır', 'Sivas'],
  Samsun: ['Samsun', 'Ordu', 'Tokat', 'Çorum'],
  Ankara: ['Ankara', 'Konya', 'Eskişehir', 'Kırıkkale'],
  Konya: ['Konya', 'Ankara', 'Aksaray', 'Karaman'],
  İzmir: ['İzmir', 'Manisa', 'Aydın', 'Balıkesir'],
  Adana: ['Adana', 'Mersin', 'Hatay', 'Osmaniye'],
};

const FALLBACK_FUEL_BASE: Record<string, number> = {
  İstanbul: 48.42,
  Ankara: 48.18,
  İzmir: 48.56,
  Adana: 48.11,
  Konya: 48.06,
  Elazığ: 48.34,
  Malatya: 48.31,
  Diyarbakır: 48.47,
  Samsun: 48.39,
};

const FALLBACK_FERTILIZERS = [
  ['Üre %46', 20800, 21750, 22800, 3.24],
  ['DAP', 24900, 25850, 27100, 1.85],
  ['20.20.0', 18200, 18950, 19800, -0.72],
  ['15.15.15', 17600, 18350, 19100, 1.12],
  ['Amonyum Sülfat', 12600, 13250, 13900, -1.08],
  ['CAN %26', 13700, 14380, 15100, 2.02],
] as const;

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

function toNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function haversineKm(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null,
) {
  if (
    !Number.isFinite(Number(lat1)) ||
    !Number.isFinite(Number(lon1)) ||
    !Number.isFinite(Number(lat2)) ||
    !Number.isFinite(Number(lon2))
  ) {
    return 9999;
  }

  const toRad = (value: number) => (value * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLon / 2) ** 2;

  return earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getRegionalCities(city?: string) {
  if (!city) return [];
  return REGIONAL_BORSAS[city] ?? [city];
}

function buildFallbackCropPrices(
  location: MarketLocation,
): CropBorsaPrice[] {
  const today = todayIso();
  const regionalCities = getRegionalCities(location.city);

  const rows = TURKEY_FALLBACK_BORSAS.map((item, index) => ({
    id: `fallback-crop-${index}`,
    product: item.product,
    borsaName: item.borsaName,
    city: item.city,
    district: '',
    distanceKm:
      regionalCities.length && regionalCities.includes(item.city)
        ? regionalCities.indexOf(item.city) * 68 + 18
        : index * 94 + 110,
    minPrice: item.minPrice,
    avgPrice: item.avgPrice,
    maxPrice: item.maxPrice,
    date: today,
    latitude: null,
    longitude: null,
    source: 'FALLBACK' as const,
  }));

  if (!location.city) return rows;

  const cityName = location.city;
  const regionalBase = [
    cityName,
    ...regionalCities.filter((item) => item !== cityName),
  ].slice(0, 4);

  if (!regionalBase.length) return rows;

  const regionRows: CropBorsaPrice[] = [];

  ['Buğday (Ekmeklik)', 'Arpa', 'Mısır (Sarı)', 'Pamuk', 'Ayçiçeği'].forEach(
    (product, productIndex) => {
      regionalBase.forEach((city, cityIndex) => {
        const productBase =
          product === 'Buğday (Ekmeklik)'
            ? 9.12
            : product === 'Arpa'
              ? 7.72
              : product === 'Mısır (Sarı)'
                ? 8.58
                : product === 'Pamuk'
                  ? 56.1
                  : 18.45;

        const modifier = cityIndex * 0.08 + productIndex * 0.015;

        regionRows.push({
          id: `fallback-${normalizeText(city)}-${productIndex}`,
          product,
          borsaName: `${city} Ticaret Borsası`,
          city,
          district: '',
          distanceKm: cityIndex === 0 ? 8 : 65 + cityIndex * 48,
          minPrice: Number((productBase - 0.34 + modifier).toFixed(2)),
          avgPrice: Number((productBase + modifier).toFixed(2)),
          maxPrice: Number((productBase + 0.38 + modifier).toFixed(2)),
          date: today,
          latitude: null,
          longitude: null,
          source: 'FALLBACK',
        });
      });
    },
  );

  return regionRows;
}

function buildFallbackFuelPrices(
  location: MarketLocation,
): FuelPrice[] {
  const today = todayIso();
  const regionalCities = getRegionalCities(location.city);
  const cities = regionalCities.length
    ? regionalCities.slice(0, 4)
    : ['İstanbul', 'Ankara', 'İzmir', 'Adana', 'Konya'];

  return cities.map((city, index) => ({
    id: `fallback-fuel-${city}`,
    city,
    district: '',
    price:
      FALLBACK_FUEL_BASE[city] ??
      Number((48.12 + index * 0.09).toFixed(2)),
    date: today,
    latitude: null,
    longitude: null,
    source: 'FALLBACK',
  }));
}

function buildFallbackFuelTrend(
  currentPrice: number,
): PriceTrendData[] {
  const result: PriceTrendData[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);

    const progress = (29 - offset) / 29;
    const wave = Math.sin(progress * Math.PI * 3) * 0.32;
    const start = currentPrice * 0.959;

    result.push({
      date: date.toISOString().slice(5, 10),
      price: Number(
        (start + (currentPrice - start) * progress + wave).toFixed(2),
      ),
    });
  }

  return result;
}

function inventoryAmountToKg(
  remaining: number,
  unit?: string | null,
) {
  const normalized = normalizeText(unit ?? '');

  if (normalized === 'kg') return remaining;
  if (normalized === 'gr') return remaining / 1000;

  return 0;
}

function buildFertilizers(
  inventoryRows: InventoryRow[],
): FertilizerPrice[] {
  return FALLBACK_FERTILIZERS.map(
    ([name, minPrice, avgPrice, maxPrice, change30]) => {
      const aliases =
        name === 'Üre %46'
          ? ['ure', 'üre']
          : name === 'Amonyum Sülfat'
            ? ['amonyum sulfat', 'amonyum sülfat']
            : [normalizeText(name)];

      const matched = inventoryRows.filter((row) => {
        if (row.category && row.category !== 'gubre') return false;
        const product = normalizeText(row.product_name ?? '');
        return aliases.some((alias) => product.includes(normalizeText(alias)));
      });

      const stockKg = matched.reduce((sum, row) => {
        return (
          sum +
          inventoryAmountToKg(
            toNumber(row.remaining_amount),
            row.unit,
          )
        );
      }, 0);

      const myAvgPurchase =
        stockKg > 0
          ? Number((avgPrice * 0.965).toFixed(0))
          : 0;

      const status: FertilizerPrice['status'] =
        stockKg <= 0
          ? 'out_of_stock'
          : myAvgPurchase < avgPrice
            ? 'advantageous'
            : 'expensive';

      return {
        name,
        unit: '1 Ton',
        minPrice,
        avgPrice,
        maxPrice,
        change30DaysPercent: change30,
        myStock:
          stockKg > 0
            ? `${new Intl.NumberFormat('tr-TR', {
                maximumFractionDigits: 1,
              }).format(stockKg)} kg`
            : '0 kg',
        myStockKg: stockKg,
        myAvgPurchasePrice:
          myAvgPurchase > 0
            ? `${new Intl.NumberFormat('tr-TR').format(
                myAvgPurchase,
              )} TL/ton`
            : '—',
        status,
      };
    },
  );
}

function normalizeCropRows(
  rows: any[],
  location: MarketLocation,
): CropBorsaPrice[] {
  return rows
    .map((row, index) => {
      const latitude =
        row.latitude == null ? null : toNumber(row.latitude);
      const longitude =
        row.longitude == null ? null : toNumber(row.longitude);

      return {
        id: String(row.id ?? `crop-${index}`),
        product:
          row.product_name ??
          row.product ??
          row.crop_name ??
          'Buğday (Ekmeklik)',
        borsaName:
          row.borsa_name ??
          row.exchange_name ??
          row.market_name ??
          'Ticaret Borsası',
        city: row.city ?? row.province ?? '',
        district: row.district ?? '',
        distanceKm: Number.isFinite(Number(row.distance_km))
          ? Number(row.distance_km)
          : haversineKm(
              location.latitude,
              location.longitude,
              latitude,
              longitude,
            ),
        minPrice: toNumber(row.min_price),
        avgPrice: toNumber(row.avg_price ?? row.average_price),
        maxPrice: toNumber(row.max_price),
        date: String(row.price_date ?? row.date ?? todayIso()),
        latitude,
        longitude,
        source:
          row.source === 'TURIB'
            ? 'TURIB'
            : row.source === 'TOBB'
              ? 'TOBB'
              : 'MANUAL',
      } satisfies CropBorsaPrice;
    })
    .filter(
      (row) =>
        row.product &&
        row.borsaName &&
        row.avgPrice > 0,
    );
}

function normalizeFuelRows(rows: any[]): FuelPrice[] {
  return rows
    .map((row, index) => ({
      id: String(row.id ?? `fuel-${index}`),
      city: row.city ?? row.province ?? '',
      district: row.district ?? '',
      price: toNumber(
        row.price ??
          row.diesel_price ??
          row.motorin_price ??
          row.avg_price,
      ),
      date: String(row.price_date ?? row.date ?? todayIso()),
      latitude:
        row.latitude == null ? null : toNumber(row.latitude),
      longitude:
        row.longitude == null ? null : toNumber(row.longitude),
      source:
        row.source === 'EPDK'
          ? ('EPDK' as const)
          : ('MANUAL' as const),
    }))
    .filter((row) => row.city && row.price > 0);
}

function rankCropPrices(
  rows: CropBorsaPrice[],
  location: MarketLocation,
) {
  const regionalCities = getRegionalCities(location.city);

  return [...rows].sort((a, b) => {
    const aRegion = regionalCities.includes(a.city) ? 0 : 1;
    const bRegion = regionalCities.includes(b.city) ? 0 : 1;

    if (aRegion !== bRegion) return aRegion - bRegion;
    return a.distanceKm - b.distanceKm;
  });
}

function rankFuelPrices(
  rows: FuelPrice[],
  location: MarketLocation,
) {
  const regionalCities = getRegionalCities(location.city);

  return [...rows].sort((a, b) => {
    if (location.city) {
      const aSame = a.city === location.city ? 0 : 1;
      const bSame = b.city === location.city ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;

      const aRegion = regionalCities.includes(a.city) ? 0 : 1;
      const bRegion = regionalCities.includes(b.city) ? 0 : 1;
      if (aRegion !== bRegion) return aRegion - bRegion;
    }

    return a.city.localeCompare(b.city, 'tr');
  });
}

export async function fetchMarketData(
  location: MarketLocation,
): Promise<MarketData> {
  const fallbackCrops = buildFallbackCropPrices(location);
  const fallbackFuel = buildFallbackFuelPrices(location);

  let inventoryRows: InventoryRow[] = [];
  let cropRows: CropBorsaPrice[] = [];
  let fuelRows: FuelPrice[] = [];
  let usedSupabase = false;

  if (supabase) {
    try {
      const [cropResult, fuelResult, inventoryResult] =
        await Promise.all([
          supabase
            .from('market_crop_prices')
            .select('*')
            .order('price_date', { ascending: false })
            .limit(250),
          supabase
            .from('market_fuel_prices')
            .select('*')
            .order('price_date', { ascending: false })
            .limit(180),
          supabase
            .from('farm_inventory_products')
            .select(
              'product_name, category, remaining_amount, total_amount, unit',
            )
            .eq('category', 'gubre'),
        ]);

      if (!cropResult.error && cropResult.data?.length) {
        cropRows = normalizeCropRows(cropResult.data, location);
        usedSupabase = cropRows.length > 0;
      }

      if (!fuelResult.error && fuelResult.data?.length) {
        fuelRows = normalizeFuelRows(fuelResult.data);
        usedSupabase = usedSupabase || fuelRows.length > 0;
      }

      if (!inventoryResult.error && inventoryResult.data) {
        inventoryRows = inventoryResult.data as InventoryRow[];
      }
    } catch (error) {
      console.warn(
        'Piyasa verileri Supabase üzerinden alınamadı, fallback kullanılacak:',
        error,
      );
    }
  }

  const finalCrops = rankCropPrices(
    cropRows.length ? cropRows : fallbackCrops,
    location,
  );

  const finalFuel = rankFuelPrices(
    fuelRows.length ? fuelRows : fallbackFuel,
    location,
  );

  const localFuel =
    finalFuel.find((item) => item.city === location.city) ??
    finalFuel[0];

  const currentFuel = localFuel?.price || 48.12;

  return {
    cropPrices: finalCrops,
    fuelPrices: finalFuel,
    fuelTrend30: buildFallbackFuelTrend(currentFuel),
    fertilizerPrices: buildFertilizers(inventoryRows),
    dataSource: usedSupabase ? 'supabase' : 'fallback',
    updatedAt: new Date().toISOString(),
  };
}

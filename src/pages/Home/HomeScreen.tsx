import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import './HomeScreen.css';
import {
  clearLastAward,
  getNextFieldGate,
  useGamificationStore,
} from '../../gamification/useGamificationStore';

type HomeScreenProps = Record<string, any>;

const HOME_SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Tiles © Esri',
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'home-satellite-base',
      type: 'raster',
      source: 'satellite',
      minzoom: 0,
      maxzoom: 19,
      paint: {
        'raster-saturation': -0.08,
        'raster-contrast': 0.06,
        'raster-brightness-min': 0.02,
        'raster-brightness-max': 0.93,
      },
    },
  ],
};

type BBox = [number, number, number, number];

function validBBox(value: unknown): BBox | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const numbers = value.map(Number);
  if (!numbers.every(Number.isFinite)) return null;

  const [west, south, east, north] = numbers;
  if (west >= east || south >= north) return null;

  return [west, south, east, north];
}

function bboxFromGeometry(parcelGeometry: any): BBox | null {
  const geometry = parcelGeometry?.geometry ?? parcelGeometry;
  const coordinates = geometry?.coordinates;

  if (!coordinates) return null;

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  const visit = (value: any) => {
    if (
      Array.isArray(value) &&
      value.length >= 2 &&
      typeof value[0] === 'number' &&
      typeof value[1] === 'number'
    ) {
      const lng = Number(value[0]);
      const lat = Number(value[1]);

      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        west = Math.min(west, lng);
        south = Math.min(south, lat);
        east = Math.max(east, lng);
        north = Math.max(north, lat);
      }
      return;
    }

    if (Array.isArray(value)) {
      value.forEach(visit);
    }
  };

  visit(coordinates);

  if (![west, south, east, north].every(Number.isFinite)) return null;
  if (west >= east || south >= north) return null;

  return [west, south, east, north];
}

function imageCoordinatesFromBBox(
  bbox: BBox | null,
): [[number, number], [number, number], [number, number], [number, number]] | null {
  if (!bbox) return null;

  const [west, south, east, north] = bbox;

  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
}


type LngLatTuple = [number, number];

function parcelRingsFromGeometry(parcelGeometry: any): LngLatTuple[][] {
  const geometry =
    parcelGeometry?.type === 'Feature'
      ? parcelGeometry.geometry
      : parcelGeometry?.geometry ?? parcelGeometry;

  if (!geometry) return [];

  const cleanRing = (ring: any): LngLatTuple[] => {
    if (!Array.isArray(ring)) return [];

    return ring
      .filter(
        (point: any) =>
          Array.isArray(point) &&
          point.length >= 2 &&
          Number.isFinite(Number(point[0])) &&
          Number.isFinite(Number(point[1])),
      )
      .map(
        (point: any) =>
          [Number(point[0]), Number(point[1])] as LngLatTuple,
      );
  };

  if (geometry.type === 'Polygon') {
    return Array.isArray(geometry.coordinates)
      ? geometry.coordinates.map(cleanRing).filter((ring: LngLatTuple[]) => ring.length >= 3)
      : [];
  }

  if (geometry.type === 'MultiPolygon') {
    return Array.isArray(geometry.coordinates)
      ? geometry.coordinates
          .flatMap((polygon: any) =>
            Array.isArray(polygon) ? polygon.map(cleanRing) : [],
          )
          .filter((ring: LngLatTuple[]) => ring.length >= 3)
      : [];
  }

  if (parcelGeometry?.type === 'FeatureCollection') {
    return parcelGeometry.features.flatMap((feature: any) =>
      parcelRingsFromGeometry(feature),
    );
  }

  return [];
}

type ProjectedHealthOverlay = {
  width: number;
  height: number;
  pathD: string;
  imageX: number;
  imageY: number;
  imageWidth: number;
  imageHeight: number;
};

function buildProjectedHealthOverlay(
  map: MapLibreMap,
  container: HTMLDivElement,
  parcelGeometry: any,
  bbox: BBox | null,
): ProjectedHealthOverlay | null {
  const rings = parcelRingsFromGeometry(parcelGeometry);
  if (!rings.length || !bbox) return null;

  const pathD = rings
    .map((ring) => {
      const points = ring.map(([lng, lat]) => map.project([lng, lat]));
      if (!points.length) return '';

      return [
        `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`,
        ...points
          .slice(1)
          .map((point) => `L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`),
        'Z',
      ].join(' ');
    })
    .filter(Boolean)
    .join(' ');

  if (!pathD) return null;

  const [west, south, east, north] = bbox;
  const northWest = map.project([west, north]);
  const southEast = map.project([east, south]);

  const rect = container.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);

  return {
    width,
    height,
    pathD,
    imageX: northWest.x,
    imageY: northWest.y,
    imageWidth: Math.max(1, southEast.x - northWest.x),
    imageHeight: Math.max(1, southEast.y - northWest.y),
  };
}


const HOME_SATELLITE_CACHE_PREFIX = 'tp_home_satellite_cache_v1:';

function readHomeSatelliteCache(fieldId: string) {
  if (!fieldId) return null;

  try {
    const raw = window.localStorage.getItem(
      `${HOME_SATELLITE_CACHE_PREFIX}${fieldId}`,
    );

    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (!parsed?.data?.ndviImage) return null;

    return parsed.data;
  } catch {
    return null;
  }
}

function writeHomeSatelliteCache(fieldId: string, data: any) {
  if (!fieldId || !data?.ndviImage) return;

  try {
    window.localStorage.setItem(
      `${HOME_SATELLITE_CACHE_PREFIX}${fieldId}`,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        data,
      }),
    );
  } catch {
    // Cache is best-effort only.
  }
}

/**
 * Edge Function NDVI PNG'sinde parsel dışı alan siyah gelebiliyor.
 * Siyah / nötr koyu pikselleri şeffaflaştırıp gerçek uydu haritasını görünür bırakır.
 * Veri renklerini değiştirmez; yalnızca sunum maskesini temizler.
 */
type HealthPaletteKey = 'ziraat' | 'dogal' | 'isi' | 'kontrast';
type HealthIntensity = 'soft' | 'balanced' | 'strong';

const HEALTH_PALETTES: Record<
  HealthPaletteKey,
  {
    label: string;
    colors: string[];
  }
> = {
  ziraat: {
    label: 'Zirai',
    colors: [
      '#743B3A',
      '#8A473E',
      '#9D5942',
      '#AE7048',
      '#B08A4E',
      '#9A9955',
      '#7C8F59',
      '#5B7D56',
      '#3C694D',
    ],
  },
  dogal: {
    label: 'Doğal',
    colors: [
      '#67413A',
      '#7D5140',
      '#946346',
      '#A3794C',
      '#A69054',
      '#90945B',
      '#71865A',
      '#557557',
      '#3A644D',
    ],
  },
  isi: {
    label: 'Isı',
    colors: [
      '#EF4444',
      '#FACC15',
      '#84CC16',
      '#15803D',
    ],
  },
  kontrast: {
    label: 'Kontrast',
    colors: [
      '#642F36',
      '#82373B',
      '#A2443C',
      '#BE603B',
      '#CC843F',
      '#C7A642',
      '#9BA846',
      '#658A4D',
      '#2F6847',
    ],
  },
};

const HEALTH_INTENSITY_OPACITY: Record<HealthIntensity, number> = {
  soft: 0.58,
  balanced: 0.65,
  strong: 0.70,
};

async function makeSmoothNdviHeatmap(
  imageUrl: string,
  paletteKey: HealthPaletteKey,
  bbox: BBox | null,
  parcelGeometry: any,
): Promise<string | null> {
  if (!imageUrl) return null;

  const palette = HEALTH_PALETTES[paletteKey].colors;

  const hexToRgb = (hex: string) => {
    const value = hex.replace('#', '');
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16),
    };
  };

  const paletteRgb = palette.map(hexToRgb);
  const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

  const mixRgb = (
    a: { r: number; g: number; b: number },
    b: { r: number; g: number; b: number },
    t: number,
  ) => ({
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  });

  const paletteColorAt = (score: number) => {
    const scaled = clamp01(score) * (paletteRgb.length - 1);
    const leftIndex = Math.floor(scaled);
    const rightIndex = Math.min(paletteRgb.length - 1, leftIndex + 1);
    return mixRgb(
      paletteRgb[leftIndex],
      paletteRgb[rightIndex],
      scaled - leftIndex,
    );
  };

  const rgbToHue = (r: number, g: number, b: number) => {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;

    if (delta === 0) return 0;

    let hue = 0;

    if (max === rn) {
      hue = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      hue = 60 * ((bn - rn) / delta + 2);
    } else {
      hue = 60 * ((rn - gn) / delta + 4);
    }

    return hue < 0 ? hue + 360 : hue;
  };

  const sourceHealthScore = (r: number, g: number, b: number) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const saturation = max === 0 ? 0 : chroma / max;
    const hue = rgbToHue(r, g, b);

    let hueScore = 0.5;

    // Typical rendered NDVI palette: red -> yellow -> green.
    if (hue >= 330 || hue < 8) {
      hueScore = 0.02;
    } else if (hue <= 145) {
      hueScore = clamp01(hue / 130);
    } else if (hue <= 190) {
      hueScore = 1;
    } else {
      hueScore = clamp01((g - r + 170) / 340);
    }

    const ngrdi = (g - r) / Math.max(1, g + r);
    const channelScore = clamp01((ngrdi + 0.42) / 0.84);
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    if (saturation < 0.08) {
      return clamp01(luminance * 0.35 + channelScore * 0.65);
    }

    return clamp01(hueScore * 0.80 + channelScore * 0.20);
  };

  const percentile = (sorted: number[], p: number) => {
    if (!sorted.length) return 0;
    const index = Math.max(
      0,
      Math.min(sorted.length - 1, Math.round((sorted.length - 1) * p)),
    );
    return sorted[index];
  };

  const gaussianKernel = (radius: number, sigma: number) => {
    const kernel: number[] = [];
    let total = 0;

    for (let i = -radius; i <= radius; i += 1) {
      const value = Math.exp(-(i * i) / (2 * sigma * sigma));
      kernel.push(value);
      total += value;
    }

    return kernel.map((value) => value / total);
  };

  const gaussianBlurMasked = (
    scores: Float32Array,
    weights: Float32Array,
    width: number,
    height: number,
  ) => {
    // Sentinel cells are intentionally softened at scalar-value level,
    // before colors are assigned. This gives a true smooth heatmap look.
    const radius = 3;
    const kernel = gaussianKernel(radius, 1.75);

    const horizontalValue = new Float32Array(scores.length);
    const horizontalWeight = new Float32Array(scores.length);
    const output = new Float32Array(scores.length);
    const outputWeight = new Float32Array(scores.length);

    for (let y = 0; y < height; y += 1) {
      const row = y * width;

      for (let x = 0; x < width; x += 1) {
        let valueSum = 0;
        let weightSum = 0;

        for (let k = -radius; k <= radius; k += 1) {
          const sx = Math.max(0, Math.min(width - 1, x + k));
          const index = row + sx;
          const gaussian = kernel[k + radius] * weights[index];

          valueSum += scores[index] * gaussian;
          weightSum += gaussian;
        }

        const index = row + x;
        horizontalValue[index] = weightSum > 0 ? valueSum / weightSum : 0;
        horizontalWeight[index] = weightSum > 0 ? 1 : 0;
      }
    }

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let valueSum = 0;
        let weightSum = 0;

        for (let k = -radius; k <= radius; k += 1) {
          const sy = Math.max(0, Math.min(height - 1, y + k));
          const index = sy * width + x;
          const gaussian = kernel[k + radius] * horizontalWeight[index];

          valueSum += horizontalValue[index] * gaussian;
          weightSum += gaussian;
        }

        const index = y * width + x;
        output[index] = weightSum > 0 ? valueSum / weightSum : 0;
        outputWeight[index] = weightSum > 0 ? 1 : 0;
      }
    }

    return { scores: output, weights: outputWeight };
  };

  const geometryObjects = (value: any): any[] => {
    if (!value) return [];

    if (value.type === 'FeatureCollection') {
      return (value.features ?? []).flatMap((feature: any) =>
        geometryObjects(feature),
      );
    }

    if (value.type === 'Feature') {
      return geometryObjects(value.geometry);
    }

    if (value.type === 'Polygon' || value.type === 'MultiPolygon') {
      return [value];
    }

    if (value.geometry) {
      return geometryObjects(value.geometry);
    }

    return [];
  };

  const applyParcelClip = (
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
  ) => {
    if (!bbox || !parcelGeometry) return;

    const [west, south, east, north] = bbox;
    const spanX = east - west;
    const spanY = north - south;

    if (spanX <= 0 || spanY <= 0) return;

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = width;
    maskCanvas.height = height;

    const maskContext = maskCanvas.getContext('2d');
    if (!maskContext) return;

    const pointToPixel = (point: any): [number, number] | null => {
      if (!Array.isArray(point) || point.length < 2) return null;

      const lng = Number(point[0]);
      const lat = Number(point[1]);

      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;

      return [
        ((lng - west) / spanX) * width,
        ((north - lat) / spanY) * height,
      ];
    };

    const traceRing = (ring: any[]) => {
      let started = false;

      ring.forEach((point) => {
        const pixel = pointToPixel(point);
        if (!pixel) return;

        if (!started) {
          maskContext.moveTo(pixel[0], pixel[1]);
          started = true;
        } else {
          maskContext.lineTo(pixel[0], pixel[1]);
        }
      });

      if (started) maskContext.closePath();
    };

    maskContext.beginPath();

    geometryObjects(parcelGeometry).forEach((geometry) => {
      if (geometry.type === 'Polygon') {
        (geometry.coordinates ?? []).forEach(traceRing);
      } else if (geometry.type === 'MultiPolygon') {
        (geometry.coordinates ?? []).forEach((polygon: any[]) =>
          polygon.forEach(traceRing),
        );
      }
    });

    maskContext.fillStyle = '#fff';
    maskContext.fill('evenodd');

    context.save();
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(maskCanvas, 0, 0);
    context.restore();
  };

  return await new Promise((resolve) => {
    const image = new Image();

    if (!imageUrl.startsWith('data:')) {
      image.crossOrigin = 'anonymous';
    }

    image.onload = () => {
      try {
        const sourceWidth = image.naturalWidth || image.width;
        const sourceHeight = image.naturalHeight || image.height;

        if (!sourceWidth || !sourceHeight) {
          resolve(null);
          return;
        }

        const sourceCanvas = document.createElement('canvas');
        sourceCanvas.width = sourceWidth;
        sourceCanvas.height = sourceHeight;

        const sourceContext = sourceCanvas.getContext('2d', {
          willReadFrequently: true,
        });

        if (!sourceContext) {
          resolve(null);
          return;
        }

        sourceContext.drawImage(image, 0, 0);

        const pixels = sourceContext.getImageData(
          0,
          0,
          sourceWidth,
          sourceHeight,
        );

        const values = pixels.data;
        const scores = new Float32Array(sourceWidth * sourceHeight);
        const weights = new Float32Array(sourceWidth * sourceHeight);
        const validScores: number[] = [];

        for (
          let index = 0, pixel = 0;
          index < values.length;
          index += 4, pixel += 1
        ) {
          const red = values[index];
          const green = values[index + 1];
          const blue = values[index + 2];

          const max = Math.max(red, green, blue);
          const min = Math.min(red, green, blue);
          const chroma = max - min;

          // Edge Function can return black/no-data outside the parcel.
          const isNoData =
            max < 38 ||
            (max < 74 && chroma < 18) ||
            values[index + 3] < 10;

          if (isNoData) {
            scores[pixel] = 0;
            weights[pixel] = 0;
            continue;
          }

          const score = sourceHealthScore(red, green, blue);
          scores[pixel] = score;
          weights[pixel] = 1;
          validScores.push(score);
        }

        if (!validScores.length) {
          resolve(null);
          return;
        }

        const sortedScores = [...validScores].sort((a, b) => a - b);
        const p04 = percentile(sortedScores, 0.04);
        const p96 = percentile(sortedScores, 0.96);
        const spread = Math.max(0.0001, p96 - p04);

        // Normalize contrast before Gaussian smoothing.
        if (spread >= 0.035) {
          for (let i = 0; i < scores.length; i += 1) {
            if (weights[i] <= 0) continue;
            scores[i] = clamp01((scores[i] - p04) / spread);
          }
        }

        const blurred = gaussianBlurMasked(
          scores,
          weights,
          sourceWidth,
          sourceHeight,
        );

        const heatCanvas = document.createElement('canvas');
        heatCanvas.width = sourceWidth;
        heatCanvas.height = sourceHeight;
        const heatContext = heatCanvas.getContext('2d');

        if (!heatContext) {
          resolve(null);
          return;
        }

        const heatPixels = heatContext.createImageData(
          sourceWidth,
          sourceHeight,
        );

        for (let pixel = 0; pixel < blurred.scores.length; pixel += 1) {
          const index = pixel * 4;

          if (blurred.weights[pixel] <= 0) {
            heatPixels.data[index + 3] = 0;
            continue;
          }

          let score = clamp01(blurred.scores[pixel]);

          // Smoothstep prevents banding and keeps transitions organic.
          score = score * score * (3 - 2 * score);

          const color = paletteColorAt(score);

          heatPixels.data[index] = color.r;
          heatPixels.data[index + 1] = color.g;
          heatPixels.data[index + 2] = color.b;
          heatPixels.data[index + 3] = 235;
        }

        heatContext.putImageData(heatPixels, 0, 0);

        // 4x high-quality interpolation removes visible Sentinel raster cells.
        const maxOutputSide = 2304;
        const preferredScale = 4;
        const scale = Math.max(
          1,
          Math.min(
            preferredScale,
            maxOutputSide / sourceWidth,
            maxOutputSide / sourceHeight,
          ),
        );

        const outputWidth = Math.max(1, Math.round(sourceWidth * scale));
        const outputHeight = Math.max(1, Math.round(sourceHeight * scale));

        const upscaleCanvas = document.createElement('canvas');
        upscaleCanvas.width = outputWidth;
        upscaleCanvas.height = outputHeight;
        const upscaleContext = upscaleCanvas.getContext('2d');

        if (!upscaleContext) {
          resolve(heatCanvas.toDataURL('image/png'));
          return;
        }

        upscaleContext.imageSmoothingEnabled = true;
        upscaleContext.imageSmoothingQuality = 'high';
        upscaleContext.drawImage(
          heatCanvas,
          0,
          0,
          sourceWidth,
          sourceHeight,
          0,
          0,
          outputWidth,
          outputHeight,
        );

        // Real visual Gaussian-like finishing pass on the interpolated image.
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = outputWidth;
        finalCanvas.height = outputHeight;
        const finalContext = finalCanvas.getContext('2d');

        if (!finalContext) {
          resolve(upscaleCanvas.toDataURL('image/png'));
          return;
        }

        finalContext.imageSmoothingEnabled = true;
        finalContext.imageSmoothingQuality = 'high';
        finalContext.filter = `blur(${scale > 1 ? 2.4 : 1.2}px)`;
        finalContext.drawImage(upscaleCanvas, 0, 0);
        finalContext.filter = 'none';

        // Restore a small amount of local detail so the heatmap stays informative.
        finalContext.globalAlpha = 0.22;
        finalContext.drawImage(upscaleCanvas, 0, 0);
        finalContext.globalAlpha = 1;

        // Hard clip after blur: absolutely no heatmap color can leave the parcel.
        applyParcelClip(finalContext, outputWidth, outputHeight);

        resolve(finalCanvas.toDataURL('image/png'));
      } catch (error) {
        console.warn('Smooth NDVI katmanı hazırlanamadı:', error);
        resolve(null);
      }
    };

    image.onerror = () => resolve(null);
    image.src = imageUrl;
  });
}
function HomeHealthMap({
  data,
  parcelGeometry,
  height = 420,
  healthVisible = true,
  paletteKey = 'ziraat',
  intensity = 'balanced',
}: {
  data: any;
  parcelGeometry?: any;
  height?: number;
  healthVisible?: boolean;
  paletteKey?: HealthPaletteKey;
  intensity?: HealthIntensity;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const clipIdRef = useRef(
    `tp-home-field-clip-${Math.random().toString(36).slice(2)}`,
  );
  const blurIdRef = useRef(
    `tp-home-field-blur-${Math.random().toString(36).slice(2)}`,
  );

  const [transparentNdvi, setTransparentNdvi] = useState<string | null>(null);
  const [projectedOverlay, setProjectedOverlay] =
    useState<ProjectedHealthOverlay | null>(null);

  const bbox = useMemo(
    () => validBBox(data?.bbox) ?? bboxFromGeometry(parcelGeometry),
    [data?.bbox, parcelGeometry],
  );

  useEffect(() => {
    let cancelled = false;

    if (!data?.ndviImage) {
      setTransparentNdvi(null);
      return () => {
        cancelled = true;
      };
    }

    void makeSmoothNdviHeatmap(
      data.ndviImage,
      paletteKey,
      bbox,
      parcelGeometry,
    ).then((result) => {
      if (!cancelled) setTransparentNdvi(result);
    });

    return () => {
      cancelled = true;
    };
  }, [
    data?.ndviImage,
    paletteKey,
    bbox?.[0],
    bbox?.[1],
    bbox?.[2],
    bbox?.[3],
    parcelGeometry,
  ]);

  useEffect(() => {
    if (!containerRef.current) return;

    const center: [number, number] = bbox
      ? [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2]
      : [35.2433, 38.9637];

    let map: MapLibreMap;

    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: HOME_SATELLITE_STYLE,
        center,
        zoom: bbox ? 15 : 6,
        minZoom: 2,
        maxZoom: 19,
        attributionControl: false,
        pitchWithRotate: false,
        dragRotate: false,
        touchPitch: false,
      });
    } catch (error) {
      console.error('Ana sayfa sağlık haritası başlatılamadı:', error);
      return;
    }

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: false,
        visualizePitch: false,
      }),
      'top-left',
    );

    const updateProjectedOverlay = () => {
      const container = containerRef.current;
      if (!container || !mapRef.current) return;

      setProjectedOverlay(
        buildProjectedHealthOverlay(
          mapRef.current,
          container,
          parcelGeometry,
          bbox,
        ),
      );
    };

    map.on('load', () => {
      if (bbox) {
        map.fitBounds(
          [
            [bbox[0], bbox[1]],
            [bbox[2], bbox[3]],
          ],
          {
            padding: 44,
            duration: 0,
            maxZoom: 17.4,
          },
        );
      }

      requestAnimationFrame(() => {
        map.resize();
        updateProjectedOverlay();
      });
    });

    map.on('move', updateProjectedOverlay);
    map.on('zoom', updateProjectedOverlay);
    map.on('resize', updateProjectedOverlay);
    map.on('moveend', updateProjectedOverlay);
    map.on('zoomend', updateProjectedOverlay);

    map.on('error', (event) => {
      console.error('Ana sayfa uydu haritası hatası:', event?.error ?? event);
    });

    return () => {
      map.off('move', updateProjectedOverlay);
      map.off('zoom', updateProjectedOverlay);
      map.off('resize', updateProjectedOverlay);
      map.off('moveend', updateProjectedOverlay);
      map.off('zoomend', updateProjectedOverlay);

      mapRef.current = null;
      map.remove();
    };
  }, [
    bbox?.[0],
    bbox?.[1],
    bbox?.[2],
    bbox?.[3],
    parcelGeometry,
  ]);

  const overlayOpacity = healthVisible
    ? HEALTH_INTENSITY_OPACITY[intensity]
    : 0;

  return (
    <div
      className="tp-homev3-live-health-map"
      style={{ height }}
      aria-label="Uydu görüntüsü üzerinde bitki sağlığı haritası"
    >
      <div ref={containerRef} className="tp-homev3-live-health-canvas" />

      {projectedOverlay && (
        <svg
          className="tp-homev3-dom-health-overlay"
          viewBox={`0 0 ${projectedOverlay.width} ${projectedOverlay.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipIdRef.current}>
              <path
                d={projectedOverlay.pathD}
                fill="#fff"
                fillRule="evenodd"
                clipRule="evenodd"
              />
            </clipPath>

            <filter
              id={blurIdRef.current}
              x="-10%"
              y="-10%"
              width="120%"
              height="120%"
            >
              <feGaussianBlur stdDeviation="1.45" />
            </filter>
          </defs>

          {transparentNdvi && healthVisible && (
            <g clipPath={`url(#${clipIdRef.current})`}>
              <image
                href={transparentNdvi}
                x={projectedOverlay.imageX}
                y={projectedOverlay.imageY}
                width={projectedOverlay.imageWidth}
                height={projectedOverlay.imageHeight}
                preserveAspectRatio="none"
                opacity={overlayOpacity}
                filter={`url(#${blurIdRef.current})`}
                className="tp-homev3-dom-ndvi-image"
              />
            </g>
          )}

          <path
            d={projectedOverlay.pathD}
            fill="none"
            fillRule="evenodd"
            stroke="#06100B"
            strokeWidth="7"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.9"
            vectorEffect="non-scaling-stroke"
            className="tp-homev3-dom-parcel-shadow"
          />

          <path
            d={projectedOverlay.pathD}
            fill="none"
            fillRule="evenodd"
            stroke="#4ADE80"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="1"
            vectorEffect="non-scaling-stroke"
            className="tp-homev3-dom-parcel-border"
          />
        </svg>
      )}
    </div>
  );
}

type IconName =
  | 'brand'
  | 'home'
  | 'folder'
  | 'tractor'
  | 'cloud'
  | 'sprout'
  | 'microscope'
  | 'bug'
  | 'drone'
  | 'radio'
  | 'worker'
  | 'briefcase'
  | 'calendar'
  | 'bell'
  | 'settings'
  | 'menu'
  | 'sparkles'
  | 'package'
  | 'soil'
  | 'book'
  | 'crosshair'
  | 'satellite'
  | 'map'
  | 'plus'
  | 'chevron'
  | 'more'
  | 'close'
  | 'user';

function Icon({
  name,
  size = 20,
  className = '',
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (name) {
    case 'brand':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 5.5-2.2 5.7L7.5 13l3.3-3.3Z" fill="currentColor" stroke="none" />
          <path d="m8.5 18.5 2.2-5.7 5.8-1.8-3.3 3.3Z" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 11 9-8 9 8" />
          <path d="M5 10v10h14V10M9 20v-6h6v6" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...common}>
          <path d="M3 6h6l2 2h10v10H3Z" />
        </svg>
      );
    case 'tractor':
      return (
        <svg {...common}>
          <circle cx="7" cy="18" r="3" />
          <circle cx="18" cy="18" r="2.3" />
          <path d="M4 15h12l2 3M8 15V8h6l3 7M9 8V5h3M14 11h5" />
        </svg>
      );
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M5 17h13a4 4 0 0 0 .5-7.97A6 6 0 0 0 7.2 8.2 4.5 4.5 0 0 0 5 17Z" />
          <path d="M15.5 4.5V2M19.5 6.2l1.8-1.8M11.5 5l-1.2-2" />
        </svg>
      );
    case 'sprout':
      return (
        <svg {...common}>
          <path d="M12 22V10" />
          <path d="M12 12C8 12 5 9 5 5c4 0 7 2 7 7Z" />
          <path d="M12 15c4 0 7-3 7-7-4 0-7 2-7 7Z" />
        </svg>
      );
    case 'microscope':
      return (
        <svg {...common}>
          <path d="m9 3 5 5M8 4l5 5-3 3-5-5Z" />
          <path d="M12 12a5 5 0 0 1-5 5M5 21h14M8 17h8a4 4 0 0 0 0-8h-2" />
        </svg>
      );
    case 'bug':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="13" rx="5" ry="7" />
          <path d="M9 6 7 3M15 6l2-3M7 10H3M17 10h4M7 15H3M17 15h4M9 20l-2 2M15 20l2 2M12 7v12" />
        </svg>
      );
    case 'drone':
      return (
        <svg {...common}>
          <path d="M8 12h8M10 9h4v6h-4zM4 8h4M16 8h4M4 16h4M16 16h4" />
          <circle cx="4" cy="8" r="2" />
          <circle cx="20" cy="8" r="2" />
          <circle cx="4" cy="16" r="2" />
          <circle cx="20" cy="16" r="2" />
        </svg>
      );
    case 'radio':
      return (
        <svg {...common}>
          <path d="M12 20V8M9 5l3 3 3-3M6 10a8 8 0 0 0 0 4M18 10a8 8 0 0 1 0 4M3 7a12 12 0 0 0 0 10M21 7a12 12 0 0 1 0 10" />
        </svg>
      );
    case 'worker':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3" />
          <path d="M6 21v-3c0-3.3 2.7-6 6-6s6 2.7 6 6v3M8 6h8M9 4h6v2" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="12" rx="2" />
          <path d="M9 7V4h6v3M3 12h18M10 12v2h4v-2" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.4" />
          <path d="M5.5 20c.8-4 3.1-6 6.5-6s5.7 2 6.5 6" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.8 1.8 0 0 0 .4 2l.1.1-2.8 2.8-.1-.1a1.8 1.8 0 0 0-2-.4 1.8 1.8 0 0 0-1.1 1.6V21H10v-.1A1.8 1.8 0 0 0 8.9 19a1.8 1.8 0 0 0-2 .4l-.1.1L4 16.7l.1-.1a1.8 1.8 0 0 0 .4-2A1.8 1.8 0 0 0 3 13.5H3v-4h.1A1.8 1.8 0 0 0 5 8.4a1.8 1.8 0 0 0-.4-2l-.1-.1L7.3 3.5l.1.1a1.8 1.8 0 0 0 2 .4A1.8 1.8 0 0 0 10.5 2H14v.1A1.8 1.8 0 0 0 15.1 4a1.8 1.8 0 0 0 2-.4l.1-.1L20 6.3l-.1.1a1.8 1.8 0 0 0-.4 2 1.8 1.8 0 0 0 1.6 1.1h.1v4h-.1A1.8 1.8 0 0 0 19.4 15Z" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="m12 3 1.2 3.1L16 7.5l-2.8 1.4L12 12l-1.2-3.1L8 7.5l2.8-1.4Z" />
          <path d="m18 13 .8 2 1.7.8-1.7.8-.8 2-.8-2-1.7-.8 1.7-.8Z" />
          <path d="m6 14 1 2.5L9.5 18 7 19 6 22l-1-3-2.5-1L5 16.5Z" />
        </svg>
      );
    case 'package':
      return (
        <svg {...common}>
          <path d="m12 3 8 4-8 4-8-4Z" />
          <path d="M4 7v10l8 4 8-4V7M12 11v10" />
        </svg>
      );
    case 'soil':
      return (
        <svg {...common}>
          <path d="M3 15c4-3 8-3 12 0s6 2 6 2v4H3Z" />
          <path d="M12 14V7M12 9c-3 0-5-2-5-5 3 0 5 1.5 5 5ZM12 11c3 0 5-2 5-5-3 0-5 1.5-5 5Z" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4Z" />
          <path d="M20 4h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6Z" />
        </svg>
      );
    case 'crosshair':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="6" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
      );
    case 'satellite':
      return (
        <svg {...common}>
          <path d="m10 10 4 4" />
          <rect x="10" y="8" width="6" height="6" rx="1" transform="rotate(45 13 11)" />
          <path d="M5 5l4 4M15 15l4 4M4 9 2 2 5 5 2-2M14 10l2-2 5 5-2 2" />
        </svg>
      );
    case 'map':
      return (
        <svg {...common}>
          <path d="m3 6 5-2 8 3 5-2v13l-5 2-8-3-5 2Z" />
          <path d="M8 4v13M16 7v13" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      );
    case 'more':
      return (
        <svg {...common}>
          <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M5 5l14 14M19 5 5 19" />
        </svg>
      );
  }
}

const sidebarIconMap: Record<string, IconName> = {
  home: 'home',
  weatherHub: 'cloud',
  fieldControlHub: 'tractor',
  soilAnalysisHub: 'soil',
  inventoryHub: 'package',
  marketHub: 'briefcase',
  supportHub: 'worker',
  agendaHub: 'book',
  nutritionHub: 'sprout',
  pestGuideHub: 'bug',
  producerMarketHub: 'folder',
  fieldNotebookHub: 'book',
  notificationsHub: 'bell',
  settingsHub: 'settings',
  adminHub: 'settings',
};

function getSidebarIcon(item: any, index: number): IconName {
  const label = String(item?.label || '').toLocaleLowerCase('tr-TR');

  // Aynı "home" screen değerini kullanan menüler görsel olarak ayrışsın.
  if (index === 0 || label.includes('ana sayfa')) return 'home';
  if (label.includes('tarlalarım') || label === 'tarlalar') return 'sprout';
  if (label.includes('hava')) return 'cloud';
  if (label.includes('tarla kontrol')) return 'tractor';
  if (label.includes('toprak')) return 'soil';
  if (label.includes('hastalık') || label.includes('zararlı')) return 'bug';
  if (label.includes('gübre') || label.includes('ilaç') || label.includes('envanter')) return 'package';
  if (label.includes('takvim') || label.includes('ajanda')) return 'calendar';
  if (label.includes('bildirim')) return 'bell';
  if (label.includes('ayar')) return 'settings';

  return sidebarIconMap[item?.screen] || 'folder';
}

export default function HomeScreen(props: HomeScreenProps) {
  const {
    checkFieldCount,
    cmsRuntimeCss,
    demoVisible,
    DEMO_FIELD,
    desktopMenuItems,
    favoriteFieldId,
    fieldWeather,
    fieldsLoading,
    goodFieldCount,
    loadFieldSatellite,
    loadFieldWeather,
    openAddField,
    openAiAnalysisScreen,
    openCalendarScreen,
    openFieldDetail,
    realFields,
    satelliteByField,
    setFieldControlFieldId,
    setScreen,
    setSelectedField,
    setWeatherHubFieldId,
    statusInfo,
    urgentFieldCount,
  } = props;

  const displayFields = useMemo(
    () =>
      realFields.length > 0
        ? realFields
        : demoVisible && DEMO_FIELD
          ? [DEMO_FIELD]
          : [],
    [realFields, demoVisible, DEMO_FIELD],
  );

  const defaultField =
    displayFields.find((field: any) => String(field.id) === String(favoriteFieldId)) ??
    displayFields[0] ??
    null;

  const [selectedFieldId, setSelectedFieldId] = useState(
    defaultField ? String(defaultField.id) : '',
  );
  const [mapMode, setMapMode] = useState<'map' | 'satellite'>('map');
  const [healthPalette, setHealthPalette] =
    useState<HealthPaletteKey>('isi');
  const [healthIntensity, setHealthIntensity] =
    useState<HealthIntensity>('balanced');
  const [healthSettingsOpen, setHealthSettingsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedSideIndex, setSelectedSideIndex] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [fieldGateOpen, setFieldGateOpen] = useState(false);

  const gamification = useGamificationStore();

  useEffect(() => {
    if (!gamification.lastAward) return;

    const timer = window.setTimeout(() => {
      clearLastAward();
    }, 3600);

    return () => window.clearTimeout(timer);
  }, [gamification.lastAward?.id]);


  useEffect(() => {
    try {
      const notice = window.sessionStorage.getItem('tp_field_gate_notice');
      if (!notice) return;

      window.sessionStorage.removeItem('tp_field_gate_notice');
      setFieldGateOpen(true);
    } catch {
      // sessionStorage kullanılamıyorsa normal akış devam eder.
    }
  }, []);

  const selectedField =
    displayFields.find((field: any) => String(field.id) === selectedFieldId) ??
    defaultField;

  const weatherState = selectedField
    ? fieldWeather?.__home__ ??
      fieldWeather?.[String(selectedField.id)] ?? {
        status: 'idle',
        forecast: [],
      }
    : { status: 'idle', forecast: [] };

  const todayWeather = weatherState.forecast?.[0];
  const satelliteState = selectedField
    ? satelliteByField?.[String(selectedField.id)] ?? { status: 'idle' }
    : { status: 'idle' };

  const [cachedSatelliteData, setCachedSatelliteData] = useState<any>(() =>
    selectedField ? readHomeSatelliteCache(String(selectedField.id)) : null,
  );

  useEffect(() => {
    setCachedSatelliteData(
      selectedField ? readHomeSatelliteCache(String(selectedField.id)) : null,
    );
  }, [selectedFieldId]);

  const liveSatelliteData = satelliteState?.data;
  const satelliteData = liveSatelliteData ?? cachedSatelliteData;
  const ndviImage = satelliteData?.ndviImage;

  useEffect(() => {
    if (!selectedField || !liveSatelliteData?.ndviImage) return;

    writeHomeSatelliteCache(String(selectedField.id), liveSatelliteData);
    setCachedSatelliteData(liveSatelliteData);
  }, [selectedFieldId, liveSatelliteData]);

  useEffect(() => {
    if (
      selectedField &&
      selectedField.parcelGeometry &&
      satelliteState.status === 'idle'
    ) {
      void loadFieldSatellite?.(selectedField);
    }
  }, [
    selectedFieldId,
    selectedField?.parcelGeometry,
    satelliteState.status,
    loadFieldSatellite,
  ]);

  const locationLabel =
    weatherState?.locationLabel ||
    (selectedField
      ? [selectedField.village, selectedField.district, selectedField.city]
          .filter(Boolean)
          .join(' / ') || selectedField.name
      : 'Tarla konumu');

  const temperature =
    todayWeather?.tempMax !== null && todayWeather?.tempMax !== undefined
      ? `${Math.round(todayWeather.tempMax)}°C`
      : '33°C';

  const weatherCondition =
    todayWeather?.condition ||
    (weatherState.status === 'loading' ? 'Güncelleniyor' : 'Bulutlu');

  const chooseField = (field: any) => {
    setSelectedFieldId(String(field.id));
    setSelectedField?.(field);

    const state = satelliteByField?.[String(field.id)];
    if ((!state || state.status === 'idle') && field.parcelGeometry) {
      void loadFieldSatellite?.(field);
    }
  };

  const goToAddField = () => {
    const gate = getNextFieldGate(realFields.length);

    if (!gate.allowed) {
      setFieldGateOpen(true);
      return;
    }

    try {
      if (typeof openAddField === 'function') {
        openAddField();
        return;
      }

      setScreen?.('addField');
    } catch (error) {
      console.error('Tarla ekleme callback hatası:', error);
    }
  };

  const activeFieldGate = getNextFieldGate(realFields.length);

  const openPointTask = (screenName: string) => {
    setFieldGateOpen(false);
    setScreen?.(screenName);
  };

  const openWeather = (field = selectedField) => {
    if (!field) return;
    setWeatherHubFieldId?.(String(field.id));
    setScreen?.('weatherHub');
    void loadFieldWeather?.(field);
  };

  const retrySatelliteHealth = () => {
    if (!selectedField?.parcelGeometry) return;
    void loadFieldSatellite?.(selectedField, true);
  };

  const openFieldControl = (field = selectedField) => {
    if (!field) return;
    setFieldControlFieldId?.(String(field.id));
    setScreen?.('fieldControlHub');
    const state = satelliteByField?.[String(field.id)];
    if ((!state || state.status === 'idle') && field.parcelGeometry) {
      void loadFieldSatellite?.(field);
    }
  };

  const chooseSatellite = () => {
    setMapMode('satellite');
    if (
      selectedField &&
      satelliteState.status === 'idle' &&
      selectedField.parcelGeometry
    ) {
      void loadFieldSatellite?.(selectedField);
    }
  };

  const statusMeta = (field: any) => {
    const info = statusInfo?.[field.status];
    if (info) return info;
    if (field.status === 'urgent') {
      return { label: 'Acil', color: '#D26464', bg: 'rgba(210,100,100,.12)' };
    }
    if (field.status === 'check') {
      return { label: 'Kontrol Et', color: '#C6A25A', bg: 'rgba(198,162,90,.12)' };
    }
    return { label: 'İyi', color: '#6AA87D', bg: 'rgba(106,168,125,.12)' };
  };

  const visibleSidebarItems = (desktopMenuItems || []).filter(
    (item: any, index: number) => {
      if (!item?.screen || index >= 14 || item.screen === 'adminHub') {
        return false;
      }

      const label = String(item?.label || '').toLocaleLowerCase('tr-TR');

      // Tarlalarım zaten alt navigasyonda bulunduğu için sol menüde göstermiyoruz.
      if (label.includes('tarlalarım') || label === 'tarlalar') {
        return false;
      }

      return true;
    },
  );

  const navigateSidebarItem = (item: any, index: number) => {
    const label = String(item?.label || '').toLocaleLowerCase('tr-TR');

    if (item?.screen === 'home') {
      if (index === 0 || label.includes('ana sayfa')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (label.includes('tarla')) {
        document
          .querySelector('.tp-homev3-fields-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setScreen?.(item?.screen);
  };

  const pointsLabel = new Intl.NumberFormat('tr-TR').format(
    gamification.points,
  );

  const nextFieldText =
    gamification.nextFieldNumber && gamification.nextThreshold
      ? `${gamification.nextFieldNumber}. tarla için ${new Intl.NumberFormat(
          'tr-TR',
        ).format(gamification.remainingToNext)} P kaldı`
      : 'Tanımlı tüm tarla hakları açık';

  const handleSidebarItem = (item: any, index: number) => {
    if (selectedSideIndex !== index) {
      setSelectedSideIndex(index);
      return;
    }

    navigateSidebarItem(item, index);
  };

  return (
    <>
      <style>{cmsRuntimeCss}</style>

      <div className="tp-homev3-page">
        {gamification.lastAward && (
          <div className="tp-homev3-points-toast" role="status">
            <span>+{gamification.lastAward.points} P</span>
            <div>
              <strong>{gamification.lastAward.title}</strong>
              <small>Toplam: {pointsLabel} Puan</small>
            </div>
          </div>
        )}

        <div className="tp-homev3-shell">
          {/* LEFT ICON RAIL */}
          <aside className="tp-homev3-sidebar">
            <div className="tp-homev3-sidebar-brand">
              <Icon name="brand" size={27} />
            </div>

            <div className="tp-homev3-sidebar-items">
              {visibleSidebarItems.map((item: any, index: number) => {
                const active = selectedSideIndex === index;

                return (
                  <div
                    className={`tp-homev3-side-entry ${active ? 'active' : ''}`}
                    key={`${item.screen}-${item.label}-${index}`}
                  >
                    <button
                      type="button"
                      className={`tp-homev3-side-btn ${active ? 'active' : ''}`}
                      onClick={() => handleSidebarItem(item, index)}
                      title={item.label}
                      aria-label={`${item.label}${active ? ' seçili' : ''}`}
                      aria-expanded={active}
                    >
                      <Icon
                        name={getSidebarIcon(item, index)}
                        size={20}
                      />
                      {item.badge && <i>{item.badge}</i>}
                    </button>

                    {active && (
                      <button
                        type="button"
                        className="tp-homev3-side-label"
                        onClick={() => navigateSidebarItem(item, index)}
                        aria-label={`${item.label} ekranını aç`}
                      >
                        <span>{item.label}</span>
                        <Icon name="chevron" size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="tp-homev3-sidebar-bottom">
              <div className="tp-homev3-profile-anchor">
                <button
                  type="button"
                  className={`tp-homev3-profile-trigger ${
                    profileOpen ? 'active' : ''
                  }`}
                  onClick={() => setProfileOpen((value) => !value)}
                  aria-label={`Profil, ${pointsLabel} puan`}
                  aria-expanded={profileOpen}
                >
                  <Icon name="user" size={18} />
                  <small>{gamification.points}</small>
                </button>

                {profileOpen && (
                  <section className="tp-homev3-profile-popover">
                    <div className="tp-homev3-profile-popover-head">
                      <span>
                        <Icon name="user" size={17} />
                      </span>
                      <div>
                        <small>PROFİL</small>
                        <strong>{pointsLabel} Puan</strong>
                      </div>
                    </div>

                    <div className="tp-homev3-profile-progress-copy">
                      <span>{nextFieldText}</span>
                      <b>{gamification.progressPercent}%</b>
                    </div>

                    <div className="tp-homev3-profile-progress">
                      <i
                        style={{
                          width: `${gamification.progressPercent}%`,
                        }}
                      />
                    </div>

                    <p>
                      Puanların harcanmaz; toplam puanın yükseldikçe yeni
                      tarla hakkın otomatik açılır.
                    </p>
                  </section>
                )}
              </div>

              <button
                type="button"
                onClick={openFieldControl}
                aria-label="Tarla kontrolü"
              >
                <Icon name="map" size={20} />
              </button>

              <button
                type="button"
                onClick={() => setScreen?.('settingsHub')}
                aria-label="Ayarlar"
              >
                <Icon name="settings" size={20} />
              </button>
            </div>
          </aside>

          {/* MAIN AREA */}
          <div className="tp-homev3-main">
            <header className="tp-homev3-header">
              <div className="tp-homev3-weatherline">
                <span>{temperature}</span>
                <i />
                <span>{weatherCondition}</span>
                <i />
                <span className="location">{locationLabel}</span>
              </div>

              <button
                type="button"
                className="tp-homev3-brand"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <Icon name="brand" size={23} />
                <span>TARLA<strong>PUSULA</strong></span>
              </button>

              <div className="tp-homev3-header-actions">
                <button
                  type="button"
                  onClick={() => setScreen?.('notificationsHub')}
                  aria-label="Bildirimler"
                >
                  <Icon name="bell" size={19} />
                  <i />
                </button>
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  aria-label="Menü"
                >
                  <Icon name="menu" size={20} />
                </button>
              </div>
            </header>

            <main className="tp-homev3-content">
              {/* PRIMARY FIELD HEALTH MAP + QUICK ACTIONS */}
              <section className="tp-homev3-dashboard-grid">
                <div className="tp-homev3-map-card">
                  {selectedField ? (
                    <>
                      <div className="tp-homev3-field-toolbar">
                        <div className="tp-homev3-field-toolbar-main">
                          <span className="tp-homev3-field-toolbar-label">
                            SEÇİLİ TARLA
                          </span>

                          <select
                            className="tp-homev3-field-select"
                            value={String(selectedField.id)}
                            onChange={(event) => {
                              const field = displayFields.find(
                                (item: any) =>
                                  String(item.id) === event.target.value,
                              );
                              if (field) chooseField(field);
                            }}
                            aria-label="Seçili tarlayı değiştir"
                          >
                            {displayFields.map((field: any) => (
                              <option key={String(field.id)} value={String(field.id)}>
                                {field.name}
                              </option>
                            ))}
                          </select>

                          <div className="tp-homev3-field-inline-meta">
                            <strong>{selectedField.crop || 'Ürün yok'}</strong>
                            <i />
                            <span>
                              {Number(selectedField.area || 0).toLocaleString('tr-TR')} da
                            </span>
                            <i />
                            <span>
                              {selectedField.season || new Date().getFullYear()}
                            </span>
                          </div>
                        </div>

                        <div className="tp-homev3-field-toolbar-actions">
                          <div className="tp-homev3-map-tabs tp-homev3-map-tabs-compact">
                            <button
                              type="button"
                              className={mapMode === 'map' ? 'active' : ''}
                              onClick={() => setMapMode('map')}
                            >
                              <Icon name="map" size={12} />
                              Sağlık
                            </button>

                            <button
                              type="button"
                              className={mapMode === 'satellite' ? 'active' : ''}
                              onClick={chooseSatellite}
                            >
                              <Icon name="satellite" size={12} />
                              Uydu
                            </button>
                          </div>

                          <button
                            type="button"
                            className="tp-homev3-map-add"
                            onClick={goToAddField}
                            aria-label="Tarla ekle"
                            title="Tarla ekle"
                          >
                            <Icon name="plus" size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="tp-homev3-map-view tp-homev3-map-view-health">
                        <HomeHealthMap
                          data={satelliteData}
                          parcelGeometry={selectedField.parcelGeometry ?? null}
                          height={420}
                          healthVisible={mapMode === 'map'}
                          paletteKey={healthPalette}
                          intensity={healthIntensity}
                        />

                        <div
                          className={`tp-homev3-health-mode-badge ${
                            satelliteState.status === 'error' ? 'error' : ''
                          }`}
                        >
                          <span className="pulse" />
                          <strong>
                            {mapMode === 'map'
                              ? ndviImage
                                ? liveSatelliteData?.ndviImage
                                  ? 'Bitki Sağlığı · Güncel NDVI'
                                  : 'Bitki Sağlığı · Son kayıtlı NDVI'
                                : satelliteState.status === 'loading'
                                  ? 'Sağlık verisi hazırlanıyor'
                                  : satelliteState.status === 'error'
                                    ? 'Sağlık verisi alınamadı'
                                    : 'Sağlık analizi bekleniyor'
                              : 'Doğal Uydu Görünümü'}
                          </strong>

                          {mapMode === 'map' &&
                            satelliteState.status === 'error' && (
                              <button
                                type="button"
                                className="tp-homev3-health-retry"
                                onClick={retrySatelliteHealth}
                              >
                                Yenile
                              </button>
                            )}
                        </div>

                        {mapMode === 'map' && ndviImage && (
                          <div className="tp-homev3-health-legend">
                            <div className="tp-homev3-health-legend-top">
                              <div>
                                <span>Bitki Sağlığı</span>
                                <b>
                                  {liveSatelliteData?.ndviImage
                                    ? 'NDVI · SMOOTH'
                                    : 'SON KAYIT · SMOOTH'}
                                </b>
                              </div>

                              <button
                                type="button"
                                className={`tp-homev3-health-settings-toggle ${
                                  healthSettingsOpen ? 'active' : ''
                                }`}
                                onClick={() =>
                                  setHealthSettingsOpen((value) => !value)
                                }
                                aria-label="Sağlık haritası görünüm ayarları"
                                title="Görünüm ayarları"
                              >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                  <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6" />
                                </svg>
                              </button>
                            </div>

                            <div
                              className={`tp-homev3-health-gradient palette-${healthPalette}`}
                            />

                            <div className="tp-homev3-health-scale">
                              <span>Kritik</span>
                              <span>Zayıf</span>
                              <span>İzle</span>
                              <span>İyi</span>
                              <span>Güçlü</span>
                            </div>

                            {healthSettingsOpen && (
                              <div className="tp-homev3-health-settings-popover">
                                <div className="tp-homev3-health-setting-group">
                                  <div className="tp-homev3-health-setting-title">
                                    <span>Renk paleti</span>
                                    <small>{HEALTH_PALETTES[healthPalette].label}</small>
                                  </div>

                                  <div className="tp-homev3-health-palette-grid">
                                    {(
                                      Object.keys(
                                        HEALTH_PALETTES,
                                      ) as HealthPaletteKey[]
                                    ).map((key) => (
                                      <button
                                        key={key}
                                        type="button"
                                        className={
                                          healthPalette === key ? 'active' : ''
                                        }
                                        onClick={() => setHealthPalette(key)}
                                        title={HEALTH_PALETTES[key].label}
                                      >
                                        <i
                                          className={`palette-preview palette-${key}`}
                                        />
                                        <span>{HEALTH_PALETTES[key].label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="tp-homev3-health-setting-group">
                                  <div className="tp-homev3-health-setting-title">
                                    <span>Katman yoğunluğu</span>
                                    <small>
                                      {healthIntensity === 'soft'
                                        ? 'Hafif'
                                        : healthIntensity === 'balanced'
                                          ? 'Dengeli'
                                          : 'Belirgin'}
                                    </small>
                                  </div>

                                  <div className="tp-homev3-health-intensity-tabs">
                                    <button
                                      type="button"
                                      className={
                                        healthIntensity === 'soft' ? 'active' : ''
                                      }
                                      onClick={() => setHealthIntensity('soft')}
                                    >
                                      Hafif
                                    </button>
                                    <button
                                      type="button"
                                      className={
                                        healthIntensity === 'balanced'
                                          ? 'active'
                                          : ''
                                      }
                                      onClick={() =>
                                        setHealthIntensity('balanced')
                                      }
                                    >
                                      Dengeli
                                    </button>
                                    <button
                                      type="button"
                                      className={
                                        healthIntensity === 'strong'
                                          ? 'active'
                                          : ''
                                      }
                                      onClick={() => setHealthIntensity('strong')}
                                    >
                                      Belirgin
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          className="tp-homev3-map-locate"
                          onClick={() => openFieldControl()}
                          aria-label="Tarla kontrolünü aç"
                        >
                          <Icon name="crosshair" size={15} />
                        </button>
                      </div>

                      <div className="tp-homev3-map-meta">
                        <span>
                          <small>Ürün</small>
                          <strong>{selectedField.crop || '—'}</strong>
                        </span>
                        <span>
                          <small>Alan</small>
                          <strong>
                            {Number(selectedField.area || 0).toLocaleString('tr-TR')} da
                          </strong>
                        </span>
                        <span>
                          <small>Sezon</small>
                          <strong>{selectedField.season || new Date().getFullYear()}</strong>
                        </span>
                      </div>

                      <div className="tp-homev3-health">
                        <span className="good">
                          <i />
                          <b>İyi</b>
                          <strong>{goodFieldCount ?? 0}</strong>
                        </span>
                        <span className="check">
                          <i />
                          <b>Kontrol Gerekli</b>
                          <strong>{checkFieldCount ?? 0}</strong>
                        </span>
                        <span className="urgent">
                          <i />
                          <b>Acil Durum</b>
                          <strong>{urgentFieldCount ?? 0}</strong>
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="tp-homev3-no-field">
                      <Icon name="sprout" size={30} />
                      <strong>Henüz kayıtlı tarla yok.</strong>
                      <button type="button" onClick={goToAddField}>
                        <Icon name="plus" size={15} />
                        İlk Tarlanı Ekle
                      </button>
                    </div>
                  )}
                </div>

                <div className="tp-homev3-quick-panel">
                  <h2>Hızlı İşlemler</h2>

                  <button type="button" onClick={openAiAnalysisScreen}>
                    <span className="icon disease"><Icon name="microscope" size={20} /></span>
                    <span className="copy">
                      <strong>Hastalık-Zararlı Tespiti</strong>
                      <small>Bitki besin / zararlı modelleri</small>
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen?.('pestGuideHub')}
                  >
                    <span className="icon guide"><Icon name="bug" size={20} /></span>
                    <span className="copy">
                      <strong>Hastalık ve Zararlı Rehberi</strong>
                      <small>Belirti ve mücadele bilgileri</small>
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>

                  <button type="button" onClick={() => openFieldControl()}>
                    <span className="icon control"><Icon name="tractor" size={20} /></span>
                    <span className="copy">
                      <strong>Tarla Kontrolü</strong>
                      <small>Uydu ve saha verilerini inceleyin</small>
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen?.('inventoryHub')}
                  >
                    <span className="icon inventory"><Icon name="package" size={20} /></span>
                    <span className="copy">
                      <strong>İlaç &amp; Gübre Deposu</strong>
                      <small>Stok ve son kullanma takibi</small>
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>

                  <button type="button" onClick={() => openWeather()}>
                    <span className="icon weather"><Icon name="cloud" size={20} /></span>
                    <span className="copy">
                      <strong>Hava Durumu</strong>
                      <small>Tarla bazlı hava görünümü</small>
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>
                </div>
              </section>

              {/* SECOND QUICK STRIP */}
              <section className="tp-homev3-shortcuts">
                <h2>Hızlı İşlemler</h2>
                <div className="tp-homev3-shortcut-grid">
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .querySelector('.tp-homev3-fields-section')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    <Icon name="sprout" size={19} />
                    <span>Tarlalar</span>
                  </button>

                  <button type="button" onClick={openAiAnalysisScreen}>
                    <Icon name="sparkles" size={19} />
                    <span>AI Analiz</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen?.('inventoryHub')}
                  >
                    <Icon name="package" size={19} />
                    <span>Envantere Ürün Ekle</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFieldControl()}
                    disabled={!selectedField}
                  >
                    <Icon name="radio" size={19} />
                    <span>Tarla Veri Girişi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen?.('soilAnalysisHub')}
                  >
                    <Icon name="soil" size={19} />
                    <span>Toprak Analizi</span>
                  </button>
                </div>
              </section>

              {/* FIELDS GRID */}
              <section className="tp-homev3-fields-section">
                <div className="tp-homev3-fields-title">
                  <div>
                    <h2>Tarlalarım</h2>
                    <p>Sonraki tarla için kaydırın</p>
                  </div>
                  <button type="button" onClick={goToAddField} aria-label="Tarla ekle">
                    <Icon name="plus" size={16} />
                  </button>
                </div>

                {fieldsLoading && (
                  <div className="tp-homev3-loading">Tarlalar yükleniyor…</div>
                )}

                <div className="tp-homev3-field-grid">
                  {displayFields.map((field: any) => {
                    const info = statusMeta(field);
                    const active =
                      selectedField && String(selectedField.id) === String(field.id);

                    return (
                      <article
                        key={field.id}
                        className={`tp-homev3-field-card ${active ? 'active' : ''}`}
                      >
                        <button
                          type="button"
                          className="tp-homev3-field-main"
                          onClick={() => chooseField(field)}
                        >
                          <span className="tp-homev3-field-crop">
                            <Icon name="sprout" size={20} />
                          </span>

                          <span className="tp-homev3-field-copy">
                            <strong>{String(field.name || 'Tarla').toLowerCase()}</strong>
                            <small>
                              {field.ada || '—'} Ada · {field.parsel || '—'} Parsel
                            </small>
                            <small>
                              {Number(field.area || 0).toLocaleString('tr-TR')} da ·{' '}
                              {field.crop || 'Ürün'} · {field.season || new Date().getFullYear()}
                            </small>
                          </span>

                          <span
                            className="tp-homev3-field-state"
                            style={{ color: info.color }}
                          >
                            <i style={{ background: info.color }} />
                            {info.label}
                          </span>
                        </button>

                        <div className="tp-homev3-field-actions">
                          <button
                            type="button"
                            onClick={() => {
                              chooseField(field);
                              openFieldControl(field);
                            }}
                          >
                            Uydu
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              chooseField(field);
                              openWeather(field);
                            }}
                          >
                            Hava
                          </button>
                          <button
                            type="button"
                            onClick={() => openFieldDetail?.(field)}
                          >
                            Detay
                          </button>
                        </div>
                      </article>
                    );
                  })}

                  {[2, 3].map((fieldNumber) => {
                    if (realFields.length >= fieldNumber) return null;

                    const requiredPoints = fieldNumber === 2 ? 1000 : 2500;
                    const unlocked = gamification.points >= requiredPoints;
                    const remaining = Math.max(
                      0,
                      requiredPoints - gamification.points,
                    );

                    return (
                      <article
                        key={`field-slot-${fieldNumber}`}
                        className={`tp-homev3-field-card tp-homev3-field-slot ${
                          unlocked ? 'unlocked' : 'locked'
                        }`}
                      >
                        <div className="tp-homev3-field-slot-icon">
                          <Icon name={unlocked ? 'plus' : 'lock'} size={21} />
                        </div>

                        <div className="tp-homev3-field-slot-copy">
                          <small>{fieldNumber}. TARLA HAKKI</small>
                          <strong>
                            {unlocked ? 'Kilidi Açıldı' : 'Kilitli Tarla'}
                          </strong>
                          <p>
                            {unlocked
                              ? 'Puan eşiğine ulaştın. Yeni tarlanı ekleyebilirsin.'
                              : `${new Intl.NumberFormat('tr-TR').format(
                                  requiredPoints,
                                )} toplam puanda açılır · ${new Intl.NumberFormat(
                                  'tr-TR',
                                ).format(remaining)} P kaldı`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (unlocked) {
                              goToAddField();
                            } else {
                              setFieldGateOpen(true);
                            }
                          }}
                        >
                          {unlocked
                            ? 'Tarla Ekle'
                            : `${new Intl.NumberFormat('tr-TR').format(
                                requiredPoints,
                              )} Puan`}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            </main>

            {/* BOTTOM NAV */}
            <nav className="tp-homev3-bottom-nav">
              <button type="button" className="active">
                <Icon name="home" size={18} />
                <span>Ana Sayfa</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector('.tp-homev3-fields-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <Icon name="sprout" size={18} />
                <span>Tarlalarım</span>
              </button>

              <button
                type="button"
                className="ai"
                onClick={openAiAnalysisScreen}
              >
                <span className="ai-circle">
                  <Icon name="sparkles" size={20} />
                </span>
                <span>AI Analiz</span>
              </button>

              <button type="button" onClick={openCalendarScreen}>
                <Icon name="calendar" size={18} />
                <span>Takvim</span>
              </button>

              <button type="button" onClick={() => setMoreOpen(true)}>
                <Icon name="more" size={18} />
                <span>Daha Fazla</span>
              </button>
            </nav>
          </div>
        </div>

        {moreOpen && (
          <div
            className="tp-homev3-sheet-backdrop"
            onClick={() => setMoreOpen(false)}
          >
            <section
              className="tp-homev3-sheet"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="tp-homev3-sheet-handle" />
              <div className="tp-homev3-sheet-head">
                <div>
                  <span>TARLAPUSULA</span>
                  <strong>Profil &amp; Daha Fazla</strong>
                </div>
                <button type="button" onClick={() => setMoreOpen(false)}>
                  <Icon name="close" size={19} />
                </button>
              </div>

              <div className="tp-homev3-sheet-profile">
                <div className="tp-homev3-sheet-profile-top">
                  <span className="avatar">
                    <Icon name="user" size={19} />
                  </span>
                  <div>
                    <small>PROFİL · TOPLAM PUAN</small>
                    <strong>{pointsLabel} Puan</strong>
                    <p>{nextFieldText}</p>
                  </div>
                  <b>{gamification.progressPercent}%</b>
                </div>

                <div className="tp-homev3-sheet-profile-bar">
                  <i
                    style={{
                      width: `${gamification.progressPercent}%`,
                    }}
                  />
                </div>
              </div>

              <div className="tp-homev3-sheet-grid">
                {(desktopMenuItems || [])
                  .filter((item: any) => item.screen !== 'home')
                  .slice(0, 12)
                  .map((item: any) => (
                    <button
                      key={`${item.screen}-${item.label}`}
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setScreen?.(item.screen);
                      }}
                    >
                      <Icon
                        name={sidebarIconMap[item.screen] || 'folder'}
                        size={17}
                      />
                      <span>{item.label}</span>
                      {item.badge && <em>{item.badge}</em>}
                    </button>
                  ))}
              </div>
            </section>
          </div>
        )}

        {fieldGateOpen && (
          <div
            className="tp-homev3-field-gate-backdrop"
            onClick={() => setFieldGateOpen(false)}
          >
            <section
              className="tp-homev3-field-gate-modal"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Yeni tarla kilidi"
            >
              <button
                type="button"
                className="tp-homev3-field-gate-close"
                onClick={() => setFieldGateOpen(false)}
                aria-label="Kapat"
              >
                <Icon name="close" size={18} />
              </button>

              <div className="tp-homev3-field-gate-icon">
                <Icon name="lock" size={23} />
              </div>

              <small>TARLAPUSULA PUAN SİSTEMİ</small>
              <h3>
                {activeFieldGate.reason === 'configured_limit'
                  ? 'Tanımlı tarla haklarının tamamı açık'
                  : `${activeFieldGate.nextFieldNumber}. tarla henüz kilitli`}
              </h3>

              {activeFieldGate.reason !== 'configured_limit' && (
                <>
                  <p>
                    Yeni tarla eklemek için toplam{' '}
                    <strong>
                      {new Intl.NumberFormat('tr-TR').format(
                        Number(activeFieldGate.requiredPoints ?? 0),
                      )}{' '}
                      puana
                    </strong>{' '}
                    ulaşmalısın. Puanların harcanmaz.
                  </p>

                  <div className="tp-homev3-field-gate-progress-copy">
                    <span>{pointsLabel} Puan</span>
                    <b>
                      {new Intl.NumberFormat('tr-TR').format(
                        Number(activeFieldGate.remainingPoints ?? 0),
                      )}{' '}
                      P kaldı
                    </b>
                  </div>

                  <div className="tp-homev3-field-gate-progress">
                    <i
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (gamification.points /
                              Math.max(
                                1,
                                Number(activeFieldGate.requiredPoints ?? 1),
                              )) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="tp-homev3-field-gate-tasks">
                    <button
                      type="button"
                      onClick={() => openPointTask('soilAnalysisHub')}
                    >
                      <span>Toprak Analizi</span>
                      <b>+150 P</b>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFieldGateOpen(false);
                        openAiAnalysisScreen?.();
                      }}
                    >
                      <span>AI Fotoğraf Analizi</span>
                      <b>+30 P</b>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPointTask('inventoryHub')}
                    >
                      <span>Depoya Ürün Ekle</span>
                      <b>+50 P</b>
                    </button>
                    <div>
                      <span>Günlük Giriş</span>
                      <b>+10 P</b>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}

import type { FormEvent } from 'react';
import type { CropCycle, LocationOption, Screen } from '../types';

type Setter<T> = (value: T) => void;

type AddFieldScreenProps = {
  cmsRuntimeCss?: string;
  setScreen: Setter<Screen>;

  fieldName?: string;
  setFieldName: Setter<string>;

  selectedProvinceId?: number | null;
  selectedDistrictId?: number | null;
  provinceOptions?: LocationOption[];
  districtOptions?: LocationOption[];
  villageOptions?: LocationOption[];
  fieldVillage?: string;
  locationOptionsLoading?: boolean;
  locationOptionsMessage?: string;

  fieldAda?: string;
  setFieldAda: Setter<string>;
  fieldParcel?: string;
  setFieldParcel: Setter<string>;

  parcelLookupLoading?: boolean;
  parcelLookupMessage?: string;
  parcelGeometry?: any | null;
  parcelLookupSource?: string;
  parcelLocationMessage?: string;

  fieldLatitude?: number | null;
  fieldLongitude?: number | null;
  fieldArea?: string;
  setFieldArea: Setter<string>;
  fieldSeason?: string;
  setFieldSeason: Setter<string>;

  fieldCrop?: string;
  fieldCropCycle?: CropCycle;
  fieldPlantingYear?: string;
  setFieldPlantingYear: Setter<string>;
  fieldBearing?: boolean;
  setFieldBearing: Setter<boolean>;

  fieldFormMessage?: string;
  fieldFormLoading?: boolean;

  getDistrictDisplayName?: (name: string) => string;
  handleProvinceSelection: (value: string) => void;
  handleDistrictSelection: (value: string) => void;
  handleVillageSelection: (value: string) => void;
  handleParcelLookup: () => void | Promise<void>;
  openOfficialParcelQuery: () => void;
  handleFieldCropSelection: (value: string) => void;
  handleAddField: (event: FormEvent) => void | Promise<void>;
};

const CROPS = [
  'Buğday',
  'Arpa',
  'Mısır',
  'Ayçiçeği',
  'Çeltik',
  'Pamuk',
  'Şeker Pancarı',
  'Nohut',
  'Mercimek',
  'Fasulye',
  'Patates',
  'Soğan',
  'Domates',
  'Biber',
  'Zeytin',
  'Badem',
  'Fındık',
  'Antep Fıstığı',
  'Elma',
  'Üzüm',
];

export default function AddFieldScreen({
  cmsRuntimeCss = '',
  setScreen,

  fieldName = '',
  setFieldName,

  selectedProvinceId = null,
  selectedDistrictId = null,
  provinceOptions = [],
  districtOptions = [],
  villageOptions = [],
  fieldVillage = '',
  locationOptionsLoading = false,
  locationOptionsMessage = '',

  fieldAda = '',
  setFieldAda,
  fieldParcel = '',
  setFieldParcel,

  parcelLookupLoading = false,
  parcelLookupMessage = '',
  parcelGeometry = null,
  parcelLookupSource = '',
  parcelLocationMessage = '',

  fieldLatitude = null,
  fieldLongitude = null,
  fieldArea = '',
  setFieldArea,
  fieldSeason = String(new Date().getFullYear()),
  setFieldSeason,

  fieldCrop = '',
  fieldCropCycle = 'annual',
  fieldPlantingYear = '',
  setFieldPlantingYear,
  fieldBearing = false,
  setFieldBearing,

  fieldFormMessage = '',
  fieldFormLoading = false,

  getDistrictDisplayName = (name) => name,
  handleProvinceSelection,
  handleDistrictSelection,
  handleVillageSelection,
  handleParcelLookup,
  openOfficialParcelQuery,
  handleFieldCropSelection,
  handleAddField,
}: AddFieldScreenProps) {
  const provinces = Array.isArray(provinceOptions) ? provinceOptions : [];
  const districts = Array.isArray(districtOptions) ? districtOptions : [];
  const villages = Array.isArray(villageOptions) ? villageOptions : [];

  const selectedVillageId =
    villages.find((item) => item.name === fieldVillage)?.id ?? '';

  const hasCoordinates =
    typeof fieldLatitude === 'number' &&
    Number.isFinite(fieldLatitude) &&
    typeof fieldLongitude === 'number' &&
    Number.isFinite(fieldLongitude);

  return (
    <>
      {cmsRuntimeCss ? <style>{cmsRuntimeCss}</style> : null}

      <style>{`
        .tp-addfield-page {
          min-height: 100vh;
          background: #0A0F0D;
          color: #E6E1D5;
          padding: 24px 16px 40px;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .tp-addfield-shell {
          width: min(820px, 100%);
          margin: 0 auto;
        }

        .tp-addfield-top {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 18px;
        }

        .tp-addfield-back {
          width: 38px;
          height: 38px;
          border: 1px solid #1F2E25;
          border-radius: 12px;
          background: #121A15;
          color: #D2E7D6;
          cursor: pointer;
          font-size: 18px;
        }

        .tp-addfield-kicker {
          color: #7E9584;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .12em;
        }

        .tp-addfield-hero {
          padding: 22px;
          margin-bottom: 14px;
          border: 1px solid #1F2E25;
          border-radius: 18px;
          background:
            radial-gradient(circle at 85% 15%, rgba(98,125,92,.14), transparent 35%),
            linear-gradient(145deg, #152019, #101713);
        }

        .tp-addfield-hero h1 {
          margin: 0 0 7px;
          font: 500 30px Georgia, "Times New Roman", serif;
          color: #E6E1D5;
        }

        .tp-addfield-hero p {
          margin: 0;
          color: #8FA194;
          font-size: 13px;
          line-height: 1.55;
        }

        .tp-addfield-form {
          display: grid;
          gap: 14px;
          padding: 18px;
          border: 1px solid #1F2E25;
          border-radius: 18px;
          background: #121A15;
        }

        .tp-addfield-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .tp-addfield-field {
          display: grid;
          gap: 7px;
        }

        .tp-addfield-field.full {
          grid-column: 1 / -1;
        }

        .tp-addfield-field span {
          color: #A3B3A7;
          font-size: 12px;
          font-weight: 700;
        }

        .tp-addfield-field input,
        .tp-addfield-field select {
          width: 100%;
          min-height: 44px;
          box-sizing: border-box;
          border: 1px solid #23352B;
          border-radius: 11px;
          background: #0C120E;
          color: #E6E1D5;
          padding: 0 12px;
          outline: none;
          font: inherit;
          font-size: 13px;
        }

        .tp-addfield-field input:focus,
        .tp-addfield-field select:focus {
          border-color: #6F8B73;
          box-shadow: 0 0 0 3px rgba(111,139,115,.10);
        }

        .tp-addfield-field select:disabled {
          opacity: .55;
        }

        .tp-addfield-parcel {
          grid-column: 1 / -1;
          padding: 14px;
          border: 1px solid #1F2E25;
          border-radius: 14px;
          background: #0C120E;
        }

        .tp-addfield-parcel-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .tp-addfield-btn {
          min-height: 40px;
          border-radius: 10px;
          padding: 0 14px;
          border: 1px solid #25372D;
          background: #152019;
          color: #D4DFD5;
          font-weight: 800;
          font-size: 12px;
          cursor: pointer;
        }

        .tp-addfield-btn.primary {
          border-color: #D2E7D6;
          background: #D2E7D6;
          color: #0C120E;
        }

        .tp-addfield-btn:disabled {
          opacity: .55;
          cursor: default;
        }

        .tp-addfield-result {
          display: grid;
          gap: 4px;
          margin-top: 10px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #23352B;
          background: #111A14;
          color: #A3B3A7;
          font-size: 12px;
        }

        .tp-addfield-result.good {
          border-color: rgba(74,222,128,.25);
          background: rgba(74,222,128,.06);
        }

        .tp-addfield-result.error {
          border-color: rgba(248,113,113,.24);
          background: rgba(248,113,113,.06);
          color: #D89B9B;
        }

        .tp-addfield-coords {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-top: 10px;
        }

        .tp-addfield-coords div {
          padding: 9px;
          border: 1px solid #1F2E25;
          border-radius: 9px;
          background: #0A0F0D;
        }

        .tp-addfield-coords small {
          display: block;
          color: #617366;
          font-size: 9px;
          margin-bottom: 4px;
        }

        .tp-addfield-coords strong {
          color: #D7DDCF;
          font-size: 11px;
        }

        .tp-addfield-cycle {
          grid-column: 1 / -1;
          padding: 10px 12px;
          border: 1px solid #1F2E25;
          border-radius: 11px;
          background: #0C120E;
          color: #8FA194;
          font-size: 12px;
        }

        .tp-addfield-message {
          grid-column: 1 / -1;
          padding: 10px 12px;
          border: 1px solid #2A3D31;
          border-radius: 10px;
          background: #101914;
          color: #B4C1B7;
          font-size: 12px;
        }

        .tp-addfield-submit {
          grid-column: 1 / -1;
          min-height: 48px;
          border: 0;
          border-radius: 12px;
          background: #D2E7D6;
          color: #0C120E;
          font-weight: 900;
          font-size: 13px;
          cursor: pointer;
        }

        .tp-addfield-submit:disabled {
          opacity: .6;
        }

        @media (max-width: 680px) {
          .tp-addfield-page {
            padding: 14px 10px 28px;
          }

          .tp-addfield-grid {
            grid-template-columns: 1fr;
          }

          .tp-addfield-hero {
            padding: 17px;
          }

          .tp-addfield-hero h1 {
            font-size: 25px;
          }

          .tp-addfield-coords {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <main className="tp-addfield-page">
        <div className="tp-addfield-shell">
          <div className="tp-addfield-top">
            <button
              type="button"
              className="tp-addfield-back"
              onClick={() => setScreen('home')}
              aria-label="Ana sayfaya dön"
            >
              ←
            </button>
            <div className="tp-addfield-kicker">YENİ TARLA</div>
          </div>

          <section className="tp-addfield-hero">
            <h1>Tarlanı ekle</h1>
            <p>
              İl, ilçe, ada-parsel ve üretim bilgilerini gir. Parsel sorgulaması
              başarılı olursa koordinat ve alan bilgisi otomatik doldurulabilir.
            </p>
          </section>

          <form className="tp-addfield-form" onSubmit={handleAddField}>
            <div className="tp-addfield-grid">
              <label className="tp-addfield-field full">
                <span>Tarla adı</span>
                <input
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  placeholder="Örn: Kuzey Badem Tarlası"
                  required
                />
              </label>

              <label className="tp-addfield-field">
                <span>İl</span>
                <select
                  value={selectedProvinceId ?? ''}
                  onChange={(e) => handleProvinceSelection(e.target.value)}
                  disabled={locationOptionsLoading && provinces.length === 0}
                  required
                >
                  <option value="">
                    {locationOptionsLoading && provinces.length === 0
                      ? 'İller yükleniyor...'
                      : 'İl seç'}
                  </option>
                  {provinces.map((item) => (
                    <option key={String(item.id)} value={String(item.id)}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="tp-addfield-field">
                <span>İlçe</span>
                <select
                  value={selectedDistrictId ?? ''}
                  onChange={(e) => handleDistrictSelection(e.target.value)}
                  disabled={!selectedProvinceId || districts.length === 0}
                  required
                >
                  <option value="">
                    {!selectedProvinceId ? 'Önce il seç' : 'İlçe seç'}
                  </option>
                  {districts.map((item) => (
                    <option key={String(item.id)} value={String(item.id)}>
                      {getDistrictDisplayName(item.name)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="tp-addfield-field full">
                <span>Köy / Mahalle</span>
                <select
                  value={String(selectedVillageId)}
                  onChange={(e) => handleVillageSelection(e.target.value)}
                  disabled={!selectedDistrictId || villages.length === 0}
                  required
                >
                  <option value="">
                    {!selectedDistrictId ? 'Önce ilçe seç' : 'Köy / mahalle seç'}
                  </option>
                  {villages.map((item) => (
                    <option key={String(item.id)} value={String(item.id)}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              {locationOptionsMessage ? (
                <div className="tp-addfield-message">{locationOptionsMessage}</div>
              ) : null}

              <label className="tp-addfield-field">
                <span>Ada</span>
                <input
                  value={fieldAda}
                  onChange={(e) => setFieldAda(e.target.value)}
                  inputMode="numeric"
                  placeholder="128"
                  required
                />
              </label>

              <label className="tp-addfield-field">
                <span>Parsel</span>
                <input
                  value={fieldParcel}
                  onChange={(e) => setFieldParcel(e.target.value)}
                  inputMode="numeric"
                  placeholder="96"
                  required
                />
              </label>

              <div className="tp-addfield-parcel">
                <div className="tp-addfield-parcel-actions">
                  <button
                    type="button"
                    className="tp-addfield-btn primary"
                    onClick={() => void handleParcelLookup()}
                    disabled={parcelLookupLoading}
                  >
                    {parcelLookupLoading ? 'Parsel aranıyor...' : 'Parseli Sorgula'}
                  </button>

                  <button
                    type="button"
                    className="tp-addfield-btn"
                    onClick={openOfficialParcelQuery}
                  >
                    TKGM'de Kontrol Et
                  </button>
                </div>

                {parcelLookupMessage && !parcelGeometry ? (
                  <div className="tp-addfield-result error">
                    {parcelLookupMessage}
                  </div>
                ) : null}

                {parcelGeometry ? (
                  <div className="tp-addfield-result good">
                    <strong>Parsel bulundu</strong>
                    <span>
                      {parcelLookupSource
                        ? `Kaynak: ${parcelLookupSource}`
                        : `${fieldAda} ada · ${fieldParcel} parsel`}
                    </span>

                    {hasCoordinates ? (
                      <div className="tp-addfield-coords">
                        <div>
                          <small>Alan</small>
                          <strong>{fieldArea ? `${fieldArea} da` : '—'}</strong>
                        </div>
                        <div>
                          <small>Enlem</small>
                          <strong>{fieldLatitude!.toFixed(6)}</strong>
                        </div>
                        <div>
                          <small>Boylam</small>
                          <strong>{fieldLongitude!.toFixed(6)}</strong>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {parcelLocationMessage ? (
                  <div className="tp-addfield-result">
                    {parcelLocationMessage}
                  </div>
                ) : null}
              </div>

              <label className="tp-addfield-field">
                <span>Alan (da)</span>
                <input
                  value={fieldArea}
                  onChange={(e) => setFieldArea(e.target.value)}
                  inputMode="decimal"
                  placeholder="48,7"
                  required
                />
              </label>

              <label className="tp-addfield-field">
                <span>Üretim yılı</span>
                <input
                  value={fieldSeason}
                  onChange={(e) => setFieldSeason(e.target.value)}
                  inputMode="numeric"
                  placeholder="2026"
                  required
                />
              </label>

              <label className="tp-addfield-field full">
                <span>Ürün</span>
                <input
                  list="tp-addfield-crops"
                  value={fieldCrop}
                  onChange={(e) => handleFieldCropSelection(e.target.value)}
                  placeholder="Ürün seç veya yaz"
                  required
                />
                <datalist id="tp-addfield-crops">
                  {CROPS.map((crop) => (
                    <option key={crop} value={crop} />
                  ))}
                </datalist>
              </label>

              {fieldCrop ? (
                <div className="tp-addfield-cycle">
                  {fieldCropCycle === 'perennial'
                    ? 'Çok yıllık ürün seçildi. Dikim yılı ve verim durumu kaydedilebilir.'
                    : 'Tek yıllık ürün seçildi. Sezon bazlı takip yapılacak.'}
                </div>
              ) : null}

              {fieldCropCycle === 'perennial' ? (
                <>
                  <label className="tp-addfield-field">
                    <span>Dikim yılı</span>
                    <input
                      value={fieldPlantingYear}
                      onChange={(e) => setFieldPlantingYear(e.target.value)}
                      inputMode="numeric"
                      placeholder="2018"
                    />
                  </label>

                  <label className="tp-addfield-field">
                    <span>Ürün veriyor mu?</span>
                    <select
                      value={fieldBearing ? 'yes' : 'no'}
                      onChange={(e) => setFieldBearing(e.target.value === 'yes')}
                    >
                      <option value="yes">Evet, ürün alıyorum</option>
                      <option value="no">Hayır, henüz verime yatmadı</option>
                    </select>
                  </label>
                </>
              ) : null}

              {fieldFormMessage ? (
                <div className="tp-addfield-message">{fieldFormMessage}</div>
              ) : null}

              <button
                className="tp-addfield-submit"
                type="submit"
                disabled={fieldFormLoading}
              >
                {fieldFormLoading ? 'Kaydediliyor...' : 'Tarlayı Kaydet'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}

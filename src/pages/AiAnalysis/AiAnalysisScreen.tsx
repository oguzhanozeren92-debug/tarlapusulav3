import MobileWheelPicker from '../../components/MobileWheelPicker';
import { onboardingStyles } from '../../styles/onboardingStyles';
import type {
  AiAccessStatus,
  AiFieldAnalysis,
  CmsBlockRow,
  CmsPageRow,
  Field,
  Screen,
} from '../../types';

type Setter<T> = (value: T) => void;

type AiAnalysisScreenProps = {
  cmsRuntimeCss: string;
  cmsPageFor: (pageKey: string) => CmsPageRow | undefined;
  cmsBlockFor: (pageKey: string, blockKey: string) => CmsBlockRow | undefined;
  cmsText: (block: CmsBlockRow | undefined, fallback: string) => string;
  cmsSub: (block: CmsBlockRow | undefined, fallback: string) => string;

  aiAccessStatus: AiAccessStatus | null;
  aiAccessLoading: boolean;

  realFields: Field[];
  selectedField: Field | null;
  setSelectedField: Setter<Field | null>;

  activityPhotoPreview: string;
  activityPhoto: File | null;
  activityNotes: string;
  setActivityNotes: Setter<string>;

  aiAnalyzing: boolean;
  aiAnalysisError: string;
  aiAnalysis: AiFieldAnalysis | null;
  activityFormLoading: boolean;

  setScreen: Setter<Screen>;
  clearActivityPhoto: () => void;
  handleActivityPhotoChange: (file?: File) => void | Promise<void>;
  handleAiAnalyzeActivityPhoto: () => void | Promise<void>;
  handleAddActivity: () => void | Promise<void>;
  openAddField: () => void;
  openCalendarScreen: () => void;
};

export default function AiAnalysisScreen({
  cmsRuntimeCss,
  cmsPageFor,
  cmsBlockFor,
  cmsText,
  cmsSub,
  aiAccessStatus,
  aiAccessLoading,
  realFields,
  selectedField,
  setSelectedField,
  activityPhotoPreview,
  activityPhoto,
  activityNotes,
  setActivityNotes,
  aiAnalyzing,
  aiAnalysisError,
  aiAnalysis,
  activityFormLoading,
  setScreen,
  clearActivityPhoto,
  handleActivityPhotoChange,
  handleAiAnalyzeActivityPhoto,
  handleAddActivity,
  openAddField,
  openCalendarScreen,
}: AiAnalysisScreenProps) {
  const aiPage = cmsPageFor('aiAnalysis');
  const aiHeaderBlock = cmsBlockFor('aiAnalysis', 'page-header');
  const aiHeroBlock = cmsBlockFor('aiAnalysis', 'hero');
  const aiAccessBlock = cmsBlockFor('aiAnalysis', 'access');
  const aiFieldStepBlock = cmsBlockFor('aiAnalysis', 'field-step');
  const aiPhotoStepBlock = cmsBlockFor('aiAnalysis', 'photo-step');
  const aiPickerBlock = cmsBlockFor('aiAnalysis', 'photo-picker');
  const aiNoteBlock = cmsBlockFor('aiAnalysis', 'note');
  const aiAnalyzeBlock = cmsBlockFor('aiAnalysis', 'analyze-button');

  const canAnalyze =
    aiAccessStatus?.unlimited ||
    (aiAccessStatus?.freeRemaining ?? 0) > 0 ||
    (aiAccessStatus?.rewardCredits ?? 0) > 0;

  return (
    <>
      <style>{cmsRuntimeCss + onboardingStyles}</style>

      <div className="tp-ai-page">
        <header className="tp-ai-page-header">
          <button onClick={() => setScreen('home')}>←</button>

          <div>
            <span>TarlaPusula AI</span>
            <strong>
              {cmsText(
                aiHeaderBlock,
                aiPage?.title || 'Fotoğraftan Ön Analiz',
              )}
            </strong>
          </div>

          <div
            className="tp-ai-page-spark"
            style={{ fontSize: aiHeaderBlock?.icon_size || undefined }}
          >
            {aiHeaderBlock?.icon || aiPage?.icon || '✦'}
          </div>
        </header>

        <main className="tp-ai-page-content">
          <section className="tp-ai-hero">
            <div className="tp-ai-hero-icon">✦</div>

            <div>
              <span>{aiHeroBlock?.icon || 'AI TARLA ASİSTANI'}</span>
              <h1>
                {cmsText(
                  aiHeroBlock,
                  'Fotoğrafı çek, tarladaki belirtiyi birlikte inceleyelim.',
                )}
              </h1>
              <p>
                {cmsSub(
                  aiHeroBlock,
                  'Yaprak, meyve veya sorunlu bölgenin net bir fotoğrafını yükle. Sonuç kesin teşhis değil, hızlı bir saha ön değerlendirmesidir.',
                )}
              </p>
            </div>
          </section>

          <section className="tp-ai-access-card">
            <div className="tp-ai-access-copy">
              <span>{cmsText(aiAccessBlock, 'KULLANIM HAKKI')}</span>

              {aiAccessLoading ? (
                <strong>Kontrol ediliyor...</strong>
              ) : aiAccessStatus?.unlimited ? (
                <>
                  <strong>Pro • Sınırsız AI Analiz</strong>
                  <small>Ücretli aboneliğinde günlük sınır yok.</small>
                </>
              ) : (
                <>
                  <strong>
                    Bugün {aiAccessStatus?.freeRemaining ?? 0} ücretsiz analiz
                    hakkın var
                  </strong>
                  <small>
                    Ücretsiz planda her gün 1 analiz. Ek haklar ileride ödüllü
                    reklam izleyerek kazanılabilecek.
                  </small>
                </>
              )}
            </div>

            {!aiAccessStatus?.unlimited && (
              <div className="tp-ai-access-badges">
                <span>Günlük: {aiAccessStatus?.freeRemaining ?? 0}/1</span>
                <span>Ek hak: {aiAccessStatus?.rewardCredits ?? 0}</span>
              </div>
            )}
          </section>

          <section className="tp-ai-workspace">
            <div className="tp-ai-workspace-head">
              <div>
                <span>{aiFieldStepBlock?.icon || '1. TARLAYI SEÇ'}</span>
                <strong>
                  {cmsText(aiFieldStepBlock, 'Analizin hangi tarlaya ait?')}
                </strong>
              </div>
            </div>

            {realFields.length > 0 ? (
              <MobileWheelPicker
                className="tp-ai-field-select"
                title="Analiz edilecek tarla"
                value={selectedField ? String(selectedField.id) : ''}
                placeholder="Tarla seç"
                searchable
                options={realFields.map((field) => ({
                  value: String(field.id),
                  label: field.name,
                  subtitle: `${field.crop} • ${field.area.toLocaleString('tr-TR')} da`,
                }))}
                onChange={(value) => {
                  const field = realFields.find(
                    (item) => String(item.id) === value,
                  );
                  setSelectedField(field ?? null);
                  clearActivityPhoto();
                }}
              />
            ) : (
              <div className="tp-ai-empty-field">
                <strong>Önce bir tarla eklemelisin.</strong>
                <button onClick={openAddField}>+ Tarla Ekle</button>
              </div>
            )}

            <div className="tp-ai-workspace-head tp-ai-step-two">
              <div>
                <span>{aiPhotoStepBlock?.icon || '2. FOTOĞRAF'}</span>
                <strong>
                  {cmsText(
                    aiPhotoStepBlock,
                    'Belirtiyi net gösteren bir görüntü ekle',
                  )}
                </strong>
              </div>
            </div>

            {activityPhotoPreview ? (
              <div className="tp-ai-main-photo">
                <img src={activityPhotoPreview} alt="AI analiz fotoğrafı" />

                <div>
                  <strong>Fotoğraf hazır</strong>
                  <small>
                    Yakın çekim ve iyi ışık analiz kalitesini artırır.
                  </small>

                  <label>
                    Fotoğrafı Değiştir
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) =>
                        void handleActivityPhotoChange(e.target.files?.[0])
                      }
                    />
                  </label>

                  <button type="button" onClick={clearActivityPhoto}>
                    Fotoğrafı Kaldır
                  </button>
                </div>
              </div>
            ) : (
              <label className="tp-ai-main-picker">
                <div>📷</div>
                <strong>
                  {cmsText(aiPickerBlock, 'Fotoğraf Çek / Galeriden Seç')}
                </strong>
                <span>
                  {cmsSub(
                    aiPickerBlock,
                    'Yaprak, meyve, gövde veya sorunlu bölgeyi mümkün olduğunca net göster.',
                  )}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) =>
                    void handleActivityPhotoChange(e.target.files?.[0])
                  }
                />
              </label>
            )}

            <label className="tp-ai-note-field">
              {cmsText(aiNoteBlock, 'Gözlemin (isteğe bağlı)')}
              <textarea
                value={activityNotes}
                onChange={(e) => setActivityNotes(e.target.value)}
                placeholder="Örn: Yapraklardaki lekeler 3 gündür artıyor..."
              />
            </label>

            {!aiAccessStatus?.unlimited && !canAnalyze && (
              <div className="tp-ai-limit-box">
                <div>
                  <span>🔒</span>
                  <div>
                    <strong>Bugünkü ücretsiz hakkını kullandın</strong>
                    <p>Yarın tekrar 1 ücretsiz analiz hakkın olacak.</p>
                  </div>
                </div>

                <button type="button" disabled>
                  ▶ Reklam İzle • +1 Hak
                  <small>Yakında</small>
                </button>
              </div>
            )}

            <button
              className="tp-ai-main-analyze"
              type="button"
              onClick={() => void handleAiAnalyzeActivityPhoto()}
              disabled={
                aiAnalyzing ||
                !selectedField ||
                !activityPhoto ||
                (!canAnalyze && aiAccessStatus !== null)
              }
            >
              <span>{aiAnalyzing ? '◌' : '✦'}</span>
              {aiAnalyzing
                ? 'Gemini fotoğrafı inceliyor...'
                : cmsText(aiAnalyzeBlock, 'AI ile Analiz Et')}
            </button>

            {aiAnalysisError && (
              <div className="tp-ai-error tp-ai-page-error">
                {aiAnalysisError}
              </div>
            )}

            {aiAnalysis && (
              <div
                className={`tp-ai-result tp-ai-page-result tp-ai-${aiAnalysis.status}`}
              >
                <div className="tp-ai-result-head">
                  <div>
                    <span>AI ÖN DEĞERLENDİRME</span>
                    <strong>{aiAnalysis.headline}</strong>
                  </div>

                  <div className="tp-ai-confidence">
                    %{aiAnalysis.confidence}
                    <small>güven</small>
                  </div>
                </div>

                <div className="tp-ai-possible">
                  <span>Olası durum</span>
                  <strong>{aiAnalysis.possibleIssue}</strong>
                </div>

                {aiAnalysis.observations.length > 0 && (
                  <div className="tp-ai-list">
                    <span>Fotoğrafta görülenler</span>
                    {aiAnalysis.observations.map((item, index) => (
                      <p key={`main-ai-obs-${index}`}>• {item}</p>
                    ))}
                  </div>
                )}

                {aiAnalysis.recommendations.length > 0 && (
                  <div className="tp-ai-list">
                    <span>Önerilen sonraki adım</span>
                    {aiAnalysis.recommendations.map((item, index) => (
                      <p key={`main-ai-rec-${index}`}>• {item}</p>
                    ))}
                  </div>
                )}

                <div className="tp-ai-disclaimer">{aiAnalysis.disclaimer}</div>

                <button
                  type="button"
                  className="tp-ai-save-history"
                  disabled={activityFormLoading}
                  onClick={() => void handleAddActivity()}
                >
                  {activityFormLoading
                    ? 'Kaydediliyor...'
                    : '📒 Tarla Geçmişine Kaydet'}
                </button>
              </div>
            )}
          </section>
        </main>

        <nav className="bottomNav tp-ai-bottom-nav">
          <button onClick={() => setScreen('home')}>
            <span>⌂</span>
            Ana Sayfa
          </button>

          <button
            onClick={() => {
              setScreen('home');
              setTimeout(() => {
                document
                  .querySelector('.fieldsSection')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
          >
            <span>🌾</span>
            Tarlalarım
          </button>

          <button className="addButton active tp-ai-nav-main">
            <span>✦</span>
            AI Analiz
          </button>

          <button onClick={openCalendarScreen}>
            <span>▣</span>
            Takvim
          </button>

          <button>
            <span>•••</span>
            Daha Fazla
          </button>
        </nav>
      </div>
    </>
  );
}
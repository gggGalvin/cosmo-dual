const COSMIC_LANGUAGES = {
  'zh-CN': '简体中文', 'zh-TW': '繁體中文', en: 'English', ja: '日本語', ko: '한국어',
  es: 'Español', fr: 'Français', de: 'Deutsch', tr: 'Türkçe',
};

// Each row follows COSMIC_LANGUAGES order. Numbered slots preserve each language's word order.
const COSMIC_MESSAGES = {
  brand: ['Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual', 'Cosmo Dual'],
  enablePlugin: ['启用插件', '啟用外掛', 'Enable plugin', 'プラグインを有効化', '플러그인 활성화', 'Activar complemento', 'Activer l’extension', 'Plugin aktivieren', 'Eklentiyi etkinleştir'],
  disabled: ['已关闭', '已關閉', 'Off', 'オフ', '꺼짐', 'Desactivado', 'Désactivé', 'Aus', 'Kapalı'],
  language: ['界面语言', '介面語言', 'Interface language', '表示言語', '인터페이스 언어', 'Idioma de la interfaz', 'Langue de l’interface', 'Oberflächensprache', 'Arayüz dili'],
  autoYield: ['自动礼让', '自動禮讓', 'Auto-yield', '自動譲歩', '자동 양보', 'Cesión automática', 'Cession auto', 'Auto-Verzicht', 'Otomatik devir'],
  autoYieldHint: [
    '自动礼让会在检测到其他汉化插件或宿主已汉化时自动退出，避免冲突；选择具体语言则强制使用该语言。',
    '自動禮讓會在偵測到其他漢化外掛或宿主已在地化時自動退出，避免衝突；選擇具體語言則強制使用該語言。',
    'Auto-yield steps back if another localization plugin or host translation is detected; picking a specific language applies it directly.',
    '自動譲歩は他の翻訳プラグインやホスト翻訳を検知すると自動で退避します。個別の言語を選ぶとその言語を直接適用します。',
    '자동 양보는 다른 번역 플러그인이나 호스트 번역이 감지되면 자동으로 물러납니다. 특정 언어를 선택하면 해당 언어를 직접 적용합니다.',
    'Cesión automática se retira si detecta otro complemento o traducción del host; al elegir un idioma concreto se aplica directamente.',
    'Cession auto s’efface si une autre extension ou traduction hôte est détectée ; choisir une langue précise l’applique directement.',
    'Auto-Verzicht tritt zurück, wenn ein anderes Übersetzungs-Plugin erkannt wird; eine feste Sprache wird direkt angewendet.',
    'Otomatik devir, başka bir çeviri eklentisi veya yerel arayüz algılandığında geri çekilir; belirli bir dil seçildiğinde doğrudan uygulanır.',
  ],
  motion: ['动态效果', '動態效果', 'Motion effects', 'モーション効果', '모션 효과', 'Efectos de movimiento', 'Effets de mouvement', 'Bewegungseffekte', 'Hareket efektleri'],
  static: ['静态', '靜態', 'Static', '静止', '정적', 'Estático', 'Statique', 'Statisch', 'Sabit'],
  balanced: ['均衡', '均衡', 'Balanced', 'バランス', '균형', 'Equilibrado', 'Équilibré', 'Ausgewogen', 'Dengeli'],
  immersive: ['沉浸', '沉浸', 'Immersive', '没入', '몰입', 'Inmersivo', 'Immersif', 'Immersiv', 'Sürükleyici'],
  startupAnimation: ['开机动画', '開機動畫', 'Startup animation', '起動アニメーション', '시작 애니메이션', 'Animación de inicio', 'Animation de démarrage', 'Startanimation', 'Başlangıç animasyonu'],
  startupSound: ['启动音效', '啟動音效', 'Startup sound', '起動音', '시작 사운드', 'Sonido de inicio', 'Son de démarrage', 'Startton', 'Başlangıç sesi'],
  switchToDark: ['切换至深色模式', '切換至深色模式', 'Switch to dark mode', 'ダークモードに切り替え', '다크 모드로 전환', 'Cambiar a modo oscuro', 'Passer en mode sombre', 'In den Dunkelmodus wechseln', 'Koyu moda geç'],
  switchToLight: ['切换至浅色模式', '切換至淺色模式', 'Switch to light mode', 'ライトモードに切り替え', '라이트 모드로 전환', 'Cambiar a modo claro', 'Passer en mode clair', 'In den Hellmodus wechseln', 'Açık moda geç'],
  effort: ['推理强度', '推理強度', 'Reasoning effort', '推論強度', '추론 강도', 'Esfuerzo de razonamiento', 'Intensité du raisonnement', 'Denkintensität', 'Akıl yürütme düzeyi'],
  minimal: ['最低', '最低', 'Minimal', '最小', '최소', 'Mínimo', 'Minimal', 'Minimal', 'En düşük'],
  low: ['低', '低', 'Low', '低', '낮음', 'Bajo', 'Faible', 'Niedrig', 'Düşük'],
  medium: ['中', '中', 'Medium', '中', '중간', 'Medio', 'Moyen', 'Mittel', 'Orta'],
  high: ['高', '高', 'High', '高', '높음', 'Alto', 'Élevé', 'Hoch', 'Yüksek'],
  veryHigh: ['很高', '很高', 'Very high', '非常に高い', '매우 높음', 'Muy alto', 'Très élevé', 'Sehr hoch', 'Çok yüksek'],
  extra: ['超高', '超高', 'Extra', '特大', '아주 높음', 'Extra', 'Extra', 'Extra', 'Ekstra'],
  max: ['最高', '最高', 'Max', '最大', '최대', 'Máximo', 'Maximum', 'Maximal', 'En yüksek'],
  auto: ['自动', '自動', 'Auto', '自動', '자동', 'Automático', 'Automatique', 'Automatisch', 'Otomatik'],
  usage: ['Antigravity 使用统计', 'Antigravity 使用統計', 'Antigravity usage', 'Antigravity の使用状況', 'Antigravity 사용량', 'Uso de Antigravity', 'Utilisation d’Antigravity', 'Antigravity-Nutzung', 'Antigravity kullanımı'],
  overview: ['概览', '總覽', 'Overview', '概要', '개요', 'Resumen', 'Vue d’ensemble', 'Übersicht', 'Genel bakış'],
  models: ['模型', '模型', 'Models', 'モデル', '모델', 'Modelos', 'Modèles', 'Modelle', 'Modeller'],
  quotas: ['模型配额', '模型配額', 'Model quotas', 'モデルの割り当て', '모델 할당량', 'Cuotas de modelos', 'Quotas des modèles', 'Modellkontingente', 'Model kotaları'],
  quotaRemaining: ['剩余模型配额', '剩餘模型配額', 'Remaining model quotas', 'モデル割り当ての残量', '남은 모델 할당량', 'Cuotas de modelos restantes', 'Quotas de modèles restants', 'Verbleibende Modellkontingente', 'Kalan model kotaları'],
  refreshQuota: ['刷新配额', '重新整理配額', 'Refresh quotas', '割り当てを更新', '할당량 새로 고침', 'Actualizar cuotas', 'Actualiser les quotas', 'Kontingente aktualisieren', 'Kotaları yenile'],
  refreshing: ['正在刷新…', '正在重新整理…', 'Refreshing…', '更新中…', '새로 고치는 중…', 'Actualizando…', 'Actualisation…', 'Wird aktualisiert…', 'Yenileniyor…'],
  weekly: ['周配额', '每週配額', 'Weekly quota', '週間割り当て', '주간 할당량', 'Cuota semanal', 'Quota hebdomadaire', 'Wochenkontingent', 'Haftalık kota'],
  fiveHours: ['5 小时窗口', '5 小時時段', '5-hour window', '5 時間枠', '5시간 구간', 'Ventana de 5 horas', 'Fenêtre de 5 h', '5-Stunden-Fenster', '5 saatlik dönem'],
  ample: ['充裕', '充足', 'Available', '余裕あり', '여유 있음', 'Disponible', 'Disponible', 'Verfügbar', 'Yeterli'],
  tight: ['余量偏紧', '餘量偏低', 'Running low', '残量わずか', '잔여량 부족', 'Cuota baja', 'Quota faible', 'Knapp', 'Az kaldı'],
  unavailable: ['未返回', '未回傳', 'Unavailable', '取得できません', '정보 없음', 'No disponible', 'Indisponible', 'Nicht verfügbar', 'Kullanılamıyor'],
  awaitingReset: ['等待重置', '等待重設', 'Awaiting reset', 'リセット待ち', '초기화 대기', 'Pendiente de reinicio', 'Réinitialisation en attente', 'Wartet auf Zurücksetzung', 'Sıfırlama bekleniyor'],
  resetsAt: ['重置时间 {0}', '重設時間 {0}', 'Resets at {0}', '{0} にリセット', '{0}에 초기화', 'Se restablece a las {0}', 'Réinitialisation à {0}', 'Zurücksetzung um {0}', 'Sıfırlama: {0}'],
  quotaMissing: ['暂未收到配额，可点击刷新重试。', '暫未收到配額，可以重新整理再試。', 'No quota data yet. Refresh to retry.', '割り当てを取得できませんでした。更新して再試行してください。', '할당량 정보가 없습니다. 새로 고쳐 다시 시도하세요.', 'Aún no hay datos de cuota. Actualiza para reintentar.', 'Aucune donnée de quota. Actualisez pour réessayer.', 'Noch keine Kontingentdaten. Erneut aktualisieren.', 'Kota bilgisi henüz yok. Tekrar denemek için yenileyin.'],
  quotaStale: ['刷新未成功，显示上次读取的配额。', '重新整理失敗，目前顯示上次取得的配額。', 'Refresh failed. Showing the last known quotas.', '更新に失敗したため、前回の割り当てを表示しています。', '새로 고치지 못해 마지막 할당량을 표시합니다.', 'No se pudo actualizar. Se muestran las últimas cuotas conocidas.', 'Échec de l’actualisation. Les derniers quotas connus sont affichés.', 'Aktualisierung fehlgeschlagen. Die zuletzt bekannten Kontingente werden angezeigt.', 'Yenileme başarısız. Son bilinen kotalar gösteriliyor.'],
  period: ['统计时间', '統計期間', 'Time range', '集計期間', '기간', 'Intervalo', 'Période', 'Zeitraum', 'Zaman aralığı'],
  lastDays: ['近 {0} 天', '近 {0} 天', 'Last {0} days', '過去 {0} 日間', '최근 {0}일', 'Últimos {0} días', '{0} derniers jours', 'Letzte {0} Tage', 'Son {0} gün'],
  workspace: ['工作区筛选', '篩選工作區', 'Filter by workspace', 'ワークスペースで絞り込む', '작업 공간으로 필터링', 'Filtrar por espacio de trabajo', 'Filtrer par espace de travail', 'Nach Arbeitsbereich filtern', 'Çalışma alanına göre filtrele'],
  allWorkspaces: ['全部工作区', '所有工作區', 'All workspaces', 'すべてのワークスペース', '모든 작업 공간', 'Todos los espacios', 'Tous les espaces', 'Alle Arbeitsbereiche', 'Tüm çalışma alanları'],
  reading: ['正在读取…', '正在讀取…', 'Loading…', '読み込み中…', '불러오는 중…', 'Cargando…', 'Chargement…', 'Wird geladen…', 'Yükleniyor…'],
  refreshUsage: ['刷新统计', '重新整理統計', 'Refresh usage', '使用状況を更新', '사용량 새로 고침', 'Actualizar uso', 'Actualiser l’utilisation', 'Nutzung aktualisieren', 'Kullanımı yenile'],
  usageMissing: ['暂未读取到会话统计。', '暫未取得對話統計。', 'Conversation statistics are unavailable.', '会話の統計を取得できませんでした。', '대화 통계를 가져오지 못했습니다.', 'Las estadísticas de conversaciones no están disponibles.', 'Statistiques des conversations indisponibles.', 'Konversationsstatistiken sind nicht verfügbar.', 'Konuşma istatistikleri alınamadı.'],
  usageLoading: ['正在读取 Antigravity 会话统计…', '正在讀取 Antigravity 對話統計…', 'Loading Antigravity conversation statistics…', 'Antigravity の会話統計を読み込み中…', 'Antigravity 대화 통계를 불러오는 중…', 'Cargando estadísticas de Antigravity…', 'Chargement des statistiques d’Antigravity…', 'Antigravity-Statistiken werden geladen…', 'Antigravity istatistikleri yükleniyor…'],
  sessions: ['会话数', '對話數', 'Conversations', '会話数', '대화 수', 'Conversaciones', 'Conversations', 'Konversationen', 'Konuşmalar'],
  messages: ['消息数', '訊息數', 'Messages', 'メッセージ数', '메시지 수', 'Mensajes', 'Messages', 'Nachrichten', 'Mesajlar'],
  totalTokens: ['Token 总量', 'Token 總量', 'Total tokens', '合計トークン', '총 토큰', 'Tokens totales', 'Total de jetons', 'Tokens gesamt', 'Toplam belirteç'],
  activeDays: ['活跃天数', '活躍天數', 'Active days', '利用日数', '활동 일수', 'Días activos', 'Jours actifs', 'Aktive Tage', 'Etkin günler'],
  cacheRate: ['缓存命中率', '快取命中率', 'Cache hit rate', 'キャッシュヒット率', '캐시 적중률', 'Tasa de aciertos de caché', 'Taux de succès du cache', 'Cache-Trefferrate', 'Önbellek isabet oranı'],
  topModel: ['最常用模型', '最常用模型', 'Most used model', 'よく使うモデル', '가장 많이 사용한 모델', 'Modelo más usado', 'Modèle le plus utilisé', 'Meistgenutztes Modell', 'En çok kullanılan model'],
  mainSub: ['主会话 / 子代理', '主對話 / 子代理', 'Main / subagent', 'メイン / サブエージェント', '기본 / 하위 에이전트', 'Principal / subagente', 'Principal / sous-agent', 'Haupt- / Unteragent', 'Ana aracı / alt aracı'],
  activity: ['活动热力图', '活動熱圖', 'Activity heatmap', '活動ヒートマップ', '활동 히트맵', 'Mapa de calor de actividad', 'Carte thermique de l’activité', 'Aktivitäts-Heatmap', 'Etkinlik ısı haritası'],
  dailyActivity: ['每日活跃度', '每日活躍度', 'Daily activity', '日別アクティビティ', '일별 활동', 'Actividad diaria', 'Activité quotidienne', 'Tägliche Aktivität', 'Günlük etkinlik'],
  activeSummary: ['活跃 {0} / {1} 天', '活躍 {0} / {1} 天', 'Active {0} / {1} days', '稼働 {0} / {1} 日', '활동 {0} / {1}일', 'Activo {0} / {1} días', 'Actif {0} / {1} j', 'Aktiv {0} / {1} Tage', 'Etkin {0} / {1} gün'],
  dailyTokens: ['模型每日 Token 使用量', '模型每日 Token 用量', 'Daily tokens by model', 'モデル別の毎日のトークン使用量', '모델별 일일 토큰 사용량', 'Tokens diarios por modelo', 'Jetons quotidiens par modèle', 'Tägliche Tokens pro Modell', 'Modele göre günlük belirteçler'],
  noUsage: ['该时间范围内没有模型用量。', '這段期間沒有模型用量。', 'No model usage in this period.', 'この期間のモデル使用量はありません。', '이 기간의 모델 사용량이 없습니다.', 'No hay uso de modelos en este período.', 'Aucune utilisation de modèle sur cette période.', 'Keine Modellnutzung in diesem Zeitraum.', 'Bu dönemde model kullanımı yok.'],
  partialUsage: ['部分会话暂未返回统计，当前显示已读数据。', '部分對話尚無統計，目前顯示已取得的資料。', 'Some conversation data is missing. Showing available data.', '一部の会話データを取得できませんでした。取得済みのデータを表示しています。', '일부 대화 데이터가 누락되어 확인 가능한 데이터만 표시합니다.', 'Faltan datos de algunas conversaciones. Se muestran los disponibles.', 'Certaines conversations manquent. Seules les données disponibles sont affichées.', 'Einige Konversationsdaten fehlen. Verfügbare Daten werden angezeigt.', 'Bazı konuşma verileri eksik. Mevcut veriler gösteriliyor.'],
  unknownModel: ['未标注模型', '未標註的模型', 'Unknown model', '不明なモデル', '알 수 없는 모델', 'Modelo desconocido', 'Modèle inconnu', 'Unbekanntes Modell', 'Bilinmeyen model'],
  tokenBreakdown: ['{0} 输入 / {1} 输出 · 缓存 {2}', '{0} 輸入 / {1} 輸出 · 快取 {2}', '{0} in / {1} out · Cache {2}', '入力 {0} / 出力 {1} · キャッシュ {2}', '입력 {0} / 출력 {1} · 캐시 {2}', '{0} entrada / {1} salida · Caché {2}', '{0} entrée / {1} sortie · Cache {2}', '{0} Eingabe / {1} Ausgabe · Cache {2}', '{0} girdi / {1} çıktı · Önbellek {2}'],
  conversationUsage: ['对话用量', '對話用量', 'Conversation usage', '会話の使用状況', '대화 사용량', 'Uso de la conversación', 'Utilisation de la conversation', 'Konversationsnutzung', 'Konuşma kullanımı'],
  cache: ['缓存 {0}', '快取 {0}', 'Cache {0}', 'キャッシュ {0}', '캐시 {0}', 'Caché {0}', 'Cache {0}', 'Cache {0}', 'Önbellek {0}'],
  context: ['上下文 {0}', '上下文 {0}', 'Context {0}', 'コンテキスト {0}', '컨텍스트 {0}', 'Contexto {0}', 'Contexte {0}', 'Kontext {0}', 'Bağlam {0}'],
  quota: ['额度', '額度', 'Quota', '残量', '할당량', 'Cuota', 'Quota', 'Kontingent', 'Kota'],
};

function resolveAutoLanguage() {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const list = Array.isArray(nav?.languages) && nav.languages.length ? nav.languages : [nav?.language];
  for (const item of list) {
    const raw = String(item || '').trim().toLowerCase().replace(/_/g, '-');
    if (/^zh-(tw|hk|mo|hant)/.test(raw)) return 'zh-TW';
    if (/^zh(?:\b|-)/.test(raw)) return 'zh-CN';
    for (const code of ['ja', 'ko', 'es', 'fr', 'de', 'tr']) {
      if (raw === code || raw.startsWith(code + '-')) return code;
    }
  }
  // Electron hosts often report en-US on zh machines; fall back to Cosmic's default zh-CN.
  return 'zh-CN';
}

function cosmicReadPref(key) {
  try {
    const local = localStorage.getItem(key);
    if (local !== null) return local;
  } catch {}
  const saved = typeof cosmicSavedPrefs === 'object' && cosmicSavedPrefs ? cosmicSavedPrefs[key] : undefined;
  if (typeof saved === 'string') {
    try { localStorage.setItem(key, saved); } catch {}
    return saved;
  }
  return null;
}

function cosmicWritePref(key, value) {
  const str = String(value);
  try { localStorage.setItem(key, str); } catch {}
  if (typeof cosmicSavedPrefs === 'object' && cosmicSavedPrefs) {
    try { cosmicSavedPrefs[key] = str; } catch {}
  }
  try {
    if (typeof globalThis.__cosmicSavePrefs === 'function') {
      globalThis.__cosmicSavePrefs(JSON.stringify({ [key]: str }));
    }
  } catch {}
}

function makeCosmicLanguage() {
  const key = 'cosmic-origin:language';
  const codes = Object.keys(COSMIC_LANGUAGES);
  let selection = 'auto';
  const saved = cosmicReadPref(key);
  if (saved === 'auto' || Object.hasOwn(COSMIC_LANGUAGES, saved)) selection = saved;
  let code = selection === 'auto' ? resolveAutoLanguage() : selection;
  return {
    get code() { return code; },
    get selection() { return selection; },
    get autoYield() { return selection === 'auto'; },
    t(message, ...args) {
      return COSMIC_MESSAGES[message][codes.indexOf(code)].replace(/\{(\d+)\}/g, (_, index) => args[index]);
    },
    set(next) {
      if (next === selection || (next !== 'auto' && !Object.hasOwn(COSMIC_LANGUAGES, next))) return false;
      selection = next;
      code = selection === 'auto' ? resolveAutoLanguage() : selection;
      cosmicWritePref(key, next);
      return true;
    },
  };
}

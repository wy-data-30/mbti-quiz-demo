const STORAGE_KEY = 'mbti_demo_progress_v1';

/**
 * 为当前题库生成轻量签名，避免替换题库后误复用旧题库答案
 */
export function getQuestionSignature(questions) {
  if (!Array.isArray(questions) || questions.length === 0) return 'empty';
  const ids = questions.map((q) => q.id).join(',');
  let hash = 0;
  for (let i = 0; i < ids.length; i += 1) {
    hash = (hash * 31 + ids.charCodeAt(i)) >>> 0;
  }
  return `${questions.length}_${hash.toString(16)}`;
}

export function loadProgress(expectedSignature) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    if (expectedSignature && parsed.signature && parsed.signature !== expectedSignature) {
      return { mismatched: true, previous: parsed };
    }

    return {
      mismatched: false,
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      currentIndex: typeof parsed.currentIndex === 'number' ? parsed.currentIndex : 0,
      view: parsed.view || 'intro',
      updatedAt: parsed.updatedAt || null,
      signature: parsed.signature || expectedSignature
    };
  } catch (err) {
    console.warn('[MBTI Storage] 读取本地进度失败：', err);
    return null;
  }
}

export function saveProgress({ answers, currentIndex, view, signature }) {
  try {
    const payload = {
      answers,
      currentIndex,
      view,
      signature,
      updatedAt: new Date().toISOString()
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('[MBTI Storage] 写入本地进度失败：', err);
  }
}

export function clearProgress() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('[MBTI Storage] 清除本地进度失败：', err);
  }
}

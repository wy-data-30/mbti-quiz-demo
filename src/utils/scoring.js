import { DIMENSION_META, DIMENSION_ORDER } from './validateQuestions.js';

export const LIKERT_OPTIONS = [
  { value: 1, label: '非常不符合', shortLabel: '非常不符', keyHint: '1' },
  { value: 2, label: '不太符合', shortLabel: '不太符合', keyHint: '2' },
  { value: 3, label: '一般 / 中立', shortLabel: '一般中立', keyHint: '3' },
  { value: 4, label: '比较符合', shortLabel: '比较符合', keyHint: '4' },
  { value: 5, label: '非常符合', shortLabel: '非常符合', keyHint: '5' }
];

export const BORDERLINE_MIN = 45;
export const BORDERLINE_MAX = 55;

/**
 * 计算 MBTI 四维净分、百分比、边界倾向与最接近的另一种可能类型
 * @param {Array} questions
 * @param {Record<string, number>} answers  { [questionId]: 1..5 }
 */
export function calculateMbtiResult(questions, answers) {
  const buckets = {};
  for (const dim of DIMENSION_ORDER) {
    buckets[dim] = {
      dimension: dim,
      netScore: 0,
      count: 0,
      answeredCount: 0
    };
  }

  for (const q of questions) {
    const bucket = buckets[q.dimension];
    if (!bucket) continue;
    bucket.count += 1;
    const raw = answers[q.id];
    if (typeof raw === 'number' && raw >= 1 && raw <= 5) {
      bucket.answeredCount += 1;
      const centered = raw - 3; // -2, -1, 0, +1, +2
      bucket.netScore += centered * q.direction;
    }
  }

  const dimensions = DIMENSION_ORDER.map((dim) => {
    const meta = DIMENSION_META[dim];
    const b = buckets[dim];
    const maxAbsScore = Math.max(b.count * 2, 1);
    const rawFirstPercent = ((b.netScore + maxAbsScore) / (2 * maxAbsScore)) * 100;
    const firstPercent = Number(rawFirstPercent.toFixed(1));
    const secondPercent = Number((100 - firstPercent).toFixed(1));

    const isFirstDominant = b.netScore >= 0;
    const dominantPole = isFirstDominant ? meta.firstPole : meta.secondPole;
    const secondaryPole = isFirstDominant ? meta.secondPole : meta.firstPole;
    const dominantPercent = isFirstDominant ? firstPercent : secondPercent;
    const secondaryPercent = isFirstDominant ? secondPercent : firstPercent;

    // 45% - 55% 区间（含端点）判定为边界倾向
    const distanceFromCenter = Math.abs(rawFirstPercent - 50);
    const isBorderline = distanceFromCenter <= 5 + 1e-9;

    return {
      key: dim,
      name: meta.name,
      color: meta.color,
      firstPole: meta.firstPole,
      secondPole: meta.secondPole,
      firstLabel: meta.firstLabel,
      secondLabel: meta.secondLabel,
      firstShort: meta.firstShort,
      secondShort: meta.secondShort,
      firstDesc: meta.firstDesc,
      secondDesc: meta.secondDesc,
      count: b.count,
      answeredCount: b.answeredCount,
      netScore: b.netScore,
      maxAbsScore,
      firstPercent,
      secondPercent,
      dominantPole,
      secondaryPole,
      dominantPercent,
      secondaryPercent,
      distanceFromCenter: Number(distanceFromCenter.toFixed(2)),
      isBorderline
    };
  });

  const type = dimensions.map((d) => d.dominantPole).join('');
  const borderlineDimensions = dimensions.filter((d) => d.isBorderline);

  // 找出最接近 50% 的维度，翻转该维度极性得到“最接近的另一种可能类型”
  const sortedByCloseness = [...dimensions].sort(
    (a, b) => a.distanceFromCenter - b.distanceFromCenter
  );
  const closestDim = sortedByCloseness[0];

  const flipDimensionType = (targetDimKey) =>
    dimensions
      .map((d) => (d.key === targetDimKey ? d.secondaryPole : d.dominantPole))
      .join('');

  const closestAlternative = {
    type: flipDimensionType(closestDim.key),
    flippedDimension: closestDim.key,
    flippedDimensionName: closestDim.name,
    fromPole: closestDim.dominantPole,
    toPole: closestDim.secondaryPole,
    firstPercent: closestDim.firstPercent,
    secondPercent: closestDim.secondPercent,
    isBorderline: closestDim.isBorderline
  };

  // 若存在多个边界维度，额外列出其余单维翻转的临近类型
  const additionalBorderlineTypes = borderlineDimensions
    .filter((d) => d.key !== closestDim.key)
    .sort((a, b) => a.distanceFromCenter - b.distanceFromCenter)
    .map((d) => ({
      type: flipDimensionType(d.key),
      flippedDimension: d.key,
      flippedDimensionName: d.name,
      fromPole: d.dominantPole,
      toPole: d.secondaryPole,
      firstPercent: d.firstPercent,
      secondPercent: d.secondPercent
    }));

  return {
    type,
    dimensions,
    hasBorderline: borderlineDimensions.length > 0,
    borderlineDimensions,
    closestAlternative,
    additionalBorderlineTypes
  };
}

/**
 * 将字符串或字符串数组规范化为数组
 */
export function normalizeList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

/**
 * 生成一键复制的中文结果摘要文本
 */
export function formatResultSummaryText(scoreResult, resultsMap) {
  const profile = resultsMap?.[scoreResult.type] || {};
  const altProfile = resultsMap?.[scoreResult.closestAlternative.type] || {};

  const dimLines = scoreResult.dimensions.map((d) => {
    const tag = d.isBorderline ? ' [边界倾向]' : '';
    const netText = d.netScore > 0 ? `+${d.netScore}` : `${d.netScore}`;
    return `- ${d.name} (${d.firstPole}/${d.secondPole})：${d.firstPole} ${d.firstPercent}% vs ${d.secondPole} ${d.secondPercent}%（净分 ${netText}）${tag}`;
  });

  const strengths = normalizeList(profile.strengths)
    .map((s) => `  · ${s}`)
    .join('\n');
  const blindspots = normalizeList(profile.blindspots)
    .map((s) => `  · ${s}`)
    .join('\n');
  const advice = normalizeList(profile.advice)
    .map((s) => `  · ${s}`)
    .join('\n');

  const lines = [
    `【MBTI 人格倾向测评结果】`,
    `测试类型：${scoreResult.type}${profile.title ? ` · ${profile.title}` : ''}`,
    '',
    '一、四维倾向分布',
    ...dimLines,
    ''
  ];

  if (scoreResult.hasBorderline) {
    const alt = scoreResult.closestAlternative;
    lines.push(
      `二、边界倾向与相近类型`,
      `检测到 ${scoreResult.borderlineDimensions.map((d) => `${d.firstPole}/${d.secondPole}`).join('、')} 处于 45%–55% 边界区间。`,
      `最接近的另一种可能类型：${alt.type}${altProfile.title ? `（${altProfile.title}）` : ''}（因 ${alt.flippedDimensionName} ${alt.fromPole}/${alt.toPole} 维度最为接近中线）。`,
      ''
    );
  }

  if (profile.summary) {
    lines.push(`三、类型概览`, profile.summary, '');
  }
  if (profile.cognitiveStack || profile.innerContrast || profile.stressMode) {
    lines.push('四、深层画像');
    if (profile.cognitiveStack) {
      lines.push(`  · 认知功能栈：${profile.cognitiveStack}`);
    }
    if (profile.innerContrast) {
      lines.push(`  · 外在人设 vs 内心 OS：${profile.innerContrast}`);
    }
    if (profile.stressMode) {
      lines.push(`  · 电量告急 / 压力状态：${profile.stressMode}`);
    }
    lines.push('');
  }
  if (strengths) {
    lines.push(`五、核心优势`, strengths, '');
  }
  if (blindspots) {
    lines.push(`六、潜在盲点`, blindspots, '');
  }
  if (profile.workStyle) {
    lines.push(`七、工作与协作风格`, Array.isArray(profile.workStyle) ? profile.workStyle.join('\n') : profile.workStyle, '');
  }
  if (advice) {
    lines.push(`八、成长建议`, advice);
  }

  return lines.join('\n').trim();
}

/**
 * 构建导出的结构化 JSON 数据
 */
export function buildResultExportPayload(scoreResult, resultsMap, answers, questions) {
  const profile = resultsMap?.[scoreResult.type] || null;
  const altType = scoreResult.closestAlternative.type;
  const altProfile = resultsMap?.[altType] || null;

  return {
    exportedAt: new Date().toISOString(),
    totalQuestions: questions.length,
    answeredQuestions: Object.keys(answers).length,
    result: {
      type: scoreResult.type,
      title: profile?.title || '',
      hasBorderline: scoreResult.hasBorderline,
      borderlineDimensions: scoreResult.borderlineDimensions.map((d) => d.key),
      closestAlternative: {
        ...scoreResult.closestAlternative,
        title: altProfile?.title || ''
      },
      additionalBorderlineTypes: scoreResult.additionalBorderlineTypes,
      dimensions: scoreResult.dimensions.map((d) => ({
        dimension: d.key,
        name: d.name,
        netScore: d.netScore,
        maxAbsScore: d.maxAbsScore,
        firstPole: d.firstPole,
        firstPercent: d.firstPercent,
        secondPole: d.secondPole,
        secondPercent: d.secondPercent,
        dominantPole: d.dominantPole,
        isBorderline: d.isBorderline
      }))
    },
    profile,
    answers
  };
}

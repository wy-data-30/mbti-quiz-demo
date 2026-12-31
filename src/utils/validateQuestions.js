export const DIMENSION_META = {
  EI: {
    key: 'EI',
    name: '能量来源',
    firstPole: 'E',
    secondPole: 'I',
    firstLabel: '外向 (E)',
    secondLabel: '内向 (I)',
    firstShort: '外向',
    secondShort: '内向',
    firstDesc: '从外部互动、表达与人际交流中获取能量',
    secondDesc: '从独处反思、深度专注与内心世界获取能量',
    color: '#3B66F5'
  },
  SN: {
    key: 'SN',
    name: '信息获取',
    firstPole: 'S',
    secondPole: 'N',
    firstLabel: '实感 (S)',
    secondLabel: '直觉 (N)',
    firstShort: '实感',
    secondShort: '直觉',
    firstDesc: '关注具体事实、当下细节与可验证的实践经验',
    secondDesc: '关注抽象规律、深层含义与未来的多种可能性',
    color: '#0D9488'
  },
  TF: {
    key: 'TF',
    name: '决策方式',
    firstPole: 'T',
    secondPole: 'F',
    firstLabel: '思考 (T)',
    secondLabel: '情感 (F)',
    firstShort: '思考',
    secondShort: '情感',
    firstDesc: '优先依据客观逻辑、公平标准与因果分析做判断',
    secondDesc: '优先考量人的感受、价值认同与关系和谐做判断',
    color: '#D97706'
  },
  JP: {
    key: 'JP',
    name: '生活节奏',
    firstPole: 'J',
    secondPole: 'P',
    firstLabel: '判断 (J)',
    secondLabel: '感知 (P)',
    firstShort: '判断',
    secondShort: '感知',
    firstDesc: '偏好清晰计划、尽早定论与有条理的执行节奏',
    secondDesc: '偏好灵活弹性、保持开放与随情境应变的探索',
    color: '#7C3AED'
  }
};

export const DIMENSION_ORDER = ['EI', 'SN', 'TF', 'JP'];

export const ALL_MBTI_TYPES = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'
];

/**
 * 校验题库结构、各维度题量是否相等、以及每维度正反向题是否对称
 * @param {Array} questions
 */
export function validateQuestions(questions) {
  const errors = [];
  const warnings = [];
  const summary = {};

  for (const dim of DIMENSION_ORDER) {
    const meta = DIMENSION_META[dim];
    summary[dim] = {
      dimension: dim,
      name: meta.name,
      firstPole: meta.firstPole,
      secondPole: meta.secondPole,
      total: 0,
      positive: 0,
      negative: 0
    };
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    errors.push('题库为空或格式错误：questions.json 必须是非空数组。');
    return {
      valid: false,
      total: 0,
      errors,
      warnings,
      summary,
      isDimensionCountEqual: false,
      isDirectionBalanced: false
    };
  }

  const seenIds = new Set();

  questions.forEach((item, idx) => {
    const label = `第 ${idx + 1} 题${item?.id ? ` (${item.id})` : ''}`;

    if (!item || typeof item !== 'object') {
      errors.push(`${label} 不是合法对象。`);
      return;
    }

    if (!item.id || typeof item.id !== 'string') {
      errors.push(`${label} 缺少有效的字符串 id。`);
    } else if (seenIds.has(item.id)) {
      errors.push(`题目 id 重复：${item.id}`);
    } else {
      seenIds.add(item.id);
    }

    if (!item.text || typeof item.text !== 'string' || !item.text.trim()) {
      errors.push(`${label} 缺少有效的题干 text。`);
    }

    if (!DIMENSION_ORDER.includes(item.dimension)) {
      errors.push(`${label} 的 dimension "${item.dimension}" 无效，应为 EI / SN / TF / JP 之一。`);
      return;
    }

    if (item.direction !== 1 && item.direction !== -1) {
      errors.push(`${label} 的 direction "${item.direction}" 无效，必须为 1（正向）或 -1（反向）。`);
      return;
    }

    const meta = DIMENSION_META[item.dimension];
    const expectedPole = item.direction === 1 ? meta.firstPole : meta.secondPole;
    if (item.pole && item.pole !== expectedPole) {
      errors.push(
        `${label} 的 pole "${item.pole}" 与 dimension=${item.dimension}, direction=${item.direction} 不一致（期望 "${expectedPole}"）。`
      );
    }

    const bucket = summary[item.dimension];
    bucket.total += 1;
    if (item.direction === 1) {
      bucket.positive += 1;
    } else {
      bucket.negative += 1;
    }
  });

  // 检查四个维度题量是否相等
  const counts = DIMENSION_ORDER.map((dim) => summary[dim].total);
  const firstCount = counts[0];
  const isDimensionCountEqual = counts.every((c) => c === firstCount && c > 0);
  if (!isDimensionCountEqual) {
    const detail = DIMENSION_ORDER.map((d) => `${d}=${summary[d].total}`).join('，');
    errors.push(`各维度题量不均（${detail}），四个维度题量必须相等。`);
  }

  // 检查每个维度正反向题是否各半对称
  let isDirectionBalanced = true;
  for (const dim of DIMENSION_ORDER) {
    const b = summary[dim];
    if (b.positive !== b.negative) {
      isDirectionBalanced = false;
      errors.push(
        `${dim} 维度正反向题不对称：${b.firstPole}(+1) 有 ${b.positive} 题，${b.secondPole}(-1) 有 ${b.negative} 题。`
      );
    }
  }

  // 题量建议提示
  if (questions.length < 60 || questions.length > 80) {
    warnings.push(`当前总题量为 ${questions.length} 题，建议保持在 60–80 题之间以兼顾信度与作答体验。`);
  }

  return {
    valid: errors.length === 0,
    total: questions.length,
    errors,
    warnings,
    summary,
    isDimensionCountEqual,
    isDirectionBalanced
  };
}

/**
 * 校验 16 型结果配置完整性
 */
export function validateResults(results) {
  const errors = [];
  const requiredStringFields = [
    'title',
    'summary',
    'cognitiveStack',
    'innerContrast',
    'stressMode',
    'workStyle'
  ];
  const requiredListOrStringFields = ['strengths', 'blindspots', 'advice'];

  if (!results || typeof results !== 'object' || Array.isArray(results)) {
    return { valid: false, errors: ['results.json 必须是以 16 型代码为键的对象。'] };
  }

  for (const type of ALL_MBTI_TYPES) {
    const entry = results[type];
    if (!entry || typeof entry !== 'object') {
      errors.push(`results.json 缺少类型 "${type}" 的说明。`);
      continue;
    }

    for (const field of requiredStringFields) {
      const val = entry[field];
      if (typeof val !== 'string' || !val.trim()) {
        errors.push(`results.json 中 "${type}" 缺少有效的字符串字段 "${field}"。`);
      }
    }

    for (const field of requiredListOrStringFields) {
      const val = entry[field];
      const isValidString = typeof val === 'string' && val.trim().length > 0;
      const isValidArray =
        Array.isArray(val) &&
        val.length > 0 &&
        val.every((item) => typeof item === 'string' && item.trim().length > 0);
      if (!isValidString && !isValidArray) {
        errors.push(`results.json 中 "${type}" 缺少有效的列表字段 "${field}"。`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * 应用启动时的控制台自检函数
 */
export function runStartupSelfCheck(questions, results = null) {
  const report = validateQuestions(questions);
  const resultReport = results ? validateResults(results) : null;

  console.groupCollapsed(
    `%c[MBTI 题库自检] ${report.valid ? '通过 ✓' : '发现异常 ✕'} · 共 ${report.total} 题`,
    `color: ${report.valid ? '#059669' : '#DC2626'}; font-weight: 700;`
  );

  const tableData = DIMENSION_ORDER.map((dim) => {
    const s = report.summary[dim];
    return {
      维度: `${dim} (${s.name})`,
      总题量: s.total,
      正向题数: `${s.firstPole}(+1): ${s.positive}`,
      反向题数: `${s.secondPole}(-1): ${s.negative}`,
      正反对称: s.positive === s.negative ? '✓ 对称' : '✕ 不对称'
    };
  });
  console.table(tableData);

  if (report.errors.length > 0) {
    console.error('题库校验错误：', report.errors);
  } else {
    console.info('题库分布校验通过：四维题量均等且各维度正反向题严格对称。');
  }

  if (report.warnings.length > 0) {
    console.warn('题库校验提示：', report.warnings);
  }

  if (resultReport) {
    if (resultReport.valid) {
      console.info('16 型结果配置校验通过：所有 16 种人格类型及必要字段均完整。');
    } else {
      console.error('results.json 校验错误：', resultReport.errors);
    }
  }

  console.groupEnd();

  return { questionReport: report, resultReport };
}

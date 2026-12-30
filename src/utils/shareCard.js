import { normalizeList } from './scoring.js';

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1620;

const FONT_FAMILY =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const COLORS = {
  bg: '#F7F6F2',
  card: '#FFFFFF',
  cardBorder: '#E6E2D8',
  subtleBg: '#FAF9F6',
  mutedBg: '#EFECE4',
  divider: '#ECE8DF',
  ink: '#1A2026',
  inkSecondary: '#4E5864',
  inkMuted: '#7B8490',
  accent: '#2546C8',
  accentSoft: '#EEF2FF',
  accentBorder: '#C7D2FE',
  success: '#0F766E',
  successSoft: '#EEFAF7',
  successBorder: '#B7E6DC',
  warning: '#B45309',
  warningSoft: '#FEF9EC',
  warningBorder: '#F3CD74'
};

const NO_LINE_START_PUNCT = new Set([
  '，', '。', '、', '：', '；', '！', '？', '）', '》', '」', '』', '”', '’',
  ',', '.', ':', ';', '!', '?', ')', ']', '%', '—', '·'
]);

/**
 * 将中英混排字符串拆分为原子 token（保留英文单词、数字+百分号等整体，中文按单字拆分）
 */
function tokenizeMixedText(text) {
  const tokens = [];
  const regex = /[A-Za-z0-9]+(?:[./\-–—%][A-Za-z0-9%]+)*%?|./gu;
  let match;
  while ((match = regex.exec(text)) !== null) {
    tokens.push(match[0]);
  }
  return tokens;
}

/**
 * 可靠的中英混排自动换行函数（避免标点出现在行首、避免英文单词或数字被生硬截断）
 */
export function wrapMixedText(ctx, text, maxWidth) {
  if (!text) return [];
  const paragraphs = String(text).split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    const tokens = tokenizeMixedText(trimmed);
    let currentLine = '';

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      const candidate = currentLine + token;

      if (!currentLine) {
        currentLine = token;
        continue;
      }

      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else if (NO_LINE_START_PUNCT.has(token) && ctx.measureText(candidate).width <= maxWidth + 24) {
        // 避头点处理：允许行尾轻微容纳单个中文标点，避免标点掉到下一行行首
        currentLine = candidate;
      } else {
        lines.push(currentLine.trimEnd());
        currentLine = token.trimStart();
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trimEnd());
    }
  }

  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPill(ctx, { x, y, text, font, textColor, bgColor, borderColor, px = 18, height = 38 }) {
  ctx.save();
  ctx.font = font;
  const textWidth = ctx.measureText(text).width;
  const width = Math.ceil(textWidth + px * 2);

  drawRoundedRect(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, x + px, y + height / 2 + 1);
  ctx.restore();
  return width;
}

function drawDivider(ctx, x, y, width) {
  ctx.save();
  ctx.strokeStyle = COLORS.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  ctx.restore();
}

function drawLines(ctx, lines, x, startY, lineHeight, { font, color, align = 'left' }) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  ctx.restore();
  return y;
}

/**
 * 使用纯原生 Canvas 2D 生成 1080×1620 高清竖版 MBTI 分享图（PNG Data URL）
 */
export function generateShareCardDataUrl(scoreResult, resultsMap) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('当前浏览器不支持 Canvas 2D 绘图');
  }

  const profile = resultsMap?.[scoreResult.type] || {};
  const alt = scoreResult.closestAlternative;
  const altProfile = resultsMap?.[alt.type] || {};

  // 1. 暖白纸感背景与极细纹理边框
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const cardX = 52;
  const cardY = 52;
  const cardW = CARD_WIDTH - cardX * 2; // 976
  const cardH = CARD_HEIGHT - cardY * 2; // 1516

  ctx.save();
  ctx.shadowColor = 'rgba(26, 32, 38, 0.05)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.strokeStyle = COLORS.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = cardX + 60; // 112
  const innerW = cardW - 120; // 856
  const rightX = innerX + innerW; // 968
  const footerTopY = cardY + cardH - 88; // 1480

  // 2. 顶部小标题与状态标签
  let y = cardY + 52;

  const markW = drawPill(ctx, {
    x: innerX,
    y,
    text: 'MBTI',
    font: `800 20px ${FONT_FAMILY}`,
    textColor: '#FFFFFF',
    bgColor: COLORS.ink,
    px: 16,
    height: 36
  });

  ctx.save();
  ctx.font = `600 22px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.inkMuted;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('人格倾向测评 · 80题标准版', innerX + markW + 14, y + 19);
  ctx.restore();

  const statusText = scoreResult.hasBorderline
    ? `含 ${scoreResult.borderlineDimensions.length} 项边界倾向`
    : '四维倾向清晰';
  ctx.save();
  ctx.font = `700 20px ${FONT_FAMILY}`;
  const statusPillW = Math.ceil(ctx.measureText(statusText).width + 32);
  ctx.restore();

  drawPill(ctx, {
    x: rightX - statusPillW,
    y,
    text: statusText,
    font: `700 20px ${FONT_FAMILY}`,
    textColor: scoreResult.hasBorderline ? COLORS.warning : COLORS.success,
    bgColor: scoreResult.hasBorderline ? COLORS.warningSoft : COLORS.successSoft,
    borderColor: scoreResult.hasBorderline ? COLORS.warningBorder : COLORS.successBorder,
    px: 16,
    height: 36
  });

  // 3. 主视觉：MBTI 四字母 + 中文称号 + 边界参考行 + 一句话定位
  y += 66;

  ctx.save();
  ctx.font = `900 96px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.accent;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const typeBaselineY = y + 84;
  ctx.fillText(scoreResult.type, innerX, typeBaselineY);
  const typeW = ctx.measureText(scoreResult.type).width;

  ctx.font = `700 44px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(profile.title || '', innerX + typeW + 24, typeBaselineY - 4);
  ctx.restore();

  y += 106;

  if (scoreResult.hasBorderline) {
    const isAllFour = scoreResult.borderlineDimensions.length === 4;
    const altHint = isAllFour
      ? `四维均处 45%–55% 边界 · 相近类型参考：${alt.type}${altProfile.title ? ` ${altProfile.title}` : ''} 等`
      : `最接近的另一种可能类型：${alt.type}${altProfile.title ? ` · ${altProfile.title}` : ''}（${alt.flippedDimensionName} ${alt.fromPole}→${alt.toPole}）`;

    drawPill(ctx, {
      x: innerX,
      y,
      text: altHint,
      font: `600 21px ${FONT_FAMILY}`,
      textColor: COLORS.warning,
      bgColor: COLORS.warningSoft,
      borderColor: COLORS.warningBorder,
      px: 16,
      height: 38
    });
    y += 54;
  } else {
    y += 6;
  }

  // 一句话核心定位（使用 summary 自动换行）
  const summaryFont = `500 26px ${FONT_FAMILY}`;
  ctx.font = summaryFont;
  const summaryLines = wrapMixedText(ctx, profile.summary || '', innerW);
  const summaryLineHeight = 41;
  y = drawLines(ctx, summaryLines, innerX, y, summaryLineHeight, {
    font: summaryFont,
    color: COLORS.inkSecondary
  });

  y += 22;
  drawDivider(ctx, innerX, y, innerW);
  y += 28;

  // 4. 四维倾向对比条
  ctx.save();
  ctx.font = `700 26px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.ink;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('四维倾向分布', innerX, y);

  ctx.font = `500 19px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.inkMuted;
  ctx.textAlign = 'right';
  ctx.fillText('虚线区为 45%–55% 边界倾向带', rightX, y + 4);
  ctx.restore();

  y += 44;

  const dimRowHeight = 102;
  for (const d of scoreResult.dimensions) {
    const rowTop = y;
    const firstActive = d.dominantPole === d.firstPole;

    // 维度行轻底色（边界维度轻微暖色提示）
    drawRoundedRect(ctx, innerX, rowTop, innerW, dimRowHeight - 12, 16);
    ctx.fillStyle = d.isBorderline ? '#FFFDF7' : COLORS.subtleBg;
    ctx.fill();
    if (d.isBorderline) {
      ctx.strokeStyle = COLORS.warningBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const padX = innerX + 20;
    const barW = innerW - 40;
    const rowRightX = padX + barW;

    // 顶部文字行：左极 + 维度名/边界标签 + 右极
    const labelY = rowTop + 15;
    ctx.save();
    ctx.textBaseline = 'middle';

    // 左极标签 + 百分比
    ctx.font = `${firstActive ? '700' : '500'} 22px ${FONT_FAMILY}`;
    ctx.fillStyle = firstActive ? COLORS.ink : COLORS.inkMuted;
    ctx.textAlign = 'left';
    const leftText = `${d.firstShort} ${d.firstPole}  ${d.firstPercent}%`;
    ctx.fillText(leftText, padX, labelY + 12);

    // 右极百分比 + 标签
    ctx.font = `${!firstActive ? '700' : '500'} 22px ${FONT_FAMILY}`;
    ctx.fillStyle = !firstActive ? COLORS.ink : COLORS.inkMuted;
    ctx.textAlign = 'right';
    const rightText = `${d.secondPercent}%  ${d.secondPole} ${d.secondShort}`;
    ctx.fillText(rightText, rowRightX, labelY + 12);

    // 居中：维度名 + 若边界则紧邻边界标签（或完全均衡提示）
    ctx.textAlign = 'center';
    if (d.isBorderline) {
      const centerTitle = d.netScore === 0 ? `${d.name} · 均衡` : d.name;
      ctx.font = `600 19px ${FONT_FAMILY}`;
      const titleW = ctx.measureText(centerTitle).width;
      const badgeText = '边界倾向';
      ctx.font = `700 17px ${FONT_FAMILY}`;
      const badgeW = Math.ceil(ctx.measureText(badgeText).width + 20);
      const totalGroupW = titleW + 10 + badgeW;
      const startGroupX = innerX + innerW / 2 - totalGroupW / 2;

      ctx.font = `600 19px ${FONT_FAMILY}`;
      ctx.fillStyle = COLORS.inkSecondary;
      ctx.textAlign = 'left';
      ctx.fillText(centerTitle, startGroupX, labelY + 12);

      drawPill(ctx, {
        x: startGroupX + titleW + 10,
        y: labelY - 1,
        text: badgeText,
        font: `700 17px ${FONT_FAMILY}`,
        textColor: COLORS.warning,
        bgColor: COLORS.warningSoft,
        borderColor: COLORS.warningBorder,
        px: 10,
        height: 26
      });
    } else {
      ctx.font = `600 20px ${FONT_FAMILY}`;
      ctx.fillStyle = COLORS.inkMuted;
      ctx.fillText(d.name, innerX + innerW / 2, labelY + 12);
    }
    ctx.restore();

    // 进度条轨道
    const barY = rowTop + 56;
    const barH = 14;
    drawRoundedRect(ctx, padX, barY, barW, barH, barH / 2);
    ctx.fillStyle = COLORS.mutedBg;
    ctx.fill();

    // 裁剪内部圆角绘制左右两段色条
    ctx.save();
    drawRoundedRect(ctx, padX, barY, barW, barH, barH / 2);
    ctx.clip();

    const splitW = (barW * d.firstPercent) / 100;
    ctx.fillStyle = d.color;
    ctx.globalAlpha = firstActive ? 0.92 : 0.3;
    ctx.fillRect(padX, barY, splitW, barH);

    ctx.globalAlpha = !firstActive ? 0.92 : 0.3;
    ctx.fillRect(padX + splitW, barY, barW - splitW, barH);
    ctx.restore();

    // 45%–55% 边界虚线带与 50% 中线
    const zoneX = padX + barW * 0.45;
    const zoneW = barW * 0.1;
    ctx.save();
    ctx.fillStyle = 'rgba(243, 205, 116, 0.22)';
    ctx.fillRect(zoneX, barY - 4, zoneW, barH + 8);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(zoneX, barY - 4);
    ctx.lineTo(zoneX, barY + barH + 4);
    ctx.moveTo(zoneX + zoneW, barY - 4);
    ctx.lineTo(zoneX + zoneW, barY + barH + 4);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(26, 32, 38, 0.3)';
    ctx.beginPath();
    ctx.moveTo(padX + barW * 0.5, barY - 5);
    ctx.lineTo(padX + barW * 0.5, barY + barH + 5);
    ctx.stroke();
    ctx.restore();

    // 圆形滑块标记
    const markerX = padX + splitW;
    const markerY = barY + barH / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(markerX, markerY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = d.color;
    ctx.stroke();
    ctx.restore();

    y += dimRowHeight;
  }

  y += 12;
  drawDivider(ctx, innerX, y, innerW);
  y += 26;

  // 5. 精选核心优势 + 成长建议（根据剩余高度动态计算紧凑/宽松排布，确保永不溢出页脚）
  const strengthsAll = normalizeList(profile.strengths);
  const adviceAll = normalizeList(profile.advice);
  const selectedAdvice = adviceAll[0] || '';

  const availableBottomH = footerTopY - 22 - y;
  const traitFont = `500 23px ${FONT_FAMILY}`;
  const adviceFont = `500 23px ${FONT_FAMILY}`;
  const bulletIndent = 24;

  // 先预测量不同数量（3条或2条）优势 + 1条建议所需总高度，确保 16 型最复杂文案也绝对零溢出
  const measureBottomBlock = (strengthCount, lineHeight, itemGap) => {
    const items = strengthsAll.slice(0, strengthCount);
    ctx.font = traitFont;
    const strengthWrapped = items.map((s) => wrapMixedText(ctx, s, innerW - bulletIndent));
    const strengthsH =
      38 +
      strengthWrapped.reduce((acc, lines) => acc + lines.length * lineHeight + itemGap, 0);

    ctx.font = adviceFont;
    const adviceLines = selectedAdvice ? wrapMixedText(ctx, selectedAdvice, innerW - 44) : [];
    const adviceBoxH = selectedAdvice ? 22 + 34 + adviceLines.length * lineHeight + 20 : 0;

    return {
      strengthWrapped,
      adviceLines,
      adviceBoxH,
      totalH: strengthsH + (selectedAdvice ? 16 + adviceBoxH : 0)
    };
  };

  let layout = measureBottomBlock(3, 35, 11);
  let lineHeight = 35;
  let itemGap = 11;

  if (layout.totalH > availableBottomH) {
    lineHeight = 32;
    itemGap = 8;
    layout = measureBottomBlock(3, lineHeight, itemGap);
  }
  if (layout.totalH > availableBottomH) {
    layout = measureBottomBlock(2, 34, 12);
    lineHeight = 34;
    itemGap = 12;
  }

  // 绘制精选核心优势
  ctx.save();
  ctx.font = `700 25px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.ink;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('核心优势', innerX, y);
  ctx.restore();
  y += 38;

  for (const lines of layout.strengthWrapped) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(innerX + 7, y + 13, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.success;
    ctx.fill();
    ctx.restore();

    y = drawLines(ctx, lines, innerX + bulletIndent, y, lineHeight, {
      font: traitFont,
      color: COLORS.inkSecondary
    });
    y += itemGap;
  }

  // 绘制一条成长建议卡片
  if (selectedAdvice && layout.adviceLines.length > 0) {
    y += 10;
    const boxH = Math.min(layout.adviceBoxH, footerTopY - 20 - y);
    drawRoundedRect(ctx, innerX, y, innerW, boxH, 16);
    ctx.fillStyle = COLORS.accentSoft;
    ctx.fill();
    ctx.strokeStyle = COLORS.accentBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.font = `700 21px ${FONT_FAMILY}`;
    ctx.fillStyle = COLORS.accent;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('成长建议', innerX + 22, y + 18);
    ctx.restore();

    drawLines(ctx, layout.adviceLines, innerX + 22, y + 50, lineHeight, {
      font: adviceFont,
      color: COLORS.ink
    });
  }

  // 6. 底部简洁落款与访问链接
  drawDivider(ctx, innerX, footerTopY, innerW);

  const footerTextY = footerTopY + 42;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = `500 20px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.inkMuted;
  ctx.textAlign = 'left';
  ctx.fillText('MBTI 16 型人格倾向测评 · 结果仅供参考', innerX, footerTextY);

  ctx.font = `700 21px ${FONT_FAMILY}`;
  ctx.fillStyle = COLORS.accent;
  ctx.textAlign = 'right';
  ctx.fillText('wy-data-30.github.io/mbti-quiz-demo', rightX, footerTextY);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

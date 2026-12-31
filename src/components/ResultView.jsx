import React, { useEffect, useState } from 'react';
import {
  buildResultExportPayload,
  formatResultSummaryText,
  normalizeList
} from '../utils/scoring.js';
import { generateShareCardDataUrl } from '../utils/shareCard.js';

export default function ResultView({
  scoreResult,
  resultsMap,
  answers,
  questions,
  onRestart,
  onReviewAnswers,
  onNotify
}) {
  const [copied, setCopied] = useState(false);
  const [showAltDetail, setShowAltDetail] = useState(false);
  const [selectedAltType, setSelectedAltType] = useState(scoreResult.closestAlternative.type);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [shareImageUrl, setShareImageUrl] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    if (!showShareModal) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape') setShowShareModal(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [showShareModal]);

  const handleOpenShareCard = () => {
    try {
      const dataUrl = generateShareCardDataUrl(scoreResult, resultsMap);
      setShareImageUrl(dataUrl);
      setShowShareModal(true);
      onNotify?.('分享图已生成');
    } catch (err) {
      console.error('[MBTI ShareCard] 生成分享图失败：', err);
      onNotify?.('分享图生成失败，请重试');
    }
  };

  const handleDownloadShareCard = () => {
    if (!shareImageUrl) return;
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = shareImageUrl;
    a.download = `mbti-share-${scoreResult.type}-${dateStamp}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onNotify?.('已触发图片保存');
  };

  const primaryProfile = resultsMap?.[scoreResult.type] || {};
  const altType = selectedAltType || scoreResult.closestAlternative.type;
  const altProfile = resultsMap?.[altType] || {};

  const strengths = normalizeList(primaryProfile.strengths);
  const blindspots = normalizeList(primaryProfile.blindspots);
  const adviceList = normalizeList(primaryProfile.advice);
  const workStyleText = Array.isArray(primaryProfile.workStyle)
    ? primaryProfile.workStyle.join('\n')
    : primaryProfile.workStyle || '';

  const rawStack = typeof primaryProfile.cognitiveStack === 'string'
    ? primaryProfile.cognitiveStack.trim()
    : '';
  const stackSplitIndex = rawStack.search(/[｜|]/);
  const stackFormula = stackSplitIndex > -1 ? rawStack.slice(0, stackSplitIndex).trim() : '';
  const stackDesc = stackSplitIndex > -1 ? rawStack.slice(stackSplitIndex + 1).trim() : rawStack;
  const hasDeepInsights = Boolean(
    rawStack || primaryProfile.innerContrast || primaryProfile.stressMode
  );

  const handleCopySummary = async () => {
    const text = formatResultSummaryText(scoreResult, resultsMap);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify?.('已复制结果摘要');
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      onNotify?.('已复制结果摘要');
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleExportJson = () => {
    const payload = buildResultExportPayload(scoreResult, resultsMap, answers, questions);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mbti-result-${scoreResult.type}-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.(`已导出 ${scoreResult.type} 结果 JSON`);
  };

  const altCandidates = [
    scoreResult.closestAlternative,
    ...scoreResult.additionalBorderlineTypes
  ];

  return (
    <section className="result-shell">
      {/* 顶部主结果卡片 */}
      <div className="result-hero">
        <div className="result-hero-top">
          <div className="result-type-block">
            <div className="result-kicker">你的 MBTI 测评结果</div>
            <div className="result-type-row">
              <span className="result-type-code">{scoreResult.type}</span>
              <h1 className="result-type-title">{primaryProfile.title || '人格类型解析'}</h1>
            </div>
          </div>

          <div className="result-status-wrap">
            {scoreResult.hasBorderline ? (
              <span className="status-pill is-borderline">
                含 {scoreResult.borderlineDimensions.length} 项边界倾向（45%–55%）
              </span>
            ) : (
              <span className="status-pill is-clear">四维倾向清晰</span>
            )}
          </div>
        </div>

        <p className="result-summary">{primaryProfile.summary}</p>

        <div className="result-actions">
          <button
            type="button"
            className="btn btn-primary result-share-btn"
            onClick={handleOpenShareCard}
          >
            生成分享图
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleCopySummary}>
            {copied ? '✓ 已复制摘要' : '一键复制结果摘要'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleExportJson}>
            导出结果 JSON
          </button>
          <button type="button" className="btn btn-ghost" onClick={onReviewAnswers}>
            返回修改答案
          </button>
          {!confirmRestart ? (
            <button
              type="button"
              className="btn btn-ghost danger-text"
              onClick={() => setConfirmRestart(true)}
            >
              重新测试
            </button>
          ) : (
            <span className="restart-confirm">
              <span>确定清空并重测？</span>
              <button type="button" className="btn btn-danger-sm" onClick={onRestart}>
                确定重测
              </button>
              <button
                type="button"
                className="btn btn-ghost-sm"
                onClick={() => setConfirmRestart(false)}
              >
                取消
              </button>
            </span>
          )}
        </div>
      </div>

      {/* 四维倾向对比条 */}
      <div className="result-card">
        <div className="section-head">
          <div>
            <h2 className="section-title">四维倾向对比</h2>
            <p className="section-sub">
              按维度累加净分并折算为百分比；虚线标注 45%–55% 区间为“边界倾向”参考带。
            </p>
          </div>
        </div>

        <div className="dimension-list">
          {scoreResult.dimensions.map((d) => {
            const firstActive = d.dominantPole === d.firstPole;
            return (
              <div
                key={d.key}
                className={`dimension-row ${d.isBorderline ? 'is-borderline' : ''}`}
              >
                <div className="dim-top">
                  <div className="dim-title-group">
                    <span className="dim-name">{d.name}</span>
                    <span className="dim-net">
                      净分 {d.netScore > 0 ? `+${d.netScore}` : d.netScore} / ±{d.maxAbsScore}
                    </span>
                    {d.isBorderline && (
                      <span className="borderline-badge">边界倾向</span>
                    )}
                  </div>
                  <div className="dim-dominant-note">
                    {d.netScore === 0 ? (
                      <>
                        完全均衡（50% / 50% · 默认 <strong>{d.dominantPole}</strong>）
                      </>
                    ) : (
                      <>
                        当前偏向：<strong>{d.dominantPole}</strong>（{d.dominantPercent}%）
                      </>
                    )}
                  </div>
                </div>

                <div className="dim-poles">
                  <div className={`pole-label ${firstActive ? 'is-dominant' : ''}`}>
                    <strong>{d.firstLabel}</strong>
                    <span className="pole-pct">{d.firstPercent}%</span>
                  </div>
                  <div className={`pole-label right ${!firstActive ? 'is-dominant' : ''}`}>
                    <span className="pole-pct">{d.secondPercent}%</span>
                    <strong>{d.secondLabel}</strong>
                  </div>
                </div>

                <div className="dim-bar-track" aria-label={`${d.name} 倾向比例`}>
                  {/* 45% - 55% 边界倾向参考带 */}
                  <div className="borderline-zone" title="45%–55% 边界倾向区间" />
                  <div className="center-tick" />
                  <div
                    className="dim-bar-left"
                    style={{
                      width: `${d.firstPercent}%`,
                      backgroundColor: d.color,
                      opacity: firstActive ? 0.92 : 0.34
                    }}
                  />
                  <div
                    className="dim-bar-right"
                    style={{
                      width: `${d.secondPercent}%`,
                      backgroundColor: d.color,
                      opacity: !firstActive ? 0.92 : 0.34
                    }}
                  />
                  <div
                    className="dim-marker"
                    style={{ left: `${d.firstPercent}%`, borderColor: d.color }}
                  />
                </div>

                <div className="dim-desc-row">
                  <span>{d.firstDesc}</span>
                  <span className="right">{d.secondDesc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 边界倾向与最接近的另一种可能类型 */}
      <div className={`result-card alt-card ${scoreResult.hasBorderline ? 'has-borderline' : ''}`}>
        <div className="section-head">
          <div>
            <h2 className="section-title">
              {scoreResult.hasBorderline ? '边界倾向与最接近的另一种可能类型' : '临近类型参考'}
            </h2>
            <p className="section-sub">
              {scoreResult.borderlineDimensions.length === 4
                ? '你的全部 4 个维度均处于 45%–55% 边界区间，各维度倾向非常均衡、情境弹性较高。当前主类型仅作为基准参考，建议结合下方相邻类型一同对照。'
                : scoreResult.borderlineDimensions.length > 1
                  ? `你有 ${scoreResult.borderlineDimensions.length} 个维度处于 45%–55% 边界区间，在这些维度上具有较高的情境弹性，不同场景下可能展现出多种相邻类型特征。`
                  : scoreResult.hasBorderline
                    ? `你的 ${scoreResult.borderlineDimensions[0].name} 位于 45%–55% 边界区间，说明你在该维度上具有较高的情境弹性。`
                    : `你四个维度的倾向均较为明确；相对最接近中线的是 ${scoreResult.closestAlternative.flippedDimensionName}（${scoreResult.closestAlternative.fromPole}/${scoreResult.closestAlternative.toPole}）。`}
            </p>
            {scoreResult.hasBorderline && (
              <div className="borderline-pills-row">
                {scoreResult.borderlineDimensions.map((d) => (
                  <span key={d.key} className="borderline-summary-pill">
                    {d.name} · {d.firstPole} {d.firstPercent}% / {d.secondPole} {d.secondPercent}%
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="alt-highlight-box">
          <div className="alt-highlight-main">
            <div className="alt-label">
              {scoreResult.hasBorderline
                ? scoreResult.additionalBorderlineTypes.some(
                    (t) =>
                      Math.abs(t.firstPercent - 50) ===
                      Math.abs(scoreResult.closestAlternative.firstPercent - 50)
                  )
                  ? '最接近的另一种可能类型（多维并列最接近，可点击下方切换对照）'
                  : '最接近的另一种可能类型'
                : '最邻近的参考类型'}
            </div>
            <div className="alt-type-line">
              <span className="alt-type-code">{scoreResult.closestAlternative.type}</span>
              <span className="alt-type-title">
                {resultsMap?.[scoreResult.closestAlternative.type]?.title || ''}
              </span>
              <span className="alt-diff-chip">
                {scoreResult.closestAlternative.flippedDimensionName}：{scoreResult.closestAlternative.fromPole} →{' '}
                {scoreResult.closestAlternative.toPole}
              </span>
            </div>
            <p className="alt-summary">
              {resultsMap?.[scoreResult.closestAlternative.type]?.summary}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (showAltDetail && selectedAltType === scoreResult.closestAlternative.type) {
                setShowAltDetail(false);
              } else {
                setSelectedAltType(scoreResult.closestAlternative.type);
                setShowAltDetail(true);
              }
            }}
          >
            {showAltDetail && selectedAltType === scoreResult.closestAlternative.type
              ? '收起对照详情'
              : '展开对照详情'}
          </button>
        </div>

        {altCandidates.length > 1 && (
          <div className="alt-extra-list">
            <span className="alt-extra-label">其余边界相邻类型：</span>
            {altCandidates.slice(1).map((item) => (
              <button
                key={item.type}
                type="button"
                className={`alt-chip-btn ${showAltDetail && selectedAltType === item.type ? 'is-active' : ''}`}
                onClick={() => {
                  setSelectedAltType(item.type);
                  setShowAltDetail(true);
                }}
              >
                {item.type} · {resultsMap?.[item.type]?.title || ''}（{item.fromPole}→{item.toPole}）
              </button>
            ))}
          </div>
        )}

        {showAltDetail && altProfile && (
          <div className="alt-detail-panel">
            <div className="alt-detail-head">
              <strong>
                {altType} · {altProfile.title}
              </strong>
              <span>对照解读（来自 results.json）</span>
            </div>
            {altType !== scoreResult.closestAlternative.type && altProfile.summary && (
              <p className="alt-detail-summary">{altProfile.summary}</p>
            )}
            {altProfile.innerContrast && (
              <p className="alt-contrast-note">
                <strong>内外反差：</strong>
                {altProfile.innerContrast}
              </p>
            )}
            <div className="alt-detail-grid">
              <div>
                <h4>核心优势</h4>
                <ul>
                  {normalizeList(altProfile.strengths).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>潜在盲点</h4>
                <ul>
                  {normalizeList(altProfile.blindspots).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 深层画像：荣格八维、外在反差与压力状态 */}
      {hasDeepInsights && (
        <div className="result-card insight-card">
          <div className="section-head insight-head">
            <div>
              <h2 className="section-title">深层画像 · 认知底色与真实反差</h2>
              <p className="section-sub">
                结合荣格八维功能栈，看清你的默认驱动、外在人设反差以及低电量时的典型状态。
              </p>
            </div>
          </div>

          {rawStack && (
            <div className="insight-block is-stack">
              <div className="insight-block-head">
                <span className="insight-tag is-stack">荣格八维功能栈</span>
                {stackFormula && (
                  <span className="stack-formula">{stackFormula}</span>
                )}
              </div>
              <p className="insight-body">{stackDesc}</p>
            </div>
          )}

          {(primaryProfile.innerContrast || primaryProfile.stressMode) && (
            <div className="insight-pair-grid">
              {primaryProfile.innerContrast && (
                <div className="insight-block is-contrast">
                  <div className="insight-block-head">
                    <span className="insight-tag is-contrast">外在人设 vs 内心 OS</span>
                  </div>
                  <p className="insight-body">{primaryProfile.innerContrast}</p>
                </div>
              )}

              {primaryProfile.stressMode && (
                <div className="insight-block is-stress">
                  <div className="insight-block-head">
                    <span className="insight-tag is-stress">电量告急 · 压力状态</span>
                  </div>
                  <p className="insight-body">{primaryProfile.stressMode}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 核心优势与潜在盲点 */}
      <div className="two-col-grid">
        <div className="result-card trait-card is-strength">
          <h2 className="section-title">核心优势</h2>
          <ul className="trait-list">
            {strengths.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="result-card trait-card is-blindspot">
          <h2 className="section-title">潜在盲点</h2>
          <ul className="trait-list">
            {blindspots.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 工作风格与成长建议 */}
      <div className="two-col-grid">
        <div className="result-card">
          <h2 className="section-title">工作与协作风格</h2>
          <p className="prose-text">{workStyleText}</p>
        </div>

        <div className="result-card">
          <h2 className="section-title">成长建议</h2>
          <ul className="advice-list">
            {adviceList.map((item, idx) => (
              <li key={idx}>
                <span className="advice-num">{idx + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* 分享图预览弹窗（渲染真正 <img> 兼容手机/微信长按保存） */}
      {showShareModal && shareImageUrl && (
        <div
          className="share-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="MBTI 分享图预览"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowShareModal(false);
          }}
        >
          <div className="share-modal-panel">
            <div className="share-modal-header">
              <div>
                <h3 className="share-modal-title">MBTI 结果分享图</h3>
                <p className="share-modal-sub">1080 × 1620 高清 PNG · 原生绘制</p>
              </div>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setShowShareModal(false)}
                aria-label="关闭分享图预览"
              >
                关闭
              </button>
            </div>

            <div className="share-preview-stage">
              <img
                src={shareImageUrl}
                alt={`${scoreResult.type} ${primaryProfile.title || ''} MBTI 测评分享图`}
                className="share-preview-img"
              />
            </div>

            <div className="share-modal-footer">
              <p className="share-save-tip">手机/微信内可直接长按上方图片保存或转发</p>
              <div className="share-modal-actions">
                <button
                  type="button"
                  className="btn btn-primary share-download-btn"
                  onClick={handleDownloadShareCard}
                >
                  保存图片
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowShareModal(false)}
                >
                  返回结果
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

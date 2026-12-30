import React from 'react';
import { DIMENSION_META, DIMENSION_ORDER } from '../utils/validateQuestions.js';

function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

export default function IntroView({
  totalQuestions,
  savedInfo,
  onStartFresh,
  onResume,
  onViewSavedResult
}) {
  const perDim = Math.round(totalQuestions / 4);
  const hasSavedAnswers = savedInfo && savedInfo.answeredCount > 0;
  const isCompleted = savedInfo && savedInfo.answeredCount >= totalQuestions && totalQuestions > 0;

  return (
    <section className="intro-card">
      <div className="intro-badge">MBTI 16 型人格倾向测评 · 纯前端 Demo</div>
      <h1 className="intro-title">看见你的思维偏好与能量节奏</h1>
      <p className="intro-lead">
        本测评包含 <strong>{totalQuestions}</strong> 道中文 5 点量表题，四个核心维度均等分布且正反向题严格对称。
        请依据你日常最自然、最不费力的真实状态作答，无需刻意追求“理想答案”。
      </p>

      <div className="intro-dims">
        {DIMENSION_ORDER.map((dim) => {
          const meta = DIMENSION_META[dim];
          return (
            <div key={dim} className="intro-dim-chip">
              <span className="intro-dim-code" style={{ color: meta.color }}>
                {meta.firstPole} / {meta.secondPole}
              </span>
              <span className="intro-dim-name">{meta.name}</span>
              <span className="intro-dim-count">{perDim} 题</span>
            </div>
          );
        })}
      </div>

      {hasSavedAnswers && (
        <div className="resume-box">
          <div className="resume-box-info">
            <div className="resume-box-title">
              {isCompleted
                ? `检测到上次已完成全部 ${totalQuestions} 题`
                : `检测到上次未完成的进度：已答 ${savedInfo.answeredCount} / ${totalQuestions} 题`}
            </div>
            <div className="resume-box-sub">
              本地进度已自动保存在浏览器中
              {savedInfo.updatedAt ? ` · 上次作答 ${formatTime(savedInfo.updatedAt)}` : ''}
            </div>
          </div>
          <div className="resume-box-actions">
            {isCompleted ? (
              <button type="button" className="btn btn-primary" onClick={onViewSavedResult}>
                查看上次结果
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onResume}>
                继续上次测试
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={onStartFresh}>
              清空重新开始
            </button>
          </div>
        </div>
      )}

      {!hasSavedAnswers && (
        <div className="intro-cta">
          <button type="button" className="btn btn-primary btn-lg" onClick={onStartFresh}>
            开始测评（约 6–8 分钟）
          </button>
        </div>
      )}

      <div className="intro-features">
        <div className="feature-item">
          <span className="feature-key">1–5</span>
          <span>支持键盘数字键快速作答与返回修改</span>
        </div>
        <div className="feature-item">
          <span className="feature-key">20题</span>
          <span>每 20 题分段进度提示，节奏清晰</span>
        </div>
        <div className="feature-item">
          <span className="feature-key">45–55%</span>
          <span>自动识别边界倾向并给出最接近类型</span>
        </div>
      </div>
    </section>
  );
}

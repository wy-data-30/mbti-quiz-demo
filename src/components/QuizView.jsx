import React, { useEffect, useRef, useState } from 'react';
import { LIKERT_OPTIONS } from '../utils/scoring.js';
import SegmentedProgress from './SegmentedProgress.jsx';

const AUTO_ADVANCE_MS = 225;

export default function QuizView({
  questions,
  answers,
  currentIndex,
  milestoneNotice,
  onDismissMilestone,
  onSelectAnswer,
  onNavigate,
  onSubmitResult,
  onBackHome
}) {
  const [showOverview, setShowOverview] = useState(false);
  const [pendingValue, setPendingValue] = useState(null);
  const advanceTimerRef = useRef(null);

  const totalCount = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === totalCount && totalCount > 0;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isLastQuestion = currentIndex === totalCount - 1;
  const firstUnansweredIndex = questions.findIndex((q) => answers[q.id] === undefined);

  // 切题时重置临时高亮并清理待执行的跳转定时器
  useEffect(() => {
    setPendingValue(null);
    return () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    };
  }, [currentIndex]);

  // 抽屉打开时锁定页面背景滚动并支持 Esc 关闭
  useEffect(() => {
    if (!showOverview) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onEsc = (e) => {
      if (e.key === 'Escape') setShowOverview(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [showOverview]);

  const clearPendingAdvance = () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const handleGoPrev = () => {
    if (currentIndex <= 0) return;
    clearPendingAdvance();
    onNavigate(currentIndex - 1);
  };

  const handleGoNext = () => {
    if (isLastQuestion || currentAnswer === undefined) return;
    clearPendingAdvance();
    onNavigate(currentIndex + 1);
  };

  const handleChoose = (value) => {
    if (!currentQuestion) return;
    clearPendingAdvance();

    setPendingValue(value);
    onSelectAnswer(currentQuestion.id, value);

    // 无论是首次作答还是返回修改旧题，选中后均给予 ~225ms 高亮反馈后平滑进入下一题
    if (!isLastQuestion) {
      advanceTimerRef.current = setTimeout(() => {
        advanceTimerRef.current = null;
        onNavigate(currentIndex + 1);
      }, AUTO_ADVANCE_MS);
    }
  };

  // 键盘快捷键：1-5 选答，ArrowLeft/Backspace 上一题，ArrowRight/Enter 下一题或提交
  useEffect(() => {
    if (showOverview) return undefined;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        handleChoose(Number(e.key));
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        if (currentIndex > 0) {
          e.preventDefault();
          handleGoPrev();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        if (!isLastQuestion && currentAnswer !== undefined) {
          e.preventDefault();
          handleGoNext();
        }
        return;
      }

      if (e.key === 'Enter') {
        if (isLastQuestion && allAnswered) {
          e.preventDefault();
          onSubmitResult();
        } else if (!isLastQuestion && currentAnswer !== undefined) {
          e.preventDefault();
          handleGoNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!currentQuestion) return null;

  const activeValue = pendingValue ?? currentAnswer;

  return (
    <section className="quiz-shell">
      <SegmentedProgress
        totalCount={totalCount}
        answeredCount={answeredCount}
        currentIndex={currentIndex}
        onOpenOverview={() => setShowOverview(true)}
      />

      {/* 每 20 题轻量悬浮阶段提示，不顶动下方选项按钮位置 */}
      {milestoneNotice && (
        <div
          className={`milestone-toast ${milestoneNotice.level === 'complete' ? 'is-complete' : ''}`}
          role="status"
        >
          <span className="milestone-dot" aria-hidden="true" />
          <div className="milestone-copy">
            <span className="milestone-title">{milestoneNotice.title}</span>
            <span className="milestone-desc">{milestoneNotice.desc}</span>
          </div>
          {onDismissMilestone && (
            <button
              type="button"
              className="milestone-close"
              onClick={onDismissMilestone}
              aria-label="关闭阶段提示"
            >
              ×
            </button>
          )}
        </div>
      )}

      <div className="question-card">
        <div className="question-card-top">
          <span className="question-id-tag">{currentQuestion.id}</span>
          <div className="question-meta-actions">
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowOverview(true)}
            >
              题号总览
            </button>
            <button type="button" className="text-btn" onClick={onBackHome}>
              首页
            </button>
          </div>
        </div>

        {/* 固定最小高度文本区，避免 1–3 行题干切换时下方选项上下跳动 */}
        <div className="question-text-box" key={currentQuestion.id}>
          <h2 className="question-text">{currentQuestion.text}</h2>
        </div>

        <div className="likert-list" role="radiogroup" aria-label="五点量表选项">
          {LIKERT_OPTIONS.map((opt) => {
            const isSelected = activeValue === opt.value;
            const isJustPicked = pendingValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`likert-option ${isSelected ? 'is-selected' : ''} ${isJustPicked ? 'is-confirming' : ''}`}
                onClick={() => handleChoose(opt.value)}
              >
                <span className="likert-left">
                  <span className="likert-radio" aria-hidden="true" />
                  <span className="likert-label">{opt.label}</span>
                </span>
                <kbd className="keycap">{opt.keyHint}</kbd>
              </button>
            );
          })}
        </div>

        <div className="shortcut-hint" aria-hidden="true">
          <span>快捷键</span>
          <kbd>1</kbd>–<kbd>5</kbd> 选答并自动下一题 · <kbd>←</kbd> 返回上一题 · <kbd>Enter</kbd> 下一步/提交
        </div>
      </div>

      {/* 底部固定单手操作栏：清晰大触控区（>= 44px） */}
      <div className="quiz-action-bar">
        <button
          type="button"
          className="btn btn-secondary quiz-prev-btn"
          disabled={currentIndex === 0}
          onClick={handleGoPrev}
        >
          ← 上一题
        </button>

        <div className="quiz-action-right">
          {!allAnswered && isLastQuestion && firstUnansweredIndex !== -1 && (
            <button
              type="button"
              className="btn btn-secondary quiz-next-btn"
              onClick={() => {
                clearPendingAdvance();
                onNavigate(firstUnansweredIndex);
              }}
            >
              跳至未答 #{firstUnansweredIndex + 1}
            </button>
          )}

          {!isLastQuestion && currentAnswer !== undefined && (
            <button
              type="button"
              className="btn btn-ghost quiz-next-btn"
              onClick={handleGoNext}
            >
              下一题 →
            </button>
          )}

          {allAnswered && (
            <button
              type="button"
              className="btn btn-primary quiz-submit-btn"
              onClick={onSubmitResult}
            >
              生成测评报告
            </button>
          )}
        </div>
      </div>

      {/* 80 题题号总览弹窗 / 移动端底部抽屉 */}
      {showOverview && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="题号总览"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowOverview(false);
          }}
        >
          <div className="sheet-panel">
            <div className="sheet-handle" aria-hidden="true" />
            <div className="sheet-header">
              <div>
                <h3 className="sheet-title">题号总览</h3>
                <p className="sheet-sub">
                  已答 {answeredCount} / {totalCount} 题 · 点击任意题号可跳转修改
                </p>
              </div>
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setShowOverview(false)}
                aria-label="关闭题号总览"
              >
                完成
              </button>
            </div>

            <div className="sheet-legend">
              <span><i className="dot dot-current" />当前题</span>
              <span><i className="dot dot-done" />已答 ({answeredCount})</span>
              <span><i className="dot dot-todo" />未答 ({totalCount - answeredCount})</span>
            </div>

            <div className="sheet-body">
              <div className="overview-grid">
                {questions.map((q, idx) => {
                  const answered = answers[q.id] !== undefined;
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`overview-cell ${answered ? 'is-answered' : ''} ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        clearPendingAdvance();
                        onNavigate(idx);
                        setShowOverview(false);
                      }}
                      title={`${q.id}${answered ? `（已选 ${answers[q.id]} 分）` : '（未作答）'}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { LIKERT_OPTIONS } from '../utils/scoring.js';
import SegmentedProgress from './SegmentedProgress.jsx';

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
  const [justSelected, setJustSelected] = useState(null);
  const advanceTimerRef = useRef(null);

  const totalCount = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === totalCount && totalCount > 0;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isLastQuestion = currentIndex === totalCount - 1;

  // 查找第一个未答题目
  const firstUnansweredIndex = questions.findIndex((q) => answers[q.id] === undefined);

  useEffect(() => {
    setJustSelected(null);
    return () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, [currentIndex]);

  const handleChoose = (value) => {
    if (!currentQuestion) return;
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
    }

    setJustSelected(value);
    onSelectAnswer(currentQuestion.id, value);

    // 非最后一题时，轻微停顿反馈后自动进入下一题
    if (!isLastQuestion) {
      advanceTimerRef.current = setTimeout(() => {
        onNavigate(currentIndex + 1);
      }, 170);
    }
  };

  // 键盘快捷键：1-5 选答，ArrowLeft/Backspace 上一题，ArrowRight/Enter 下一题或提交
  useEffect(() => {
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
          onNavigate(currentIndex - 1);
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        if (!isLastQuestion && currentAnswer !== undefined) {
          e.preventDefault();
          onNavigate(currentIndex + 1);
        }
        return;
      }

      if (e.key === 'Enter') {
        if (isLastQuestion && allAnswered) {
          e.preventDefault();
          onSubmitResult();
        } else if (!isLastQuestion && currentAnswer !== undefined) {
          e.preventDefault();
          onNavigate(currentIndex + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!currentQuestion) return null;

  return (
    <section className="quiz-shell">
      <SegmentedProgress
        totalCount={totalCount}
        answeredCount={answeredCount}
        currentIndex={currentIndex}
        milestoneNotice={milestoneNotice}
        onDismissMilestone={onDismissMilestone}
      />

      <div className="question-card" key={currentQuestion.id}>
        <div className="question-meta-row">
          <span className="question-id-tag">
            {currentQuestion.id} · 第 {currentIndex + 1} / {totalCount} 题
          </span>
          <div className="question-meta-actions">
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowOverview((prev) => !prev)}
            >
              {showOverview ? '收起题号总览' : '题号总览'}
            </button>
            <button type="button" className="text-btn" onClick={onBackHome}>
              返回首页
            </button>
          </div>
        </div>

        <h2 className="question-text">{currentQuestion.text}</h2>

        <div className="likert-list" role="radiogroup" aria-label="五点量表选项">
          {LIKERT_OPTIONS.map((opt) => {
            const isSelected = currentAnswer === opt.value || justSelected === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`likert-option ${isSelected ? 'is-selected' : ''}`}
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

        <div className="quiz-nav">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={currentIndex === 0}
            onClick={() => onNavigate(currentIndex - 1)}
          >
            ← 上一题
          </button>

          <div className="quiz-nav-right">
            {!allAnswered && isLastQuestion && firstUnansweredIndex !== -1 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate(firstUnansweredIndex)}
              >
                跳至未答第 {firstUnansweredIndex + 1} 题
              </button>
            )}

            {!isLastQuestion && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentAnswer === undefined}
                onClick={() => onNavigate(currentIndex + 1)}
              >
                下一题 →
              </button>
            )}

            {allAnswered && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onSubmitResult}
              >
                生成测评报告
              </button>
            )}
          </div>
        </div>

        <div className="shortcut-hint">
          <span>快捷键：</span>
          <kbd>1</kbd>–<kbd>5</kbd> 选答并自动下一题 · <kbd>←</kbd> / <kbd>Backspace</kbd> 返回上一题修改 · <kbd>Enter</kbd> 下一步/查看结果
        </div>
      </div>

      {showOverview && (
        <div className="overview-drawer">
          <div className="overview-header">
            <span>全部题号总览（点击题号可跳转修改）</span>
            <span className="overview-legend">
              <i className="dot dot-done" /> 已答 ({answeredCount})
              <i className="dot dot-todo" /> 未答 ({totalCount - answeredCount})
            </span>
          </div>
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
      )}
    </section>
  );
}

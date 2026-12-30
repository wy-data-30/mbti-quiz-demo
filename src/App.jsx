import React, { useEffect, useMemo, useRef, useState } from 'react';
import IntroView from './components/IntroView.jsx';
import QuizView from './components/QuizView.jsx';
import ResultView from './components/ResultView.jsx';
import { getMilestoneMessage } from './components/SegmentedProgress.jsx';
import { calculateMbtiResult } from './utils/scoring.js';
import {
  clearProgress,
  getQuestionSignature,
  loadProgress,
  saveProgress
} from './utils/storage.js';
import { runStartupSelfCheck } from './utils/validateQuestions.js';

export default function App() {
  const [questions, setQuestions] = useState([]);
  const [resultsMap, setResultsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selfCheck, setSelfCheck] = useState(null);

  const [view, setView] = useState('intro'); // 'intro' | 'quiz' | 'result'
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savedUpdatedAt, setSavedUpdatedAt] = useState(null);
  const [signature, setSignature] = useState('');
  const [toast, setToast] = useState('');
  const [milestoneNotice, setMilestoneNotice] = useState(null);

  const lastMilestoneRef = useRef(0);
  const hydratedRef = useRef(false);
  const toastTimerRef = useRef(null);
  const milestoneTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2600);
  };

  const triggerMilestoneNotice = (notice) => {
    if (milestoneTimerRef.current) {
      clearTimeout(milestoneTimerRef.current);
      milestoneTimerRef.current = null;
    }
    setMilestoneNotice(notice);
    if (notice && notice.level !== 'complete') {
      milestoneTimerRef.current = setTimeout(() => {
        setMilestoneNotice(null);
        milestoneTimerRef.current = null;
      }, 3600);
    }
  };

  // 启动时加载分离的 JSON 题库与结果配置，并执行控制台自检 + 恢复本地进度
  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const rawBase = import.meta.env.BASE_URL || './';
        const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
        const [qRes, rRes] = await Promise.all([
          fetch(`${basePath}questions.json`, { cache: 'no-cache' }),
          fetch(`${basePath}results.json`, { cache: 'no-cache' })
        ]);

        if (!qRes.ok) throw new Error(`加载 questions.json 失败 (HTTP ${qRes.status})`);
        if (!rRes.ok) throw new Error(`加载 results.json 失败 (HTTP ${rRes.status})`);

        const [qData, rData] = await Promise.all([qRes.json(), rRes.json()]);
        if (!active) return;

        const check = runStartupSelfCheck(qData, rData);
        setSelfCheck(check);
        setQuestions(Array.isArray(qData) ? qData : []);
        setResultsMap(rData && typeof rData === 'object' ? rData : {});

        const sig = getQuestionSignature(qData);
        setSignature(sig);

        const saved = loadProgress(sig);
        if (saved?.mismatched) {
          clearProgress();
          showToast('检测到题库文件已更新，已自动重置本地缓存进度。');
        } else if (saved && !saved.mismatched) {
          const validIds = new Set((qData || []).map((q) => q.id));
          const cleanedAnswers = {};
          for (const [k, v] of Object.entries(saved.answers || {})) {
            if (validIds.has(k) && typeof v === 'number' && v >= 1 && v <= 5) {
              cleanedAnswers[k] = v;
            }
          }
          const answeredCount = Object.keys(cleanedAnswers).length;
          const clampedIndex = Math.max(
            0,
            Math.min(saved.currentIndex || 0, Math.max((qData || []).length - 1, 0))
          );

          setAnswers(cleanedAnswers);
          setCurrentIndex(clampedIndex);
          setSavedUpdatedAt(saved.updatedAt);
          lastMilestoneRef.current = Math.floor(answeredCount / 20) * 20;

          if (saved.view === 'result' && answeredCount === qData.length && qData.length > 0) {
            setView('result');
          } else if (saved.view === 'quiz' && answeredCount > 0) {
            setView('quiz');
            showToast(`已自动恢复上次作答进度（已答 ${answeredCount} / ${qData.length} 题）`);
          } else {
            setView('intro');
          }
        }

        hydratedRef.current = true;
      } catch (err) {
        if (!active) return;
        console.error('[MBTI Init] 初始化失败：', err);
        setLoadError(err.message || '加载题库数据失败');
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  // 自动写入 localStorage，支持刷新续测
  useEffect(() => {
    if (!hydratedRef.current || !signature) return;
    const answeredCount = Object.keys(answers).length;
    if (answeredCount === 0 && view === 'intro') return;
    saveProgress({
      answers,
      currentIndex,
      view,
      signature
    });
    setSavedUpdatedAt(new Date().toISOString());
  }, [answers, currentIndex, view, signature]);

  const answeredCount = Object.keys(answers).length;

  const scoreResult = useMemo(() => {
    if (questions.length === 0) return null;
    return calculateMbtiResult(questions, answers);
  }, [questions, answers]);

  const handleStartFresh = () => {
    clearProgress();
    setAnswers({});
    setCurrentIndex(0);
    setMilestoneNotice(null);
    lastMilestoneRef.current = 0;
    setSavedUpdatedAt(null);
    setView('quiz');
  };

  const handleResume = () => {
    const firstUnanswered = questions.findIndex((q) => answers[q.id] === undefined);
    const targetIndex =
      firstUnanswered !== -1 ? firstUnanswered : Math.min(currentIndex, questions.length - 1);
    setCurrentIndex(Math.max(0, targetIndex));
    setView('quiz');
  };

  const handleSelectAnswer = (questionId, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      const nextCount = Object.keys(next).length;

      // 每完成 20 题或全部完成时，触发阶段进度提示
      if (nextCount === questions.length && questions.length > 0) {
        lastMilestoneRef.current = questions.length;
        triggerMilestoneNotice(getMilestoneMessage(nextCount, questions.length));
      } else if (nextCount > 0 && nextCount % 20 === 0 && nextCount > lastMilestoneRef.current) {
        lastMilestoneRef.current = nextCount;
        triggerMilestoneNotice(getMilestoneMessage(nextCount, questions.length));
      }

      return next;
    });
  };

  const handleSubmitResult = () => {
    if (answeredCount < questions.length) {
      const idx = questions.findIndex((q) => answers[q.id] === undefined);
      if (idx !== -1) setCurrentIndex(idx);
      showToast(`还有 ${questions.length - answeredCount} 题未作答，已为你跳转到对应题目。`);
      return;
    }
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReviewAnswers = () => {
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const questionErrors = selfCheck?.questionReport?.errors || [];
  const resultErrors = selfCheck?.resultReport?.errors || [];
  const hasValidationErrors = questionErrors.length > 0 || resultErrors.length > 0;

  return (
    <div className={`app-page ${view === 'quiz' ? 'is-quiz-view' : ''}`}>
      <header className="app-header">
        <div className="app-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setView('intro')}
          >
            <span className="brand-mark">MBTI</span>
            <span className="brand-text">人格倾向测评</span>
          </button>

          <div className="header-right">
            {selfCheck?.questionReport && (
              <span
                className={`check-pill ${hasValidationErrors ? 'is-error' : 'is-ok'}`}
                title="启动时已自动校验题库四维题量与正反向对称性（详见浏览器控制台）"
              >
                {hasValidationErrors
                  ? '题库异常'
                  : `自检通过 · ${selfCheck.questionReport.total} 题`}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        {hasValidationErrors && (
          <div className="validation-alert" role="alert">
            <div className="validation-alert-title">
              启动自检发现题库或结果配置异常（请检查 public/questions.json 与 public/results.json）：
            </div>
            <ul>
              {[...questionErrors, ...resultErrors].map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {loading && (
          <div className="state-card">
            <div className="spinner" aria-hidden="true" />
            <p>正在加载题库与 16 型结果配置…</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="state-card is-error">
            <h2>数据加载失败</h2>
            <p>{loadError}</p>
            <p className="muted-hint">请确认 public/questions.json 与 public/results.json 存在且为合法 JSON。</p>
          </div>
        )}

        {!loading && !loadError && view === 'intro' && (
          <IntroView
            totalQuestions={questions.length}
            savedInfo={{
              answeredCount,
              updatedAt: savedUpdatedAt
            }}
            onStartFresh={handleStartFresh}
            onResume={handleResume}
            onViewSavedResult={() => setView('result')}
          />
        )}

        {!loading && !loadError && view === 'quiz' && (
          <QuizView
            questions={questions}
            answers={answers}
            currentIndex={currentIndex}
            milestoneNotice={milestoneNotice}
            onDismissMilestone={() => setMilestoneNotice(null)}
            onSelectAnswer={handleSelectAnswer}
            onNavigate={setCurrentIndex}
            onSubmitResult={handleSubmitResult}
            onBackHome={() => setView('intro')}
          />
        )}

        {!loading && !loadError && view === 'result' && scoreResult && (
          <ResultView
            scoreResult={scoreResult}
            resultsMap={resultsMap}
            answers={answers}
            questions={questions}
            onRestart={handleStartFresh}
            onReviewAnswers={handleReviewAnswers}
            onNotify={showToast}
          />
        )}
      </main>

      {view !== 'quiz' && (
        <footer className="app-footer">
          <p>
            纯前端本地运行 · 题库 <code>public/questions.json</code> · 解读{' '}
            <code>public/results.json</code> · 仅供参考与自我探索
          </p>
        </footer>
      )}

      {toast && (
        <div className="toast-floating" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

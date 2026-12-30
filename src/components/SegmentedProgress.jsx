import React from 'react';

const SEGMENT_SIZE = 20;

export function getMilestoneMessage(answeredCount, totalCount) {
  if (totalCount === 0 || answeredCount === 0) return null;

  if (answeredCount === totalCount) {
    return {
      level: 'complete',
      title: `全部 ${totalCount} 题已作答完成`,
      desc: '点击下方按钮即可查看你的 MBTI 详细报告。'
    };
  }

  const completedBlocks = Math.floor(answeredCount / SEGMENT_SIZE);
  if (completedBlocks === 0) return null;

  const milestoneCount = completedBlocks * SEGMENT_SIZE;
  const percent = Math.round((milestoneCount / totalCount) * 100);
  const remaining = totalCount - answeredCount;
  const totalBlocks = Math.ceil(totalCount / SEGMENT_SIZE);

  let desc = `已完成第 ${completedBlocks}/${totalBlocks} 阶段（${percent}%），继续凭第一直觉作答。`;
  if (percent >= 45 && percent <= 55) {
    desc = `进度已过半（${percent}%），保持节奏，还剩 ${remaining} 题。`;
  } else if (remaining <= SEGMENT_SIZE) {
    desc = `最后冲刺！仅剩 ${remaining} 题，专属报告即将揭晓。`;
  }

  return {
    level: 'milestone',
    milestoneCount,
    title: `已完成 ${milestoneCount} / ${totalCount} 题 · 第 ${completedBlocks} 阶段达成`,
    desc
  };
}

export default function SegmentedProgress({
  totalCount,
  answeredCount,
  currentIndex,
  onOpenOverview
}) {
  const segmentCount = Math.max(1, Math.ceil(totalCount / SEGMENT_SIZE));
  const currentStage = Math.min(segmentCount, Math.floor(currentIndex / SEGMENT_SIZE) + 1);
  const overallPercent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const segments = Array.from({ length: segmentCount }, (_, idx) => {
    const start = idx * SEGMENT_SIZE + 1;
    const end = Math.min(totalCount, (idx + 1) * SEGMENT_SIZE);
    const size = end - start + 1;
    const completedInSegment = Math.max(0, Math.min(size, answeredCount - idx * SEGMENT_SIZE));
    const fillPercent = size > 0 ? (completedInSegment / size) * 100 : 0;
    const isCurrent = currentIndex + 1 >= start && currentIndex + 1 <= end;
    const isDone = completedInSegment === size;

    return {
      index: idx + 1,
      start,
      end,
      fillPercent,
      isCurrent,
      isDone
    };
  });

  return (
    <div className="progress-panel">
      <div className="progress-header">
        <button
          type="button"
          className="progress-trigger"
          onClick={onOpenOverview}
          aria-label="打开题号总览抽屉"
          title="点击查看或跳转全部题号"
        >
          <span className="progress-counter">
            <strong>{currentIndex + 1}</strong>
            <span className="progress-slash">/</span>
            <span>{totalCount}</span>
          </span>
          <span className="stage-pill">阶段 {currentStage}/{segmentCount}</span>
          <span className="progress-trigger-caret" aria-hidden="true">▾</span>
        </button>

        <div className="progress-stats">
          <span className="progress-answered">已答 {answeredCount} 题</span>
          <strong className="progress-pct">{overallPercent}%</strong>
        </div>
      </div>

      <div
        className="segmented-bar"
        style={{ gridTemplateColumns: `repeat(${segmentCount}, 1fr)` }}
        role="progressbar"
        aria-valuenow={overallPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="测试分段进度"
      >
        {segments.map((seg) => (
          <div
            key={seg.index}
            className={`segment-item ${seg.isCurrent ? 'is-current' : ''} ${seg.isDone ? 'is-done' : ''}`}
          >
            <div className="segment-track">
              <div
                className="segment-fill"
                style={{ width: `${seg.fillPercent}%` }}
              />
            </div>
            <div className="segment-caption">
              <span>{seg.start}–{seg.end}</span>
              {seg.isDone && <span className="segment-check">✓</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

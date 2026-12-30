import React from 'react';
import type { EvalSnapshot } from '../engine/types';
import type { Translations } from '../i18n';

interface ThreatInspectorProps {
  snapshot: EvalSnapshot | null;
  t: Translations;
}

export const ThreatInspector: React.FC<ThreatInspectorProps> = ({ snapshot, t }) => {
  if (!snapshot) {
    return (
      <div className="py-8 text-center text-sm text-[#4E5A67] dark:text-[#B8C0CC]">
        {t.evaluatingPosition}
      </div>
    );
  }

  const [w, d, l] = snapshot.wdl;

  return (
    <div className="space-y-5">
      {/* Position Evaluation & Win-Draw-Loss Readout */}
      <div>
        <div className="pb-2 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
          <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            {t.evalCascadeTitle}
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-3">
          <div>
            <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.staticEval}</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
              {snapshot.whiteEvalCp >= 0 ? '+' : ''}
              {(snapshot.whiteEvalCp / 100).toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.sharpness}</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
              {Math.round((snapshot.sharpness / 128) * 100)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.uncertainty}</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
              {Math.round((snapshot.uncertainty / 128) * 100)}%
            </p>
          </div>
        </div>

        {/* Win / Draw / Loss Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#4E5A67] dark:text-[#B8C0CC] mb-1.5">
            <span>
              {t.white} {(w / 10).toFixed(1)}%
            </span>
            <span>
              {t.draw} {(d / 10).toFixed(1)}%
            </span>
            <span>
              {t.black} {(l / 10).toFixed(1)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-xs overflow-hidden flex bg-[#141C24]/10 dark:bg-[#F5F1E8]/10">
            <div style={{ width: `${w / 10}%` }} className="bg-[#EFE9DC] border-r border-[#141C24]/20" />
            <div style={{ width: `${d / 10}%` }} className="bg-[#B8965A]" />
            <div style={{ width: `${l / 10}%` }} className="bg-[#27313D]" />
          </div>
        </div>
      </div>

      {/* Tactical Pressure Breakdown */}
      <div>
        <div className="pb-2 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
          <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            {t.threatVectorTitle}
          </h3>
        </div>

        <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
          {snapshot.threat.groups.map((group) => (
            <div key={group.id} className="py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] truncate">
                  {group.label}
                </span>
                <span className="text-[11px] font-mono text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums whitespace-nowrap shrink-0">
                  {group.summary}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-xs bg-[#141C24]/10 dark:bg-[#F5F1E8]/10 overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${Math.max(4, group.score)}%`,
                    backgroundColor:
                      group.id === 'king-danger' && group.score >= 50 ? '#C83E2B' : '#B8965A',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

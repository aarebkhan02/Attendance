import React from 'react';
import { ShieldCheck, AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react';

export const RecoveryCalculatorCard = ({
  percentage = 100,
  minThreshold = 75,
  classesNeeded = 0,
  classesCanMiss = 0,
  totalConducted = 0,
  attended = 0
}) => {
  const isBelow = percentage < minThreshold && totalConducted > 0;

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 shadow-card ${
      isBelow
        ? 'bg-amber-50/70 border-amber-200 text-amber-950'
        : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
    }`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isBelow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {isBelow ? <AlertTriangle className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-sm sm:text-base leading-snug">
              {isBelow ? 'Attendance Recovery Alert' : 'Eligibility Status Safe'}
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Minimum required threshold: <span className="font-semibold text-slate-800">{minThreshold}%</span>
            </p>
          </div>
        </div>
        <span className={`text-xl sm:text-2xl font-extrabold tabular-nums shrink-0 ${isBelow ? 'text-amber-700' : 'text-emerald-700'}`}>
          {percentage}%
        </span>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="bg-white/90 rounded-xl p-3.5 border border-slate-200/70">
          <p className="text-xs text-slate-500 font-medium">Classes Attended / Conducted</p>
          <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">{attended} / {totalConducted}</p>
        </div>

        <div className="bg-white/90 rounded-xl p-3.5 border border-slate-200/70">
          <p className="text-xs text-slate-500 font-medium">
            {isBelow ? 'Consecutive Classes to Recover' : 'Classes You Can Afford to Miss'}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            {isBelow ? (
              <>
                <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-base font-bold text-amber-700 tabular-nums">
                  {classesNeeded} {classesNeeded === 1 ? 'class' : 'classes'}
                </span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-base font-bold text-emerald-700 tabular-nums">
                  {classesCanMiss} {classesCanMiss === 1 ? 'class' : 'classes'} buffer
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {isBelow && (
        <p className="text-xs text-amber-900 mt-3 font-medium leading-relaxed">
          Attend the next <span className="font-bold underline">{classesNeeded}</span> consecutive lectures without absence to cross the mandatory {minThreshold}% requirement.
        </p>
      )}
    </div>
  );
};

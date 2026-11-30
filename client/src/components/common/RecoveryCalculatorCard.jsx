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
    <div className={`rounded-xl border p-5 ${
      isBelow 
        ? 'bg-amber-50/70 border-amber-200 text-amber-900' 
        : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-lg ${isBelow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {isBelow ? <AlertTriangle className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-bold text-base">
              {isBelow ? 'Attendance Recovery Alert' : 'Eligibility Status Safe'}
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Minimum required institution threshold: <span className="font-semibold">{minThreshold}%</span>
            </p>
          </div>
        </div>
        <span className="text-2xl font-black">{percentage}%</span>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="bg-white/80 rounded-lg p-3 border border-slate-200/60">
          <p className="text-xs text-slate-500 font-medium">Classes Attended / Conducted</p>
          <p className="text-base font-bold text-slate-800 mt-0.5">{attended} / {totalConducted}</p>
        </div>

        <div className="bg-white/80 rounded-lg p-3 border border-slate-200/60">
          <p className="text-xs text-slate-500 font-medium">
            {isBelow ? 'Consecutive Classes to Recover' : 'Classes You Can Afford to Miss'}
          </p>
          <div className="flex items-center space-x-1.5 mt-0.5">
            {isBelow ? (
              <>
                <TrendingUp className="w-4 h-4 text-amber-600" />
                <span className="text-base font-bold text-amber-700">
                  {classesNeeded} {classesNeeded === 1 ? 'class' : 'classes'}
                </span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="text-base font-bold text-emerald-700">
                  {classesCanMiss} {classesCanMiss === 1 ? 'class' : 'classes'} buffer
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {isBelow && (
        <p className="text-xs text-amber-800 mt-3 font-medium">
          Note: You must attend the next <span className="font-bold underline">{classesNeeded}</span> consecutive lectures without absence to cross the mandatory {minThreshold}% attendance requirement.
        </p>
      )}
    </div>
  );
};

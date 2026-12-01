import React from 'react';

export const StatCard = ({ title, value, icon: Icon, color = 'blue', subtitle, trend, extra }) => {
  const colorMap = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100'
  };

  const iconClasses = colorMap[color] || colorMap.blue;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-card hover:shadow-card-hover transition-shadow duration-200 flex flex-col justify-between min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 mb-1 truncate">
            {title}
          </p>
          <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight tabular-nums">
            {value}
          </h3>
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${iconClasses}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(subtitle || trend || extra) && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{subtitle}</span>
          {trend && (
            <span className={`font-semibold shrink-0 ${trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}>
              {trend.text}
            </span>
          )}
          {extra}
        </div>
      )}
    </div>
  );
};

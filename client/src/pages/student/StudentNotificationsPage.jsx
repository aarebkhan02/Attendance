import React, { useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/Feedback';
import { Bell, Check, Info, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

export const StudentNotificationsPage = () => {
  const { notifications, loading, fetchNotifications, markAllRead } = useNotifications();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const getIcon = (type) => {
    switch (type) {
      case 'ALERT':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'SUCCESS':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />;
      default:
        return <Info className="w-4 h-4 text-blue-600" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Notification Center"
        subtitle="Attendance alerts, timetable updates, and leave application responses."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchNotifications({ force: true })}
              disabled={loading}
              className="ui-btn-secondary w-full sm:w-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={markAllRead}
              className="ui-btn-secondary w-full sm:w-auto"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
          </>
        }
      />

      <div className="ui-card divide-y divide-slate-100 overflow-hidden">
        {loading && notifications.length === 0 ? (
          <div className="p-5 space-y-3 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications right now" description="Important attendance alerts and updates will appear here." />
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex items-start gap-3 transition-colors ${
                !n.is_read ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="p-2 rounded-xl bg-slate-100 mt-0.5 shrink-0">{getIcon(n.type)}</div>
              <div className="flex-1 min-w-0 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 text-sm">{n.title}</h2>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-slate-600 mt-1 leading-relaxed break-words">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

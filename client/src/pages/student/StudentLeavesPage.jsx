import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { AlertBanner, ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import { Send } from 'lucide-react';

export const StudentLeavesPage = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [submitError, setSubmitError] = useState('');

  const [formData, setFormData] = useState({
    fromDate: '',
    toDate: '',
    reason: ''
  });

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/leaves');
      setLeaves(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setSubmitError('');
      await api.post('/api/leaves', formData);
      setMessage('Leave request submitted successfully for department review!');
      setFormData({ fromDate: '', toDate: '', reason: '' });
      fetchLeaves();
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Error submitting leave request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageSkeleton cards={0} rows={5} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Requests"
        subtitle="Submit leave applications and track faculty review and approval status."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <div className="lg:col-span-5 ui-card p-5 sm:p-6 self-start">
          <h2 className="font-bold text-slate-900 text-sm sm:text-base mb-4 flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-600" />
            <span>Apply for Leave</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AlertBanner type="error" message={submitError} onDismiss={() => setSubmitError('')} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="leave-from" className="ui-label">From Date *</label>
                <input
                  id="leave-from"
                  type="date"
                  required
                  value={formData.fromDate}
                  onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor="leave-to" className="ui-label">To Date *</label>
                <input
                  id="leave-to"
                  type="date"
                  required
                  value={formData.toDate}
                  onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                  className="ui-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="leave-reason" className="ui-label">Reason for Absence *</label>
              <textarea
                id="leave-reason"
                required
                rows="4"
                placeholder="Detail reason (medical illness, family emergency, academic event)..."
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="ui-input min-h-[100px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ui-btn-primary w-full min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Leave Request'}</span>
            </button>
          </form>
        </div>

        {/* History */}
        <div className="lg:col-span-7 ui-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
            <h2 className="font-bold text-slate-900 text-sm">Leave Applications History</h2>
            <span className="text-xs text-slate-400">{leaves.length} Applications</span>
          </div>

          {error ? (
            <div className="p-4">
              <ErrorState title="Could not load leave history" message={error} onRetry={fetchLeaves} />
            </div>
          ) : leaves.length === 0 ? (
            <EmptyState icon={Send} title="No leave applications" description="Submitted leave applications will appear here." />
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {leaves.map((l) => (
                <div key={l.id} className="p-4 hover:bg-slate-50/70 transition-colors space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {l.from_date} <span className="text-slate-400 font-normal">to</span> {l.to_date}
                    </span>
                    <Badge status={l.status} />
                  </div>
                  <p className="text-slate-600 leading-relaxed">{l.reason}</p>
                  {l.comments && (
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-500 italic">
                      Reviewer note: "{l.comments}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

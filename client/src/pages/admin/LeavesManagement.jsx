import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { Check, X, Send } from 'lucide-react';

export const LeavesManagement = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('APPROVED');
  const [reviewComments, setReviewComments] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/leaves');
      setLeaves(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleReview = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setModalError('');
      await api.patch(`/api/leaves/${selectedLeave.id}/review`, {
        status: reviewStatus,
        comments: reviewComments
      });
      const leaveId = selectedLeave.id;
      setSelectedLeave(null);
      setMessage(`Leave request #${leaveId} has been marked as ${reviewStatus}.`);
      fetchLeaves();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error updating leave request');
    } finally {
      setSaving(false);
    }
  };

  const openReviewModal = (l) => {
    setSelectedLeave(l);
    setReviewStatus('APPROVED');
    setReviewComments('');
    setModalError('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Requests"
        subtitle="Review and approve student medical and leave applications."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {error ? (
        <ErrorState title="Failed to load leave requests" message={error} onRetry={fetchLeaves} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={Send}
              title="No leave requests"
              description="Student leave applications will appear here when submitted."
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {leaves.map((l) => (
                  <div key={l.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{l.first_name} {l.last_name}</p>
                        <p className="text-xs font-mono text-slate-500">{l.roll_number}</p>
                      </div>
                      <Badge status={l.status} />
                    </div>
                    <p className="text-xs font-semibold text-slate-700">
                      {l.from_date} <span className="text-slate-400 font-normal">to</span> {l.to_date}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">{l.reason}</p>
                    {l.comments && (
                      <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                        Note: "{l.comments}"
                      </p>
                    )}
                    {l.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(l)}
                        className="ui-btn-primary w-full mt-1"
                      >
                        Review Application
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Student</th>
                      <th className="py-3.5 px-4">Roll Number</th>
                      <th className="py-3.5 px-4">Dates</th>
                      <th className="py-3.5 px-4">Reason</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Reviewer Comments</th>
                      <th className="py-3.5 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {leaves.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">{l.first_name} {l.last_name}</td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">{l.roll_number}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {l.from_date} <span className="text-slate-400">to</span> {l.to_date}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs truncate" title={l.reason}>{l.reason}</td>
                        <td className="py-3.5 px-4"><Badge status={l.status} /></td>
                        <td className="py-3.5 px-4 text-slate-500 italic">{l.comments || '—'}</td>
                        <td className="py-3.5 px-4">
                          {l.status === 'PENDING' ? (
                            <button
                              type="button"
                              onClick={() => openReviewModal(l)}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            >
                              Review
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
        title="Review Leave Application"
        maxWidth="max-w-md"
      >
        {selectedLeave && (
          <form onSubmit={handleReview} className="space-y-4">
            <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <p><strong>Student:</strong> {selectedLeave.first_name} {selectedLeave.last_name} ({selectedLeave.roll_number})</p>
              <p><strong>Duration:</strong> {selectedLeave.from_date} to {selectedLeave.to_date}</p>
              <p className="pt-1"><strong>Reason:</strong> {selectedLeave.reason}</p>
            </div>

            <div>
              <label className="ui-label">Decision *</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewStatus('APPROVED')}
                  className={`min-h-[42px] py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    reviewStatus === 'APPROVED' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewStatus('REJECTED')}
                  className={`min-h-[42px] py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    reviewStatus === 'REJECTED' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                  <span>Reject</span>
                </button>
              </div>
            </div>

            <div>
              <label className="ui-label">Review Comments</label>
              <textarea
                rows="3"
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder="e.g. Verified by class advisor. Excused attendance granted."
                className="ui-input min-h-[84px]"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" onClick={() => setSelectedLeave(null)} className="ui-btn-secondary w-full sm:w-auto">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="ui-btn-primary w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save Decision'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { Check, X, MessageSquare, AlertCircle } from 'lucide-react';

export const LeavesManagement = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('APPROVED');
  const [reviewComments, setReviewComments] = useState('');
  const [message, setMessage] = useState('');

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/leaves');
      setLeaves(res.data?.data || []);
    } catch (err) {
      console.error(err);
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
      await api.patch(`/api/leaves/${selectedLeave.id}/review`, {
        status: reviewStatus,
        comments: reviewComments
      });
      setSelectedLeave(null);
      setMessage(`Leave request #${selectedLeave.id} has been marked as ${reviewStatus}.`);
      fetchLeaves();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating leave request');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Leave Requests</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and approve student medical and leave applications.
          </p>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage('')} className="text-emerald-600 hover:text-emerald-800 font-bold">×</button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Reviewer Comments</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">Loading leave requests...</td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">No leave requests found.</td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{l.first_name} {l.last_name}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{l.roll_number}</td>
                    <td className="py-3 px-4">
                      {l.from_date} <span className="text-slate-400">to</span> {l.to_date}
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate" title={l.reason}>{l.reason}</td>
                    <td className="py-3 px-4"><Badge status={l.status} /></td>
                    <td className="py-3 px-4 text-slate-500 italic">{l.comments || '—'}</td>
                    <td className="py-3 px-4">
                      {l.status === 'PENDING' ? (
                        <button
                          onClick={() => {
                            setSelectedLeave(l);
                            setReviewStatus('APPROVED');
                            setReviewComments('');
                          }}
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
                        >
                          Review
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selectedLeave && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-800 text-base">Review Leave Application</h3>
              <button onClick={() => setSelectedLeave(null)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">×</button>
            </div>

            <form onSubmit={handleReview} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p><strong>Student:</strong> {selectedLeave.first_name} {selectedLeave.last_name} ({selectedLeave.roll_number})</p>
                <p><strong>Duration:</strong> {selectedLeave.from_date} to {selectedLeave.to_date}</p>
                <p className="mt-1"><strong>Reason:</strong> {selectedLeave.reason}</p>
              </div>

              <div>
                <label className="block font-semibold mb-1">Decision *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewStatus('APPROVED')}
                    className={`py-2 text-xs font-bold rounded-lg border flex items-center justify-center space-x-1 ${
                      reviewStatus === 'APPROVED' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus('REJECTED')}
                    className={`py-2 text-xs font-bold rounded-lg border flex items-center justify-center space-x-1 ${
                      reviewStatus === 'REJECTED' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    <X className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Review Comments</label>
                <textarea
                  rows="3"
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  placeholder="e.g. Verified by class advisor. Excused attendance granted."
                  className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedLeave(null)}
                  className="px-3 py-2 border rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold"
                >
                  Save Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

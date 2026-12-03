import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { AddAttendanceModal } from '../../components/attendance/AddAttendanceModal';
import { normalizeSections } from '../../utils/sectionUtils';
import { Edit, ClipboardCheck, Plus } from 'lucide-react';

export const AttendanceRecordsPage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [sections, setSections] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [editRecord, setEditRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editReason, setEditReason] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchFilters = async () => {
    try {
      const [subRes, secRes] = await Promise.all([
        api.get('/api/academic/subjects'),
        api.get('/api/academic/sections')
      ]);
      setSubjects(subRes.data?.data || []);
      setSections(normalizeSections(secRes.data?.data || []));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (selectedSubject) params.append('subjectId', selectedSubject);
      if (selectedSection) params.append('sectionId', selectedSection);
      if (selectedStatus) params.append('status', selectedStatus);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/api/reports/attendance?${params.toString()}`);
      setRecords(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [selectedSubject, selectedSection, selectedStatus, startDate, endDate]);

  const handleUpdateRecord = async (e) => {
    e.preventDefault();
    if (!editReason || editReason.trim().length < 3) {
      setModalError('A mandatory reason (minimum 3 characters) is required for editing attendance records.');
      return;
    }

    try {
      setSaving(true);
      setModalError('');
      await api.patch(`/api/attendance/${editRecord.id}`, {
        status: editStatus,
        remarks: editRemarks,
        reason: editReason
      });
      setEditRecord(null);
      setMessage('Attendance record updated with mandatory audit entry!');
      fetchRecords();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error updating attendance record');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (r) => {
    setEditRecord(r);
    setEditStatus(r.status);
    setEditRemarks(r.remarks || '');
    setEditReason('');
    setModalError('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Records"
        subtitle="Audit and inspect individual student attendance marks with change tracking."
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="ui-btn-primary w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Attendance</span>
          </button>
        }
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {/* Filter Row */}
      <div className="ui-card p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Subject</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="ui-select text-xs sm:text-sm"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Section</label>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="ui-select text-xs sm:text-sm"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.course_code ? `${s.course_code} · Sem ${s.semester_number} - ${s.name}` : s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Status</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="ui-select text-xs sm:text-sm"
          >
            <option value="">All Statuses</option>
            <option value="PRESENT">PRESENT</option>
            <option value="ABSENT">ABSENT</option>
            <option value="LATE">LATE</option>
            <option value="EXCUSED">EXCUSED</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="ui-input text-xs sm:text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="ui-input text-xs sm:text-sm"
          />
        </div>
      </div>

      {error ? (
        <ErrorState title="Failed to load attendance records" message={error} onRetry={fetchRecords} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No attendance records found"
              description="Adjust your filters or date range to inspect session records."
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {records.map((r) => (
                  <div key={r.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {r.first_name} {r.last_name}
                        </p>
                        <p className="text-xs font-mono text-slate-500">{r.roll_number}</p>
                      </div>
                      <Badge status={r.status} />
                    </div>
                    <p className="text-xs font-medium text-slate-700">
                      {r.subject_code} - {r.subject_name} ({r.section_name})
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-slate-500">
                        {r.session_date} ({r.start_time.slice(0, 5)}) • {r.marked_mode}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-lg border border-slate-200 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Date & Time</th>
                      <th className="py-3.5 px-4">Roll Number</th>
                      <th className="py-3.5 px-4">Student</th>
                      <th className="py-3.5 px-4">Subject</th>
                      <th className="py-3.5 px-4">Section</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Mode</th>
                      <th className="py-3.5 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {records.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {r.session_date} <span className="text-[11px] text-slate-400 font-normal">({r.start_time.slice(0, 5)})</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800">{r.roll_number}</td>
                        <td className="py-3.5 px-4 font-semibold">{r.first_name} {r.last_name}</td>
                        <td className="py-3.5 px-4">{r.subject_code} - {r.subject_name}</td>
                        <td className="py-3.5 px-4">{r.section_name}</td>
                        <td className="py-3.5 px-4"><Badge status={r.status} /></td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">{r.marked_mode}</td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-lg border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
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

      {/* Edit Record Modal */}
      <Modal
        isOpen={Boolean(editRecord)}
        onClose={() => setEditRecord(null)}
        title="Edit Attendance Record"
        maxWidth="max-w-md"
      >
        {editRecord && (
          <form onSubmit={handleUpdateRecord} className="space-y-4">
            <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <p><strong>Student:</strong> {editRecord.first_name} {editRecord.last_name} ({editRecord.roll_number})</p>
              <p><strong>Subject:</strong> {editRecord.subject_code} - {editRecord.subject_name}</p>
              <p><strong>Date:</strong> {editRecord.session_date}</p>
            </div>

            <div>
              <label className="ui-label">New Attendance Status *</label>
              <select
                required
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="ui-select font-bold"
              >
                <option value="PRESENT">PRESENT</option>
                <option value="ABSENT">ABSENT</option>
                <option value="LATE">LATE</option>
                <option value="EXCUSED">EXCUSED</option>
              </select>
            </div>

            <div>
              <label className="ui-label text-rose-700">
                Mandatory Reason for Modification *
              </label>
              <textarea
                required
                rows="3"
                placeholder="e.g. Approved medical certificate verified by department head."
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className="ui-input min-h-[84px] border-rose-200 focus:border-rose-400"
              />
            </div>

            <div>
              <label className="ui-label">Remarks (Optional)</label>
              <input
                type="text"
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                placeholder="Additional notes"
                className="ui-input"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" onClick={() => setEditRecord(null)} className="ui-btn-secondary w-full sm:w-auto">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="ui-btn-primary w-full sm:w-auto">
                {saving ? 'Saving...' : 'Confirm & Audit Log'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <AddAttendanceModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSaved={(msg) => {
          setMessage(msg);
          fetchRecords();
        }}
      />
    </div>
  );
};

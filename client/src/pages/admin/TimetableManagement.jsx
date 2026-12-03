import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AlertBanner, ErrorState, PageSkeleton } from '../../components/common/Feedback';
import { normalizeSections } from '../../utils/sectionUtils';
import { Plus, Trash2, Clock, MapPin, User } from 'lucide-react';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const TimetableManagement = () => {
  const [timetable, setTimetable] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const [selectedSection, setSelectedSection] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [deleteSlotId, setDeleteSlotId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    subjectId: '',
    sectionId: '',
    facultyId: '',
    classroomId: '',
    dayOfWeek: 'MONDAY',
    startTime: '09:00:00',
    endTime: '10:00:00'
  });

  const fetchDropdowns = async () => {
    try {
      setError('');
      const [secRes, subRes, facRes, roomRes] = await Promise.all([
        api.get('/api/academic/sections'),
        api.get('/api/academic/subjects'),
        api.get('/api/faculty'),
        api.get('/api/academic/classrooms')
      ]);
      const secs = normalizeSections(secRes.data?.data || []);
      setSections(secs);
      setSubjects(subRes.data?.data || []);
      setFaculty(facRes.data?.data || []);
      setClassrooms(roomRes.data?.data || []);
      if (secs.length > 0) {
        setSelectedSection(secs[0].id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load timetable configuration.');
      setLoading(false);
    }
  };

  const fetchTimetable = async () => {
    if (!selectedSection) return;
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/api/timetable?sectionId=${selectedSection}`);
      setTimetable(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load timetable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdowns();
  }, []);

  useEffect(() => {
    fetchTimetable();
  }, [selectedSection]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setModalError('');
      await api.post('/api/timetable', {
        ...formData,
        sectionId: formData.sectionId || selectedSection
      });
      setShowAddModal(false);
      setMessage('Lecture slot added to timetable.');
      fetchTimetable();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error adding timetable entry');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteSlotId) return;
    try {
      setDeleting(true);
      await api.delete(`/api/timetable/${deleteSlotId}`);
      setDeleteSlotId(null);
      setMessage('Timetable slot removed.');
      fetchTimetable();
    } catch (err) {
      setDeleteSlotId(null);
      setError(err.response?.data?.message || 'Error deleting slot');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable Schedule"
        subtitle="Configure section-wise weekly lecture timetables and classroom allocations."
        actions={
          <>
            <select
              aria-label="Select section"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="ui-select w-full sm:w-auto min-w-[180px] text-xs sm:text-sm font-semibold"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.course_code ? `${s.course_code} · ` : ''}Sem {s.semester_number} - {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setModalError('');
                setFormData({
                  subjectId: subjects[0]?.id || '',
                  sectionId: selectedSection,
                  facultyId: faculty[0]?.id || '',
                  classroomId: classrooms[0]?.id || '',
                  dayOfWeek: 'MONDAY',
                  startTime: '09:00:00',
                  endTime: '10:00:00'
                });
                setShowAddModal(true);
              }}
              className="ui-btn-primary w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lecture Slot</span>
            </button>
          </>
        }
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {error ? (
        <ErrorState title="Failed to load timetable" message={error} onRetry={fetchTimetable} />
      ) : loading ? (
        <PageSkeleton cards={3} rows={0} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.map((day) => {
            const slots = timetable.filter((t) => t.day_of_week === day);
            return (
              <div key={day} className="ui-card flex flex-col overflow-hidden">
                <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-extrabold text-xs text-slate-800 tracking-wider">{day}</span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 bg-slate-200/70 text-slate-700 rounded-full">
                    {slots.length} Lecture{slots.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 flex-1">
                  {slots.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">No lectures scheduled</p>
                  ) : (
                    slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-card transition-all group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            {slot.subject_code} - {slot.subject_name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDeleteSlotId(slot.id)}
                            aria-label="Delete timetable slot"
                            title="Delete slot"
                            className="w-8 h-8 -mr-1 -mt-1 rounded-lg flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-all shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-2 space-y-1 text-xs text-slate-500">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <span className="font-semibold text-slate-700 tabular-nums">
                              {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Prof. {slot.faculty_first_name} {slot.faculty_last_name}</span>
                          </div>
                          {slot.room_number && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{slot.room_number} ({slot.building})</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Lecture Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Schedule Lecture Slot"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

          <div>
            <label className="ui-label">Subject *</label>
            <select
              required
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
              className="ui-select"
            >
              <option value="">Select Subject</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.code} - {sub.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ui-label">Faculty Member *</label>
            <select
              required
              value={formData.facultyId}
              onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
              className="ui-select"
            >
              <option value="">Select Faculty</option>
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>Prof. {f.first_name} {f.last_name} ({f.employee_id})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Classroom</label>
              <select
                value={formData.classroomId}
                onChange={(e) => setFormData({ ...formData, classroomId: e.target.value })}
                className="ui-select"
              >
                <option value="">Select Room</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>{c.room_number}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="ui-label">Day of Week *</label>
              <select
                value={formData.dayOfWeek}
                onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value })}
                className="ui-select"
              >
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Start Time *</label>
              <input
                type="time"
                required
                value={formData.startTime.slice(0, 5)}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value + ':00' })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="ui-label">End Time *</label>
              <input
                type="time"
                required
                value={formData.endTime.slice(0, 5)}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value + ':00' })}
                className="ui-input"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setShowAddModal(false)} className="ui-btn-secondary w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ui-btn-primary w-full sm:w-auto">
              {submitting ? 'Scheduling...' : 'Schedule Slot'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteSlotId)}
        onClose={() => setDeleteSlotId(null)}
        onConfirm={confirmDelete}
        title="Delete Timetable Slot"
        message="Are you sure you want to remove this lecture slot from the weekly schedule?"
        confirmLabel="Delete Slot"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};

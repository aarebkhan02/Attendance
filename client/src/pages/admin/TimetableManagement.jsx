import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Calendar, Plus, Trash2, Clock, MapPin, User } from 'lucide-react';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const TimetableManagement = () => {
  const [timetable, setTimetable] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const [selectedSection, setSelectedSection] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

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
      const [secRes, subRes, facRes, roomRes] = await Promise.all([
        api.get('/api/academic/sections'),
        api.get('/api/academic/subjects'),
        api.get('/api/faculty'),
        api.get('/api/academic/classrooms')
      ]);
      const secs = secRes.data?.data || [];
      setSections(secs);
      setSubjects(subRes.data?.data || []);
      setFaculty(facRes.data?.data || []);
      setClassrooms(roomRes.data?.data || []);
      if (secs.length > 0) {
        setSelectedSection(secs[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTimetable = async () => {
    if (!selectedSection) return;
    try {
      setLoading(true);
      const res = await api.get(`/api/timetable?sectionId=${selectedSection}`);
      setTimetable(res.data?.data || []);
    } catch (err) {
      console.error(err);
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
      await api.post('/api/timetable', {
        ...formData,
        sectionId: formData.sectionId || selectedSection
      });
      setShowAddModal(false);
      fetchTimetable();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding timetable entry');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this schedule slot?')) return;
    try {
      await api.delete(`/api/timetable/${id}`);
      fetchTimetable();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting slot');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Timetable Schedule</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure section-wise weekly lecture timetables and classroom allocations.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 shadow-2xs"
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.name} (Sem {s.semester_number})</option>
            ))}
          </select>

          <button
            onClick={() => {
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
            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lecture Slot</span>
          </button>
        </div>
      </div>

      {/* Weekly Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const slots = timetable.filter((t) => t.day_of_week === day);
          return (
            <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
              <div className="p-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between rounded-t-2xl">
                <span className="font-extrabold text-xs text-slate-700 tracking-wider">{day}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-200/70 text-slate-600 rounded-full">
                  {slots.length} Lecture{slots.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {slots.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No lectures scheduled</p>
                ) : (
                  slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-xs transition-all relative group"
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-xs font-bold text-slate-900 leading-snug">
                          {slot.subject_code} - {slot.subject_name}
                        </span>
                        <button
                          onClick={() => handleDelete(slot.id)}
                          className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-700 transition-opacity p-1"
                          title="Delete slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                        <div className="flex items-center space-x-1.5">
                          <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="font-semibold text-slate-700">{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Prof. {slot.faculty_first_name} {slot.faculty_last_name}</span>
                        </div>
                        {slot.room_number && (
                          <div className="flex items-center space-x-1.5">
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

      {/* Add Lecture Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-800 text-base">Schedule Lecture Slot</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">×</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Subject *</label>
                <select
                  required
                  value={formData.subjectId}
                  onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                >
                  <option value="">Select Subject</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.code} - {sub.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Faculty Member *</label>
                <select
                  required
                  value={formData.facultyId}
                  onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                >
                  <option value="">Select Faculty</option>
                  {faculty.map((f) => (
                    <option key={f.id} value={f.id}>Prof. {f.first_name} {f.last_name} ({f.employee_id})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Classroom</label>
                  <select
                    value={formData.classroomId}
                    onChange={(e) => setFormData({ ...formData, classroomId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                  >
                    <option value="">Select Room</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>{c.room_number}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Day of Week *</label>
                  <select
                    value={formData.dayOfWeek}
                    onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                  >
                    {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value + ':00' })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value + ':00' })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 border rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold"
                >
                  Schedule Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

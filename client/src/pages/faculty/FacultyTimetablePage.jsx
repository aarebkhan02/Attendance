import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Calendar, Clock, MapPin, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const FacultyTimetablePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyTimetable();
  }, []);

  const fetchMyTimetable = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/timetable');
      // Filter for this faculty member
      const facultyId = user?.facultyId;
      const allSlots = res.data?.data || [];
      const mySlots = allSlots.filter((s) => s.faculty_id === facultyId);
      setTimetable(mySlots);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Teaching Timetable</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Your assigned lectures and classroom schedule across the week.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const slots = timetable.filter((t) => t.day_of_week === day);
          return (
            <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
              <div className="p-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between rounded-t-2xl">
                <span className="font-extrabold text-xs text-slate-700 tracking-wider">{day}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                  {slots.length} Class{slots.length === 1 ? '' : 'es'}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {slots.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">No classes scheduled</p>
                ) : (
                  slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-xs transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-xs font-bold text-slate-900 leading-snug">
                          {slot.subject_code} - {slot.subject_name}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-200/80 text-slate-700 rounded">
                          {slot.section_name}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                        <div className="flex items-center space-x-1.5">
                          <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="font-semibold text-slate-700">{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</span>
                        </div>
                        {slot.room_number && (
                          <div className="flex items-center space-x-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{slot.room_number} ({slot.building})</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex justify-end">
                        <button
                          onClick={() => navigate('/faculty/attendance/mark', {
                            state: { timetableId: slot.id, subjectId: slot.subject_id, sectionId: slot.section_id }
                          })}
                          className="px-2.5 py-1 text-[11px] font-bold rounded bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>Start Class</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

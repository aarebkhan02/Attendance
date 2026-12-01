import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, PageSkeleton } from '../../components/common/Feedback';
import { Clock, MapPin, User } from 'lucide-react';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export const StudentTimetablePage = () => {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTimetable();
  }, []);

  const fetchTimetable = async () => {
    try {
      setLoading(true);
      setError('');
      const sectionId = user?.profile?.current_section_id;
      const res = await api.get(`/api/timetable?sectionId=${sectionId}`);
      setTimetable(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load class timetable.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageSkeleton cards={3} rows={0} />;
  }

  if (error) {
    return <ErrorState title="Failed to load timetable" message={error} onRetry={fetchTimetable} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Timetable"
        subtitle={`Weekly schedule for ${user?.profile?.section_name || 'Your Section'} (${user?.profile?.department_name || 'Engineering'}).`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const slots = timetable.filter((t) => t.day_of_week === day);
          return (
            <div key={day} className="ui-card flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between">
                <span className="font-extrabold text-xs text-slate-800 tracking-wider">{day}</span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                  {slots.length} Lecture{slots.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {slots.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">No classes scheduled</p>
                ) : (
                  slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-card transition-all"
                    >
                      <span className="font-mono text-xs font-bold text-blue-600 block">{slot.subject_code}</span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">{slot.subject_name}</h3>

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
    </div>
  );
};

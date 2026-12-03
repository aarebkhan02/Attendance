import React, { useState, useEffect } from 'react';
import api, { API_BASE_URL } from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, EmptyState } from '../../components/common/Feedback';
import { normalizeSections } from '../../utils/sectionUtils';
import { FileSpreadsheet, AlertTriangle, ShieldCheck } from 'lucide-react';

export const ReportsPage = () => {
  const [defaulters, setDefaulters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [minThreshold, setMinThreshold] = useState(75);
  const [subjects, setSubjects] = useState([]);
  const [sections, setSections] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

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

  const fetchDefaulters = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (selectedSubject) params.append('subjectId', selectedSubject);
      if (selectedSection) params.append('sectionId', selectedSection);

      const res = await api.get(`/api/reports/defaulters?${params.toString()}`);
      if (res.data?.success) {
        setDefaulters(res.data.data || []);
        setMinThreshold(res.data.minThreshold || 75);
      } else {
        setError('Unable to load defaulter report.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load defaulter report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchDefaulters();
  }, [selectedSubject, selectedSection]);

  const handleExportExcel = () => {
    const params = new URLSearchParams();
    if (selectedSubject) params.append('subjectId', selectedSubject);
    if (selectedSection) params.append('sectionId', selectedSection);
    window.open(`${API_BASE_URL}/api/reports/export/excel?${params.toString()}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Defaulter & Attendance Reports"
        subtitle="Identify low attendance students, calculate recovery requirements, and export Excel reports."
        actions={
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors cursor-pointer w-full sm:w-auto"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export to Excel (.xlsx)</span>
          </button>
        }
      />

      {/* Filter Row */}
      <div className="ui-card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3">
        <select
          aria-label="Filter by subject"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="ui-select sm:max-w-xs text-xs sm:text-sm"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
          ))}
        </select>

        <select
          aria-label="Filter by section"
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="ui-select sm:max-w-xs text-xs sm:text-sm"
        >
          <option value="">All Sections</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.course_code ? `${s.course_code} · Sem ${s.semester_number} - ${s.name}` : s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Defaulter Alert Header */}
      <div className="p-4 bg-rose-50/90 border border-rose-200 rounded-2xl flex items-start sm:items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-bold text-sm text-rose-900">
            Low Attendance Defaulters List (&lt; {minThreshold}%)
          </h2>
          <p className="text-xs text-rose-700 mt-0.5">
            Found <strong>{defaulters.length}</strong> student-subject records below the mandatory threshold.
          </p>
        </div>
      </div>

      {error ? (
        <ErrorState title="Failed to load defaulter report" message={error} onRetry={fetchDefaulters} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : defaulters.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No defaulters found"
              description={`All enrolled students currently have attended >= ${minThreshold}% of lectures.`}
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {defaulters.map((d) => (
                  <div key={`${d.student_id}-${d.subject_id}`} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{d.first_name} {d.last_name}</p>
                        <p className="text-xs font-mono text-slate-500">{d.roll_number}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg font-extrabold text-xs bg-rose-100 text-rose-700 shrink-0 tabular-nums">
                        {d.percentage}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">
                      {d.subject_code} - {d.subject_name}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 tabular-nums">
                        Attended: {d.attended} / {d.totalConducted}
                      </span>
                      <span className="text-slate-500">{d.phone || 'No phone'}</span>
                    </div>
                    <div className="text-xs text-amber-800 font-bold bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                      Must attend {d.classesNeededToReachThreshold} consecutive lecture{d.classesNeededToReachThreshold === 1 ? '' : 's'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Roll Number</th>
                      <th className="py-3.5 px-4">Student Name</th>
                      <th className="py-3.5 px-4">Subject</th>
                      <th className="py-3.5 px-4">Attended / Total</th>
                      <th className="py-3.5 px-4">Current %</th>
                      <th className="py-3.5 px-4">Recovery Requirement</th>
                      <th className="py-3.5 px-4">Contact Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {defaulters.map((d) => (
                      <tr key={`${d.student_id}-${d.subject_id}`} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{d.roll_number}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{d.first_name} {d.last_name}</td>
                        <td className="py-3.5 px-4">{d.subject_code} - {d.subject_name}</td>
                        <td className="py-3.5 px-4 font-bold tabular-nums">{d.attended} / {d.totalConducted}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-md font-extrabold text-xs bg-rose-100 text-rose-700 tabular-nums">
                            {d.percentage}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-amber-800 font-bold bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            Attend {d.classesNeededToReachThreshold} consecutive lecture{d.classesNeededToReachThreshold === 1 ? '' : 's'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">{d.phone || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

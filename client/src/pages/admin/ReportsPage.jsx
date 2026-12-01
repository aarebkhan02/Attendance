import React, { useState, useEffect } from 'react';
import api, { API_BASE_URL } from '../../api/client';
import { FileSpreadsheet, AlertTriangle, ShieldCheck, Download, Filter } from 'lucide-react';
import { RecoveryCalculatorCard } from '../../components/common/RecoveryCalculatorCard';

export const ReportsPage = () => {
  const [defaulters, setDefaulters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [minThreshold, setMinThreshold] = useState(75);
  const [subjects, setSubjects] = useState([]);
  const [sections, setSections] = useState([]);

  // Filters
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const fetchFilters = async () => {
    try {
      const [subRes, secRes] = await Promise.all([
        api.get('/api/academic/subjects'),
        api.get('/api/academic/sections')
      ]);
      setSubjects(subRes.data?.data || []);
      setSections(secRes.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDefaulters = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedSubject) params.append('subjectId', selectedSubject);
      if (selectedSection) params.append('sectionId', selectedSection);

      const res = await api.get(`/api/reports/defaulters?${params.toString()}`);
      if (res.data?.success) {
        setDefaulters(res.data.data || []);
        setMinThreshold(res.data.minThreshold || 75);
      }
    } catch (err) {
      console.error(err);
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Defaulter & Attendance Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Identify low attendance students, calculate recovery requirements, and export reports.
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          className="px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center space-x-2 shadow-xs transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Export All to Excel (.xlsx)</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row gap-3">
        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
          ))}
        </select>

        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
        >
          <option value="">All Sections</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Defaulter Alert Header */}
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-rose-900">
              Low Attendance Defaulters List (&lt; {minThreshold}%)
            </h4>
            <p className="text-xs text-rose-700">
              Found <strong>{defaulters.length}</strong> student-subject records below the mandatory threshold.
            </p>
          </div>
        </div>
      </div>

      {/* Defaulters Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Attended / Total</th>
                <th className="py-3 px-4">Current %</th>
                <th className="py-3 px-4">Recovery Requirement</th>
                <th className="py-3 px-4">Contact Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">Calculating attendance statistics...</td>
                </tr>
              ) : defaulters.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No defaulters found! All enrolled students have attended &ge; {minThreshold}% of lectures.
                  </td>
                </tr>
              ) : (
                defaulters.map((d) => (
                  <tr key={`${d.student_id}-${d.subject_id}`} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{d.roll_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{d.first_name} {d.last_name}</td>
                    <td className="py-3 px-4">{d.subject_code} - {d.subject_name}</td>
                    <td className="py-3 px-4 font-bold">
                      {d.attended} / {d.totalConducted}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded font-extrabold text-xs bg-rose-100 text-rose-700">
                        {d.percentage}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-amber-800 font-bold bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                        Must attend {d.classesNeededToReachThreshold} consecutive lecture{d.classesNeededToReachThreshold === 1 ? '' : 's'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{d.phone || 'N/A'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

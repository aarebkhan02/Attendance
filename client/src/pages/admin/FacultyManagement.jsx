import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { PasswordInput } from '../../components/common/PasswordInput';
import { Search, Plus, GraduationCap } from 'lucide-react';

export const FacultyManagement = () => {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [message, setMessage] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    employeeId: '',
    firstName: '',
    lastName: '',
    designation: 'Assistant Professor',
    departmentId: '',
    phone: '',
    qualification: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [facRes, deptRes] = await Promise.all([
        api.get(`/api/faculty?search=${encodeURIComponent(search)}&departmentId=${encodeURIComponent(selectedDept)}`),
        api.get('/api/academic/departments')
      ]);
      setFaculty(facRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load faculty directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, selectedDept]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setModalError('');
      await api.post('/api/faculty', formData);
      setShowAddModal(false);
      setMessage('Faculty member created successfully!');
      fetchData();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error creating faculty');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Directory"
        subtitle="Manage teaching staff, professor assignments, and academic departments."
        actions={
          <button
            type="button"
            onClick={() => {
              setModalError('');
              setFormData({
                email: '',
                password: '',
                employeeId: `FAC${Date.now().toString().slice(-3)}`,
                firstName: '',
                lastName: '',
                designation: 'Assistant Professor',
                departmentId: departments[0]?.id || '',
                phone: '',
                qualification: 'M.Tech / Ph.D'
              });
              setShowAddModal(true);
            }}
            className="ui-btn-primary w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Faculty</span>
          </button>
        }
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {/* Filter and Search */}
      <div className="ui-card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search faculty"
            placeholder="Search faculty name, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ui-input pl-10 text-xs sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by department"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="ui-select sm:w-64 text-xs sm:text-sm"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState title="Failed to load faculty" message={error} onRetry={fetchData} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : faculty.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No faculty members found"
              description="Try adjusting your search query or department filter."
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {faculty.map((f) => (
                  <div key={f.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {f.first_name} {f.last_name}
                        </p>
                        <p className="text-xs text-slate-500">{f.designation}</p>
                      </div>
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 shrink-0">
                        {f.employee_id}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                        {f.department_name}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {f.total_assignments} Assignment{f.total_assignments === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 break-all">
                      {f.email} {f.phone ? `• ${f.phone}` : ''}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Employee ID</th>
                      <th className="py-3.5 px-4">Name</th>
                      <th className="py-3.5 px-4">Designation</th>
                      <th className="py-3.5 px-4">Department</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Phone</th>
                      <th className="py-3.5 px-4">Active Assignments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {faculty.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{f.employee_id}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {f.first_name} {f.last_name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{f.designation}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                            {f.department_name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">{f.email}</td>
                        <td className="py-3.5 px-4 text-slate-500">{f.phone || 'N/A'}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          {f.total_assignments} Subject{f.total_assignments === 1 ? '' : 's'}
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

      {/* Add Faculty Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Faculty Member"
        subtitle="Create a faculty profile and login credentials."
      >
        <form id="add-faculty-form" onSubmit={handleCreate} className="space-y-4">
          <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">First Name *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="ui-label">Last Name *</label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="ui-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Employee ID *</label>
              <input
                type="text"
                required
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                className="ui-input font-mono"
              />
            </div>
            <div>
              <label className="ui-label">Email Address *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="faculty@college.edu"
                className="ui-input"
              />
            </div>
          </div>

          <div>
            <label className="ui-label">Password * (min 6 chars)</label>
            <PasswordInput
              required
              minLength={6}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Department *</label>
              <select
                required
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                className="ui-select"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="ui-label">Designation</label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="ui-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Qualification</label>
              <input
                type="text"
                value={formData.qualification}
                onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                className="ui-input"
              />
            </div>

            <div>
              <label className="ui-label">Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="ui-input"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setShowAddModal(false)} className="ui-btn-secondary w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" form="add-faculty-form" disabled={submitting} className="ui-btn-primary w-full sm:w-auto">
              {submitting ? 'Saving...' : 'Save Faculty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import { useCallback, useEffect, useState } from 'react';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  seedDefaultDepartments,
  updateDepartment,
} from '../services/departmentService';

function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDepartments();
      setDepartments(data.departments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load departments.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (name.trim().length < 2) {
      setError('Department name must be at least 2 characters.');
      return;
    }
    if (code.trim().length < 2) {
      setError('Department code must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await createDepartment({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim(),
      });
      setName('');
      setCode('');
      setDescription('');
      setSuccess('Department created successfully.');
      await loadDepartments();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to create department.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeed = async () => {
    setError('');
    setSuccess('');
    try {
      const data = await seedDefaultDepartments();
      setSuccess(data.message);
      setDepartments(data.departments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to seed default departments.'
      );
    }
  };

  const handleToggleActive = async (dept) => {
    setError('');
    setSuccess('');
    try {
      await updateDepartment(dept._id, { isActive: !dept.isActive });
      setSuccess(
        `Department "${dept.name}" ${!dept.isActive ? 'activated' : 'deactivated'}.`
      );
      await loadDepartments();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update department status.'
      );
    }
  };

  const startEdit = (dept) => {
    setEditingId(dept._id);
    setEditName(dept.name);
    setEditCode(dept.code || '');
    setEditDescription(dept.description || '');
    setError('');
    setSuccess('');
  };

  const handleSaveEdit = async (id) => {
    if (editName.trim().length < 2 || editCode.trim().length < 2) {
      setError('Department name and code must each be at least 2 characters.');
      return;
    }
    setError('');
    try {
      await updateDepartment(id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        description: editDescription.trim(),
      });
      setEditingId(null);
      setSuccess('Department updated successfully.');
      await loadDepartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update department.');
    }
  };

  const handleDelete = async (dept) => {
    setError('');
    setSuccess('');
    try {
      await deleteDepartment(dept._id);
      setSuccess(`Department "${dept.name}" deleted.`);
      await loadDepartments();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete department.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-forest">
            Department Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, activate, and deactivate municipal departments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeed}
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest transition hover:bg-sage"
        >
          Seed Default Departments
        </button>
      </div>

      {success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {success}
        </div>
      )}

      <FormError message={error} />

      <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-forest">
          Add New Department
        </h2>
        <form
          onSubmit={handleCreate}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="dept-name"
              className="block text-xs font-medium text-slate-700"
            >
              Department Name
            </label>
            <input
              id="dept-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Roads and Infrastructure"
              className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
          <div>
            <label
              htmlFor="dept-code"
              className="block text-xs font-medium text-slate-700"
            >
              Department Code
            </label>
            <input
              id="dept-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., ROADS"
              className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm uppercase focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
          <div>
            <label
              htmlFor="dept-desc"
              className="block text-xs font-medium text-slate-700"
            >
              Description
            </label>
            <input
              id="dept-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope of civic responsibilities"
              className="mt-1 w-full rounded-lg border border-forest/20 bg-warm-white px-3 py-2 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create Department'}
            </button>
          </div>
        </form>
      </section>

      {loading ? (
        <LoadingSpinner label="Loading departments..." />
      ) : departments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-8 text-center text-sm text-slate-600">
          No departments configured yet. Click &quot;Seed Default
          Departments&quot; or add one above.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-forest/10 bg-sage/40 text-xs uppercase tracking-wider text-slate-600">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {departments.map((dept) => (
                <tr key={dept._id} className="hover:bg-warm-white/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-forest">
                    {editingId === dept._id ? (
                      <input
                        type="text"
                        value={editCode}
                        onChange={(e) => setEditCode(e.target.value)}
                        className="w-24 rounded border border-forest/30 px-2 py-1 text-xs uppercase"
                      />
                    ) : (
                      dept.code
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-forest">
                    {editingId === dept._id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded border border-forest/30 px-2 py-1 text-sm"
                      />
                    ) : (
                      dept.name
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {editingId === dept._id ? (
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full rounded border border-forest/30 px-2 py-1 text-sm"
                      />
                    ) : (
                      dept.description || '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        dept.isActive
                          ? 'bg-emerald-50 text-emerald-900'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      {dept.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {editingId === dept._id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(dept._id)}
                            className="rounded bg-forest px-2.5 py-1 text-xs font-semibold text-warm-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded border border-forest/20 px-2.5 py-1 text-xs font-semibold text-forest"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(dept)}
                            className="rounded border border-forest/20 bg-warm-white px-2.5 py-1 text-xs font-semibold text-forest hover:bg-sage"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(dept)}
                            className="rounded border border-forest/20 bg-warm-white px-2.5 py-1 text-xs font-semibold text-forest hover:bg-sage"
                          >
                            {dept.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(dept)}
                            className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminDepartmentsPage;

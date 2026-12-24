import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  setDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';
import {
  createEmployeeAccount,
  NewEmployeeInput,
  findExistingEmployeeEmail,
} from '../lib/employeeOnboarding';
import toast from 'react-hot-toast';

interface Employee extends NewEmployeeInput {
  id: string;
}

const emptyForm: Employee = {
  id: '',
  employeeId: '',
  name: '',
  email: '',
  phone: '',
  gender: '',
  dob: '',
  photo: '',
  title: '',
  department: '',
  type: 'Full-time',
  joiningDate: '',
  manager: '',
  location: '',
  status: 'Active',
};

export default function EmployeeManagement() {
  const { user } = useAuthStore();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<Employee>(emptyForm);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activationNotice, setActivationNotice] = useState('');

  const loadEmployees = async () => {
    try {
      const snap = await getDocs(collection(db, 'employees'));
      setEmployees(snap.docs.map((d) => ({ id: d.id, ...(d.data() as NewEmployeeInput) })));
    } catch (err: any) {
      toast.error(`Unable to load employees: ${err.message}`);
    }
  };

  useEffect(() => { loadEmployees(); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.employeeId.trim() || !form.dob) {
      toast.error('Please fill all required fields.');
      return;
    }
    if (!user?.uid) return;
    setLoading(true);
    setMessage('');
    setActivationNotice('');
    try {
      if (editIndex !== null) {
        const target = employees[editIndex];
        const updated = { ...form, id: target.id, email: target.email };
        await updateDoc(doc(db, 'employees', target.id), updated);
        await setDoc(doc(db, 'users', target.id), {
          fullName: updated.name,
          department: updated.department || '',
        }, { merge: true });
        await setDoc(doc(db, 'chatDirectory', target.id), {
          uid: target.id,
          name: updated.name,
          email: target.email,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        await setDoc(doc(collection(db, 'auditLogs')), {
          actorUid: user.uid,
          action: 'employee.update',
          targetUid: target.id,
          timestamp: serverTimestamp(),
        });
        setMessage('Employee updated successfully.');
      } else {
        const result = await createEmployeeAccount(form, user.uid);
        setMessage(`Employee added successfully (${result.uid}).`);
        setActivationNotice(result.activationMessage);
        toast.success('Employee account created with the employee role.');
      }
      setForm(emptyForm);
      setEditIndex(null);
      await loadEmployees();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save employee.');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 6000);
    }
  };

  const handleToggleStatus = async (emp: Employee) => {
    if (!user?.uid) return;
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    if (!window.confirm(`Set ${emp.name} to ${nextStatus}?`)) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'employees', emp.id), { status: nextStatus });
      batch.update(doc(db, 'users', emp.id), {
        status: nextStatus === 'Active' ? 'active' : 'inactive',
      });
      batch.set(doc(db, 'chatDirectory', emp.id), {
        uid: emp.id,
        name: emp.name,
        email: emp.email,
        online: nextStatus === 'Active',
        updatedAt: serverTimestamp(),
      }, { merge: true });
      batch.set(doc(collection(db, 'auditLogs')), {
        actorUid: user.uid,
        action: nextStatus === 'Active' ? 'employee.activate' : 'employee.deactivate',
        targetUid: emp.id,
        timestamp: serverTimestamp(),
      });
      await batch.commit();
      toast.success(`Employee ${nextStatus.toLowerCase()}.`);
      await loadEmployees();
    } catch (err: any) {
      toast.error(`Failed to update status: ${err.message}`);
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!user?.uid) return;
    if (!window.confirm(`Delete the employee record for ${emp.name}? This does not delete the Firebase Auth account.`)) return;
    try {
      await setDoc(doc(collection(db, 'auditLogs')), {
        actorUid: user.uid,
        action: 'employee.delete',
        targetUid: emp.id,
        timestamp: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', emp.id), { status: 'inactive' }, { merge: true });
      await loadEmployees();
      toast.success('Employee record removed and account deactivated.');
    } catch (err: any) {
      toast.error(`Failed to remove employee: ${err.message}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 text-gray-800 dark:text-gray-100">
      <h2 className="text-3xl font-bold mb-6 text-center text-blue-700 dark:text-blue-400">
        Employee Management
      </h2>
      {loading && <div className="text-blue-600 mb-3">Saving...</div>}
      {message && <div className="text-green-600 mb-2">{message}</div>}
      {activationNotice && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {activationNotice}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 shadow-lg p-4 rounded mb-8">
        <h3 className="font-semibold mb-4 text-lg">
          {editIndex !== null ? 'Edit Employee' : 'Add Employee'}
        </h3>
        <form onSubmit={handleAddOrUpdate} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {([
            ['name', 'Full Name', 'text', true],
            ['employeeId', 'Employee ID', 'text', true],
            ['email', 'Email', 'email', true],
            ['phone', 'Phone', 'text', false],
            ['dob', 'Date of Birth', 'date', true],
            ['joiningDate', 'Joining Date', 'date', false],
            ['title', 'Designation', 'text', false],
            ['department', 'Department', 'text', false],
            ['manager', 'Reporting To', 'text', false],
            ['location', 'Location', 'text', false],
            ['photo', 'Photo URL', 'text', false],
          ] as const).map(([field, label, type, required]) => (
            <div key={field}>
              <label className="block text-sm font-medium mb-1" htmlFor={field}>
                {label}{required && <span className="text-red-500">*</span>}
              </label>
              <input
                id={field}
                name={field}
                type={type}
                value={form[field] as string}
                onChange={handleChange}
                disabled={field === 'email' && editIndex !== null}
                required={required}
                className="border p-2 rounded w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-60"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="gender">Gender</label>
            <select id="gender" name="gender" value={form.gender} onChange={handleChange}
              className="border p-2 rounded w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option value="">Select Gender</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="type">Employment Type</label>
            <select id="type" name="type" value={form.type} onChange={handleChange}
              className="border p-2 rounded w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option>Full-time</option><option>Part-time</option><option>Intern</option><option>Contract</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="status">Status</label>
            <select id="status" name="status" value={form.status} onChange={handleChange}
              className="border p-2 rounded w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option>Active</option><option>Inactive</option><option>Terminated</option>
            </select>
          </div>
          <div className="md:col-span-4 flex gap-2 mt-2">
            <button type="submit" disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2 rounded">
              {editIndex !== null ? 'Update Employee' : 'Add Employee'}
            </button>
            {editIndex !== null && (
              <button type="button" onClick={() => { setEditIndex(null); setForm(emptyForm); }}
                className="bg-gray-300 dark:bg-gray-600 px-4 py-2 rounded">Cancel</button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 shadow-lg p-4 rounded">
        <h3 className="font-semibold mb-4 text-lg">All Employees</h3>
        <div className="overflow-x-auto">
          <table className="w-full table-auto border text-sm min-w-[860px]">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="border px-2 py-2">Name</th>
                <th className="border px-2 py-2">Employee ID</th>
                <th className="border px-2 py-2">Email</th>
                <th className="border px-2 py-2">Designation</th>
                <th className="border px-2 py-2">Department</th>
                <th className="border px-2 py-2">Status</th>
                <th className="border px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, idx) => (
                <tr key={emp.id || idx} className="text-center hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="border px-2 py-2">{emp.name}</td>
                  <td className="border px-2 py-2">{emp.employeeId}</td>
                  <td className="border px-2 py-2">{emp.email}</td>
                  <td className="border px-2 py-2">{emp.title || '-'}</td>
                  <td className="border px-2 py-2">{emp.department || '-'}</td>
                  <td className="border px-2 py-2">{emp.status}</td>
                  <td className="border px-2 py-2 space-x-2 whitespace-nowrap">
                    <button onClick={() => { setForm(emp); setEditIndex(idx); }}
                      className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded">Edit</button>
                    <button onClick={() => handleToggleStatus(emp)}
                      className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1 rounded">
                      {emp.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => handleDelete(emp)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded">Delete</button>
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr><td colSpan={7} className="border px-4 py-6 text-gray-500">No employees yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

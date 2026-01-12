import { useState, useEffect } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { FaToggleOn, FaToggleOff } from 'react-icons/fa';
import apiClient from '../utils/apiClient';

const EmployeesPage = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch employees
  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/employees');
      setEmployees(response.data);
    } catch (err) {
      setError('Failed to load employees');
      console.error('Error fetching employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Toggle employee status
  const handleToggleStatus = async (id) => {
    try {
      const response = await apiClient.patch(`/employees/${id}/toggle-status`);
      setEmployees(employees.map(emp => 
        emp._id === id ? response.data.employee : emp
      ));
    } catch (err) {
      alert('Failed to toggle employee status');
      console.error('Error toggling status:', err);
    }
  };

  // Validation schema
  const employeeSchema = Yup.object().shape({
    name: Yup.string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be less than 100 characters')
      .required('Name is required'),
    isActive: Yup.boolean().required(),
  });

  // Handle form submission
  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      const response = await apiClient.post('/employees', values);
      setEmployees([...employees, response.data]);
      resetForm();
      setActiveTab('all');
    } catch (err) {
      alert('Failed to create employee');
      console.error('Error creating employee:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Navigation styles
  const navBase = "flex-shrink-0 whitespace-nowrap px-4 py-3 rounded-xl text-base font-semibold tracking-wide transition-colors duration-200 border";
  const navActive = "bg-amber-400 text-slate-900 border-amber-300 shadow-lg shadow-amber-500/30";
  const navIdle = "border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-xl font-semibold tracking-[0.24em] text-slate-100">
            EMPLOYEES
          </h1>
        </div>

        {/* Tabs Navigation */}
        <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm shadow-lg shadow-black/30 p-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setActiveTab('all')}
              className={`${navBase} ${activeTab === 'all' ? navActive : navIdle}`}
            >
              All
            </button>
            <button
              onClick={() => setActiveTab('add')}
              className={`${navBase} ${activeTab === 'add' ? navActive : navIdle}`}
            >
              Add
            </button>
          </div>
        </div>

        {/* Content */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30">
          {activeTab === 'all' && (
            <div>
              <h2 className="text-sm uppercase tracking-[0.12em] text-slate-400 mb-4">
                All Employees
              </h2>

              {loading && (
                <p className="text-slate-400 text-center py-8">Loading employees...</p>
              )}

              {error && (
                <p className="text-rose-300 text-center py-8">{error}</p>
              )}

              {!loading && !error && employees.length === 0 && (
                <p className="text-slate-400 text-center py-8">No employees found</p>
              )}

              {!loading && !error && employees.length > 0 && (
                <div className="space-y-3">
                  {employees.map((employee) => (
                    <div
                      key={employee._id}
                      className="rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 transition-colors p-4 flex items-center justify-between"
                    >
                      <div className="flex-1">
                        <h3 className="text-base font-semibold text-slate-100">
                          {employee.name}
                        </h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              employee.isActive
                                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                                : 'bg-slate-900/70 text-slate-400 border border-slate-800'
                            }`}
                          >
                            {employee.isActive ? 'Active' : 'Inactive'}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(employee.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleStatus(employee._id)}
                        className={`ml-4 p-2 rounded-lg border transition-colors ${
                          employee.isActive
                            ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 hover:border-emerald-300'
                            : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-300'
                        }`}
                        aria-label={`Toggle employee status to ${employee.isActive ? 'inactive' : 'active'}`}
                      >
                        {employee.isActive ? (
                          <FaToggleOn className="w-5 h-5" />
                        ) : (
                          <FaToggleOff className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'add' && (
            <div>
              <h2 className="text-sm uppercase tracking-[0.12em] text-slate-400 mb-6">
                Add New Employee
              </h2>

              <Formik
                initialValues={{
                  name: '',
                  isActive: true,
                }}
                validationSchema={employeeSchema}
                onSubmit={handleSubmit}
              >
                {({ errors, touched, isSubmitting }) => (
                  <Form className="space-y-6 max-w-2xl">
                    {/* Name Field */}
                    <div>
                      <label htmlFor="name" className="block text-sm font-semibold text-slate-300 mb-2">
                        Employee Name
                      </label>
                      <Field
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Enter employee name"
                        className="w-full bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 shadow-inner shadow-black/20 px-4 py-3 focus:border-amber-300 focus:shadow-amber-500/30 focus:outline-none transition"
                      />
                      {errors.name && touched.name && (
                        <p className="mt-2 text-xs text-rose-300">{errors.name}</p>
                      )}
                    </div>

                    {/* Active Status Field */}
                    <div>
                      <label htmlFor="isActive" className="block text-sm font-semibold text-slate-300 mb-2">
                        Status
                      </label>
                      <Field
                        as="select"
                        id="isActive"
                        name="isActive"
                        className="w-full bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 shadow-inner shadow-black/20 px-4 py-3 focus:border-amber-300 focus:shadow-amber-500/30 focus:outline-none transition"
                      >
                        <option value={true}>Active</option>
                        <option value={false}>Inactive</option>
                      </Field>
                      {errors.isActive && touched.isActive && (
                        <p className="mt-2 text-xs text-rose-300">{errors.isActive}</p>
                      )}
                    </div>

                    {/* Submit Button */}
                    <div className="flex gap-4 pt-4">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-amber-400 text-slate-900 border border-amber-300 rounded-xl font-semibold shadow-lg shadow-amber-500/30 px-4 py-3 hover:bg-amber-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? 'Creating...' : 'Create Employee'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('all')}
                        className="bg-slate-900/60 border border-slate-800 text-slate-200 hover:bg-slate-800 hover:text-white rounded-xl font-semibold shadow-black/30 px-4 py-3 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default EmployeesPage;

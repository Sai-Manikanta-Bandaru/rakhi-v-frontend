import { useState, useEffect } from 'react';
import { Formik } from 'formik';
import * as Yup from 'yup';
import apiClient from '../utils/apiClient';

const AttendancePage = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Edit Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [initialEditValues, setInitialEditValues] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const editValidationSchema = Yup.object({
    date: Yup.string().required('Date is required'),
    isHoliday: Yup.boolean(),
    holidayReason: Yup.string().nullable(),
    selectedEmployees: Yup.array()
      .of(Yup.string())
      .when('isHoliday', {
        is: true,
        then: (schema) => schema.optional().default([]),
        otherwise: (schema) => schema.min(1, 'Select at least one employee'),
      }),
    attendance: Yup.array()
      .of(
        Yup.object({
          employeeId: Yup.string().required('Employee is required'),
          startTime: Yup.string().required('Start time is required'),
          endTime: Yup.string().required('End time is required'),
          startDate: Yup.string().required('Start date is required'),
          endDate: Yup.string().required('End date is required'),
        })
      )
      .when('isHoliday', {
        is: true,
        then: (schema) => schema.optional().default([]),
        otherwise: (schema) => schema.min(1, 'Add at least one entry'),
      }),
  });

  // Fetch attendance data
  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get('/attendance/report', {
        params: { month, year },
      });
      setData(response.data);
    } catch (err) {
      setError('Failed to fetch attendance data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on component mount and when month/year changes
  useEffect(() => {
    fetchAttendanceData();
  }, [month, year]);

  // Fetch all employees
  const fetchEmployees = async () => {
    try {
      const response = await apiClient.get('/employees');
      setEmployees(response.data.filter(emp => emp.isActive));
    } catch (err) {
      console.error('Failed to fetch employees', err);
    }
  };

  const ensureEmployees = async () => {
    if (employees.length > 0) return employees;
    try {
      const response = await apiClient.get('/employees');
      const active = response.data.filter((emp) => emp.isActive);
      setEmployees(active);
      return active;
    } catch (err) {
      console.error('Failed to fetch employees', err);
      return [];
    }
  };

  const toHHmmFromISO = (isoString) => {
    if (!isoString) return '';
    const parts = isoString.split('T');
    const timePart = parts[1] ? parts[1].slice(0, 5) : '';
    return timePart;
  };

  const toISOForDate = (dateStr, hhmm) => {
    const [h, m] = (hhmm || '').split(':').map((x) => (x != null ? parseInt(x, 10) : null));
    if (h == null || m == null) return null;
    const [yr, mo, da] = dateStr.split('-').map((x) => parseInt(x, 10));
    const dt = new Date(yr, (mo || 1) - 1, da || 1, h, m, 0);
    const offset = dt.getTimezoneOffset() * 60000;
    const adjusted = new Date(dt.getTime() - offset);
    return adjusted.toISOString().slice(0, 19) + 'Z';
  };

  // Open edit modal
  const openEditModal = async (day) => {
    const dayDate = new Date(day.date);
    const dateStr = dayDate.toISOString().split('T')[0];

    const empList = await ensureEmployees();

    // Map present employees to ids and HH:mm times
    const attendanceRecords = (day.present || []).map((p) => {
      const employee = empList.find((e) => e._id === p.employeeId || e.name === p.employee);
      const startTime = toHHmmFromISO(p.startTime) || '00:01';
      const endTime = toHHmmFromISO(p.endTime) || '23:59';
      
      // Extract dates from ISO strings if available, otherwise use the day's date
      const startDate = p.startTime ? p.startTime.split('T')[0] : dateStr;
      const endDate = p.endTime ? p.endTime.split('T')[0] : dateStr;
      
      return {
        employeeId: employee?._id || p.employeeId || '',
        startTime,
        endTime,
        startDate,
        endDate,
      };
    });

    const selectedEmployees = attendanceRecords
      .map((a) => a.employeeId)
      .filter((id) => !!id);

    setInitialEditValues({
      date: dateStr,
      isHoliday: day.isHoliday || false,
      holidayReason: day.holidayReason || null,
      selectedEmployees,
      attendance: attendanceRecords,
    });
    setIsEditModalOpen(true);
  };

  // Close edit modal
  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setInitialEditValues(null);
  };

  // Submit edit form
  const handleEditSubmit = async (values, { setSubmitting }) => {
    console.log('Form submitted with values:', values);
    try {
      setError(null);
      setSavingEdit(true);

      const filteredAttendance = (values.attendance || []).filter((a) =>
        values.selectedEmployees.includes(a.employeeId)
      );

      const payload = {
        date: values.date,
        isHoliday: values.isHoliday,
        holidayReason: values.isHoliday ? values.holidayReason || null : null,
        attendance: values.isHoliday
          ? []
          : filteredAttendance
              .map((a) => ({
                employeeId: a.employeeId,
                startTime: toISOForDate(a.startDate || values.date, a.startTime),
                endTime: toISOForDate(a.endDate || values.date, a.endTime),
              }))
              .filter((a) => a.startTime && a.endTime),
      };

      console.log('Sending PUT payload:', payload);
      await apiClient.put('/attendance', payload);
      console.log('Update successful');
      closeEditModal();
      fetchAttendanceData();
    } catch (err) {
      setError('Failed to update attendance');
      console.error('Update error:', err);
    } finally {
      setSavingEdit(false);
      setSubmitting(false);
    }
  };

  // Fetch employees when component mounts
  useEffect(() => {
    fetchEmployees();
  }, []);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-100">Attendance Report</h2>
        <p className="text-sm text-slate-400 mt-1">Track employee attendance and work hours</p>
      </div>

      {/* Month & Year Selection */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="flex flex-col">
            <label className="text-sm font-semibold text-slate-300 mb-2">Month</label>
            <select
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
              className="bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 px-4 py-2 focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30 transition"
            >
              {months.map((m, idx) => (
                <option key={idx} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <label className="text-sm font-semibold text-slate-300 mb-2">Year</label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 px-4 py-2 focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30 transition"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={fetchAttendanceData}
          className="bg-amber-400 text-slate-900 border border-amber-300 rounded-xl font-semibold px-4 py-2 hover:bg-amber-300 transition-colors shadow-lg shadow-amber-500/30"
        >
          Refresh
        </button>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-slate-300">
          Loading attendance data...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-800 bg-rose-500/10 p-4 text-rose-200">
          {error}
        </div>
      )}

      {data && !loading && (
        <>
          {/* Employee Summary */}
          <div>
            <h3 className="text-sm uppercase tracking-[0.12em] text-slate-400 mb-3 pb-2 border-b border-slate-800">
              Employee Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.employeeSummary.map((employee) => (
                <div
                  key={employee.employeeId}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:bg-slate-900 transition-colors shadow-lg shadow-black/30"
                >
                  <h4 className="text-sm font-semibold text-slate-100 mb-3">{employee.name}</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Worked Days</span>
                      <span className="text-lg font-bold text-amber-300">{employee.workedDays}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Total Hours</span>
                      <span className="text-lg font-bold text-amber-300">{employee.totalHours.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Avg Hours/Day</span>
                      <span className="text-sm text-slate-200">
                        {(employee.totalHours / (employee.workedDays || 1)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Day-wise Attendance */}
          <div>
            <h3 className="text-sm uppercase tracking-[0.12em] text-slate-400 mb-3 pb-2 border-b border-slate-800">
              Daily Attendance
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {data.dayWise.map((day, idx) => {
                const dayDate = new Date(day.date);
                const dayName = dayDate.toLocaleDateString('en-US', { weekday: 'short' });
                const dateStr = dayDate.getDate();

                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:bg-slate-900 transition-colors"
                  >
                    {/* Date Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="text-2xl font-bold text-amber-300">{dateStr}</span>
                          <span className="text-xs text-slate-400">{dayName}</span>
                        </div>
                        <div className="text-sm text-slate-300">
                          {dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {day.isHoliday && (
                          <span className="bg-amber-500/25 text-amber-100 border border-amber-300/50 rounded-full px-3 py-1 text-xs font-semibold">
                            Holiday
                          </span>
                        )}
                        <button
                          onClick={() => openEditModal(day)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg px-3 py-1 text-xs font-semibold transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    {/* Present & Absent */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Present Section */}
                      <div>
                        <h4 className="text-xs font-semibold text-emerald-300 mb-2">
                          ✓ Present ({day.present.length})
                        </h4>
                        <div className="space-y-2">
                          {day.present.length > 0 ? (
                            day.present.map((p, pidx) => (
                              <div key={pidx} className="bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                                <p className="text-sm font-semibold text-slate-100">{p.employee}</p>
                                <div className="text-xs text-slate-400 mt-1 space-y-1">
                                  <div>
                                    <span className="text-slate-500">In:</span> {p.startTime}
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Out:</span> {p.endTime}
                                  </div>
                                  <div className="text-emerald-300 font-semibold">
                                    {p.hours.toFixed(2)} hrs
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-500 italic">No one present</p>
                          )}
                        </div>
                      </div>

                      {/* Absent Section */}
                      <div>
                        <h4 className="text-xs font-semibold text-rose-300 mb-2">
                          ✗ Absent ({day.absent.length})
                        </h4>
                        <div className="space-y-2">
                          {day.absent.length > 0 ? (
                            day.absent.map((a, aidx) => (
                              <div
                                key={aidx}
                                className="bg-slate-950/50 rounded-lg p-3 border border-slate-800 flex items-center gap-2"
                              >
                                <span className="text-rose-400 text-sm">•</span>
                                <p className="text-sm text-slate-300">{a}</p>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-500 italic">Everyone present</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Edit Attendance Modal */}
      {isEditModalOpen && initialEditValues && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-slate-100">Edit Attendance</h3>
                <button
                  onClick={closeEditModal}
                  className="text-slate-400 hover:text-slate-200 transition-colors"
                >
                  ✕
                </button>
              </div>

              <Formik
                initialValues={initialEditValues}
                enableReinitialize
                validationSchema={editValidationSchema}
                onSubmit={handleEditSubmit}
              >
                {({
                  values,
                  errors,
                  touched,
                  handleChange,
                  handleBlur,
                  handleSubmit,
                  setFieldValue,
                  isSubmitting,
                }) => (
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    console.log('Form submit triggered');
                    console.log('Current values:', values);
                    console.log('Current errors:', errors);
                    handleSubmit(e);
                  }} className="space-y-6">
                    {/* Display all validation errors */}
                    {Object.keys(errors).length > 0 && (
                      <div className="rounded-xl border border-rose-800 bg-rose-500/10 p-3">
                        <p className="text-sm font-semibold text-rose-200 mb-2">Please fix the following errors:</p>
                        <ul className="text-xs text-rose-300 space-y-1">
                          {Object.entries(errors).map(([key, value]) => (
                            <li key={key}>
                              {key}: {typeof value === 'string' ? value : JSON.stringify(value)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Date (Read-only) */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-300 mb-2">
                        Date
                      </label>
                      <input
                        name="date"
                        type="date"
                        value={values.date}
                        readOnly
                        className="w-full bg-slate-950/50 border border-slate-800 rounded-xl text-slate-400 px-4 py-2"
                      />
                    </div>

                    {/* Holiday Checkbox */}
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="isHoliday"
                        name="isHoliday"
                        checked={values.isHoliday}
                        onChange={(e) => {
                          setFieldValue('isHoliday', e.target.checked);
                          if (e.target.checked) {
                            setFieldValue('selectedEmployees', []);
                            setFieldValue('attendance', []);
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-amber-400 focus:ring-amber-400"
                      />
                      <label htmlFor="isHoliday" className="text-sm font-semibold text-slate-300">
                        Mark as Holiday
                      </label>
                    </div>

                    {/* Holiday Reason */}
                    {values.isHoliday && (
                      <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-2">
                          Holiday Reason
                        </label>
                        <input
                          type="text"
                          name="holidayReason"
                          value={values.holidayReason || ''}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          className="w-full bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 px-4 py-2 focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30 transition"
                          placeholder="Enter holiday reason"
                        />
                        {touched.holidayReason && errors.holidayReason && (
                          <p className="text-xs text-rose-400 mt-1">{errors.holidayReason}</p>
                        )}
                      </div>
                    )}

                    {/* Employee Selection & Times (mirrors Dashboard) */}
                    {!values.isHoliday && (
                      <div className="space-y-6">
                        {/* Employee Selection */}
                        <div>
                          <label className="block text-sm font-semibold text-slate-300 mb-3">
                            Select Employees
                          </label>
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {employees.map((emp) => (
                              <div key={emp._id} className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  id={`emp-${emp._id}`}
                                  checked={values.selectedEmployees.includes(emp._id)}
                                  onChange={() => {
                                    const already = values.selectedEmployees.includes(emp._id);
                                    const nextSelected = already
                                      ? values.selectedEmployees.filter((id) => id !== emp._id)
                                      : [...values.selectedEmployees, emp._id];
                                    setFieldValue('selectedEmployees', nextSelected);

                                    if (already) {
                                      setFieldValue(
                                        'attendance',
                                        values.attendance.filter((a) => a.employeeId !== emp._id)
                                      );
                                    } else {
                                      const existing = values.attendance.find((a) => a.employeeId === emp._id);
                                      if (!existing) {
                                        setFieldValue('attendance', [
                                          ...values.attendance,
                                          { 
                                            employeeId: emp._id, 
                                            startTime: '00:01', 
                                            endTime: '23:59',
                                            startDate: values.date,
                                            endDate: values.date,
                                          },
                                        ]);
                                      }
                                    }
                                  }}
                                  className="w-4 h-4 rounded cursor-pointer"
                                />
                                <label htmlFor={`emp-${emp._id}`} className="cursor-pointer text-slate-200">
                                  {emp.name}
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Attendance Times */}
                        {values.selectedEmployees.length > 0 && (
                          <div>
                            <label className="block text-sm font-semibold text-slate-300 mb-3">
                              Attendance Times
                            </label>
                            <div className="space-y-4">
                              {values.selectedEmployees.map((empId) => {
                                const emp = employees.find((e) => e._id === empId);
                                let record = values.attendance.find((a) => a.employeeId === empId);
                                
                                // Ensure record exists with default times and dates
                                if (!record) {
                                  record = { 
                                    employeeId: empId, 
                                    startTime: '00:01', 
                                    endTime: '23:59',
                                    startDate: values.date,
                                    endDate: values.date,
                                  };
                                } else if (!record.startTime || !record.endTime || !record.startDate || !record.endDate) {
                                  // Fix empty values by setting defaults immediately
                                  const updatedAttendance = values.attendance.map((a) =>
                                    a.employeeId === empId
                                      ? { 
                                          ...a, 
                                          startTime: a.startTime || '00:01', 
                                          endTime: a.endTime || '23:59',
                                          startDate: a.startDate || values.date,
                                          endDate: a.endDate || values.date,
                                        }
                                      : a
                                  );
                                  setFieldValue('attendance', updatedAttendance);
                                  record = { 
                                    ...record, 
                                    startTime: record.startTime || '00:01', 
                                    endTime: record.endTime || '23:59',
                                    startDate: record.startDate || values.date,
                                    endDate: record.endDate || values.date,
                                  };
                                }

                                return (
                                  <div key={empId} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                    <p className="text-sm font-semibold text-slate-200 mb-3">{emp?.name || 'Employee'}</p>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <label className="text-xs text-slate-400 block mb-1">Start Date</label>
                                        <input
                                          type="date"
                                          value={record.startDate || values.date}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setFieldValue(
                                              'attendance',
                                              values.attendance.map((a) =>
                                                a.employeeId === empId ? { ...a, startDate: val } : a
                                              )
                                            );
                                          }}
                                          className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                        />
                                        <label className="text-xs text-slate-400 block mt-3 mb-1">Start Time</label>
                                        <input
                                          type="time"
                                          value={record.startTime}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setFieldValue(
                                              'attendance',
                                              values.attendance.map((a) =>
                                                a.employeeId === empId ? { ...a, startTime: val } : a
                                              )
                                            );
                                          }}
                                          className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                        />
                                      </div>
                                      <div>
                                        <label className="text-xs text-slate-400 block mb-1">End Date</label>
                                        <input
                                          type="date"
                                          value={record.endDate || values.date}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setFieldValue(
                                              'attendance',
                                              values.attendance.map((a) =>
                                                a.employeeId === empId ? { ...a, endDate: val } : a
                                              )
                                            );
                                          }}
                                          className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                        />
                                        <label className="text-xs text-slate-400 block mt-3 mb-1">End Time</label>
                                        <input
                                          type="time"
                                          value={record.endTime || '23:59'}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setFieldValue(
                                              'attendance',
                                              values.attendance.map((a) =>
                                                a.employeeId === empId ? { ...a, endTime: val } : a
                                              )
                                            );
                                          }}
                                          className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {touched.selectedEmployees && errors.selectedEmployees && (
                          <p className="text-xs text-rose-400">{errors.selectedEmployees}</p>
                        )}
                      </div>
                    )}

                    {/* Form Actions */}
                    <div className="flex gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={closeEditModal}
                        className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl font-semibold px-4 py-2 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit || isSubmitting}
                        onClick={() => console.log('Save button clicked', { errors, values })}
                        className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-900 border border-amber-300 rounded-xl font-semibold px-4 py-2 transition-colors shadow-lg shadow-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {savingEdit || isSubmitting ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;

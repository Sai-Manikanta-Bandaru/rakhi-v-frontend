import { useState, useEffect } from 'react';
import apiClient from '../utils/apiClient';
import { getCurrentMonthYear, formatDate, isSameDateDay } from '../utils/dateUtils';

const DashboardPage = () => {
  // Shared date key helper (YYYY-MM-DD)
  const toKey = (d) => {
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  };

  const [attendanceReport, setAttendanceReport] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [missingDays, setMissingDays] = useState([]);
  // Use a stable date key instead of a Date object
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);

  // Form state
  const [isHoliday, setIsHoliday] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);

  // Today's key in YYYY-MM-DD
  const todayKey = toKey(new Date());
  // Helper function to calculate missing days
  const calculateMissingDays = (reportData) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { month, year } = getCurrentMonthYear();

    const reportedSet = new Set(
      (reportData.dayWise || []).map((d) => {
        const dd = new Date(d.date);
        // Use LOCAL date components to map API date -> correct calendar day
        return toKey(dd);
      })
    );

    const monthDays = [];
    const start = new Date(year, month - 1, 1);
    const end = new Date(today); // up to today only
    const cur = new Date(start);
    cur.setHours(0, 0, 0, 0);
    while (cur <= end) {
      monthDays.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }

    const missingDaysList = monthDays.filter((d) => {
      const nd = new Date(d);
      nd.setHours(0, 0, 0, 0);
      return !reportedSet.has(toKey(nd));
    });

    // Sort days in descending order (today first)
    missingDaysList.sort((a, b) => b - a);
    return missingDaysList;
  };

  // Fetch attendance report and employees
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { month, year } = getCurrentMonthYear();

        // Fetch attendance report
        const reportRes = await apiClient.get(
          `/attendance/report?month=${month}&year=${year}`
        );
        setAttendanceReport(reportRes.data);

        // Fetch employees
        const empRes = await apiClient.get('/employees');
        setEmployees(empRes.data.filter((emp) => emp.isActive));

        // Fetch today's attendance
        const today = new Date();
        const todayKey = toKey(today);
        try {
          const todayRes = await apiClient.get(`/attendance?date=${todayKey}`);
          setTodayAttendance(todayRes.data);
        } catch (err) {
          // Today's attendance might not exist yet
          setTodayAttendance(null);
        }

        // Calculate missing days
        const missingDaysList = calculateMissingDays(reportRes.data);
        setMissingDays(missingDaysList);

        // Set default selected date to today or most recent missing day (by key)
        if (missingDaysList.length > 0) {
          setSelectedDateKey(toKey(missingDaysList[0]));
        } else {
          setSelectedDateKey(null);
        }
      } catch (err) {
        setError('Failed to load attendance data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Handle employee selection
  const handleEmployeeToggle = (employeeId) => {
    setSelectedEmployees((prev) => {
      const adding = !prev.includes(employeeId);
      const next = adding ? [...prev, employeeId] : prev.filter((id) => id !== employeeId);
      if (adding) {
        setAttendance((prevAtt) => {
          // Avoid duplicating an existing record
          if (prevAtt.find((a) => a.employeeId === employeeId)) return prevAtt;
          return [
            ...prevAtt,
            {
              employeeId,
              startTime: '00:01',
              endTime: '23:59',
              startDate: selectedDateKey,
              endDate: selectedDateKey,
            },
          ];
        });
      } else {
        // When removing employee, also remove attendance record
        setAttendance((prevAtt) => prevAtt.filter((a) => a.employeeId !== employeeId));
      }
      return next;
    });
  };

  // Handle attendance time update
  const handleAttendanceUpdate = (employeeId, field, value) => {
    setAttendance((prev) => {
      const existing = prev.find((a) => a.employeeId === employeeId);
      if (existing) {
        return prev.map((a) =>
          a.employeeId === employeeId ? { ...a, [field]: value } : a
        );
      } else {
        return [
          ...prev,
          {
            employeeId,
            startTime: field === 'startTime' ? value : '00:01',
            endTime: field === 'endTime' ? value : '23:59',
            startDate: field === 'startDate' ? value : selectedDateKey,
            endDate: field === 'endDate' ? value : selectedDateKey,
            [field]: value,
          },
        ];
      }
    });
  };

  // Submit attendance
  const handleSubmitAttendance = async () => {
    if (!selectedDateKey) return;

    try {
      setSubmitting(true);

      // Use the selected date key directly
      const dateStr = selectedDateKey;

      // Convert HH:mm + date (YYYY-MM-DD) to ISO string using local date parts to avoid timezone drift
      const toISOForDate = (hhmm, dateForTime) => {
        const [h, m] = (hhmm || '').split(':').map((x) => (x != null ? parseInt(x, 10) : null));
        if (h == null || m == null) return null;
        const useDate = dateForTime || dateStr;
        const [yearData, monthData, dayData] = useDate.split('-').map((x) => parseInt(x, 10));
        const dt = new Date(yearData, monthData - 1, dayData, h, m, 0);
        const offset = dt.getTimezoneOffset() * 60000;
        const adjustedDt = new Date(dt.getTime() - offset);
        return adjustedDt.toISOString().slice(0, 19) + 'Z';
      };

      const payload = {
        date: dateStr,
        isHoliday,
        attendance: attendance
          .map((a) => ({
            employeeId: a.employeeId,
            startTime: toISOForDate(a.startTime, a.startDate),
            endTime: toISOForDate(a.endTime, a.endDate),
          }))
          .filter((a) => a.startTime && a.endTime),
      };

      console.log('Payload being sent:', JSON.stringify(payload, null, 2));
      console.log('Selected Date Key:', dateStr);
      console.log('Attendance times before conversion:', attendance);

      await apiClient.post('/attendance', payload);

      // Refresh the data
      const { month, year } = getCurrentMonthYear();
      const reportRes = await apiClient.get(
        `/attendance/report?month=${month}&year=${year}`
      );
      setAttendanceReport(reportRes.data);

      // Recalculate missing days based on fresh data
      const updatedMissingDays = calculateMissingDays(reportRes.data);
      setMissingDays(updatedMissingDays);

      // Reset form
      setIsHoliday(false);
      setSelectedEmployees([]);
      setAttendance([]);

      // Move to next missing day (by key)
      if (updatedMissingDays.length > 0) {
        setSelectedDateKey(toKey(updatedMissingDays[0]));
      } else {
        setSelectedDateKey(null);
      }
    } catch (err) {
      setError('Failed to submit attendance');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Check if all attendance is submitted
  const shouldShowAttendanceUI =
    missingDays.length > 0 && selectedDateKey !== null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
        <h2 className="text-2xl font-semibold text-slate-100 mb-8">
          Dashboard
        </h2>

        {error && (
          <div className="rounded-2xl border border-rose-800 bg-rose-500/20 p-4 mb-6 text-rose-200">
            {error}
          </div>
        )}

        {/* Today's Attendance Section */}
        {todayAttendance && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30 mb-6">
            <h3 className="text-lg font-semibold text-slate-100 mb-6">
              Today's Attendance
            </h3>

            {todayAttendance.isHoliday ? (
              <div className="rounded-xl border border-amber-800 bg-amber-500/20 p-4">
                <p className="text-amber-200 font-semibold mb-2">🎉 Holiday</p>
                {todayAttendance.holidayReason && (
                  <p className="text-amber-100 text-sm">
                    Reason: {todayAttendance.holidayReason}
                  </p>
                )}
              </div>
            ) : todayAttendance.attendance && todayAttendance.attendance.length > 0 ? (
              <div className="space-y-3">
                <div className="mb-4">
                  <p className="text-sm text-slate-400 mb-3">
                    {todayAttendance.attendance.length} of {employees.length} employees present
                  </p>
                </div>

                {/* Attended Employees */}
                <div>
                  <h4 className="text-sm font-semibold text-green-300 mb-3">✓ Present</h4>
                  <div className="space-y-2">
                    {todayAttendance.attendance.map((record) => (
                      <div
                        key={record.employeeId._id}
                        className="rounded-lg border border-green-900 bg-green-500/10 p-3"
                      >
                        <p className="text-green-100 font-medium text-sm">
                          {record.employeeId.name}
                        </p>
                        <p className="text-green-300 text-xs mt-1">
                          {formatDate(new Date(record.startTime), 'HH:mm')} -{' '}
                          {formatDate(new Date(record.endTime), 'HH:mm')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Absent Employees */}
                {employees.length > todayAttendance.attendance.length && (
                  <div className="mt-6">
                    <h4 className="text-sm font-semibold text-red-300 mb-3">✗ Absent</h4>
                    <div className="space-y-2">
                      {employees
                        .filter(
                          (emp) =>
                            !todayAttendance.attendance.find(
                              (record) => record.employeeId._id === emp._id
                            )
                        )
                        .map((emp) => (
                          <div
                            key={emp._id}
                            className="rounded-lg border border-red-900 bg-red-500/10 p-3"
                          >
                            <p className="text-red-100 font-medium text-sm">
                              {emp.name}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-red-300 mb-3">✗ All Absent</h4>
                <div className="space-y-2">
                  {employees.map((emp) => (
                    <div
                      key={emp._id}
                      className="rounded-lg border border-red-900 bg-red-500/10 p-3"
                    >
                      <p className="text-red-100 font-medium text-sm">{emp.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {shouldShowAttendanceUI && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30">
            <h3 className="text-lg font-semibold text-slate-100 mb-6">
              Update Attendance
            </h3>

            {/* Date Tabs */}
            <div className="mb-6 overflow-x-auto scrollbar-hide">
              <div className="flex gap-3 pb-2">
                {missingDays.map((day) => (
                  <button
                    key={toKey(day)}
                    onClick={() => {
                      setSelectedDateKey(toKey(day));
                      setIsHoliday(false);
                      setSelectedEmployees([]);
                      setAttendance([]);
                    }}
                    className={`flex-shrink-0 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-colors duration-200 border whitespace-nowrap ${
                      toKey(day) === selectedDateKey
                        ? 'bg-amber-400 text-slate-900 border-amber-300 shadow-lg shadow-amber-500/30'
                        : 'border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {formatDate(day, 'MMM d')}
                  </button>
                ))}
              </div>
            </div>

            {selectedDateKey && (
              <div className="space-y-6">
                {/* Holiday Toggle */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isHoliday"
                    checked={isHoliday}
                    onChange={(e) => {
                      setIsHoliday(e.target.checked);
                      if (e.target.checked) {
                        setSelectedEmployees([]);
                        setAttendance([]);
                      }
                    }}
                    className="w-4 h-4 rounded cursor-pointer"
                  />
                  <label htmlFor="isHoliday" className="text-slate-300">
                    Mark as Holiday
                  </label>
                </div>

                {!isHoliday && (
                  <>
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
                              id={emp._id}
                              checked={selectedEmployees.includes(emp._id)}
                              onChange={() => handleEmployeeToggle(emp._id)}
                              className="w-4 h-4 rounded cursor-pointer"
                            />
                            <label htmlFor={emp._id} className="cursor-pointer">
                              {emp.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Attendance Times */}
                    {selectedEmployees.length > 0 && (
                      <div>
                        <label className="block text-sm font-semibold text-slate-300 mb-3">
                          Attendance Times
                        </label>
                        <div className="space-y-4">
                          {selectedEmployees.map((empId) => {
                            const emp = employees.find((e) => e._id === empId);
                            const attendanceRecord = attendance.find(
                              (a) => a.employeeId === empId
                            );
                            return (
                              <div
                                key={empId}
                                className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                              >
                                <p className="text-sm font-semibold text-slate-200 mb-3">
                                  {emp.name}
                                </p>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="text-xs text-slate-400 block mb-1">
                                      Start Date
                                    </label>
                                    <input
                                      type="date"
                                      value={attendanceRecord?.startDate || selectedDateKey}
                                      onChange={(e) =>
                                        handleAttendanceUpdate(
                                          empId,
                                          'startDate',
                                          e.target.value
                                        )
                                      }
                                      className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                    />
                                    <label className="text-xs text-slate-400 block mt-3 mb-1">
                                      Start Time
                                    </label>
                                    <input
                                      type="time"
                                      value={attendanceRecord?.startTime || '00:01'}
                                      onChange={(e) =>
                                        handleAttendanceUpdate(
                                          empId,
                                          'startTime',
                                          e.target.value
                                        )
                                      }
                                      className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs text-slate-400 block mb-1">
                                      End Date
                                    </label>
                                    <input
                                      type="date"
                                      value={attendanceRecord?.endDate || selectedDateKey}
                                      onChange={(e) =>
                                        handleAttendanceUpdate(
                                          empId,
                                          'endDate',
                                          e.target.value
                                        )
                                      }
                                      className="w-full bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-300 focus:shadow-lg focus:shadow-amber-500/30"
                                    />
                                    <label className="text-xs text-slate-400 block mt-3 mb-1">
                                      End Time
                                    </label>
                                    <input
                                      type="time"
                                      value={attendanceRecord?.endTime || '23:59'}
                                      onChange={(e) =>
                                        handleAttendanceUpdate(
                                          empId,
                                          'endTime',
                                          e.target.value
                                        )
                                      }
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
                  </>
                )}

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleSubmitAttendance}
                    disabled={submitting}
                    className="flex-1 bg-amber-400 text-slate-900 border border-amber-300 rounded-xl font-semibold px-4 py-3 shadow-lg shadow-amber-500/30 hover:bg-amber-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Submitting...' : 'Submit Attendance'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {!shouldShowAttendanceUI && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30 text-center">
            <p className="text-slate-300">
              All attendance records for this month are up to date.
            </p>
            {/* Add any additional content here */}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;

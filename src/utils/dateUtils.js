import { format, parse, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay } from 'date-fns';

/**
 * Format a date to a readable string
 * @param {Date} date - Date to format
 * @param {string} formatStr - Format string (default: 'PPP')
 * @returns {string} Formatted date string
 */
export const formatDate = (date, formatStr = 'PPP') => {
  return format(new Date(date), formatStr);
};

/**
 * Get all days in a month
 * @param {number} year - Year
 * @param {number} month - Month (1-12)
 * @returns {Date[]} Array of dates for the month
 */
export const getDaysInMonth = (year, month) => {
  const start = startOfMonth(new Date(year, month - 1, 1));
  const end = endOfMonth(start);
  return eachDayOfInterval({ start, end });
};

/**
 * Check if a date is today
 * @param {Date} date - Date to check
 * @returns {boolean}
 */
export const isDateToday = (date) => {
  return isToday(new Date(date));
};

/**
 * Check if two dates are the same day
 * @param {Date} date1 - First date
 * @param {Date} date2 - Second date
 * @returns {boolean}
 */
export const isSameDateDay = (date1, date2) => {
  return isSameDay(new Date(date1), new Date(date2));
};

/**
 * Get current month and year
 * @returns {Object} { year, month } current year and month
 */
export const getCurrentMonthYear = () => {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
};

// src/utils/monthlyMisService.js
/**
 * Agrawal Jain & Co. — Monthly Week MIS Reporting Service
 * Generates comprehensive Monthly MIS Reports with Week-wise Breakdowns (Weeks 1 to 4/5)
 * for each individual category:
 *  1. Daily Working (working)
 *  2. Attendance (attendance)
 *  3. PMS & Work Completion (pms)
 *  4. Task Delegation (delegation)
 *  5. Internal Audit FMS (fms)
 *  6. Master All-Categories Monthly MIS
 * 
 * Supports user asking for ANY month (January to December, "last month", "this month", etc.)
 * and includes all the questions/tabs present in the Weekly MIS report.
 */
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import {
  appendStyledSheet,
  parseAnyDateKey,
  extractFmsFlatSteps,
} from "./weeklyMisService";
import {
  fetchDailyWorkingLogs,
  auditTaskDescriptionDuplicacy,
} from "./dailyWorkingService";
import {
  fetchAllCompanyAuditData,
} from "./companyAuditService";
import {
  fetchSeniorTaskReport,
  fetchJuniorTaskReport,
} from "./seniorTaskService";
import { fetchUnifiedInternalAuditData } from "./fmsService";
import {
  parseFmsTargetMonth,
  FMS_MONTH_NAMES,
} from "./fmsMonthUtils";

// ===========================================================================
// DATE & MONTH RANGE HELPERS
// ===========================================================================

/**
 * Resolves the monthly date range and weekly slices (Week 1 to Week 4/5) for a given month.
 * If user specifies a month (e.g. "October", "November 2026", "last month"), it resolves it.
 * Otherwise, it defaults to the current month or latest month in datasetDates.
 */
export function getMonthlyWeekMisRange(monthScopeOrQuery = "", datasetDates = []) {
  let spec = parseFmsTargetMonth(monthScopeOrQuery);

  const now = new Date();
  let targetYear = now.getFullYear();
  let targetMonth = now.getMonth() + 1; // 1-12

  if (spec && spec.month && spec.year) {
    targetYear = spec.year;
    targetMonth = spec.month;
  } else if (Array.isArray(datasetDates) && datasetDates.length > 0) {
    const validKeys = datasetDates
      .map((x) => parseAnyDateKey(x))
      .filter((k) => k && /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort();
    if (validKeys.length > 0) {
      const maxKey = validKeys[validKeys.length - 1];
      targetYear = Number(maxKey.slice(0, 4));
      targetMonth = Number(maxKey.slice(5, 7));
    }
  }

  const monthName = FMS_MONTH_NAMES[targetMonth - 1];
  const shortMonth = monthName.slice(0, 3);
  const monthKey = `${targetYear}-${String(targetMonth).padStart(2, "0")}`;

  const firstDay = new Date(targetYear, targetMonth - 1, 1);
  const lastDay = new Date(targetYear, targetMonth, 0); // last day of month
  const totalDays = lastDay.getDate();

  const startKey = `${monthKey}-01`;
  const endKey = `${monthKey}-${String(totalDays).padStart(2, "0")}`;

  const formatDisplay = (d) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const label = `${monthName} ${targetYear}`;
  const dateRangeLabel = `${formatDisplay(firstDay)} to ${formatDisplay(lastDay)}`;

  // Generate Week-wise Slices (Week 1 to 4/5)
  // W1: Days 1-7, W2: Days 8-14, W3: Days 15-21, W4: Days 22-28, W5: Days 29-end
  const weeks = [];
  const weekDefinitions = [
    { no: 1, startDay: 1, endDay: 7 },
    { no: 2, startDay: 8, endDay: 14 },
    { no: 3, startDay: 15, endDay: 21 },
    { no: 4, startDay: 22, endDay: 28 },
  ];
  if (totalDays > 28) {
    weekDefinitions.push({ no: 5, startDay: 29, endDay: totalDays });
  }

  weekDefinitions.forEach((w) => {
    const wStart = new Date(targetYear, targetMonth - 1, w.startDay);
    const wEnd = new Date(targetYear, targetMonth - 1, Math.min(w.endDay, totalDays));
    const wStartKey = `${monthKey}-${String(w.startDay).padStart(2, "0")}`;
    const wEndKey = `${monthKey}-${String(wEnd.getDate()).padStart(2, "0")}`;
    weeks.push({
      weekNo: w.no,
      weekLabel: `Week ${w.no} (${String(w.startDay).padStart(2, "0")} ${shortMonth} – ${String(wEnd.getDate()).padStart(2, "0")} ${shortMonth})`,
      startDay: w.startDay,
      endDay: wEnd.getDate(),
      startKey: wStartKey,
      endKey: wEndKey,
      formattedStart: formatDisplay(wStart),
      formattedEnd: formatDisplay(wEnd),
    });
  });

  return {
    year: targetYear,
    month: targetMonth,
    monthName,
    shortMonth,
    monthKey,
    key: monthKey,
    label,
    dateRangeLabel,
    totalDays,
    start: firstDay,
    end: lastDay,
    startKey,
    endKey,
    formattedStart: formatDisplay(firstDay),
    formattedEnd: formatDisplay(lastDay),
    weeks,
  };
}

// ===========================================================================
// 1. DAILY WORKING MONTHLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generateDailyWorkingMonthlyMisData(rawLogs = null, monthScope = "") {
  let logs = rawLogs;
  if (!logs || !logs.length) {
    logs = await fetchDailyWorkingLogs();
  }

  const allDates = (logs || []).map((l) => l.date || l.Date || l.dateStr).filter(Boolean);
  const range = getMonthlyWeekMisRange(monthScope, allDates);

  // Filter logs within the month: startKey <= dateKey <= endKey
  const monthLogs = (logs || []).filter((l) => {
    const k = parseAnyDateKey(l.date || l.Date || l.dateStr);
    return k && k >= range.startKey && k <= range.endKey;
  });

  // Week-wise breakdown for the month
  const weekBreakdown = range.weeks.map((w) => {
    const wLogs = monthLogs.filter((l) => {
      const k = parseAnyDateKey(l.date || l.Date || l.dateStr);
      return k && k >= w.startKey && k <= w.endKey;
    });

    const staffSet = new Set();
    let wHours = 0;
    wLogs.forEach((l) => {
      const emp = (l.doerName || l.employeeName || l.employee || l.Employee || l.name || "").trim();
      if (emp) staffSet.add(emp);
      const h = parseFloat(l.hours || l.Hours || l.time || l.timeGiven || 0);
      if (!isNaN(h)) wHours += h;
    });

    return {
      weekLabel: w.weekLabel,
      weekNo: w.weekNo,
      dateRange: `${w.formattedStart} to ${w.formattedEnd}`,
      totalLogs: wLogs.length,
      activeStaff: staffSet.size,
      totalHours: Math.round(wHours * 10) / 10,
      avgHoursPerDay: staffSet.size > 0 ? Math.round((wHours / (staffSet.size * 6)) * 10) / 10 : 0,
    };
  });

  // Employee Monthly Scorecard
  const empMap = new Map();
  monthLogs.forEach((l) => {
    const name = (l.doerName || l.employeeName || l.employee || l.Employee || l.name || "").trim() || "Unknown Employee";
    const dept = (l.department || l.Department || "-").trim();
    const dateKey = parseAnyDateKey(l.date || l.Date || l.dateStr);
    const hrs = parseFloat(l.hours || l.Hours || l.time || l.timeGiven || 0) || 0;

    if (!empMap.has(name)) {
      empMap.set(name, {
        name,
        department: dept,
        totalHours: 0,
        datesWorked: new Set(),
        logsCount: 0,
      });
    }
    const rec = empMap.get(name);
    rec.totalHours += hrs;
    rec.logsCount++;
    if (dateKey) rec.datesWorked.add(dateKey);
  });

  const staffSummary = Array.from(empMap.values())
    .map((s) => ({
      name: s.name,
      department: s.department,
      totalHours: Math.round(s.totalHours * 10) / 10,
      daysWorked: s.datesWorked.size,
      totalLogs: s.logsCount,
      avgHoursPerDay:
        s.datesWorked.size > 0
          ? Math.round((s.totalHours / s.datesWorked.size) * 10) / 10
          : 0,
    }))
    .sort((a, b) => b.totalHours - a.totalHours);

  // Monthly Defaulters: Less than 9 hours
  const lessThan9HoursList = [];
  monthLogs.forEach((l, idx) => {
    const hrs = parseFloat(l.hours || l.Hours || l.time || l.timeGiven || 0) || 0;
    if (hrs > 0 && hrs < 9) {
      lessThan9HoursList.push({
        sr: idx + 1,
        employee: l.doerName || l.employeeName || l.employee || l.Employee || l.name || "-",
        department: l.department || l.Department || "-",
        date: parseAnyDateKey(l.date || l.Date || l.dateStr) || "-",
        hours: hrs,
        shortfall: Math.round((9 - hrs) * 10) / 10,
        description: l.taskDescription || l.task || l.description || l.Task || l.work || "-",
      });
    }
  });

  // Monthly Work Duplicacy
  const dupeAudit = auditTaskDescriptionDuplicacy(monthLogs);
  const monthlyDupeList = dupeAudit.duplicateRows || [];

  // Monthly AI & Claude Usage
  const aiKeywords = ["ai", "claude", "chatgpt", "gpt", "prompt", "artificial intelligence"];
  const aiUsageList = monthLogs
    .filter((l) => {
      const desc = (l.taskDescription || l.task || l.description || l.Task || l.work || "").toLowerCase();
      return aiKeywords.some((kw) => desc.includes(kw));
    })
    .map((l, idx) => ({
      sr: idx + 1,
      employee: l.doerName || l.employeeName || l.employee || l.Employee || l.name || "-",
      department: l.department || l.Department || "-",
      date: parseAnyDateKey(l.date || l.Date || l.dateStr) || "-",
      hours: l.hours || l.Hours || l.timeGiven || "-",
      description: l.taskDescription || l.task || l.description || l.Task || l.work || "-",
    }));

  const totalHours = staffSummary.reduce((acc, s) => acc + s.totalHours, 0);

  return {
    range,
    totalLogs: monthLogs.length,
    totalHours: Math.round(totalHours * 10) / 10,
    activeStaffCount: staffSummary.length,
    weekBreakdown,
    staffSummary,
    lessThan9HoursList,
    monthlyDupeList,
    aiUsageList,
    monthLogs,
  };
}

export async function getDailyWorkingMonthlyMisChatReport(rawLogs = null, monthScope = "") {
  const data = await generateDailyWorkingMonthlyMisData(rawLogs, monthScope);
  const {
    range,
    totalLogs,
    totalHours,
    activeStaffCount,
    weekBreakdown,
    staffSummary,
    lessThan9HoursList,
    monthlyDupeList,
    aiUsageList,
  } = data;

  let res = `📑 **Daily Working: Monthly Week MIS Report (${range.label})**\n`;
  res += `• 📌 **Period Scope**: ${range.dateRangeLabel} (${range.totalDays} calendar days)\n`;
  res += `• 👥 **Active Staff**: **${activeStaffCount} employees** | 📝 **Total Log Entries**: **${totalLogs.toLocaleString("en-IN")}**\n`;
  res += `• ⏱️ **Total Work Volume**: **${totalHours.toLocaleString("en-IN")} hours** (Avg **${activeStaffCount > 0 ? Math.round(totalHours / activeStaffCount) : 0} hrs/staff**)\n\n`;

  // Week-wise trends
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📊 **1. Week-by-Week Breakdown (${range.shortMonth} ${range.year})**:\n`;
  weekBreakdown.forEach((w) => {
    res += `• 🗓️ **${w.weekLabel}**: **${w.totalHours.toLocaleString("en-IN")} hrs** | ${w.activeStaff} staff | ${w.totalLogs} logs\n`;
  });

  // Top hours contributors
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏆 **2. Top Active Contributors (${range.label})**:\n`;
  staffSummary.slice(0, 5).forEach((s, i) => {
    res += `${i + 1}. 👤 **${s.name}** (${s.department}): **${s.totalHours} hrs** across ${s.daysWorked} days (Avg: ${s.avgHoursPerDay} hrs/day)\n`;
  });

  // Defaulters & Audits
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **3. Quality & Compliance Audits**:\n`;
  res += `• ⏱️ **Less Than 9 Hours Work**: **${lessThan9HoursList.length} instances** recorded in ${range.shortMonth}\n`;
  res += `• 🔍 **Task Duplicacy**: **${monthlyDupeList.length} duplicate entries** detected\n`;
  res += `• 🤖 **AI & Claude Usage**: **${aiUsageList.length} task descriptions** referenced AI workflows\n\n`;

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Show month-wise daily working report|📅 Month View;Duplicacy in work|🔍 Duplicacy Check;Uses of AI or Claude in task descriptions|🤖 AI Usage;Weekly MIS report for Daily Working|📊 Weekly MIS;Download Monthly MIS Report Excel|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_MONTHLY_MIS_EXCEL:working:${range.key}]`;

  return res;
}

export async function exportDailyWorkingMonthlyMisExcel(rawLogs = null, monthScope = "") {
  const data = await generateDailyWorkingMonthlyMisData(rawLogs, monthScope);
  const {
    range,
    totalLogs,
    totalHours,
    activeStaffCount,
    weekBreakdown,
    staffSummary,
    lessThan9HoursList,
    monthlyDupeList,
    aiUsageList,
    monthLogs,
  } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Daily Working & Task Intelligence" },
      { Metric: "Evaluation Month", Value: range.label },
      { Metric: "Full Date Scope", Value: range.dateRangeLabel },
      { Metric: "Total Days in Month", Value: range.totalDays },
      { Metric: "Total Logged Submissions", Value: totalLogs },
      { Metric: "Total Hours Logged", Value: `${totalHours} Hours` },
      { Metric: "Active Contributing Staff", Value: `${activeStaffCount} Employees` },
      { Metric: "< 9 Hours Log Instances", Value: lessThan9HoursList.length },
      { Metric: "Duplicate Task Instances", Value: monthlyDupeList.length },
      { Metric: "AI / Claude Prompts Used", Value: aiUsageList.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [36, 48],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 2: Week-Wise Breakdown
  appendStyledSheet(
    wb,
    "Week-Wise Breakdown",
    weekBreakdown.map((w) => ({
      "Week Slice": w.weekLabel,
      "Date Range": w.dateRange,
      "Active Staff": w.activeStaff,
      "Log Count": w.totalLogs,
      "Total Hours Logged": w.totalHours,
      "Avg Hours/Day/Staff": w.avgHoursPerDay,
    })),
    [26, 26, 16, 16, 20, 22],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 3: Monthly Hours & Summary
  appendStyledSheet(
    wb,
    "Monthly Hours Summary",
    staffSummary.map((s, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": s.name,
      "Department": s.department,
      "Total Hours": s.totalHours,
      "Days Worked": s.daysWorked,
      "Log Entries": s.totalLogs,
      "Avg Hours / Day": s.avgHoursPerDay,
    })),
    [6, 28, 22, 16, 14, 14, 18],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 4: Less Than 9 Hours Work
  appendStyledSheet(
    wb,
    "Less Than 9 Hours Work",
    lessThan9HoursList.map((item, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": item.employee,
      "Department": item.department,
      "Date": item.date,
      "Hours Logged": item.hours,
      "Shortfall (< 9h)": item.shortfall,
      "Task Description": item.description,
    })),
    [6, 26, 20, 14, 14, 16, 45],
    "D97706",
    "1F2937",
    subTitle
  );

  // Tab 5: Monthly Work Duplicacy
  appendStyledSheet(
    wb,
    "Monthly Work Duplicacy",
    monthlyDupeList.slice(0, 500).map((d, idx) => ({
      "Sr.": idx + 1,
      "Employee": d.employee || d.Employee || "-",
      "Department": d.department || d.Department || "-",
      "Date": parseAnyDateKey(d.date || d.Date) || "-",
      "Hours": d.hours || d.Hours || "-",
      "Duplicated Task": d.task || d.description || d.Task || "-",
    })),
    [6, 26, 20, 14, 12, 50],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 6: Monthly AI & Claude Usage
  appendStyledSheet(
    wb,
    "AI & Claude Usage",
    aiUsageList.map((item, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": item.employee,
      "Department": item.department,
      "Date": item.date,
      "Hours Logged": item.hours,
      "Task Description (AI Mention)": item.description,
    })),
    [6, 26, 20, 14, 14, 55],
    "4F46E5",
    "1F2937",
    subTitle
  );

  // Tab 7: Complete Monthly Log Register
  appendStyledSheet(
    wb,
    "Monthly Log Register",
    monthLogs.slice(0, 1000).map((l, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": l.doerName || l.employeeName || l.employee || l.Employee || l.name || "-",
      "Department": l.department || l.Department || "-",
      "Date": parseAnyDateKey(l.date || l.Date || l.dateStr) || "-",
      "Hours": l.hours || l.Hours || l.timeGiven || 0,
      "Client / Company": l.companyName || l.company || l.client || l.Company || "-",
      "Task Description": l.taskDescription || l.task || l.description || l.Task || l.work || "-",
    })),
    [6, 26, 20, 14, 10, 26, 50],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Monthly_MIS_Daily_Working_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 2. ATTENDANCE MONTHLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export function generateAttendanceMonthlyMisData(weeklyData = null, rows = null, monthScope = "") {
  const attendanceRows = Array.isArray(rows) ? rows : [];
  const allDates = attendanceRows.map((r) => r.date || r.Date || r.dateStr).filter(Boolean);
  const range = getMonthlyWeekMisRange(monthScope, allDates);

  const monthRows = attendanceRows.filter((r) => {
    const k = parseAnyDateKey(r.date || r.Date || r.dateStr);
    return k && k >= range.startKey && k <= range.endKey;
  });

  // Week-wise attendance trends
  const weekBreakdown = range.weeks.map((w) => {
    const wRows = monthRows.filter((r) => {
      const k = parseAnyDateKey(r.date || r.Date || r.dateStr);
      return k && k >= w.startKey && k <= w.endKey;
    });

    const lates = wRows.filter((r) => (r.status || "").toLowerCase().includes("late")).length;
    const absents = wRows.filter((r) => (r.status || "").toLowerCase().includes("absent")).length;
    const presents = wRows.filter((r) => (r.status || "").toLowerCase().includes("present")).length;
    const total = wRows.length || 1;

    return {
      weekLabel: w.weekLabel,
      weekNo: w.weekNo,
      dateRange: `${w.formattedStart} to ${w.formattedEnd}`,
      totalPunches: wRows.length,
      presentCount: presents,
      lateCount: lates,
      absentCount: absents,
      punctualityRate: `${Math.round((presents / total) * 100)}%`,
    };
  });

  // Late employees aggregate across the month
  const lateEmpMap = new Map();
  monthRows
    .filter((r) => (r.status || "").toLowerCase().includes("late"))
    .forEach((r) => {
      const emp = (r.name || r.employee || "Staff").trim();
      const dept = (r.department || "-").trim();
      if (!lateEmpMap.has(emp)) {
        lateEmpMap.set(emp, { name: emp, department: dept, lateCount: 0, sampleTimes: [] });
      }
      const rec = lateEmpMap.get(emp);
      rec.lateCount++;
      if (r.inTime || r.time) rec.sampleTimes.push(r.inTime || r.time);
    });

  const monthlyLateList = Array.from(lateEmpMap.values()).sort(
    (a, b) => b.lateCount - a.lateCount
  );

  // Absent employees aggregate across the month
  const absentEmpMap = new Map();
  monthRows
    .filter((r) => (r.status || "").toLowerCase().includes("absent"))
    .forEach((r) => {
      const emp = (r.name || r.employee || "Staff").trim();
      const dept = (r.department || "-").trim();
      if (!absentEmpMap.has(emp)) {
        absentEmpMap.set(emp, { name: emp, department: dept, absentCount: 0 });
      }
      absentEmpMap.get(emp).absentCount++;
    });

  const monthlyAbsentList = Array.from(absentEmpMap.values()).sort(
    (a, b) => b.absentCount - a.absentCount
  );

  return {
    range,
    totalRecords: monthRows.length,
    weekBreakdown,
    monthlyLateList,
    monthlyAbsentList,
    monthRows,
  };
}

export function getAttendanceMonthlyMisChatReport(weeklyData = null, rows = null, monthScope = "") {
  const data = generateAttendanceMonthlyMisData(weeklyData, rows, monthScope);
  const { range, totalRecords, weekBreakdown, monthlyLateList, monthlyAbsentList } = data;

  let res = `📑 **Attendance & Shifts: Monthly Week MIS Report (${range.label})**\n`;
  res += `• 📌 **Period Scope**: ${range.dateRangeLabel} (${range.totalDays} calendar days)\n`;
  res += `• 📊 **Total Punch Logs Tracked**: **${totalRecords.toLocaleString("en-IN")} records**\n`;
  res += `• ⏰ **Monthly Late Defaulters**: **${monthlyLateList.length} employees** had late punch-ins\n`;
  res += `• ❌ **Monthly Absenteeism**: **${monthlyAbsentList.length} employees** had recorded absences\n\n`;

  // Week-wise attendance trends
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📊 **1. Week-by-Week Attendance Trends (${range.shortMonth} ${range.year})**:\n`;
  weekBreakdown.forEach((w) => {
    res += `• 🗓️ **${w.weekLabel}**: ✅ ${w.presentCount} Present | ⏰ **${w.lateCount} Late** | ❌ **${w.absentCount} Absent**\n`;
  });

  // Top late employees
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `⏰ **2. Top Late Arrivals in ${range.label}**:\n`;
  if (monthlyLateList.length === 0) {
    res += `• ✅ Zero late punch-ins recorded for this month.\n`;
  } else {
    monthlyLateList.slice(0, 5).forEach((emp, i) => {
      res += `${i + 1}. 👤 **${emp.name}** (${emp.department}) — **${emp.lateCount} days late**\n`;
    });
  }

  // Top absent employees
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `❌ **3. Highest Absenteeism in ${range.label}**:\n`;
  if (monthlyAbsentList.length === 0) {
    res += `• ✅ Zero unexcused absences recorded.\n`;
  } else {
    monthlyAbsentList.slice(0, 5).forEach((emp, i) => {
      res += `${i + 1}. 👤 **${emp.name}** (${emp.department}) — **${emp.absentCount} days absent**\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Show monthly attendance summary|📈 Monthly Overview;Show monthly late employees with dept breakdown|⏰ Monthly Late;Show monthly absent employees with dept breakdown|❌ Monthly Absent;Weekly MIS report for Attendance|🗓️ Weekly MIS;Download Monthly MIS Report Excel|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_MONTHLY_MIS_EXCEL:attendance:${range.key}]`;

  return res;
}

export async function exportAttendanceMonthlyMisExcel(weeklyData = null, rows = null, monthScope = "") {
  const data = generateAttendanceMonthlyMisData(weeklyData, rows, monthScope);
  const { range, totalRecords, weekBreakdown, monthlyLateList, monthlyAbsentList, monthRows } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Attendance, Shifts & Punctuality" },
      { Metric: "Evaluation Month", Value: range.label },
      { Metric: "Date Scope", Value: range.dateRangeLabel },
      { Metric: "Total Days in Month", Value: range.totalDays },
      { Metric: "Total Punch Records Tracked", Value: totalRecords },
      { Metric: "Staff with Late Punches", Value: `${monthlyLateList.length} Employees` },
      { Metric: "Staff with Absent Days", Value: `${monthlyAbsentList.length} Employees` },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [36, 48],
    "059669",
    "1F2937",
    subTitle
  );

  // Tab 2: Week-Wise Attendance Trends
  appendStyledSheet(
    wb,
    "Week-Wise Trends",
    weekBreakdown.map((w) => ({
      "Week Slice": w.weekLabel,
      "Date Range": w.dateRange,
      "Total Punches": w.totalPunches,
      "Present Count": w.presentCount,
      "Late Count": w.lateCount,
      "Absent Count": w.absentCount,
      "Punctuality %": w.punctualityRate,
    })),
    [26, 26, 16, 16, 16, 16, 18],
    "059669",
    "1F2937",
    subTitle
  );

  // Tab 3: Monthly Late Employees
  appendStyledSheet(
    wb,
    "Monthly Late Arrivals",
    monthlyLateList.map((emp, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": emp.name,
      "Department": emp.department,
      "Total Days Late": emp.lateCount,
      "Sample Punch Times": emp.sampleTimes.slice(0, 3).join(", ") || "-",
    })),
    [6, 28, 22, 18, 32],
    "D97706",
    "1F2937",
    subTitle
  );

  // Tab 4: Monthly Absent Employees
  appendStyledSheet(
    wb,
    "Monthly Absent Employees",
    monthlyAbsentList.map((emp, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": emp.name,
      "Department": emp.department,
      "Total Absent Days": emp.absentCount,
    })),
    [6, 28, 22, 18],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 5: Master Punch Register
  appendStyledSheet(
    wb,
    "Master Punch Register",
    monthRows.slice(0, 1000).map((r, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": r.name || r.employee || "-",
      "Department": r.department || "-",
      "Date": parseAnyDateKey(r.date || r.Date || r.dateStr) || "-",
      "In Time": r.inTime || r.time || "-",
      "Out Time": r.outTime || "-",
      "Status": r.status || "Present",
    })),
    [6, 28, 22, 14, 14, 14, 18],
    "059669",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Monthly_MIS_Attendance_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 3. PMS MONTHLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generatePmsMonthlyMisData(rawAuditData = null, rawPms = null, monthScope = "") {
  let auditData = rawAuditData;
  if (!auditData || !auditData.companies) {
    auditData = await fetchAllCompanyAuditData();
  }
  const companies = auditData?.companies || [];

  const allDates = [];
  companies.forEach((c) => {
    (c.tasks || []).forEach((t) => {
      if (t.targetDate) allDates.push(t.targetDate);
      if (t.actualDate) allDates.push(t.actualDate);
    });
  });

  const range = getMonthlyWeekMisRange(monthScope, allDates);

  // Flatten tasks and filter by targetDate falling in month
  const allTasks = [];
  companies.forEach((c) => {
    (c.tasks || []).forEach((t) => {
      const tgtKey = parseAnyDateKey(t.targetDate);
      const actKey = parseAnyDateKey(t.actualDate);
      const statusLower = (t.status || "").toLowerCase();
      const isDone =
        statusLower.includes("done") ||
        statusLower.includes("completed") ||
        (actKey && actKey !== "-");

      allTasks.push({
        company: c.companyName || t.company || "-",
        department: t.department || "-",
        description: t.description || t.taskName || "-",
        targetDate: t.targetDate || "-",
        targetDateKey: tgtKey,
        actualDate: t.actualDate || "-",
        actualDateKey: actKey,
        status: t.status || (isDone ? "Done" : "Pending"),
        isDone,
        doer: t.doer || t.employee || "-",
        team: Array.isArray(t.team) ? t.team.join(", ") : t.team || "-",
      });
    });
  });

  // Filter tasks within the month (based on targetDate or actualDate falling in month)
  const monthTasks = allTasks.filter((t) => {
    const inTgt = t.targetDateKey && t.targetDateKey >= range.startKey && t.targetDateKey <= range.endKey;
    const inAct = t.actualDateKey && t.actualDateKey >= range.startKey && t.actualDateKey <= range.endKey;
    return inTgt || inAct;
  });

  // Week-wise PMS Trends
  const weekBreakdown = range.weeks.map((w) => {
    const wTasks = monthTasks.filter((t) => {
      const k = t.actualDateKey || t.targetDateKey;
      return k && k >= w.startKey && k <= w.endKey;
    });

    const doneCount = wTasks.filter((t) => t.isDone).length;
    const overdueBlank = wTasks.filter(
      (t) => !t.isDone && t.targetDateKey && t.targetDateKey <= w.endKey
    ).length;

    return {
      weekLabel: w.weekLabel,
      weekNo: w.weekNo,
      dateRange: `${w.formattedStart} to ${w.formattedEnd}`,
      totalTasks: wTasks.length,
      doneCount,
      overdueBlank,
      completionRate: `${wTasks.length > 0 ? Math.round((doneCount / wTasks.length) * 100) : 0}%`,
    };
  });

  // Specific question lists
  const workDoneThisMonth = monthTasks.filter((t) => t.isDone);
  const onTargetList = monthTasks.filter(
    (t) => t.isDone && t.actualDateKey && t.targetDateKey && t.actualDateKey === t.targetDateKey
  );
  const beforeTargetList = monthTasks.filter(
    (t) => t.isDone && t.actualDateKey && t.targetDateKey && t.actualDateKey < t.targetDateKey
  );
  const afterTargetList = monthTasks.filter(
    (t) => t.isDone && t.actualDateKey && t.targetDateKey && t.actualDateKey > t.targetDateKey
  );
  const targetCrossedActualBlankList = monthTasks.filter((t) => {
    const isActBlank = !t.actualDateKey || t.actualDate === "-" || !t.actualDate;
    return !t.isDone && isActBlank && t.targetDateKey && t.targetDateKey < range.endKey;
  });

  // 16 Companies Breakdown
  const companySummaryMap = new Map();
  companies.forEach((c) => {
    const cTasks = monthTasks.filter((t) => t.company === c.companyName);
    const done = cTasks.filter((t) => t.isDone).length;
    const overdueBlank = cTasks.filter((t) => !t.isDone && (!t.actualDateKey || t.actualDate === "-")).length;

    companySummaryMap.set(c.companyName, {
      companyName: c.companyName,
      totalMonthTasks: cTasks.length,
      doneCount: done,
      overdueBlankCount: overdueBlank,
      departments: Array.from(new Set(cTasks.map((t) => t.department))).join(", ") || "-",
    });
  });

  return {
    range,
    totalMonthTasks: monthTasks.length,
    weekBreakdown,
    workDoneThisMonth,
    onTargetList,
    beforeTargetList,
    afterTargetList,
    targetCrossedActualBlankList,
    companySummaryList: Array.from(companySummaryMap.values()),
    monthTasks,
  };
}

export async function getPmsMonthlyMisChatReport(rawAuditData = null, rawPms = null, monthScope = "") {
  const data = await generatePmsMonthlyMisData(rawAuditData, rawPms, monthScope);
  const {
    range,
    totalMonthTasks,
    weekBreakdown,
    workDoneThisMonth,
    onTargetList,
    beforeTargetList,
    afterTargetList,
    targetCrossedActualBlankList,
    companySummaryList,
  } = data;

  let res = `📑 **PMS & Work Completion: Monthly Week MIS Report (${range.label})**\n`;
  res += `• 📌 **Period Scope**: ${range.dateRangeLabel} (${range.totalDays} calendar days)\n`;
  res += `• 🏢 **Total Corporate Tasks Tracked**: **${totalMonthTasks} tasks** across 16 corporate companies\n`;
  res += `• ✅ **Work Completed This Month**: **${workDoneThisMonth.length} tasks** (${totalMonthTasks > 0 ? Math.round((workDoneThisMonth.length / totalMonthTasks) * 100) : 0}% done)\n`;
  res += `• 🚨 **Target Crossed Actual Blank**: **${targetCrossedActualBlankList.length} overdue tasks** pending completion\n\n`;

  // Week-wise trends
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📊 **1. Week-by-Week Completion Trends (${range.shortMonth} ${range.year})**:\n`;
  weekBreakdown.forEach((w) => {
    res += `• 🗓️ **${w.weekLabel}**: ✅ ${w.doneCount} Done | 🚨 ${w.overdueBlank} Overdue Blank | Rate: ${w.completionRate}\n`;
  });

  // Completion Timing
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `⏱️ **2. Punctuality & Completion Analysis**:\n`;
  res += `• 🎯 **Completed On Target Date**: **${onTargetList.length} tasks**\n`;
  res += `• ⚡ **Completed Before Target Date (Early)**: **${beforeTargetList.length} tasks**\n`;
  res += `• ⚠️ **Completed After Target Date (Delayed)**: **${afterTargetList.length} tasks**\n\n`;

  // Top Overdue Blank Companies
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **3. Top Companies with Target Crossed & Actual Date Blank**:\n`;
  const highOverdue = companySummaryList.filter((c) => c.overdueBlankCount > 0);
  if (highOverdue.length === 0) {
    res += `• ✅ Zero overdue tasks with blank actual date.\n`;
  } else {
    highOverdue.slice(0, 5).forEach((c, i) => {
      res += `${i + 1}. 🏢 **${c.companyName}**: **${c.overdueBlankCount} overdue blank tasks** (${c.departments})\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:PMS FMS status|📋 PMS Overview;Work done this week in PMS|✅ Work Done;Target date crossed & actual date not filled (Companies & Depts)|🚨 Overdue Blank;Weekly MIS report for PMS|🏢 Weekly MIS;Download Monthly MIS Report Excel|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_MONTHLY_MIS_EXCEL:pms:${range.key}]`;

  return res;
}

export async function exportPmsMonthlyMisExcel(rawAuditData = null, rawPms = null, monthScope = "") {
  const data = await generatePmsMonthlyMisData(rawAuditData, rawPms, monthScope);
  const {
    range,
    totalMonthTasks,
    weekBreakdown,
    workDoneThisMonth,
    onTargetList,
    beforeTargetList,
    afterTargetList,
    targetCrossedActualBlankList,
    companySummaryList,
  } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "PMS & Process Management System" },
      { Metric: "Evaluation Month", Value: range.label },
      { Metric: "Date Scope", Value: range.dateRangeLabel },
      { Metric: "Total Tasks Evaluated", Value: totalMonthTasks },
      { Metric: "Work Done This Month", Value: workDoneThisMonth.length },
      { Metric: "On-Target Date Completions", Value: onTargetList.length },
      { Metric: "Early Completions (< Target)", Value: beforeTargetList.length },
      { Metric: "Delayed Completions (> Target)", Value: afterTargetList.length },
      { Metric: "Target Crossed Actual Blank", Value: targetCrossedActualBlankList.length },
      { Metric: "Corporate Companies Tracked", Value: companySummaryList.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [36, 48],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 2: Week-Wise Completion Trends
  appendStyledSheet(
    wb,
    "Week-Wise Trends",
    weekBreakdown.map((w) => ({
      "Week Slice": w.weekLabel,
      "Date Range": w.dateRange,
      "Total Tasks": w.totalTasks,
      "Tasks Completed": w.doneCount,
      "Overdue Blank Tasks": w.overdueBlank,
      "Completion Rate": w.completionRate,
    })),
    [26, 26, 16, 18, 22, 18],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 3: Work Done This Month
  appendStyledSheet(
    wb,
    "Work Done This Month",
    workDoneThisMonth.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.company,
      "Department": t.department,
      "Task Description": t.description,
      "Target Date": t.targetDate,
      "Actual Date": t.actualDate,
      "Status": t.status,
      "Doer / Team": t.team || t.doer,
    })),
    [6, 28, 20, 42, 14, 14, 14, 28],
    "059669",
    "1F2937",
    subTitle
  );

  // Tab 4: Completed On Target Date
  appendStyledSheet(
    wb,
    "On Target Date",
    onTargetList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.company,
      "Department": t.department,
      "Task Description": t.description,
      "Target Date": t.targetDate,
      "Actual Date": t.actualDate,
      "Variance": "Exact Match (0 Days)",
      "Doer / Team": t.team || t.doer,
    })),
    [6, 28, 20, 42, 14, 14, 22, 28],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 5: Completed Before Target Date
  appendStyledSheet(
    wb,
    "Before Target Date",
    beforeTargetList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.company,
      "Department": t.department,
      "Task Description": t.description,
      "Target Date": t.targetDate,
      "Actual Date": t.actualDate,
      "Variance": "Completed Early ⚡",
      "Doer / Team": t.team || t.doer,
    })),
    [6, 28, 20, 42, 14, 14, 22, 28],
    "2563EB",
    "1F2937",
    subTitle
  );

  // Tab 6: Completed After Target Date
  appendStyledSheet(
    wb,
    "After Target Date (Delayed)",
    afterTargetList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.company,
      "Department": t.department,
      "Task Description": t.description,
      "Target Date": t.targetDate,
      "Actual Date": t.actualDate,
      "Variance": "Completed Delayed ⚠️",
      "Doer / Team": t.team || t.doer,
    })),
    [6, 28, 20, 42, 14, 14, 22, 28],
    "D97706",
    "1F2937",
    subTitle
  );

  // Tab 7: Target Crossed Actual Blank
  appendStyledSheet(
    wb,
    "Target Crossed Actual Blank",
    targetCrossedActualBlankList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.company,
      "Department": t.department,
      "Task Description": t.description,
      "Target Date": t.targetDate,
      "Actual Date": "BLANK [Not Filled]",
      "Status": "🚨 Target Crossed",
      "Doer / Team": t.team || t.doer,
    })),
    [6, 28, 20, 42, 14, 20, 20, 28],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 8: 16 Companies Breakdown
  appendStyledSheet(
    wb,
    "16 Companies Breakdown",
    companySummaryList.map((c, idx) => ({
      "Sr.": idx + 1,
      "Company Name": c.companyName,
      "Month Tasks": c.totalMonthTasks,
      "Done Tasks": c.doneCount,
      "Overdue Blank Tasks": c.overdueBlankCount,
      "Departments Active": c.departments,
    })),
    [6, 32, 14, 14, 22, 38],
    "0F766E",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Monthly_MIS_PMS_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 4. TASK DELEGATION MONTHLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generateDelegationMonthlyMisData(rawSenior = null, rawJunior = null, monthScope = "") {
  let [senRes, junRes] = [rawSenior, rawJunior];
  if (!senRes || !senRes.tasks) senRes = await fetchSeniorTaskReport();
  if (!junRes || !junRes.tasks) junRes = await fetchJuniorTaskReport();

  const seniorList = (senRes?.tasks || []).map((t) => ({ ...t, _tier: "Senior" }));
  const juniorList = (junRes?.tasks || []).map((t) => ({ ...t, _tier: "Junior" }));
  const allTasks = [...seniorList, ...juniorList];

  const allDates = allTasks
    .map((t) => t.targetDate || t.actualDate || t["Target Date"])
    .filter(Boolean);

  const range = getMonthlyWeekMisRange(monthScope, allDates);

  // Filter tasks within the month
  const monthTasks = allTasks.filter((t) => {
    const tgtKey = parseAnyDateKey(t.targetDate || t["Target Date"]);
    const actKey = parseAnyDateKey(t.actualDate || t["Actual Date"]);
    const inTgt = tgtKey && tgtKey >= range.startKey && tgtKey <= range.endKey;
    const inAct = actKey && actKey >= range.startKey && actKey <= range.endKey;
    return inTgt || inAct;
  });

  // Week-wise delegation breakdown
  const weekBreakdown = range.weeks.map((w) => {
    const wTasks = monthTasks.filter((t) => {
      const k = parseAnyDateKey(t.actualDate || t["Actual Date"] || t.targetDate || t["Target Date"]);
      return k && k >= w.startKey && k <= w.endKey;
    });

    const doneCount = wTasks.filter((t) => (t.status || "").toLowerCase().includes("done")).length;
    const overdueBlank = wTasks.filter((t) => {
      const st = (t.status || "").toLowerCase();
      const act = String(t.actualDate || t["Actual Date"] || "").trim();
      return !st.includes("done") && (!act || act === "-" || act.toLowerCase() === "blank");
    }).length;

    return {
      weekLabel: w.weekLabel,
      weekNo: w.weekNo,
      dateRange: `${w.formattedStart} to ${w.formattedEnd}`,
      totalTasks: wTasks.length,
      doneCount,
      overdueBlank,
      completionRate: `${wTasks.length > 0 ? Math.round((doneCount / wTasks.length) * 100) : 0}%`,
    };
  });

  const doneList = monthTasks.filter((t) => (t.status || "").toLowerCase().includes("done"));
  const cancelledList = monthTasks.filter((t) => (t.status || "").toLowerCase().includes("cancel"));
  const overdueBlankList = monthTasks.filter((t) => {
    const tgtKey = parseAnyDateKey(t.targetDate || t["Target Date"]);
    const act = String(t.actualDate || t["Actual Date"] || "").trim();
    const st = (t.status || "").toLowerCase();
    const isActBlank = !act || act === "-" || act.toLowerCase() === "blank" || act.toLowerCase() === "not filled";
    return tgtKey && tgtKey <= range.endKey && isActBlank && !st.includes("cancel");
  });

  return {
    range,
    totalMonthTasks: monthTasks.length,
    weekBreakdown,
    doneList,
    cancelledList,
    overdueBlankList,
    monthTasks,
  };
}

export async function getDelegationMonthlyMisChatReport(rawSenior = null, rawJunior = null, monthScope = "") {
  const data = await generateDelegationMonthlyMisData(rawSenior, rawJunior, monthScope);
  const { range, totalMonthTasks, weekBreakdown, doneList, cancelledList, overdueBlankList } = data;

  let res = `📑 **Task Delegation: Monthly Week MIS Report (${range.label})**\n`;
  res += `• 📌 **Period Scope**: ${range.dateRangeLabel} (${range.totalDays} calendar days)\n`;
  res += `• 🗂️ **Total Delegated Tasks**: **${totalMonthTasks} tasks** (Senior & Junior)\n`;
  res += `• ✅ **Tasks Done This Month**: **${doneList.length} completed** (${totalMonthTasks > 0 ? Math.round((doneList.length / totalMonthTasks) * 100) : 0}% completion)\n`;
  res += `• 🚨 **Target Crossed Actual Blank**: **${overdueBlankList.length} tasks** pending actual date entry\n`;
  res += `• ❌ **Cancelled Tasks**: **${cancelledList.length} tasks** cancelled in ${range.shortMonth}\n\n`;

  // Week-wise trends
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📊 **1. Week-by-Week Delegation Trends (${range.shortMonth} ${range.year})**:\n`;
  weekBreakdown.forEach((w) => {
    res += `• 🗓️ **${w.weekLabel}**: ✅ ${w.doneCount} Done | 🚨 ${w.overdueBlank} Overdue Blank | Rate: ${w.completionRate}\n`;
  });

  // Sample Overdue Blank
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **2. Overdue Tasks (Actual Date Blank)**:\n`;
  if (overdueBlankList.length === 0) {
    res += `• ✅ Zero overdue tasks with blank actual date in ${range.label}.\n`;
  } else {
    overdueBlankList.slice(0, 5).forEach((t, i) => {
      res += `${i + 1}. 👤 **${t.doer || t.employee || "Doer"}** (By: ${t.assignor || "Assignor"}) — Target: ${t.targetDate || "-"} | *${(t.task || t.description || "Task").slice(0, 36)}...*\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Senior task status|👔 Senior Status;Month-wise overdue tasks report|🚨 Overdue;Target date crossed & actual date blank (Employees/Doers)|🚨 Overdue Blank;Weekly MIS report for Task Delegation|🗂️ Weekly MIS;Download Monthly MIS Report Excel|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_MONTHLY_MIS_EXCEL:delegation:${range.key}]`;

  return res;
}

export async function exportDelegationMonthlyMisExcel(rawSenior = null, rawJunior = null, monthScope = "") {
  const data = await generateDelegationMonthlyMisData(rawSenior, rawJunior, monthScope);
  const { range, totalMonthTasks, weekBreakdown, doneList, cancelledList, overdueBlankList } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Task Delegation (Senior & Junior)" },
      { Metric: "Evaluation Month", Value: range.label },
      { Metric: "Date Scope", Value: range.dateRangeLabel },
      { Metric: "Total Delegated Tasks", Value: totalMonthTasks },
      { Metric: "Tasks Done in Month", Value: doneList.length },
      { Metric: "Target Crossed Actual Blank", Value: overdueBlankList.length },
      { Metric: "Cancelled Tasks", Value: cancelledList.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [36, 48],
    "7C3AED",
    "1F2937",
    subTitle
  );

  // Tab 2: Week-Wise Trends
  appendStyledSheet(
    wb,
    "Week-Wise Trends",
    weekBreakdown.map((w) => ({
      "Week Slice": w.weekLabel,
      "Date Range": w.dateRange,
      "Total Tasks": w.totalTasks,
      "Tasks Done": w.doneCount,
      "Overdue Blank Tasks": w.overdueBlank,
      "Completion Rate": w.completionRate,
    })),
    [26, 26, 16, 16, 22, 18],
    "7C3AED",
    "1F2937",
    subTitle
  );

  // Tab 3: Tasks Done This Month
  appendStyledSheet(
    wb,
    "Tasks Done This Month",
    doneList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Tier": t._tier || "Senior",
      "Doer (Employee)": t.doer || t.employee || "-",
      "Assignor": t.assignor || "-",
      "Client": t.client || t.company || "-",
      "Target Date": t.targetDate || "-",
      "Actual Date": t.actualDate || "-",
      "Status": t.status || "Done",
      "Task Description": t.task || t.description || "-",
    })),
    [6, 12, 24, 24, 24, 14, 14, 12, 45],
    "059669",
    "1F2937",
    subTitle
  );

  // Tab 4: Target Crossed Actual Blank
  appendStyledSheet(
    wb,
    "Target Crossed Actual Blank",
    overdueBlankList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Tier": t._tier || "Senior",
      "Doer (Employee)": t.doer || t.employee || "-",
      "Assignor": t.assignor || "-",
      "Client": t.client || t.company || "-",
      "Target Date": t.targetDate || "-",
      "Actual Date": "NOT FILLED (BLANK)",
      "Status": t.status || "Pending",
      "Task Description": t.task || t.description || "-",
    })),
    [6, 12, 24, 24, 24, 14, 22, 14, 45],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 5: Cancelled Tasks
  appendStyledSheet(
    wb,
    "Cancelled Tasks",
    cancelledList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Tier": t._tier || "Senior",
      "Doer (Employee)": t.doer || t.employee || "-",
      "Assignor": t.assignor || "-",
      "Client": t.client || t.company || "-",
      "Target Date": t.targetDate || "-",
      "Reason / Remark": t.remark || t.reason || "-",
      "Task Description": t.task || t.description || "-",
    })),
    [6, 12, 24, 24, 24, 14, 24, 45],
    "BE123C",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Monthly_MIS_Delegation_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 5. INTERNAL AUDIT FMS MONTHLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generateFmsMonthlyMisData(rawAudits = null, monthScope = "") {
  let audits = rawAudits;
  if (!audits || !audits.length) {
    audits = await fetchUnifiedInternalAuditData();
  }
  const range = getMonthlyWeekMisRange(monthScope);

  const flatSteps = extractFmsFlatSteps(audits);

  const blankActualStatusList = flatSteps.filter((s) => s.isActualBlank && s.isStatusBlank);
  const blankTargetList = flatSteps.filter((s) => s.isTargetBlank);

  const uniqueBlankActualClients = new Set(blankActualStatusList.map((s) => s.client)).size;
  const uniqueBlankTargetClients = new Set(blankTargetList.map((s) => s.client)).size;

  return {
    range,
    totalAudits: (audits || []).length,
    audits: audits || [],
    flatSteps,
    blankActualStatusList,
    blankTargetList,
    uniqueBlankActualClients,
    uniqueBlankTargetClients,
  };
}

export async function getFmsMonthlyMisChatReport(rawAudits = null, monthScope = "") {
  const data = await generateFmsMonthlyMisData(rawAudits, monthScope);
  const {
    range,
    totalAudits,
    flatSteps,
    blankActualStatusList,
    blankTargetList,
    uniqueBlankActualClients,
    uniqueBlankTargetClients,
  } = data;

  let res = `📑 **Internal Audit FMS: Monthly Week MIS Report (${range.label})**\n`;
  res += `• 📌 **Period Scope**: ${range.dateRangeLabel} (${range.totalDays} calendar days)\n`;
  res += `• 📊 **Total Client Engagements**: **${totalAudits} corporate clients** (${flatSteps.length} total 18-step milestones)\n`;
  res += `• 🚨 **Blank Actual & Status**: **${blankActualStatusList.length} steps** across **${uniqueBlankActualClients} clients**\n`;
  res += `• 📅 **Blank Target Date**: **${blankTargetList.length} steps** across **${uniqueBlankTargetClients} clients**\n\n`;

  // Sample blank actual and status
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **1. Sample Steps with Blank Actual and Status**:\n`;
  if (blankActualStatusList.length === 0) {
    res += `• ✅ Zero missed steps in this period.\n`;
  } else {
    blankActualStatusList.slice(0, 6).forEach((a, i) => {
      res += `${i + 1}. 🏢 **${a.client}** — ${a.step}: *${a.stepName}* | Auditor: ${a.auditor}\n`;
    });
    if (blankActualStatusList.length > 6) {
      res += `• *...and ${blankActualStatusList.length - 6} more pending steps (see Excel)*\n`;
    }
  }

  // Sample blank target date
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📅 **2. Sample Steps with Blank Target Date**:\n`;
  if (blankTargetList.length === 0) {
    res += `• ✅ All steps have committed target dates.\n`;
  } else {
    blankTargetList.slice(0, 6).forEach((a, i) => {
      res += `${i + 1}. 🏢 **${a.client}** — ${a.step}: *${a.stepName}* | Auditor: ${a.auditor}\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Internal audit FMS status|📑 IA FMS Status;Which steps are missed in FMS?|🚨 Missed Steps;FMS target date blank|📅 Target Blank;Weekly MIS report for Internal Audit FMS|📑 Weekly MIS;Download Monthly MIS Report Excel|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_MONTHLY_MIS_EXCEL:fms:${range.key}]`;

  return res;
}

export async function exportFmsMonthlyMisExcel(rawAudits = null, monthScope = "") {
  const data = await generateFmsMonthlyMisData(rawAudits, monthScope);
  const {
    range,
    totalAudits,
    blankActualStatusList,
    blankTargetList,
    flatSteps,
    uniqueBlankActualClients,
    uniqueBlankTargetClients,
  } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Internal Audit FMS (18 Steps)" },
      { Metric: "Evaluation Month", Value: range.label },
      { Metric: "Date Scope", Value: range.dateRangeLabel },
      { Metric: "Total Client Engagements", Value: totalAudits },
      { Metric: "Total 18-Step Milestones", Value: flatSteps.length },
      {
        Metric: "Blank Actual & Status Steps",
        Value: `${blankActualStatusList.length} (${uniqueBlankActualClients} clients)`,
      },
      {
        Metric: "Blank Target Date Steps",
        Value: `${blankTargetList.length} (${uniqueBlankTargetClients} clients)`,
      },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [38, 48],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 2: Blank Actual & Status
  appendStyledSheet(
    wb,
    "Blank Actual & Status",
    blankActualStatusList.map((a, idx) => ({
      "Sr.": idx + 1,
      "Client / Unit": a.client || "-",
      "Step S.No": a.step || a.stepLabel || "-",
      "Step Description": a.stepName || "-",
      "Auditor / Incharge": a.auditor || "Unassigned",
      "Target Date": a.target || a.targetDate || "-",
      "Actual Date": "BLANK",
      "Status": "BLANK",
    })),
    [6, 32, 14, 40, 30, 18, 14, 14],
    "B91C1C",
    "1F2937",
    subTitle
  );

  // Tab 3: Target Date Blank
  appendStyledSheet(
    wb,
    "Target Date Blank",
    blankTargetList.map((a, idx) => ({
      "Sr.": idx + 1,
      "Client / Unit": a.client || "-",
      "Step S.No": a.step || a.stepLabel || "-",
      "Step Description": a.stepName || "-",
      "Auditor / Incharge": a.auditor || "Unassigned",
      "Target Date": "NOT SET (BLANK)",
      "Status": a.status || "Pending",
    })),
    [6, 32, 14, 40, 30, 20, 16],
    "C2410C",
    "1F2937",
    subTitle
  );

  // Tab 4: Master Audit Register
  appendStyledSheet(
    wb,
    "Master Audit Register",
    flatSteps.map((a, idx) => ({
      "Sr.": idx + 1,
      "Client / Unit": a.client || "-",
      "Step S.No": a.step || a.stepLabel || "-",
      "Step Description": a.stepName || "-",
      "Auditor": a.auditor || "-",
      "Target Date": a.target || a.targetDate || "-",
      "Actual Date": a.actual || a.actualDate || "-",
      "Status": a.status || "-",
    })),
    [6, 32, 14, 40, 30, 18, 16, 16],
    "B91C1C",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Monthly_MIS_Internal_Audit_FMS_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 6. MASTER ALL-CATEGORIES COMBINED MONTHLY MIS EXCEL EXPORTER
// ===========================================================================

export async function exportAllCategoriesMonthlyMisExcel(context = {}, monthScope = "") {
  const range = getMonthlyWeekMisRange(monthScope);
  const wb = new ExcelJS.Workbook();
  const subTitle = `Master Monthly Week MIS Scope: ${range.label} (${range.dateRangeLabel})`;

  // Tab 1: Master Dashboard
  appendStyledSheet(
    wb,
    "MIS Executive Dashboard",
    [
      { Module: "🏢 Corporate ERP", KPI: "Audit Coverage", Value: "5 Operational Modules" },
      { Module: "📅 Timeline Scope", KPI: "Evaluated Month", Value: range.label },
      { Module: "🗓️ Week-by-Week Slices", KPI: "Calendar Breakdown", Value: `${range.weeks.length} Weeks (W1 to W${range.weeks.length})` },
      { Module: "📋 Daily Working", KPI: "Log Compliance", Value: "Monthly Hours, Defaulters, Duplicacy, AI Usage" },
      { Module: "🗓️ Attendance", KPI: "Staff Presence", Value: "Late Staff, Absenteeism, Category Breakdown" },
      { Module: "🏢 PMS & Work Completion", KPI: "16 Corporate Companies", Value: "On-Target, Early, Delayed, Overdue Blank" },
      { Module: "🗂️ Task Delegation", KPI: "Senior & Junior Pipeline", Value: "Done, Overdue, Cancelled, Blank Actual" },
      { Module: "📑 Internal Audit FMS", KPI: "18-Steps Pipeline", Value: "Missed Steps, Blank Actual & Status, Target Blank" },
      { Module: "👑 Executive Authority", KPI: "Firm", Value: "Agrawal Jain & Co." },
      { Module: "⏰ Generation Timestamp", KPI: "Report Date", Value: new Date().toLocaleString("en-IN") },
    ],
    [26, 26, 48],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 2: Week-by-Week Calendar Breakdown
  appendStyledSheet(
    wb,
    "Month Calendar Breakdown",
    range.weeks.map((w) => ({
      "Week Slice": w.weekLabel,
      "Start Date": w.formattedStart,
      "End Date": w.formattedEnd,
      "Start Key": w.startKey,
      "End Key": w.endKey,
    })),
    [28, 20, 20, 16, 16],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Master_Monthly_MIS_All_Categories_${range.key}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

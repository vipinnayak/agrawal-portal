// src/utils/weeklyMisService.js
/**
 * Agrawal Jain & Co. — Weekly MIS Reporting Service
 * Dedicated service module generating comprehensive Weekly MIS Reports (Mon–Sat)
 * for each individual category:
 *  1. Daily Working (working)
 *  2. Attendance (attendance)
 *  3. PMS & Work Completion (pms)
 *  4. Task Delegation (delegation)
 *  5. Internal Audit FMS (fms)
 *  6. Master All-Category MIS
 */
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import {
  fetchDailyWorkingLogs,
  auditTaskDescriptionDuplicacy,
  auditCrossEmployeeDuplicateTasks,
} from "./dailyWorkingService";
import {
  fetchAllCompanyAuditData,
  formatDisplayDate,
} from "./companyAuditService";
import {
  fetchSeniorTaskReport,
  fetchJuniorTaskReport,
} from "./seniorTaskService";
import { fetchUnifiedInternalAuditData } from "./fmsService";
import { fetchUnifiedPmsData } from "./pmsService";

/**
 * Calculates the exact Monday to Saturday date range for "Last Week" (or relative to refDate).
 * If dataset dates are provided and zero records fall in the strict calendar last week,
 * it intelligently resolves the most recent Mon–Sat week present in the data.
 */
export function getLastWeekMonSatRange(refDate = new Date(), datasetDates = []) {
  const d = new Date(refDate);
  const day = d.getDay(); // 0 is Sun, 1 is Mon, ..., 6 is Sat
  const diffToCurrentMonday = (day === 0 ? -6 : 1) - day;
  const currentMonday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToCurrentMonday);
  currentMonday.setHours(0, 0, 0, 0);

  // Last week's Monday is 7 days before current Monday
  let lastMonday = new Date(currentMonday);
  lastMonday.setDate(currentMonday.getDate() - 7);
  lastMonday.setHours(0, 0, 0, 0);

  let lastSaturday = new Date(lastMonday);
  lastSaturday.setDate(lastMonday.getDate() + 5);
  lastSaturday.setHours(23, 59, 59, 999);

  let startKey = lastMonday.toISOString().slice(0, 10);
  let endKey = lastSaturday.toISOString().slice(0, 10);

  // If dataset dates are provided and none exist in last week, fallback to the latest available week
  if (Array.isArray(datasetDates) && datasetDates.length > 0) {
    const validKeys = datasetDates
      .map((x) => parseAnyDateKey(x))
      .filter((k) => k && /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort();

    const inRange = validKeys.filter((k) => k >= startKey && k <= endKey);
    if (inRange.length === 0 && validKeys.length > 0) {
      const maxKey = validKeys[validKeys.length - 1];
      const maxDate = new Date(`${maxKey}T12:00:00Z`);
      const mDay = maxDate.getDay();
      const mDiff = (mDay === 0 ? -6 : 1) - mDay;
      const mMonday = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate() + mDiff);
      mMonday.setHours(0, 0, 0, 0);
      const mSaturday = new Date(mMonday);
      mSaturday.setDate(mMonday.getDate() + 5);
      mSaturday.setHours(23, 59, 59, 999);

      lastMonday = mMonday;
      lastSaturday = mSaturday;
      startKey = mMonday.toISOString().slice(0, 10);
      endKey = mSaturday.toISOString().slice(0, 10);
    }
  }

  const formatDateDisplay = (dateObj) => {
    return dateObj.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const label = `${formatDateDisplay(lastMonday)} to ${formatDateDisplay(lastSaturday)}`;

  const days = [0, 1, 2, 3, 4, 5].map((offset) => {
    const dayDate = new Date(lastMonday);
    dayDate.setDate(lastMonday.getDate() + offset);
    return {
      key: dayDate.toISOString().slice(0, 10),
      dayName: dayDate.toLocaleDateString("en-US", { weekday: "short" }),
      dateStr: formatDateDisplay(dayDate),
      date: dayDate,
    };
  });

  return {
    start: lastMonday,
    end: lastSaturday,
    startKey,
    endKey,
    label,
    formattedStart: formatDateDisplay(lastMonday),
    formattedEnd: formatDateDisplay(lastSaturday),
    days,
  };
}

/**
 * Universal date parser that converts Excel serial numbers, DD/MM/YYYY, or ISO to "YYYY-MM-DD"
 */
export function parseAnyDateKey(val) {
  if (!val) return null;
  const strVal = String(val).trim();
  if (!strVal || strVal === "-" || strVal.toLowerCase() === "null") return null;

  // Excel serial number
  if (!isNaN(strVal) && Number(strVal) > 20000 && Number(strVal) < 60000) {
    try {
      const jsDate = new Date((Number(strVal) - 25569) * 86400 * 1000);
      return jsDate.toISOString().slice(0, 10);
    } catch {
      return null;
    }
  }

  // YYYY/MM/DD or YYYY-MM-DD (convert without timezone offset shift)
  const yyyymmdd = strVal.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (yyyymmdd) {
    const y = yyyymmdd[1];
    const m = yyyymmdd[2].padStart(2, "0");
    const d = yyyymmdd[3].padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const ddmmyyyy = strVal.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (ddmmyyyy) {
    const d = ddmmyyyy[1].padStart(2, "0");
    const m = ddmmyyyy[2].padStart(2, "0");
    const y = ddmmyyyy[3];
    return `${y}-${m}-${d}`;
  }

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(strVal)) {
    return strVal;
  }

  const parsed = Date.parse(strVal);
  if (!isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return null;
}

/**
 * Helper to append a styled worksheet to an ExcelJS workbook
 */
export function appendStyledSheet(
  wb,
  sheetName,
  rows,
  colWidths = [],
  bannerColor = "1E3A8A",
  headerColor = "1F2937",
  subTitle = "Weekly MIS Report"
) {
  const ws = wb.addWorksheet(sheetName.slice(0, 31), {
    views: [{ state: "frozen", ySplit: 3, showGridLines: true }],
  });

  const safeRows = rows && rows.length > 0 ? rows : [{ Info: "No matching records found for this period" }];
  const keys = Object.keys(safeRows[0]);
  const lastColLetter = String.fromCharCode(64 + Math.min(26, keys.length));

  ws.columns = keys.map((k, idx) => ({
    header: k,
    key: k,
    width: colWidths[idx] || Math.max(14, Math.min(42, k.length + 6)),
  }));

  ws.spliceRows(1, 0, [], []);

  // Top Banner Title
  ws.mergeCells(`A1:${lastColLetter}1`);
  const ban1 = ws.getCell("A1");
  ban1.value = `AGRAWAL JAIN & CO. — ${sheetName.toUpperCase()}`;
  ban1.font = { name: "Segoe UI", size: 13, bold: true, color: { argb: "FFFFFF" } };
  ban1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bannerColor } };
  ban1.alignment = { vertical: "middle", horizontal: "center" };
  ws.getRow(1).height = 28;

  // Subtitle
  ws.mergeCells(`A2:${lastColLetter}2`);
  const ban2 = ws.getCell("A2");
  ban2.value = `${subTitle} | Generated: ${new Date().toLocaleString("en-IN")}`;
  ban2.font = { name: "Segoe UI", size: 9, italic: true, color: { argb: "FFFFFF" } };
  ban2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "374151" } };
  ban2.alignment = { vertical: "middle", horizontal: "center" };
  ws.getRow(2).height = 18;

  // Header Row
  const headerRow = ws.getRow(3);
  headerRow.height = 24;
  headerRow.font = { name: "Segoe UI", size: 10, bold: true, color: { argb: "FFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerColor } };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };

  safeRows.forEach((item, rIdx) => {
    const row = ws.addRow(item);
    row.font = { name: "Segoe UI", size: 10 };
    if (rIdx % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "F8FAFC" } };
    }
  });

  return ws;
}

// ===========================================================================
// 1. DAILY WORKING WEEKLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generateDailyWorkingWeeklyMisData(rawLogs = null) {
  let logs = rawLogs;
  if (!logs || !logs.length) {
    logs = await fetchDailyWorkingLogs();
  }

  const allDates = (logs || []).map((l) => l.Date || l.date).filter(Boolean);
  const range = getLastWeekMonSatRange(new Date(), allDates);

  // Filter logs in Mon–Sat range
  const weekLogs = (logs || []).filter((l) => {
    const k = parseAnyDateKey(l.date || l.Date || l.dateStr);
    return k && k >= range.startKey && k <= range.endKey;
  });

  // Unique employees & hours by day
  const empMap = new Map();
  weekLogs.forEach((l) => {
    const emp = String(l.doerName || l.employeeName || l.employee || l.Employee || "Unassigned").trim();
    if (!empMap.has(emp)) {
      empMap.set(emp, {
        name: emp,
        department: String(l.department || l.Department || "General").trim(),
        totalMinutes: 0,
        dayMinutes: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        taskCount: 0,
        logs: [],
      });
    }
    const eObj = empMap.get(emp);
    eObj.taskCount += 1;
    eObj.logs.push(l);

    const tg = String(l.timeGiven || l["Time Given"] || l.time || "").trim();
    const matchTime = tg.match(/^(\d{1,2}):(\d{2})/);
    let mins = 0;
    if (matchTime) {
      mins = parseInt(matchTime[1], 10) * 60 + parseInt(matchTime[2], 10);
    } else {
      const num = parseFloat(tg);
      if (!isNaN(num) && num > 0 && num < 24) mins = Math.round(num * 60);
    }
    eObj.totalMinutes += mins;

    const logKey = parseAnyDateKey(l.date || l.Date || l.dateStr);
    const dayIdx = range.days.findIndex((d) => d.key === logKey);
    if (dayIdx >= 0) {
      eObj.dayMinutes[dayIdx] += mins;
    }
  });

  // Defaulters (< 9 hours audit)
  const lessThan9List = [];
  empMap.forEach((e) => {
    range.days.forEach((d, dIdx) => {
      const mins = e.dayMinutes[dIdx];
      // Only count if employee was active on that day or logged < 9 hrs
      if (mins > 0 && mins < 540) {
        const hrs = (mins / 60).toFixed(1);
        const shortfall = ((540 - mins) / 60).toFixed(1);
        lessThan9List.push({
          employee: e.name,
          department: e.department,
          date: d.dateStr,
          day: d.dayName,
          hoursWorked: `${hrs} hrs`,
          shortfall: `${shortfall} hrs`,
        });
      }
    });
  });

  // > 2 Days Defaulters (Employees with 0 logs on 2+ work days)
  const defaultersList = [];
  empMap.forEach((e) => {
    let missingDays = 0;
    const missingDates = [];
    range.days.forEach((d, dIdx) => {
      if (e.dayMinutes[dIdx] === 0) {
        missingDays += 1;
        missingDates.push(d.dayName);
      }
    });
    if (missingDays >= 2) {
      defaultersList.push({
        employee: e.name,
        department: e.department,
        missingDaysCount: missingDays,
        missingDays: missingDates.join(", "),
        totalHours: `${(e.totalMinutes / 60).toFixed(1)} hrs`,
      });
    }
  });

  // Task Duplicacy
  const dupeAudit = auditTaskDescriptionDuplicacy(weekLogs);
  const crossAudit = auditCrossEmployeeDuplicateTasks(weekLogs);

  // AI Usage
  const aiKeywords = ["chatgpt", "claude", "ai prompt", "gemini", "gpt", "artificial intelligence"];
  const aiLogs = weekLogs.filter((l) => {
    const desc = String(l["Task Description"] || l.description || "").toLowerCase();
    return aiKeywords.some((k) => desc.includes(k));
  });

  return {
    range,
    totalLogs: weekLogs.length,
    activeEmployees: empMap.size,
    empList: Array.from(empMap.values()),
    lessThan9List,
    defaultersList,
    dupeAudit,
    crossAudit,
    aiLogs,
    weekLogs,
  };
}

export async function getDailyWorkingWeeklyMisChatReport(rawLogs = null) {
  const data = await generateDailyWorkingWeeklyMisData(rawLogs);
  const { range, totalLogs, activeEmployees, empList, lessThan9List, defaultersList, dupeAudit, crossAudit, aiLogs } = data;

  const totalMinutes = empList.reduce((s, e) => s + e.totalMinutes, 0);
  const avgHoursPerEmp = activeEmployees > 0 ? (totalMinutes / 60 / activeEmployees).toFixed(1) : "0";

  let res = `📊 **Daily Working: Weekly MIS Report (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: Complete 6-day working cycle (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• 📝 **Total Tasks Logged**: **${totalLogs.toLocaleString("en-IN")}** | 👥 **Active Staff**: **${activeEmployees} employees**\n`;
  res += `• ⏱️ **Total Work Volume**: **${Math.round(totalMinutes / 60).toLocaleString("en-IN")} hours** (Avg: **${avgHoursPerEmp} hrs/employee**)\n`;
  res += `• 🚨 **> 2 Days Defaulters**: **${defaultersList.length} staff** | ⏱️ **< 9 Hours Defaulters**: **${lessThan9List.length} instances**\n`;
  res += `• 🔍 **Task Duplicacy**: **${dupeAudit.flaggedTasksCount || 0} repetitive tasks** | 🤖 **AI Logs**: **${aiLogs.length} entries**\n\n`;

  // 1. Defaulters Summary
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **1. Staff Defaulters (> 2 Missing Days in Week)**:\n`;
  if (defaultersList.length === 0) {
    res += `• ✅ **No staff missed 2 or more days of log submission during this week.**\n`;
  } else {
    defaultersList.slice(0, 8).forEach((d, i) => {
      res += `${i + 1}. 👤 **${d.employee}** (${d.department}) — **${d.missingDaysCount} missing days** (*${d.missingDays}*) | Total logged: ${d.totalHours}\n`;
    });
    if (defaultersList.length > 8) res += `• *...and ${defaultersList.length - 8} more defaulters (see Excel download below)*\n`;
  }

  // 2. Less Than 9 Hours
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `⏱️ **2. Employees Working Less Than 9 Hours (Daily Audit)**:\n`;
  if (lessThan9List.length === 0) {
    res += `• ✅ **Zero short-working days detected.** All active staff logged ≥ 9 hours daily.\n`;
  } else {
    lessThan9List.slice(0, 6).forEach((s, i) => {
      res += `${i + 1}. 👤 **${s.employee}** on **${s.day} (${s.date})** — Logged **${s.hoursWorked}** (*Shortfall: -${s.shortfall}*)\n`;
    });
    if (lessThan9List.length > 6) res += `• *...and ${lessThan9List.length - 6} more short-hour entries*\n`;
  }

  // 3. Duplicacy Audit
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🔍 **3. Task Duplicacy & Cross-Staff Duplicates**:\n`;
  res += `• 🔁 **Same Staff Duplicate Tasks**: **${dupeAudit.flaggedTasksCount || 0} tasks** flagged across **${dupeAudit.flaggedEmployeesCount || 0} employees**\n`;
  res += `• 👥 **Same Task Different Staff**: **${crossAudit.totalDuplicateGroups || 0} shared task clusters** across staff\n`;

  // 4. AI Usage
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🤖 **4. AI & Tech Usage (ChatGPT / Claude / AI Prompts)**:\n`;
  res += `• 💡 **Total AI-Assisted Tasks**: **${aiLogs.length} logs** recorded during the week\n\n`;

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Show staff > 2 days defaulters|🚨 >2 Days Defaulters;Show employees less than 9 hours|⏱️ <9 Hours;Audit task description duplicacy|🔍 Duplicacy Audit;Download Daily Working Master Excel|📋 Full Master]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:working]`;

  return res;
}

export async function exportDailyWorkingWeeklyMisExcel(rawLogs = null) {
  const data = await generateDailyWorkingWeeklyMisData(rawLogs);
  const { range, totalLogs, activeEmployees, empList, lessThan9List, defaultersList, dupeAudit, crossAudit, aiLogs, weekLogs } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Weekly MIS Scope: ${range.label}`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Daily Working Management" },
      { Metric: "Week Range (Mon–Sat)", Value: range.label },
      { Metric: "Total Task Logs Recorded", Value: totalLogs },
      { Metric: "Active Submitting Staff", Value: activeEmployees },
      { Metric: "Total Hours Logged", Value: `${Math.round(empList.reduce((s, e) => s + e.totalMinutes, 0) / 60)} hrs` },
      { Metric: "> 2 Days Defaulter Staff", Value: defaultersList.length },
      { Metric: "< 9 Hours Log Entries", Value: lessThan9List.length },
      { Metric: "Identical Task Duplications", Value: dupeAudit.flaggedTasksCount || 0 },
      { Metric: "Cross-Staff Shared Tasks", Value: crossAudit.totalDuplicateGroups || 0 },
      { Metric: "AI & Tech Prompt Tasks", Value: aiLogs.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [38, 48],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 2: Weekly Hours Scorecard
  appendStyledSheet(
    wb,
    "Weekly Hours Scorecard",
    empList.map((e, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": e.name,
      "Department": e.department,
      "Mon (hrs)": (e.dayMinutes[0] / 60).toFixed(1),
      "Tue (hrs)": (e.dayMinutes[1] / 60).toFixed(1),
      "Wed (hrs)": (e.dayMinutes[2] / 60).toFixed(1),
      "Thu (hrs)": (e.dayMinutes[3] / 60).toFixed(1),
      "Fri (hrs)": (e.dayMinutes[4] / 60).toFixed(1),
      "Sat (hrs)": (e.dayMinutes[5] / 60).toFixed(1),
      "Total Week Hours": `${(e.totalMinutes / 60).toFixed(1)} hrs`,
      "Avg Daily Hours": `${(e.totalMinutes / 60 / 6).toFixed(1)} hrs`,
      "Total Tasks": e.taskCount,
    })),
    [6, 26, 18, 11, 11, 11, 11, 11, 11, 18, 16, 12],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 3: > 2 Days Defaulters
  appendStyledSheet(
    wb,
    "Staff Defaulters",
    defaultersList.map((d, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": d.employee,
      "Department": d.department,
      "Missing Days Count": d.missingDaysCount,
      "Missing Dates / Days": d.missingDays,
      "Total Logged Hours": d.totalHours,
    })),
    [6, 26, 18, 18, 28, 16],
    "991B1B",
    "1F2937",
    subTitle
  );

  // Tab 4: Less Than 9 Hours
  appendStyledSheet(
    wb,
    "Less Than 9 Hours",
    lessThan9List.map((s, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": s.employee,
      "Department": s.department,
      "Date": s.date,
      "Day": s.day,
      "Hours Worked": s.hoursWorked,
      "Shortfall from 9h": s.shortfall,
    })),
    [6, 26, 18, 14, 10, 14, 16],
    "C2410C",
    "1F2937",
    subTitle
  );

  // Tab 5: Task Duplicacy
  const dupeRows = (dupeAudit.duplicates || []).map((dp, idx) => ({
    "Sr.": idx + 1,
    "Employee Name": dp.employee,
    "Duplicate Task Description": dp.taskDescription,
    "Repetitions": dp.count,
    "Dates Logged": Array.isArray(dp.dates) ? dp.dates.join(", ") : "-",
    "Total Time (hrs)": dp.totalHours || "-",
  }));
  appendStyledSheet(wb, "Task Duplicacy", dupeRows, [6, 24, 45, 12, 28, 16], "B45309", "1F2937", subTitle);

  // Tab 6: Cross-Staff Duplicates
  const crossRows = (crossAudit.groups || []).map((cg, idx) => ({
    "Sr.": idx + 1,
    "Shared Task Description": cg.description,
    "Employees Involved": (cg.employees || []).join(", "),
    "Staff Count": (cg.employees || []).length,
    "Total Instances": cg.totalCount,
  }));
  appendStyledSheet(wb, "Cross-Staff Duplicates", crossRows, [6, 45, 32, 12, 14], "B45309", "1F2937", subTitle);

  // Tab 7: AI Usage
  appendStyledSheet(
    wb,
    "AI & Tech Usage",
    aiLogs.map((l, idx) => ({
      "Sr.": idx + 1,
      "Date": l.date || l.Date || "-",
      "Employee": l.doerName || l.employeeName || l.employee || l.Employee || "-",
      "Department": l.department || l.Department || "-",
      "Task Description": l.taskDescription || l.task || l["Task Description"] || l.description || "-",
      "Time Given": l.timeGiven || l["Time Given"] || l.time || "-",
    })),
    [6, 14, 24, 18, 50, 14],
    "4338CA",
    "1F2937",
    subTitle
  );

  // Tab 8: Full Weekly Register
  appendStyledSheet(
    wb,
    "Weekly Tasks Register",
    weekLogs.map((l, idx) => ({
      "Sr.": idx + 1,
      "Date": l.date || l.Date || "-",
      "Employee": l.doerName || l.employeeName || l.employee || l.Employee || "-",
      "Department": l.department || l.Department || "-",
      "Task Description": l.taskDescription || l.task || l["Task Description"] || l.description || "-",
      "Time Given": l.timeGiven || l["Time Given"] || l.time || "-",
      "Client / Place": l.companyName || l.company || l["Client Place"] || l.clientPlace || "-",
      "Remarks": l.remarks || l.Remarks || "-",
    })),
    [6, 14, 24, 18, 48, 14, 18, 24],
    "0F766E",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Weekly_MIS_Daily_Working_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 2. ATTENDANCE WEEKLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export function generateAttendanceWeeklyMisData(weeklyData = null, rows = null) {
  const list = weeklyData?.list || [];
  const weeklyLogs = weeklyData?.weeklyLogs || [];
  const range = getLastWeekMonSatRange(new Date());

  // Filter logs in Mon–Sat range
  const filteredLogs = weeklyLogs.filter((l) => {
    const k = parseAnyDateKey(l.Date || l.date);
    return k && k >= range.startKey && k <= range.endKey;
  });

  const totalEvaluated = list.length || rows?.length || 0;
  const lateStaff = list.filter((e) => Number(e.LateDays || e.lateDays || 0) > 0);
  const absentStaff = list.filter((e) => Number(e.AbsentDays || e.absentDays || 0) > 0);

  return {
    range,
    totalEvaluated,
    list,
    weeklyLogs: filteredLogs.length ? filteredLogs : weeklyLogs,
    lateStaff,
    absentStaff,
  };
}

export function getAttendanceWeeklyMisChatReport(weeklyData = null, rows = null) {
  const data = generateAttendanceWeeklyMisData(weeklyData, rows);
  const { range, totalEvaluated, lateStaff, absentStaff } = data;

  let res = `🗓️ **Attendance: Weekly MIS Report (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: 6 Working Days (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• 👥 **Total Staff Evaluated**: **${totalEvaluated} employees**\n`;
  res += `• ⏰ **Weekly Late Employees**: **${lateStaff.length} staff** recorded late in-time\n`;
  res += `• ❌ **Weekly Absent Employees**: **${absentStaff.length} staff** had absent days\n\n`;

  // Late Employees
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `⏰ **1. Top Weekly Late Employees**:\n`;
  if (lateStaff.length === 0) {
    res += `• ✅ **Zero late occurrences.** 100% on-time attendance recorded this week.\n`;
  } else {
    lateStaff.slice(0, 8).forEach((e, i) => {
      res += `${i + 1}. 👤 **${e.Employee || e.name}** (${e.Department || e.category || "General"}) — **${e.LateDays || e.lateDays} days late** (*${e.LateDuration || e.lateMinutes || "0 mins"} total late*)\n`;
    });
    if (lateStaff.length > 8) res += `• *...and ${lateStaff.length - 8} more late employees (see Excel)*\n`;
  }

  // Absent Employees
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `❌ **2. Weekly Absent Employees**:\n`;
  if (absentStaff.length === 0) {
    res += `• ✅ **Zero unapproved absenteeism recorded.**\n`;
  } else {
    absentStaff.slice(0, 8).forEach((e, i) => {
      res += `${i + 1}. 👤 **${e.Employee || e.name}** (${e.Department || e.category || "General"}) — **${e.AbsentDays || e.absentDays} absent days**\n`;
    });
    if (absentStaff.length > 8) res += `• *...and ${absentStaff.length - 8} more absent employees*\n`;
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Show weekly late employees with dept breakdown|⏰ Weekly Late;Show weekly absent employees with dept breakdown|❌ Weekly Absent;Show weekly attendance report|🗓️ Weekly Sheet;📥 Download Weekly Attendance Excel|📊 Download Excel]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:attendance]`;

  return res;
}

export async function exportAttendanceWeeklyMisExcel(weeklyData = null, rows = null) {
  const data = generateAttendanceWeeklyMisData(weeklyData, rows);
  const { range, totalEvaluated, list, lateStaff, absentStaff, weeklyLogs } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Weekly MIS Scope: ${range.label}`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Attendance Management" },
      { Metric: "Week Scope (Mon–Sat)", Value: range.label },
      { Metric: "Total Headcount Evaluated", Value: totalEvaluated },
      { Metric: "Staff with Late In-Times", Value: lateStaff.length },
      { Metric: "Staff with Absent Days", Value: absentStaff.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [36, 48],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 2: Master Weekly Attendance
  appendStyledSheet(
    wb,
    "Weekly Attendance Master",
    list.map((e, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": e.Employee || e.name,
      "Department": e.Department || e.department || "-",
      "Category": e.Category || e.category || "-",
      "Total Present Days": e.PresentDays || e.presentDays || 0,
      "Total Absent Days": e.AbsentDays || e.absentDays || 0,
      "Total Late Days": e.LateDays || e.lateDays || 0,
      "Total Weekly Hours": e.TotalHours || e.totalHours || "-",
    })),
    [6, 26, 18, 16, 18, 18, 16, 18],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  // Tab 3: Late Employees
  appendStyledSheet(
    wb,
    "Weekly Late Staff",
    lateStaff.map((e, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": e.Employee || e.name,
      "Department": e.Department || e.department || "-",
      "Category": e.Category || e.category || "-",
      "Late Days": e.LateDays || e.lateDays || 0,
      "Total Late Duration": e.LateDuration || e.lateMinutes || "-",
    })),
    [6, 26, 18, 16, 14, 20],
    "C2410C",
    "1F2937",
    subTitle
  );

  // Tab 4: Absent Staff
  appendStyledSheet(
    wb,
    "Weekly Absent Staff",
    absentStaff.map((e, idx) => ({
      "Sr.": idx + 1,
      "Employee Name": e.Employee || e.name,
      "Department": e.Department || e.department || "-",
      "Category": e.Category || e.category || "-",
      "Absent Days": e.AbsentDays || e.absentDays || 0,
    })),
    [6, 26, 18, 16, 14],
    "991B1B",
    "1F2937",
    subTitle
  );

  // Tab 5: Raw Daily Logs
  appendStyledSheet(
    wb,
    "Daily Punches Register",
    weeklyLogs.map((l, idx) => ({
      "Sr.": idx + 1,
      "Date": l.Date || l.date || "-",
      "Employee": l.Employee || l.name || "-",
      "Department": l.Department || l.department || "-",
      "In Time": l.In || l.inTime || "-",
      "Out Time": l.Out || l.outTime || "-",
      "Worked Hours": l.Hours || l.workedHours || "-",
      "Location": l.Location || l.clientPlace || "-",
    })),
    [6, 14, 24, 18, 12, 12, 14, 20],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Weekly_MIS_Attendance_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 3. PMS & MULTI-COMPANY WORK COMPLETION WEEKLY MIS REPORT
// ===========================================================================

export async function generatePmsWeeklyMisData(rawAuditData = null, rawPms = null) {
  let auditData = rawAuditData;
  if (!auditData || !auditData.allTasks) {
    auditData = await fetchAllCompanyAuditData();
  }
  let pms = rawPms;
  if (!pms || !pms.length) {
    pms = await fetchUnifiedPmsData();
  }

  const allTasks = auditData?.allTasks || [];
  const allDates = allTasks.map((t) => t.actualDate || t.targetDate).filter(Boolean);
  const range = getLastWeekMonSatRange(new Date(), allDates);

  // Tasks touched in Mon–Sat: targetDate in week, actualDate in week, or overdue blank
  const onTargetList = [];
  const earlyList = [];
  const delayedList = [];
  const overdueBlankList = [];
  const workDoneList = [];

  allTasks.forEach((t) => {
    const tKey = t.targetDateKey || parseAnyDateKey(t.targetDate);
    const aKey = t.actualDateKey || parseAnyDateKey(t.actualDate);

    const isTargetInWeek = Boolean(tKey && tKey >= range.startKey && tKey <= range.endKey);
    const isActualInWeek = Boolean(aKey && aKey >= range.startKey && aKey <= range.endKey);
    const isActualBlank =
      !aKey ||
      !t.actualDate ||
      String(t.actualDate).trim() === "" ||
      String(t.actualDate).trim() === "-" ||
      String(t.actualDate).trim().toUpperCase() === "NOT FILLED (BLANK)" ||
      String(t.actualDate).trim().toUpperCase() === "BLANK";

    if (t.completionType === "ON_DATE" && (isActualInWeek || isTargetInWeek)) {
      onTargetList.push(t);
      workDoneList.push(t);
    } else if (t.completionType === "BEFORE_TARGET" && (isActualInWeek || isTargetInWeek)) {
      earlyList.push(t);
      workDoneList.push(t);
    } else if (t.completionType === "AFTER_TARGET" && (isActualInWeek || isTargetInWeek)) {
      delayedList.push(t);
      workDoneList.push(t);
    } else if (t.completionType === "DONE_NO_TARGET" && isActualInWeek) {
      workDoneList.push(t);
    } else if (isTargetInWeek && isActualBlank && (t.completionType === "PENDING_OVERDUE" || !aKey)) {
      overdueBlankList.push(t);
    }
  });

  return {
    range,
    totalTasks: workDoneList.length + overdueBlankList.length,
    workDoneList,
    onTargetList,
    earlyList,
    delayedList,
    overdueBlankList,
    companySummaries: auditData?.companySummaries || [],
    pmsRecords: pms || [],
  };
}

export async function getPmsWeeklyMisChatReport(rawAuditData = null, rawPms = null) {
  const data = await generatePmsWeeklyMisData(rawAuditData, rawPms);
  const { range, workDoneList, onTargetList, earlyList, delayedList, overdueBlankList, companySummaries } = data;

  let res = `🏢 **PMS: Weekly MIS Report (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: 16 Corporate Client Groups (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• ✅ **Work Done This Week**: **${workDoneList.length} tasks** finished (*${onTargetList.length} on-time, ${earlyList.length} ahead of target, ${delayedList.length} delayed*)\n`;
  res += `• 🚨 **Overdue Blank Tasks**: **${overdueBlankList.length} tasks** (Target date crossed & actual date blank)\n\n`;

  // 1. Work Done This Week
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `✅ **1. Work Done This Week (Completions Breakdown)**:\n`;
  res += `• 🎯 **Completed On Target Date (0 Delay)**: **${onTargetList.length} tasks**\n`;
  res += `• ⚡ **Completed Ahead of Schedule (Early)**: **${earlyList.length} tasks**\n`;
  res += `• ⚠️ **Completed After Deadline (Delayed)**: **${delayedList.length} tasks**\n`;
  if (workDoneList.length > 0) {
    res += `• 📁 _Full itemized list of all ${workDoneList.length} completed tasks is available in the Excel Tab: **"Work Done This Week"**._\n`;
  }

  // 2. Overdue Blank
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **2. Target Date Crossed & Actual Date Blank**:\n`;
  if (overdueBlankList.length === 0) {
    res += `• ✅ **Zero pending overdue tasks.** All past tasks have actual completion dates filled.\n`;
  } else {
    res += `• ⚠️ **${overdueBlankList.length} tasks** have passed deadlines without completion entries.\n`;
    overdueBlankList.slice(0, 5).forEach((t, i) => {
      res += `${i + 1}. 🏢 **${t.shortName}** (${t.department || "General"}) — **${t.particulars.slice(0, 50)}** | Incharge: ${t.personIncharge || "Unassigned"}\n`;
    });
    if (overdueBlankList.length > 5) res += `• *...and ${overdueBlankList.length - 5} more overdue tasks (see Excel)*\n`;
  }

  // 3. Company Overview
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏢 **3. Top Companies by Activity**:\n`;
  companySummaries.slice(0, 6).forEach((c) => {
    res += `• 🏢 **${c.shortName}**: Total ${c.total} tasks (*${c.onDateCount} on-time, ${c.pendingOverdueCount} overdue*)\n`;
  });

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Work done this week in PMS|✅ Work Done This Week;Overall work completion analysis|🏢 All 16 Companies;Target date crossed & actual date not filled (Companies & Depts)|🚨 Overdue Blank;Work completion on date report|🎯 On Date;Work completion after target date report|⚠️ Delayed]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:pms]`;

  return res;
}

export async function getPmsWorkDoneThisWeekChatReport(rawAuditData = null, rawPms = null) {
  const data = await generatePmsWeeklyMisData(rawAuditData, rawPms);
  const { range, workDoneList, onTargetList, earlyList, delayedList } = data;

  let res = `✅ **PMS: Work Done This Week (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: 16 Corporate Client Groups (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• 🏆 **Total Tasks Completed This Week**: **${workDoneList.length} tasks** successfully finished!\n`;
  res += `• 🎯 **Completed On Target Date (0 Delay)**: **${onTargetList.length} tasks**\n`;
  res += `• ⚡ **Completed Ahead of Schedule (Early)**: **${earlyList.length} tasks**\n`;
  res += `• ⚠️ **Completed After Deadline (Delayed)**: **${delayedList.length} tasks**\n\n`;

  // 1. Company Breakdown of Completed Work
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏢 **1. Company Breakdown of Work Done**:\n`;
  const compMap = new Map();
  workDoneList.forEach((t) => {
    const comp = t.shortName || "General";
    compMap.set(comp, (compMap.get(comp) || 0) + 1);
  });
  if (compMap.size === 0) {
    res += `• ℹ️ *No completed task entries recorded in this week's active date range.*\n`;
  } else {
    Array.from(compMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .forEach(([comp, count], i) => {
        res += `${i + 1}. 🏢 **${comp}**: **${count} tasks completed**\n`;
      });
  }

  // 2. Highlights of Completed Tasks
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📋 **2. Highlights of Work Finished This Week**:\n`;
  if (workDoneList.length === 0) {
    res += `• ℹ️ *No completed tasks found in Mon–Sat window.*\n`;
  } else {
    workDoneList.slice(0, 8).forEach((t, i) => {
      const icon = t.completionType === "ON_DATE" ? "🎯" : t.completionType === "BEFORE_TARGET" ? "⚡" : "⚠️";
      const statusText =
        t.completionType === "ON_DATE"
          ? "On-Time (0 Delay)"
          : t.completionType === "BEFORE_TARGET"
          ? `${Math.abs(t.diffDays || 0)}d early`
          : `+${t.diffDays || 0}d delay`;
      res += `${i + 1}. ${icon} 🏢 **${t.shortName}** (${t.department}) — **${(t.particulars || "").slice(0, 48)}** | Incharge: ${t.personIncharge || "Unassigned"} | *${statusText}*\n`;
    });
    if (workDoneList.length > 8) {
      res += `• *...and ${workDoneList.length - 8} more completed tasks (exported in Excel tab "Work Done This Week")*\n`;
    }
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `💡 _Download the complete PMS Weekly MIS Excel report below containing the dedicated **"Work Done This Week"** tab with full audit fields and variance tracking:_\n\n`;
  res += `[ACTION_CHIPS:Weekly MIS report for PMS|🏢 Full PMS MIS;Work completion on date report|🎯 On Date;Work completion before target date report|⚡ Early;Work completion after target date report|⚠️ Delayed]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:pms]`;

  return res;
}

export async function exportPmsWeeklyMisExcel(rawAuditData = null, rawPms = null) {
  const data = await generatePmsWeeklyMisData(rawAuditData, rawPms);
  const { range, workDoneList, onTargetList, earlyList, delayedList, overdueBlankList, companySummaries, pmsRecords } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Weekly MIS Scope: ${range.label}`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "PMS & Multi-Company Work Completion" },
      { Metric: "Week Scope (Mon–Sat)", Value: range.label },
      { Metric: "Total Work Done This Week", Value: workDoneList.length },
      { Metric: "Tasks Completed On-Target (0 Delay)", Value: onTargetList.length },
      { Metric: "Tasks Completed Ahead (Early)", Value: earlyList.length },
      { Metric: "Tasks Completed Delayed (Late)", Value: delayedList.length },
      { Metric: "Target Crossed & Actual Date Blank", Value: overdueBlankList.length },
      { Metric: "16 Corporate Companies Monitored", Value: companySummaries.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [38, 48],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 2: Work Done This Week
  appendStyledSheet(
    wb,
    "Work Done This Week",
    workDoneList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.shortName || t.companyName || "-",
      "Department": t.department || "General",
      "Particulars / Task": t.particulars || "-",
      "Incharge Person": t.personIncharge || "Unassigned",
      "Team / Doer": t.toBeDoneBy || "-",
      "Target Date": formatDisplayDate(t.targetDate),
      "Actual Date": formatDisplayDate(t.actualDate),
      "Completion Type":
        t.completionType === "ON_DATE"
          ? "🎯 On Target Date"
          : t.completionType === "BEFORE_TARGET"
          ? "⚡ Before Target (Early)"
          : t.completionType === "AFTER_TARGET"
          ? "⚠️ After Target (Delayed)"
          : "✅ Completed",
      "Variance / Delay":
        t.diffDays === 0 || t.diffDays == null
          ? "0 days (On-Time)"
          : t.diffDays > 0
          ? `+${t.diffDays} days late`
          : `${Math.abs(t.diffDays)} days early`,
    })),
    [6, 22, 18, 42, 22, 20, 14, 14, 24, 20],
    "059669",
    "1F2937",
    subTitle
  );

  // Tab 3: Completed On Target Date
  appendStyledSheet(
    wb,
    "Completed On Target",
    onTargetList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.shortName,
      "Department": t.department,
      "Particulars": t.particulars,
      "Incharge Person": t.personIncharge,
      "Team / Doer": t.toBeDoneBy,
      "Target Date": formatDisplayDate(t.targetDate),
      "Actual Date": formatDisplayDate(t.actualDate),
      "Variance": "0 days (Exact On-Time)",
    })),
    [6, 22, 18, 40, 22, 20, 14, 14, 22],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 4: Completed Ahead of Target (Early)
  appendStyledSheet(
    wb,
    "Completed Early",
    earlyList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.shortName,
      "Department": t.department,
      "Particulars": t.particulars,
      "Incharge Person": t.personIncharge,
      "Team / Doer": t.toBeDoneBy,
      "Target Date": formatDisplayDate(t.targetDate),
      "Actual Date": formatDisplayDate(t.actualDate),
      "Variance": `${Math.abs(t.diffDays || 0)} days early`,
    })),
    [6, 22, 18, 40, 22, 20, 14, 14, 20],
    "047857",
    "1F2937",
    subTitle
  );

  // Tab 5: Delayed Completions
  appendStyledSheet(
    wb,
    "Completed Late (Delayed)",
    delayedList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.shortName,
      "Department": t.department,
      "Particulars": t.particulars,
      "Incharge Person": t.personIncharge,
      "Team / Doer": t.toBeDoneBy,
      "Target Date": formatDisplayDate(t.targetDate),
      "Actual Date": formatDisplayDate(t.actualDate),
      "Delay Days": `+${t.diffDays || 0} days late`,
    })),
    [6, 22, 18, 40, 22, 20, 14, 14, 20],
    "C2410C",
    "1F2937",
    subTitle
  );

  // Tab 6: Target Crossed & Actual Blank
  appendStyledSheet(
    wb,
    "Target Crossed Actual Blank",
    overdueBlankList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Company": t.shortName,
      "Department": t.department,
      "Particulars": t.particulars,
      "Incharge Person": t.personIncharge,
      "Team / Doer": t.toBeDoneBy,
      "Target Date": formatDisplayDate(t.targetDate),
      "Actual Date": "NOT FILLED (BLANK)",
      "Days Overdue": t.diffDays ? `+${t.diffDays} days` : "Overdue",
    })),
    [6, 22, 18, 40, 22, 20, 14, 20, 18],
    "991B1B",
    "1F2937",
    subTitle
  );

  // Tab 7: Company & Dept Breakdown
  appendStyledSheet(
    wb,
    "16 Companies Scorecard",
    companySummaries.map((c, idx) => ({
      "Sr.": idx + 1,
      "Company Name": c.shortName,
      "Status": c.status,
      "Total Tasks": c.total,
      "On Date (Exact)": c.onDateCount,
      "Before Target (Early)": c.beforeTargetCount,
      "After Target (Delayed)": c.afterTargetCount,
      "Pending Overdue": c.pendingOverdueCount,
    })),
    [6, 28, 14, 14, 16, 20, 20, 18],
    "0F766E",
    "1F2937",
    subTitle
  );

  // Tab 8: 17 Steps PMS Register
  appendStyledSheet(
    wb,
    "17 Steps PMS Register",
    (pmsRecords || []).slice(0, 100).map((r, idx) => ({
      "Sr.": idx + 1,
      "Client / Unit": r.clientUnit || r.client || "-",
      "Step S.No": r.stepNumber || "-",
      "Step Name / Description": r.stepName || r.stepDescription || "-",
      "Assignee": r.assignee || r.doer || "-",
      "Target Date": r.targetDate || "-",
      "Actual Date": r.actualDate || "-",
      "Status": r.status || "-",
    })),
    [6, 24, 12, 35, 22, 14, 14, 16],
    "0F766E",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Weekly_MIS_PMS_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 4. TASK DELEGATION WEEKLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

export async function generateDelegationWeeklyMisData(rawSenior = null, rawJunior = null) {
  let senior = rawSenior;
  if (!senior || !senior.length) {
    const sRes = await fetchSeniorTaskReport();
    senior = sRes.tasks || [];
  }
  let junior = rawJunior;
  if (!junior || !junior.length) {
    const jRes = await fetchJuniorTaskReport();
    junior = jRes.tasks || [];
  }

  const taggedSenior = senior.map((t) => ({ ...t, _tier: "Senior" }));
  const taggedJunior = junior.map((t) => ({ ...t, _tier: "Junior" }));
  const allTasks = [...taggedSenior, ...taggedJunior];
  const allDates = allTasks.map((t) => t.actualDateKey || t.targetDateKey || t.createdDateKey).filter(Boolean);
  const range = getLastWeekMonSatRange(new Date(), allDates);

  const doneList = [];
  const overdueList = [];
  const cancelledList = [];
  const overdueBlankList = [];

  allTasks.forEach((t) => {
    const aKey = t.actualDateKey || parseAnyDateKey(t.actualDate);
    const tKey =
      parseAnyDateKey(t.revision2) ||
      parseAnyDateKey(t.revision1) ||
      t.targetDateKey ||
      parseAnyDateKey(t.targetDate);

    const isActualInWeek = Boolean(aKey && aKey >= range.startKey && aKey <= range.endKey);
    const isTargetInWeek = Boolean(tKey && tKey >= range.startKey && tKey <= range.endKey);

    const isActualBlank =
      !aKey ||
      !t.actualDate ||
      String(t.actualDate).trim() === "" ||
      String(t.actualDate).trim() === "-" ||
      String(t.actualDate).trim().toUpperCase() === "NOT FILLED (BLANK)" ||
      String(t.actualDate).trim().toUpperCase() === "BLANK";

    // 1. Done this week (completed with actual completion date in Mon-Sat week)
    if (t.isDone && isActualInWeek) {
      doneList.push(t);
    }
    // 2. Cancelled this week (target date within week)
    else if (t.isCancelled && isTargetInWeek) {
      cancelledList.push(t);
    }
    // 3. Overdue this week (target deadline was in week, but task is still open and overdue)
    else if (t.isOverdue && isTargetInWeek) {
      overdueList.push(t);
    }

    // 4. Target Crossed & Actual Date Blank (Week-Wise):
    // Target completion date was due strictly in THIS WEEK (range.startKey <= tKey <= range.endKey),
    // and actual date was not filled / blank, and task is not cancelled!
    if (isTargetInWeek && isActualBlank && t.normStatus !== "CANCELLED") {
      overdueBlankList.push(t);
    }
  });

  return {
    range,
    senior,
    junior,
    doneList,
    overdueList,
    cancelledList,
    overdueBlankList,
  };
}

export async function getDelegationWeeklyMisChatReport(rawSenior = null, rawJunior = null) {
  const data = await generateDelegationWeeklyMisData(rawSenior, rawJunior);
  const { range, doneList, overdueList, cancelledList, overdueBlankList } = data;

  let res = `🗂️ **Task Delegation: Weekly MIS Report (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: Senior & Junior Delegations (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• ✅ **Done (Completed) This Week**: **${doneList.length} tasks**\n`;
  res += `• 🚨 **Open Overdue Tasks**: **${overdueList.length} tasks** | ❌ **Cancelled**: **${cancelledList.length} tasks**\n`;
  res += `• ⚠️ **Target Crossed & Actual Date Blank (Due in Mon–Sat)**: **${overdueBlankList.length} tasks**\n\n`;

  // Done breakdown
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `✅ **1. Completed Tasks (On-Time vs Late)**:\n`;
  const onTimeDone = doneList.filter((t) => t.completedOnTime).length;
  const lateDone = doneList.filter((t) => t.completedLate).length;
  res += `• 🎯 **Completed On / Before Target**: **${onTimeDone} tasks**\n`;
  res += `• ⚠️ **Completed After Deadline (Late)**: **${lateDone} tasks**\n`;

  // Overdue Blank
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **2. Target Date Crossed & Actual Date Blank (Due in Mon–Sat: ${range.label})**:\n`;
  if (overdueBlankList.length === 0) {
    res += `• ✅ **Zero tasks found.** All tasks scheduled for completion this week have their actual dates filled or were closed.\n`;
  } else {
    res += `• ⚠️ **${overdueBlankList.length} tasks** scheduled for this week passed deadlines without actual date entries.\n`;
    overdueBlankList.slice(0, 5).forEach((t, i) => {
      res += `${i + 1}. 👤 **${t.doer}** [${t._tier}] (${t.clientName}) — Target: ${t.targetDateDisplay} | *${t.description.slice(0, 50)}*\n`;
    });
    if (overdueBlankList.length > 5) res += `• *...and ${overdueBlankList.length - 5} more overdue blank tasks (see Excel tab "Target Crossed Actual Blank")*\n`;
  }

  // Cancelled
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `❌ **3. Cancelled Tasks Summary**:\n`;
  res += `• **${cancelledList.length} tasks** cancelled during this period.\n`;

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Senior task status|👔 Senior Status;Junior task status|🧑‍💻 Junior Status;Month-wise overdue tasks report|🚨 Overdue;Target date crossed & actual date blank (Employees/Doers)|🚨 Overdue Blank]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:delegation]`;

  return res;
}

export async function exportDelegationWeeklyMisExcel(rawSenior = null, rawJunior = null) {
  const data = await generateDelegationWeeklyMisData(rawSenior, rawJunior);
  const { range, doneList, overdueList, cancelledList, overdueBlankList } = data;

  const wb = new ExcelJS.Workbook();
  const subTitle = `Weekly MIS Scope: ${range.label}`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Task Delegation (Senior & Junior)" },
      { Metric: "Week Scope (Mon–Sat)", Value: range.label },
      { Metric: "Tasks Done (Completed)", Value: doneList.length },
      { Metric: "Tasks Done On-Time", Value: doneList.filter((t) => t.completedOnTime).length },
      { Metric: "Tasks Done Late", Value: doneList.filter((t) => t.completedLate).length },
      { Metric: "Open Overdue Tasks", Value: overdueList.length },
      { Metric: "Target Crossed & Actual Date Blank", Value: overdueBlankList.length },
      { Metric: "Cancelled Tasks", Value: cancelledList.length },
      { Metric: "Generated Timestamp", Value: new Date().toLocaleString("en-IN") },
    ],
    [38, 48],
    "7C3AED",
    "1F2937",
    subTitle
  );

  // Tab 2: Done Tasks
  appendStyledSheet(
    wb,
    "Tasks Done Mon-Sat",
    doneList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Unique ID": t.uniqueId,
      "Tier": t._tier,
      "Employee (Doer)": t.doer,
      "Assignor": t.assignor,
      "Client": t.clientName,
      "Target Date": t.targetDateDisplay,
      "Actual Date": t.actualDateDisplay,
      "Timeliness": t.completedOnTime ? "On Time" : `Delayed (+${t.delayDays}d)`,
      "Description": t.description,
    })),
    [6, 14, 10, 24, 24, 22, 14, 14, 16, 45],
    "15803D",
    "1F2937",
    subTitle
  );

  // Tab 3: Overdue Blank Tasks
  appendStyledSheet(
    wb,
    "Target Crossed Actual Blank",
    overdueBlankList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Unique ID": t.uniqueId,
      "Tier": t._tier,
      "Employee (Doer)": t.doer,
      "Assignor": t.assignor,
      "Client": t.clientName,
      "Target Date": t.targetDateDisplay,
      "Actual Date": "NOT FILLED (BLANK)",
      "Status": t.rawStatus,
      "Description": t.description,
    })),
    [6, 14, 10, 24, 24, 22, 14, 20, 14, 45],
    "991B1B",
    "1F2937",
    subTitle
  );

  // Tab 4: Cancelled Tasks
  appendStyledSheet(
    wb,
    "Cancelled Tasks",
    cancelledList.map((t, idx) => ({
      "Sr.": idx + 1,
      "Unique ID": t.uniqueId,
      "Tier": t._tier,
      "Employee (Doer)": t.doer,
      "Assignor": t.assignor,
      "Client": t.clientName,
      "Target Date": t.targetDateDisplay,
      "Reason / Remark": t.remark || "-",
      "Description": t.description,
    })),
    [6, 14, 10, 24, 24, 22, 14, 24, 45],
    "BE123C",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Weekly_MIS_Delegation_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 5. INTERNAL AUDIT FMS WEEKLY MIS REPORT & EXCEL EXPORTER
// ===========================================================================

/**
 * Normalizes unified FMS engagement objects into individual step records.
 * Supports:
 * - Unified engagement records with `.steps` array (from fetchUnifiedInternalAuditData / live FMS)
 * - Already flattened step objects
 */
export function extractFmsFlatSteps(audits = []) {
  const flatSteps = [];

  (audits || []).forEach((item, itemIdx) => {
    if (!item) return;

    if (Array.isArray(item.steps) && item.steps.length > 0) {
      const clientName =
        item.companyName ||
        item.company ||
        item.client ||
        item.groupName ||
        `Engagement #${itemIdx + 1}`;
      const groupName = item.groupName || "";
      const period = item.iaPeriod || item.period || "";
      const senior = item.senior && item.senior !== "Unassigned" ? item.senior : "";
      const partner = item.partner && item.partner !== "Unassigned" ? item.partner : "";
      const incharge =
        [senior, partner].filter(Boolean).join(" / ") ||
        item.auditor ||
        item.incharge ||
        "Unassigned";
      const engTarget = String(item.targetDate || item.target || item["Target Date"] || "").trim();
      const engStart = String(item.startDate || item.start || "").trim();

      item.steps.forEach((s, sIdx) => {
        const stepNum = s.stepNo || s.step || sIdx + 1;
        const rawTitle = s.title || s.stepName || s.name || s.description || `Step ${stepNum}`;
        const cleanTitle = String(rawTitle).replace(/^STEP[-\s]*\d+:\s*/i, "").trim();
        const stepAuditor =
          incharge !== "Unassigned"
            ? incharge
            : s.owner && s.owner !== "Unassigned"
            ? s.owner
            : "Unassigned";

        const plannedDate = String(s.planned || s.target || engTarget || "").trim();
        const actualDate = String(s.rawActual || s.actual || "").trim();
        const statusVal = String(s.rawStatus || s.status || "").trim();

        const isActualBlank =
          !actualDate || actualDate === "-" || actualDate.toLowerCase() === "blank";
        const isStatusBlank =
          !statusVal ||
          statusVal === "-" ||
          statusVal.toLowerCase() === "blank" ||
          statusVal.toLowerCase() === "pending";
        const isTargetBlank =
          !plannedDate || plannedDate === "-" || plannedDate.toLowerCase() === "blank";

        flatSteps.push({
          engagementId: item.id || `IA-${itemIdx + 1}`,
          client: clientName,
          groupName,
          period,
          stepNo: stepNum,
          step: `Step ${stepNum}`,
          stepLabel: `Step ${stepNum}`,
          stepName: cleanTitle || `Step ${stepNum}`,
          auditor: stepAuditor,
          senior,
          partner,
          target: plannedDate || (engStart ? `Start: ${engStart}` : "-"),
          targetDate: plannedDate || (engStart ? `Start: ${engStart}` : "-"),
          actual: actualDate || "BLANK",
          actualDate: actualDate || "BLANK",
          status: statusVal || "BLANK",
          rawActual: actualDate,
          rawStatus: statusVal,
          rawTarget: plannedDate,
          isActualBlank,
          isStatusBlank,
          isTargetBlank,
        });
      });
    } else {
      // Item is already a flat step object or record without steps array
      const clientName =
        item.client ||
        item.company ||
        item.companyName ||
        item.groupName ||
        item["Client / Unit"] ||
        `Item #${itemIdx + 1}`;
      const stepNum =
        item.step || item.stepNo || item.stepNumber || item["Step S.No"] || itemIdx + 1;
      const stepName =
        item.stepName ||
        item.title ||
        item.particulars ||
        item.description ||
        item["Step Description"] ||
        `Step ${stepNum}`;
      const cleanTitle = String(stepName).replace(/^STEP[-\s]*\d+:\s*/i, "").trim();
      const senior = item.senior && item.senior !== "Unassigned" ? item.senior : "";
      const partner = item.partner && item.partner !== "Unassigned" ? item.partner : "";
      const auditor =
        [senior, partner].filter(Boolean).join(" / ") ||
        item.auditor ||
        item.incharge ||
        item["Auditor / Incharge"] ||
        "Unassigned";

      const targetDate = String(item.target || item.targetDate || item["Target Date"] || "").trim();
      const actualDate = String(item.actual || item.rawActual || item["Actual Date"] || "").trim();
      const statusVal = String(item.status || item.rawStatus || item["Status"] || "").trim();

      const isActualBlank =
        !actualDate || actualDate === "-" || actualDate.toLowerCase() === "blank";
      const isStatusBlank =
        !statusVal ||
        statusVal === "-" ||
        statusVal.toLowerCase() === "blank" ||
        statusVal.toLowerCase() === "pending";
      const isTargetBlank =
        !targetDate || targetDate === "-" || targetDate.toLowerCase() === "blank";

      flatSteps.push({
        engagementId: item.id || `IA-${itemIdx + 1}`,
        client: clientName,
        groupName: item.groupName || "",
        period: item.iaPeriod || item.period || "",
        stepNo: stepNum,
        step: String(stepNum).toLowerCase().startsWith("step") ? String(stepNum) : `Step ${stepNum}`,
        stepLabel: String(stepNum).toLowerCase().startsWith("step") ? String(stepNum) : `Step ${stepNum}`,
        stepName: cleanTitle,
        auditor,
        senior,
        partner,
        target: targetDate || "-",
        targetDate: targetDate || "-",
        actual: actualDate || "BLANK",
        actualDate: actualDate || "BLANK",
        status: statusVal || "BLANK",
        rawActual: actualDate,
        rawStatus: statusVal,
        rawTarget: targetDate,
        isActualBlank,
        isStatusBlank,
        isTargetBlank,
      });
    }
  });

  return flatSteps;
}

export async function generateFmsWeeklyMisData(rawAudits = null) {
  let audits = rawAudits;
  if (!audits || !audits.length) {
    audits = await fetchUnifiedInternalAuditData();
  }
  const range = getLastWeekMonSatRange(new Date());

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

export async function getFmsWeeklyMisChatReport(rawAudits = null) {
  const data = await generateFmsWeeklyMisData(rawAudits);
  const {
    range,
    totalAudits,
    flatSteps,
    blankActualStatusList,
    blankTargetList,
    uniqueBlankActualClients,
    uniqueBlankTargetClients,
  } = data;

  let res = `📑 **Internal Audit FMS: Weekly MIS Report (Mon–Sat: ${range.label})**\n`;
  res += `• 📌 **Audit Scope**: Internal Audit 18-Steps Pipeline (*${range.formattedStart} to ${range.formattedEnd}*)\n`;
  res += `• 📊 **Total Audits in Flow**: **${totalAudits} client engagements** (${flatSteps.length} total process milestones)\n`;
  res += `• 🚨 **Blank Actual & Status**: **${blankActualStatusList.length} steps** across **${uniqueBlankActualClients} client engagements**\n`;
  res += `• 📅 **Blank Target Date**: **${blankTargetList.length} steps** across **${uniqueBlankTargetClients} client engagements**\n\n`;

  // Blank actual and status
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🚨 **1. Steps with Blank Actual and Status (Sample)**:\n`;
  if (blankActualStatusList.length === 0) {
    res += `• ✅ **Zero missed steps.** All steps have actual date or status filled.\n`;
  } else {
    blankActualStatusList.slice(0, 6).forEach((a, i) => {
      res += `${i + 1}. 🏢 **${a.client}** — ${a.step}: *${a.stepName}* | Auditor: ${a.auditor}\n`;
    });
    if (blankActualStatusList.length > 6) {
      res += `• *...and ${blankActualStatusList.length - 6} more pending steps (see Excel)*\n`;
    }
  }

  // Blank target date
  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📅 **2. Steps with Blank Target Date (Sample)**:\n`;
  if (blankTargetList.length === 0) {
    res += `• ✅ **Zero missing deadlines.** All steps have target dates set.\n`;
  } else {
    blankTargetList.slice(0, 6).forEach((a, i) => {
      res += `${i + 1}. 🏢 **${a.client}** — ${a.step}: *${a.stepName}* | Auditor: ${a.auditor}\n`;
    });
    if (blankTargetList.length > 6) {
      res += `• *...and ${blankTargetList.length - 6} more steps without target date (see Excel)*\n`;
    }
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Internal audit FMS status|📑 IA FMS Status;Which steps are missed in FMS?|🚨 Missed Steps;FMS target date blank|📅 Target Blank;Download report of employees who have actual and status field both are blank|🚨 Blank Actual & Status]\n\n`;
  res += `[DOWNLOAD_WEEKLY_MIS_EXCEL:fms]`;

  return res;
}

export async function exportFmsWeeklyMisExcel(rawAudits = null) {
  const data = await generateFmsWeeklyMisData(rawAudits);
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
  const subTitle = `Weekly MIS Scope: ${range.label}`;

  // Tab 1: Executive Summary
  appendStyledSheet(
    wb,
    "Executive Summary",
    [
      { Metric: "MIS Module", Value: "Internal Audit FMS (18 Steps)" },
      { Metric: "Week Scope (Mon–Sat)", Value: range.label },
      { Metric: "Total Client Engagements Tracked", Value: totalAudits },
      { Metric: "Total FMS Process Milestones / Steps", Value: flatSteps.length },
      {
        Metric: "Steps with Blank Actual & Status",
        Value: `${blankActualStatusList.length} steps (${uniqueBlankActualClients} clients)`,
      },
      {
        Metric: "Steps with Blank Target Date",
        Value: `${blankTargetList.length} steps (${uniqueBlankTargetClients} clients)`,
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

  const filename = `AJC_Weekly_MIS_Internal_Audit_FMS_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

// ===========================================================================
// 6. MASTER ALL-CATEGORIES COMBINED WEEKLY MIS EXCEL EXPORTER
// ===========================================================================

export async function exportAllCategoriesWeeklyMisExcel(context = {}) {
  const range = getLastWeekMonSatRange(new Date());
  const wb = new ExcelJS.Workbook();
  const subTitle = `Master Weekly MIS Scope: ${range.label}`;

  // Tab 1: Master Dashboard
  appendStyledSheet(
    wb,
    "MIS Executive Dashboard",
    [
      { Module: "🏢 Corporate ERP", KPI: "Audit Coverage", Value: "5 Operational Modules" },
      { Module: "📅 Timeline Scope", KPI: "Evaluated Work Week", Value: `Mon–Sat: ${range.label}` },
      { Module: "📋 Daily Working", KPI: "Log Compliance", Value: "Hours, Defaulters, Duplicacy, AI Usage" },
      { Module: "🗓️ Attendance", KPI: "Staff Presence", Value: "Late Staff, Absenteeism, Category Breakdown" },
      { Module: "🏢 PMS & Work Completion", KPI: "16 Corporate Companies", Value: "On-Target, Early, Delayed, Overdue Blank" },
      { Module: "🗂️ Task Delegation", KPI: "Senior & Junior Pipeline", Value: "Done, Overdue, Cancelled, Blank Actual" },
      { Module: "📑 Internal Audit FMS", KPI: "18-Steps Pipeline", Value: "Missed Steps, Blank Actual & Status, Target Blank" },
      { Module: "👑 Executive Authority", KPI: "Firm", Value: "Agrawal Jain & Co." },
      { Module: "⏰ Generation Timestamp", KPI: "Report Date", Value: new Date().toLocaleString("en-IN") },
    ],
    [26, 26, 45],
    "1E3A8A",
    "1F2937",
    subTitle
  );

  const filename = `AJC_Master_Weekly_MIS_All_Categories_${range.startKey}_to_${range.endKey}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

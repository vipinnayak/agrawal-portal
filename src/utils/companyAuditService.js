// src/utils/companyAuditService.js
/**
 * Agrawal Jain & Co. — Company / Group Audit Multi-Endpoint Service
 * Integrates 16 group/company Google Apps Script endpoints and provides
 * specialized work completion analysis:
 *  1. Work Completion ON Target Date (0 days delay)
 *  2. Work Completion BEFORE Target Date (Ahead of schedule)
 *  3. Work Completion AFTER Target Date (Delayed completion)
 *  4. Work In-Progress / Overdue / Blank Target Date analysis
 */
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { parseTargetMonthFromQuery } from "./dailyWorkingService.js";

// Helper to filter tasks by month
export function filterTasksByMonthIfRequested(tasks = [], monthQuery = "") {
  if (!monthQuery) return { filtered: tasks, monthSpec: null };
  const spec = typeof monthQuery === "object" && monthQuery?.month ? monthQuery : parseTargetMonthFromQuery(monthQuery);
  if (!spec || spec.isAllMonths) return { filtered: tasks, monthSpec: spec };

  // First try exact month & year match
  let filtered = (tasks || []).filter((t) => {
    const d = t.actualDate || t.targetDate;
    if (!d) return false;
    return d.getMonth() + 1 === spec.month && d.getFullYear() === spec.year;
  });

  // Fallback: match month across any year if exact year had 0 tasks and year was not explicitly typed by user
  if (filtered.length === 0 && !spec.hasExplicitYear) {
    filtered = (tasks || []).filter((t) => {
      const d = t.actualDate || t.targetDate;
      if (!d) return false;
      return d.getMonth() + 1 === spec.month;
    });
  }

  return { filtered, monthSpec: spec };
}

// --- THE 16 COMPANY AUDIT ENDPOINTS ---
export const COMPANY_AUDIT_ENDPOINTS = [
  {
    id: 1,
    name: "Sunil Ispat Pvt Ltd",
    shortName: "Sunil Ispat",
    url: "https://script.google.com/macros/s/AKfycbzonmaBKPH8Hk23lbx3vp03JSnhfJ4kthocU1PI16KcNpWtw8rM8L7YSxhXoJPl1VCc/exec",
    group: "Sunil Ispat",
    period: "FY26-27",
    category: "City PMS Q2",
  },
  {
    id: 2,
    name: "Sambhv Steel Tubes Pvt Ltd",
    shortName: "Sambhv Steel",
    url: "https://script.google.com/macros/s/AKfycbyH6ZmDQwi3xfwC4fIa4g-SRCJSNYDte2jMsDi7OYN2i8FOdIULiZ4d1w9JKU5yGAAP2w/exec",
    group: "Sambhv Steel",
    period: "FY26-27",
    category: "Plant PMS July-Nov",
  },
  {
    id: 3,
    name: "VISHV GURU ISPAT PRIVATE LIMITED",
    shortName: "Vishv Guru",
    url: "https://script.google.com/macros/s/AKfycbzDgkusbZ_ZxKS_3nv6i8DZsrKn3cfQFeUnmssSyViDRtPx3gCGSwjc0_1ju7JwQ6pjIg/exec",
    group: "Vishv Guru",
    period: "FY26-27",
    category: "PMS Q2",
  },
  {
    id: 4,
    name: "UNITED LOGISTICS-FY 2025-26",
    shortName: "United Logistics",
    url: "https://script.google.com/macros/s/AKfycbz9QZ9NJlu-ekrfWMOhhbjKqL4Nub9Ulc2Bmjtj8MG93PD0irM-7V7Npb7c-9H2qcI0mw/exec",
    group: "United Logistics",
    period: "FY25-26",
    category: "Logistics Audit",
  },
  {
    id: 5,
    name: "Real Grp_Real Space & Ajay Steels FY 26-27",
    shortName: "Real Space & Ajay Steels",
    url: "https://script.google.com/macros/s/AKfycbzzyXUVtyBDgxqp4i_uwB94V1ZSNF6j97chXc1_OHutkSaM8_hPcIzUtxffSsFSnLHRLg/exec",
    group: "Real Group",
    period: "FY26-27",
    category: "Real Space & Ajay Steels",
  },
  {
    id: 6,
    name: "Maruti Ferrans",
    shortName: "Maruti Ferrans",
    url: "https://script.google.com/macros/s/AKfycbxjpFX42Q9KwhrcCKB5gFYg90Of1aU8uhJf1FG4fXytymcJ61Z5x6YKrEIxlf2RTq2fQQ/exec",
    group: "Maruti Group",
    period: "FY26-27",
    category: "PMS Plant Q2",
  },
  {
    id: 7,
    name: "Viraj Steel and Power Private Limited",
    shortName: "Viraj Steel",
    url: "https://script.google.com/macros/s/AKfycbzzehXA82zWWLP8C3q0X3w5_W9HfdzKOhJSh3EX4sDafOhIz8xiChtEZDVQQ8hHSDfmWQ/exec",
    group: "Viraj Steel",
    period: "FY26-27",
    category: "PMS Q2",
  },
  {
    id: 8,
    name: "Ambika Iron & Minerals IA FY 26-27",
    shortName: "Ambika Iron",
    url: "https://script.google.com/macros/s/AKfycbxfia0Ms-lUhXaF2E459S0yRGkth4lYYmeby1FbwHaXoP0fMZVo0cQ8zg0OWdEX9Aq4/exec",
    group: "Ambika Group",
    period: "FY26-27",
    category: "PMS Q2",
  },
  {
    id: 9,
    name: "Real Ispat & Power Limited City / API Ispat & Power Tech Pvt Ltd",
    shortName: "Real Ispat & Power City",
    url: "https://script.google.com/macros/s/AKfycbwv3sj1l6iyPlWedxyvnHTBt0vRkOgM_y1ypnWs6Mln9xA7DBLSrL-LDYj7kRzLJ2Z6/exec",
    group: "Real Group",
    period: "FY26-27",
    category: "City IAR H-1",
  },
  {
    id: 10,
    name: "NUTAN ISPAT IA FY 26-27",
    shortName: "Nutan Ispat",
    url: "https://script.google.com/macros/s/AKfycbzdQxo-Umpul1YQCgff8n8W4qgvVJ90v95niySB2HsUx4jN2zJTUkAm_sUNIb6NpbtF/exec",
    group: "Nutan Group",
    period: "FY26-27",
    category: "City PMS Q2",
  },
  {
    id: 11,
    name: "KARNIKRIPA IA FY26-27",
    shortName: "Karnikripa",
    url: "https://script.google.com/macros/s/AKfycbxz_GVnySx17cq0BBlsCNyjoAMywlgm4a8MugVwRKsGkEH92v1J1f5TGxwbtHSeoZhdYg/exec",
    group: "Karnikripa",
    period: "FY26-27",
    category: "City PMS Q2",
  },
  {
    id: 12,
    name: "IAR - Sai baba hospital Apr - June'2026",
    shortName: "Sai Baba Hospital",
    url: "https://script.google.com/macros/s/AKfycbzwBSPS9eC5HszwP7shiEWZdHx7JJHPzxjAil0wlRFoux5kdQQF_UixpbOKTUQ8t1aNZw/exec",
    group: "Sai Baba Hospital",
    period: "Apr-June 2026",
    category: "Hospital Audit",
  },
  {
    id: 13,
    name: "NRVS & N R Ispat",
    shortName: "NRVS & NR Ispat",
    url: "https://script.google.com/macros/s/AKfycbxTQmHCrMV2P1uDz4CNvdjahHTd5NiAs5X0ntsfz5CI4n_GVgs_XFAovJgrlFwXiZgx/exec",
    group: "NR Group",
    period: "FY26-27",
    category: "NRVS Q2",
  },
  {
    id: 14,
    name: "SKS IA FY 2026-27",
    shortName: "SKS Ispat",
    url: "https://script.google.com/macros/s/AKfycbze6_gcKJVoq9sn84XpgFNguxMjmViiCNFUkliIIqTrNQl0n7zROSoyfm9_G22u1mHU/exec",
    group: "SKS Group",
    period: "FY26-27",
    category: "PMS Q2",
  },
  {
    id: 15,
    name: "SKY Alloy IA FY 2025-26_PMS",
    shortName: "SKY Alloy",
    url: "https://script.google.com/macros/s/AKfycbz4LN3xdHQU-thKzGD2Y7ZLO2U7fH3Pf12_eNgytRVB1KQ3fUk_QZOAfYRbABCSwkl5RA/exec",
    group: "SKY Alloy Group",
    period: "FY25-26",
    category: "PMS Audit",
  },
  {
    id: 16,
    name: "Real Ispat and Power Limited",
    shortName: "Real Ispat and Power Limited",
    url: "https://script.google.com/macros/s/AKfycbxfoOPx9NYAs7ckB3ukud-Hbt88kMzVm0R2HbOauEaVVEwcJxMoju_iw3C7bAoBg_fiKA/exec",
    group: "Real Group",
    period: "FY25-26",
    category: "PMS Audit",
  },
];

// In-memory cache for multi-endpoint responses
let cachedCompanyAuditData = null;
let lastCompanyFetchTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

export function invalidateCompanyAuditCache() {
  cachedCompanyAuditData = null;
  lastCompanyFetchTimestamp = 0;
}

/**
 * Flexible Date Parser: handles DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY, MM/DD/YYYY, DD-MM-YY, ISO dates.
 */
export function parseFlexibleDate(str) {
  if (!str || typeof str !== "string") return null;
  const s = str.trim();
  if (!s || s === "-" || s === "N/A" || s === "NA" || /^(null|undefined)$/i.test(s)) return null;

  const parts = s.split(/[-/.]/);
  if (parts.length === 3) {
    let p1 = parseInt(parts[0], 10);
    let p2 = parseInt(parts[1], 10);
    let p3 = parseInt(parts[2], 10);
    if (isNaN(p1) || isNaN(p2) || isNaN(p3)) return null;
    if (p3 < 100) p3 += 2000;
    // Disambiguate day vs month
    if (p1 > 12) return new Date(p3, p2 - 1, p1);
    if (p2 > 12) return new Date(p3, p1 - 1, p2);
    // Default to Indian DD/MM/YYYY
    return new Date(p3, p2 - 1, p1);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Format a Date object into standard DD-MM-YYYY format
 */
export function formatDisplayDate(dateObj) {
  if (!dateObj || !(dateObj instanceof Date) || isNaN(dateObj.getTime())) return "-";
  const dd = String(dateObj.getDate()).padStart(2, "0");
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const yyyy = dateObj.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Normalize an individual task row from a company's sheet
 */
function normalizeCompanyTaskRecord(r, company, idx) {
  const pick = (...keys) => {
    for (const k of keys) {
      if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== "") {
        return String(r[k]).trim();
      }
    }
    return "";
  };

  const sNo = pick("S.NO", "Sl. No.", "Sno", "Store Department", "Section Code", "id", "Sr.", "S. No.") || String(idx + 1);
  const particulars = pick("PARTICULARS", "Particulars", "Accounts Departments and Books of Accounts", "task", "description");
  const department = pick("DEPARTMENT", "Department", "dept");
  const category = pick("CATEGORY", "Category");
  const division = pick("DIVISION", "Division");
  const toBeDoneBy = pick("TO BE DONE BY", "To be Done By", "To be done by", "Audit/Staff Article");
  const personIncharge = pick("PERSON INCHARGE", "Person Incharge", "Audit/Staff Article");

  const targetRaw = pick("TARGET DATE", "Target Date", "TARGET DATE_2", "PERSON INCHARGE_2", "Target date");
  const actualRaw = pick("ACTUAL DATE", "Actual Date", "Actual Date of Completion", "Column_10", "Completion Date");
  const statusRaw = pick("Status", "STATUS", "status");

  const targetDate = parseFlexibleDate(targetRaw);
  const actualDate = parseFlexibleDate(actualRaw);

  let completionType = "BLANK_TARGET";
  let diffDays = null;

  if (targetDate && actualDate) {
    diffDays = Math.round((actualDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      completionType = "ON_DATE";
    } else if (diffDays < 0) {
      completionType = "BEFORE_TARGET";
    } else {
      completionType = "AFTER_TARGET";
    }
  } else if (targetDate && !actualDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const overdue = Math.round((today.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    diffDays = overdue > 0 ? overdue : 0;
    if (targetDate < today) {
      completionType = "PENDING_OVERDUE";
    } else {
      completionType = "PENDING_UPCOMING";
    }
  } else if (!targetDate && actualDate) {
    completionType = "DONE_NO_TARGET";
  } else {
    completionType = "BLANK_TARGET";
  }

  return {
    taskId: `${company.shortName.replace(/\s+/g, "")}_${sNo}_${idx}`,
    companyId: company.id,
    companyName: company.name,
    shortName: company.shortName,
    group: company.group,
    period: company.period,
    sNo,
    particulars: particulars || "Audit procedure task",
    department: department || "General",
    category: category || "-",
    division: division || "-",
    toBeDoneBy: toBeDoneBy || "-",
    personIncharge: personIncharge || "Unassigned",
    targetRaw,
    actualRaw,
    statusRaw: statusRaw || (actualDate ? "Completed" : "Pending"),
    targetDate,
    actualDate,
    diffDays,
    completionType,
  };
}

/**
 * Fetch and parse data from all 14 company endpoints in parallel
 */
export async function fetchAllCompanyAuditData(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCompanyAuditData && now - lastCompanyFetchTimestamp < CACHE_TTL_MS) {
    return cachedCompanyAuditData;
  }

  const results = await Promise.allSettled(
    COMPANY_AUDIT_ENDPOINTS.map(async (company) => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(company.url, { signal: controller.signal });
        clearTimeout(timeout);

        const text = await res.text();
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {
          return {
            company,
            status: "FORMAT_ERROR",
            error: `Non-JSON response (HTTP ${res.status})`,
            records: [],
          };
        }

        if (!json || json.success === false) {
          return {
            company,
            status: "ENDPOINT_ERROR",
            error: json?.message || "Endpoint error",
            records: [],
          };
        }

        const report = json.report || json;
        const recs = Array.isArray(report.records) ? report.records : Array.isArray(json.data) ? json.data : [];
        const parsed = recs.map((r, idx) => normalizeCompanyTaskRecord(r, company, idx));

        return {
          company,
          status: "LIVE",
          spreadsheetName: json.spreadsheetName || company.name,
          sheetName: report.sheetName || company.category,
          records: parsed,
        };
      } catch (err) {
        return {
          company,
          status: "FETCH_FAILED",
          error: err.name === "AbortError" ? "Timeout after 12s" : err.message,
          records: [],
        };
      }
    })
  );

  const companyMap = new Map();
  const allTasks = [];

  results.forEach((item, idx) => {
    const comp = COMPANY_AUDIT_ENDPOINTS[idx];
    if (item.status === "fulfilled") {
      const data = item.value;
      const recs = data.records || [];
      allTasks.push(...recs);

      const onDate = recs.filter((t) => t.completionType === "ON_DATE");
      const beforeTarget = recs.filter((t) => t.completionType === "BEFORE_TARGET");
      const afterTarget = recs.filter((t) => t.completionType === "AFTER_TARGET");
      const pendingOverdue = recs.filter((t) => t.completionType === "PENDING_OVERDUE");
      const pendingUpcoming = recs.filter((t) => t.completionType === "PENDING_UPCOMING");
      const blankTarget = recs.filter((t) => t.completionType === "BLANK_TARGET");

      companyMap.set(comp.id, {
        company: comp,
        status: data.status,
        error: data.error || null,
        spreadsheetName: data.spreadsheetName || comp.name,
        sheetName: data.sheetName || comp.category,
        total: recs.length,
        onDateCount: onDate.length,
        beforeTargetCount: beforeTarget.length,
        afterTargetCount: afterTarget.length,
        pendingOverdueCount: pendingOverdue.length,
        pendingUpcomingCount: pendingUpcoming.length,
        blankTargetCount: blankTarget.length,
        records: recs,
      });
    } else {
      companyMap.set(comp.id, {
        company: comp,
        status: "FAILED",
        error: item.reason?.message || "Unknown error",
        total: 0,
        onDateCount: 0,
        beforeTargetCount: 0,
        afterTargetCount: 0,
        pendingOverdueCount: 0,
        pendingUpcomingCount: 0,
        blankTargetCount: 0,
        records: [],
      });
    }
  });

  const payload = {
    allTasks,
    companySummaries: Array.from(companyMap.values()),
    timestamp: now,
  };

  cachedCompanyAuditData = payload;
  lastCompanyFetchTimestamp = now;
  return payload;
}

// --- INTELLIGENCE SUMMARY & REPORT BUILDERS ---

/**
 * 1. Work Completion ON Date Report
 */
export function getWorkCompletionOnDateReport(data, companyQuery = null, monthQuery = null) {
  const { allTasks = [], companySummaries = [] } = data || {};
  let baseTasks = allTasks.filter((t) => t.completionType === "ON_DATE");

  // Determine if query or companyQuery specifies a month
  const rawQuery = `${companyQuery || ""} ${monthQuery || ""}`.trim();
  const { filtered: monthTasks, monthSpec } = filterTasksByMonthIfRequested(baseTasks, rawQuery);
  let tasks = monthTasks;

  if (companyQuery) {
    const q = companyQuery.toLowerCase().trim();
    const isComp = COMPANY_AUDIT_ENDPOINTS.some(
      (c) => c.shortName.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (isComp) {
      tasks = tasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
    }
  }

  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  // If 0 tasks found for month
  if (tasks.length === 0) {
    let emptyRes = `🎯 **Work Completion ON Target Date Report${monthLabel}**\n\n`;
    emptyRes += `• ℹ️ **Status**: **0 tasks** recorded as completed strictly on target date for **${monthSpec ? monthSpec.label : "the selected criteria"}**.\n`;
    emptyRes += `• 📅 **Live Sheets**: Multi-company audit records are synced across ${companySummaries.filter((s) => s.status === "LIVE").length} live corporate groups.\n`;
    emptyRes += `• 💡 **Tip**: You can review all-time completions or choose another month below.\n\n`;
    emptyRes += `━━━━━━━━━━━━━━━━━━━━\n`;
    emptyRes += `[ACTION_CHIPS:Completed on date report|🎯 All-Time On Date;Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date;Overall work completion analysis|📊 Full Overview]\n\n`;
    emptyRes += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:ON_DATE]\n[DOWNLOAD_COMPANY_AUDIT_PDF:ON_DATE]`;
    return emptyRes;
  }

  const totalCompleted = allTasks.filter((t) => ["ON_DATE", "BEFORE_TARGET", "AFTER_TARGET"].includes(t.completionType)).length;
  const onDatePct = totalCompleted > 0 ? ((tasks.length / totalCompleted) * 100).toFixed(1) : "0";

  let res = `🎯 **Work Completion ON Target Date Report${monthLabel}**\n`;
  res += `• 📅 **Audit Standard**: Tasks completed **strictly on the deadline date** (0 days delay / exact on-time execution).\n`;
  res += `• 📊 **Total Completed On Target Date**: **${tasks.length} tasks** (${onDatePct}% of completed audit work)\n`;
  res += `• 🏢 **Coverage**: Spans **${companySummaries.filter((s) => s.status === "LIVE").length} live corporate client sheets**\n\n`;

  // Company Tally
  const compTally = new Map();
  tasks.forEach((t) => {
    compTally.set(t.shortName, (compTally.get(t.shortName) || 0) + 1);
  });

  if (compTally.size > 0) {
    res += `━━━━━━━━━━━━━━━━━━━━\n`;
    res += `🏢 **1. Company Breakdown (On-Date Completions)**:\n`;
    Array.from(compTally.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([comp, count]) => {
        res += `• **${comp}**: **${count} tasks** completed on target date\n`;
      });
    res += `\n`;
  }

  // Person incharge tally
  const personTally = new Map();
  tasks.forEach((t) => {
    const p = t.personIncharge || "Unassigned";
    if (p !== "Unassigned" && p !== "-") {
      personTally.set(p, (personTally.get(p) || 0) + 1);
    }
  });

  if (personTally.size > 0) {
    res += `👔 **2. Top On-Time Performers (In-Charge Staff)**:\n`;
    Array.from(personTally.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .forEach(([person, count]) => {
        res += `• **${person}**: **${count} tasks** on-time\n`;
      });
    res += `\n`;
  }

  // Sample tasks
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📋 **3. Sample Completed On Date Tasks**:\n`;
  tasks.slice(0, 10).forEach((t, i) => {
    const dateStr = formatDisplayDate(t.targetDate);
    res += `  ${i + 1}. [${t.shortName}] **${t.particulars.slice(0, 80)}**\n`;
    res += `     • 👤 Incharge: **${t.personIncharge}** (${t.toBeDoneBy}) | 🏛️ Dept: **${t.department}**\n`;
    res += `     • 🎯 Target: **${dateStr}** | ✅ Actual: **${formatDisplayDate(t.actualDate)}** *(0 days delay)*\n`;
  });

  if (tasks.length > 10) {
    res += `\n*(+${tasks.length - 10} more tasks completed on date across live client groups)*\n`;
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date;Overall work completion analysis|📊 Full Overview;Download completion report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:ON_DATE]\n[DOWNLOAD_COMPANY_AUDIT_PDF:ON_DATE]`;

  return res;
}

/**
 * 2. Work Completion BEFORE Target Date Report
 */
export function getWorkCompletionBeforeTargetDateReport(data, companyQuery = null, monthQuery = null) {
  const { allTasks = [] } = data || {};
  let baseTasks = allTasks.filter((t) => t.completionType === "BEFORE_TARGET");

  // Determine if query or companyQuery specifies a month
  const rawQuery = `${companyQuery || ""} ${monthQuery || ""}`.trim();
  const { filtered: monthTasks, monthSpec } = filterTasksByMonthIfRequested(baseTasks, rawQuery);
  let tasks = monthTasks;

  if (companyQuery) {
    const q = companyQuery.toLowerCase().trim();
    const isComp = COMPANY_AUDIT_ENDPOINTS.some(
      (c) => c.shortName.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (isComp) {
      tasks = tasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
    }
  }

  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  // If 0 tasks found for month
  if (tasks.length === 0) {
    let emptyRes = `⚡ **Work Completion BEFORE Target Date Report${monthLabel}**\n\n`;
    emptyRes += `• ℹ️ **Status**: **0 tasks** recorded as completed before target date for **${monthSpec ? monthSpec.label : "the selected criteria"}**.\n`;
    emptyRes += `• 💡 **Tip**: You can review all-time early completions or choose another month below.\n\n`;
    emptyRes += `━━━━━━━━━━━━━━━━━━━━\n`;
    emptyRes += `[ACTION_CHIPS:Completed before target date report|⚡ All-Time Early;Completed on date report|🎯 Completed On Date;Completed after target date report|⚠️ After Target Date;Overall work completion analysis|📊 Full Overview]\n\n`;
    emptyRes += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:BEFORE_TARGET]\n[DOWNLOAD_COMPANY_AUDIT_PDF:BEFORE_TARGET]`;
    return emptyRes;
  }

  // Sort by days ahead of schedule descending
  tasks.sort((a, b) => a.diffDays - b.diffDays);

  const totalCompleted = allTasks.filter((t) => ["ON_DATE", "BEFORE_TARGET", "AFTER_TARGET"].includes(t.completionType)).length;
  const beforePct = totalCompleted > 0 ? ((tasks.length / totalCompleted) * 100).toFixed(1) : "0";

  let res = `⚡ **Work Completion BEFORE Target Date Report${monthLabel}**\n`;
  res += `• 🏆 **Performance Category**: Tasks finished **ahead of schedule** (Actual completion date earlier than target date).\n`;
  res += `• 📊 **Total Completed Before Target**: **${tasks.length} tasks** (${beforePct}% of completed audit work)\n\n`;

  // Company Tally
  const compTally = new Map();
  tasks.forEach((t) => {
    compTally.set(t.shortName, (compTally.get(t.shortName) || 0) + 1);
  });

  if (compTally.size > 0) {
    res += `━━━━━━━━━━━━━━━━━━━━\n`;
    res += `🏢 **1. Company Breakdown (Early Completions)**:\n`;
    Array.from(compTally.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([comp, count]) => {
        res += `• **${comp}**: **${count} tasks** finished ahead of schedule\n`;
      });
    res += `\n`;
  }

  // Staff tally
  const personTally = new Map();
  tasks.forEach((t) => {
    const p = t.personIncharge || "Unassigned";
    if (p !== "Unassigned" && p !== "-") {
      personTally.set(p, (personTally.get(p) || 0) + 1);
    }
  });

  if (personTally.size > 0) {
    res += `👔 **2. Early Achievers (Staff Delivering Ahead of Target)**:\n`;
    Array.from(personTally.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .forEach(([person, count]) => {
        res += `• **${person}**: **${count} tasks** delivered early\n`;
      });
    res += `\n`;
  }

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📋 **3. Detailed Early Completion List**:\n`;
  tasks.slice(0, 12).forEach((t, i) => {
    const daysSaved = Math.abs(t.diffDays);
    res += `  ${i + 1}. [${t.shortName}] **${t.particulars.slice(0, 85)}**\n`;
    res += `     • 👤 Incharge: **${t.personIncharge}** (${t.toBeDoneBy}) | 🏛️ Dept: **${t.department}**\n`;
    res += `     • 🎯 Target: ${formatDisplayDate(t.targetDate)} | ⚡ Completed: ${formatDisplayDate(t.actualDate)} | 🚀 **${daysSaved} day${daysSaved > 1 ? "s" : ""} ahead of schedule!**\n`;
  });

  if (tasks.length > 12) {
    res += `\n*(+${tasks.length - 12} more tasks completed ahead of target)*\n`;
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed on date report|🎯 Completed On Date;Completed after target date report|⚠️ After Target Date;Overall work completion analysis|📊 Full Overview;Download completion report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:BEFORE_TARGET]\n[DOWNLOAD_COMPANY_AUDIT_PDF:BEFORE_TARGET]`;

  return res;
}

/**
 * 3. Work Completion AFTER Target Date Report (Delayed / Overdue Completed)
 */
export function getWorkCompletionAfterTargetDateReport(data, companyQuery = null, monthQuery = null) {
  const { allTasks = [] } = data || {};
  let baseTasks = allTasks.filter((t) => t.completionType === "AFTER_TARGET");

  // Determine if query or companyQuery specifies a month
  const rawQuery = `${companyQuery || ""} ${monthQuery || ""}`.trim();
  const { filtered: monthTasks, monthSpec } = filterTasksByMonthIfRequested(baseTasks, rawQuery);
  let tasks = monthTasks;

  if (companyQuery) {
    const q = companyQuery.toLowerCase().trim();
    const isComp = COMPANY_AUDIT_ENDPOINTS.some(
      (c) => c.shortName.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (isComp) {
      tasks = tasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
    }
  }

  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  // If 0 tasks found for month
  if (tasks.length === 0) {
    let emptyRes = `⚠️ **Work Completion AFTER Target Date Report${monthLabel}**\n\n`;
    emptyRes += `• ℹ️ **Status**: **0 delayed tasks** recorded for **${monthSpec ? monthSpec.label : "the selected criteria"}**.\n`;
    emptyRes += `• 💡 **Tip**: You can review all-time delayed tasks or choose another month below.\n\n`;
    emptyRes += `━━━━━━━━━━━━━━━━━━━━\n`;
    emptyRes += `[ACTION_CHIPS:Completed after target date report|⚠️ All-Time Delayed;Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Overall work completion analysis|📊 Full Overview]\n\n`;
    emptyRes += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:AFTER_TARGET]\n[DOWNLOAD_COMPANY_AUDIT_PDF:AFTER_TARGET]`;
    return emptyRes;
  }

  // Sort by delay days descending
  tasks.sort((a, b) => b.diffDays - a.diffDays);

  const totalCompleted = allTasks.filter((t) => ["ON_DATE", "BEFORE_TARGET", "AFTER_TARGET"].includes(t.completionType)).length;
  const afterPct = totalCompleted > 0 ? ((tasks.length / totalCompleted) * 100).toFixed(1) : "0";

  let res = `⚠️ **Work Completion AFTER Target Date Report${monthLabel}**\n`;
  res += `• 🚨 **Audit Finding**: Tasks completed **after the committed target date** (Execution finished with delay).\n`;
  res += `• 📊 **Total Completed After Target**: **${tasks.length} tasks** (${afterPct}% of completed audit work)\n\n`;

  // Company Tally
  const compTally = new Map();
  tasks.forEach((t) => {
    compTally.set(t.shortName, (compTally.get(t.shortName) || 0) + 1);
  });

  if (compTally.size > 0) {
    res += `━━━━━━━━━━━━━━━━━━━━\n`;
    res += `🏢 **1. Company Breakdown (Delayed Completions)**:\n`;
    Array.from(compTally.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([comp, count]) => {
        res += `• **${comp}**: **${count} delayed tasks**\n`;
      });
    res += `\n`;
  }

  // Staff tally
  const personTally = new Map();
  tasks.forEach((t) => {
    const p = t.personIncharge || "Unassigned";
    if (p !== "Unassigned" && p !== "-") {
      personTally.set(p, (personTally.get(p) || 0) + 1);
    }
  });

  if (personTally.size > 0) {
    res += `👔 **2. In-Charge Staff with Delayed Submissions**:\n`;
    Array.from(personTally.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .forEach(([person, count]) => {
        res += `• **${person}**: **${count} tasks** completed past target date\n`;
      });
    res += `\n`;
  }

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📋 **3. Critical Delayed Tasks (Ranked by Delay)**:\n`;
  tasks.slice(0, 12).forEach((t, i) => {
    const delay = t.diffDays;
    res += `  ${i + 1}. [${t.shortName}] **${t.particulars.slice(0, 85)}**\n`;
    res += `     • 👤 Incharge: **${t.personIncharge}** (${t.toBeDoneBy}) | 🏛️ Dept: **${t.department}**\n`;
    res += `     • 🎯 Target: ${formatDisplayDate(t.targetDate)} | ⚠️ Completed: ${formatDisplayDate(t.actualDate)} | 🚨 **+${delay} day${delay > 1 ? "s" : ""} delay**\n`;
  });

  if (tasks.length > 12) {
    res += `\n*(+${tasks.length - 12} more tasks completed past target date)*\n`;
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Overall work completion analysis|📊 Full Overview;Download completion report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:AFTER_TARGET]\n[DOWNLOAD_COMPANY_AUDIT_PDF:AFTER_TARGET]`;

  return res;
}

/**
 * 3.5 Work Overdue / Target Date Crossed & Actual Date NOT Filled Report
 * Analyzes tasks across the 16 corporate client groups by Company, Department, and Team Accountability.
 */
export function getOverdueTargetDateBlankActualReport(data, companyQuery = null, monthQuery = null) {
  const { allTasks = [] } = data || {};
  let baseTasks = allTasks.filter(
    (t) => t.completionType === "PENDING_OVERDUE" || (t.targetDate && !t.actualDate && t.targetDate < new Date())
  );

  // Month filter if passed
  const rawQuery = `${companyQuery || ""} ${monthQuery || ""}`.trim();
  const { filtered: monthTasks, monthSpec } = filterTasksByMonthIfRequested(baseTasks, rawQuery);
  let tasks = monthTasks;

  // Company filter if passed
  if (companyQuery) {
    const q = companyQuery.toLowerCase().trim();
    const isComp = COMPANY_AUDIT_ENDPOINTS.some(
      (c) => c.shortName.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (isComp) {
      tasks = tasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
    }
  }

  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  // If 0 tasks found
  if (tasks.length === 0) {
    let emptyRes = `🚨 **PMS Audit: Target Date Crossed & Actual Date Blank Report${monthLabel}**\n\n`;
    emptyRes += `• ✅ **Status**: **0 overdue blank tasks** found for **${monthSpec ? monthSpec.label : "the selected criteria"}**.\n`;
    emptyRes += `• ℹ️ All tasks with passed target deadlines have their actual completion dates recorded across the 16 corporate client groups.\n\n`;
    emptyRes += `━━━━━━━━━━━━━━━━━━━━\n`;
    emptyRes += `[ACTION_CHIPS:Overall work completion analysis|📊 All Companies;Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date]\n\n`;
    emptyRes += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:PENDING_OVERDUE]\n[DOWNLOAD_COMPANY_AUDIT_PDF:PENDING_OVERDUE]`;
    return emptyRes;
  }

  // Sort descending by delay / overdue days
  tasks.sort((a, b) => (b.diffDays || 0) - (a.diffDays || 0));

  // Compute Company -> Departments -> Incharge/Team
  const compMap = new Map();
  // Compute Department -> Companies -> Incharge/Team
  const deptMap = new Map();
  // Compute Team members / Incharges
  const teamMap = new Map();

  tasks.forEach((t) => {
    // 1. Company map
    if (!compMap.has(t.shortName)) {
      compMap.set(t.shortName, { total: 0, departments: new Map(), maxDelay: 0 });
    }
    const cData = compMap.get(t.shortName);
    cData.total += 1;
    cData.maxDelay = Math.max(cData.maxDelay, t.diffDays || 0);
    const deptName = t.department || "General";
    if (!cData.departments.has(deptName)) {
      cData.departments.set(deptName, { total: 0, incharges: new Set(), teamMembers: new Set(), tasks: [] });
    }
    const dSub = cData.departments.get(deptName);
    dSub.total += 1;
    if (t.personIncharge && t.personIncharge !== "-" && t.personIncharge !== "Unassigned") {
      dSub.incharges.add(t.personIncharge);
    }
    if (t.toBeDoneBy && t.toBeDoneBy !== "-") {
      dSub.teamMembers.add(t.toBeDoneBy);
    }
    dSub.tasks.push(t);

    // 2. Department map
    if (!deptMap.has(deptName)) {
      deptMap.set(deptName, { total: 0, companies: new Set(), incharges: new Set(), teamMembers: new Set() });
    }
    const deptData = deptMap.get(deptName);
    deptData.total += 1;
    deptData.companies.add(t.shortName);
    if (t.personIncharge && t.personIncharge !== "-" && t.personIncharge !== "Unassigned") {
      deptData.incharges.add(t.personIncharge);
    }
    if (t.toBeDoneBy && t.toBeDoneBy !== "-") {
      deptData.teamMembers.add(t.toBeDoneBy);
    }

    // 3. Team / Incharge map
    const staffKey = (t.personIncharge && t.personIncharge !== "Unassigned") ? t.personIncharge : (t.toBeDoneBy || "Unassigned");
    if (!teamMap.has(staffKey)) {
      teamMap.set(staffKey, {
        name: staffKey,
        role: t.toBeDoneBy || "-",
        total: 0,
        companies: new Set(),
        departments: new Set(),
        maxDelay: 0,
      });
    }
    const sData = teamMap.get(staffKey);
    sData.total += 1;
    sData.companies.add(t.shortName);
    sData.departments.add(deptName);
    sData.maxDelay = Math.max(sData.maxDelay, t.diffDays || 0);
  });

  const totalOverdue = tasks.length;
  const avgDelay = Math.round(tasks.reduce((acc, cur) => acc + (cur.diffDays || 0), 0) / (totalOverdue || 1));
  const maxDelay = tasks[0]?.diffDays || 0;

  let res = `🚨 **PMS Audit: Target Date Crossed & Actual Date Blank Report${monthLabel}**\n`;
  res += `• 🎯 **Audit Category**: Tasks where committed target deadline has **passed / crossed**, but actual completion date remains **blank / unfilled**.\n`;
  res += `• 📊 **Total Overdue Blank Tasks**: **${totalOverdue} tasks** across **${compMap.size} corporate groups** and **${deptMap.size} departments**\n`;
  res += `• ⏱️ **Average Delay**: **${avgDelay} days past target** (Longest overdue: **+${maxDelay} days**)\n`;
  res += `• 👥 **Team Members Accountable**: **${teamMap.size} in-charge staff / doers**\n\n`;

  // 1. Company & Department Breakdown
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏢 **1. Company & Department-Wise Overdue Breakdown (w.r.t Departments)**:\n`;
  Array.from(compMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .forEach(([compName, cData]) => {
      res += `• 🏢 **${compName}** (**${cData.total} overdue tasks** | Max delay: +${cData.maxDelay}d):\n`;
      Array.from(cData.departments.entries())
        .sort((a, b) => b[1].total - a[1].total)
        .forEach(([dName, dSub]) => {
          const inchargesList = Array.from(dSub.incharges).join(", ") || "Unassigned";
          const teamList = Array.from(dSub.teamMembers).filter((tm) => !dSub.incharges.has(tm)).join(", ");
          res += `  - 🏛️ **${dName}**: **${dSub.total} tasks** | 👤 Incharge: **${inchargesList}**${teamList ? ` | 👥 Team: ${teamList}` : ""}\n`;
        });
      res += `\n`;
    });

  // 2. Department-Wise Consolidation Across All 16 Companies
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏛️ **2. Department Consolidation (Across All 16 Companies)**:\n`;
  Array.from(deptMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .forEach(([dName, dData]) => {
      const compList = Array.from(dData.companies).slice(0, 5).join(", ");
      const moreComp = dData.companies.size > 5 ? ` +${dData.companies.size - 5} more` : "";
      const leadStaff = Array.from(dData.incharges).slice(0, 4).join(", ") || "Unassigned";
      res += `• 🏛️ **${dName}**: **${dData.total} overdue tasks** across **${dData.companies.size} companies** (${compList}${moreComp})\n`;
      res += `  - 👥 Team / Incharge: **${leadStaff}**\n`;
    });
  res += `\n`;

  // 3. Team Accountability
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `👥 **3. Team Accountability (Who is in the Team with Overdue Tasks)**:\n`;
  Array.from(teamMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
    .forEach((s, idx) => {
      const compList = Array.from(s.companies).slice(0, 3).join(", ");
      const deptList = Array.from(s.departments).slice(0, 3).join(", ");
      res += `  ${idx + 1}. 👤 **${s.name}** (${s.role}) — **${s.total} overdue tasks** (Max: **+${s.maxDelay} days**)\n`;
      res += `     • 🏢 Companies: ${compList} | 🏛️ Depts: ${deptList}\n`;
    });

  if (teamMap.size > 10) {
    res += `*(+${teamMap.size - 10} more team members detailed in Excel export)*\n`;
  }
  res += `\n`;

  // 4. Critical Overdue Tasks Register
  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📋 **4. Critical Overdue Tasks (Target Date Crossed & Actual Blank)**:\n`;
  tasks.slice(0, 10).forEach((t, i) => {
    res += `  ${i + 1}. [${t.shortName}] **${t.particulars.slice(0, 80)}**\n`;
    res += `     • 🏛️ Dept: **${t.department}** | 👤 Incharge: **${t.personIncharge}** | 👥 Team: **${t.toBeDoneBy}**\n`;
    res += `     • 🎯 Target: **${formatDisplayDate(t.targetDate)}** | ⚠️ Actual: **BLANK / NOT FILLED** | 🚨 **+${t.diffDays || 0} days crossed**\n`;
  });

  if (tasks.length > 10) {
    res += `\n*(+${tasks.length - 10} more tasks pending across client groups)*\n`;
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date;Overall work completion analysis|📊 Full Overview;Download overdue blank report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:PENDING_OVERDUE]\n[DOWNLOAD_COMPANY_AUDIT_PDF:PENDING_OVERDUE]`;

  return res;
}

/**
 * 4. Overall Firm-Wide Work Completion Intelligence Overview
 */
export function getCompanyAuditOverviewReport(data, monthQuery = null) {
  const { allTasks = [], companySummaries = [] } = data || {};

  // Check if monthQuery is specified
  const { filtered: scopeTasks, monthSpec } = filterTasksByMonthIfRequested(allTasks, monthQuery || "");
  const tasksToAnalyze = monthSpec ? scopeTasks : allTasks;
  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  const totalTasks = tasksToAnalyze.length;
  const onDate = tasksToAnalyze.filter((t) => t.completionType === "ON_DATE").length;
  const beforeTarget = tasksToAnalyze.filter((t) => t.completionType === "BEFORE_TARGET").length;
  const afterTarget = tasksToAnalyze.filter((t) => t.completionType === "AFTER_TARGET").length;
  const totalCompleted = onDate + beforeTarget + afterTarget;

  const pendingOverdue = tasksToAnalyze.filter((t) => t.completionType === "PENDING_OVERDUE").length;
  const pendingUpcoming = tasksToAnalyze.filter((t) => t.completionType === "PENDING_UPCOMING").length;
  const blankTarget = tasksToAnalyze.filter((t) => t.completionType === "BLANK_TARGET").length;

  const liveCompanies = companySummaries.filter((s) => s.status === "LIVE");
  const errorCompanies = companySummaries.filter((s) => s.status !== "LIVE");

  let res = `📊 **Agrawal Jain & Co. — Multi-Company Work Completion Intelligence${monthLabel}**\n`;
  res += `• 🏢 **Total Companies Configured**: **${companySummaries.length || COMPANY_AUDIT_ENDPOINTS.length} Client Sheets** (${liveCompanies.length} Live, ${errorCompanies.length} Config/Auth Issue)\n`;
  res += `• 📋 **Monitored Audit Tasks**: **${totalTasks} tasks** across corporate groups\n\n`;

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `📈 **1. Executive Completion Scorecard**:\n`;
  res += `• 🎯 **Completed ON Date**: **${onDate} tasks** (${totalCompleted > 0 ? ((onDate / totalCompleted) * 100).toFixed(1) : 0}% of completed work — *100% on-time*)\n`;
  res += `• ⚡ **Completed BEFORE Target**: **${beforeTarget} tasks** (${totalCompleted > 0 ? ((beforeTarget / totalCompleted) * 100).toFixed(1) : 0}% — *ahead of schedule*)\n`;
  res += `• ⚠️ **Completed AFTER Target**: **${afterTarget} tasks** (${totalCompleted > 0 ? ((afterTarget / totalCompleted) * 100).toFixed(1) : 0}% — *delayed completion*)\n`;
  res += `• ⏳ **Pending In-Progress**: **${pendingOverdue + pendingUpcoming} tasks** (${pendingOverdue} past target date, ${pendingUpcoming} upcoming)\n`;
  res += `• 🚨 **Missing Target Date**: **${blankTarget} tasks** (Target date field left blank)\n\n`;

  res += `━━━━━━━━━━━━━━━━━━━━\n`;
  res += `🏢 **2. Company-Wise Performance Breakdown**:\n`;

  // Compute breakdown for scope
  const compMap = new Map();
  tasksToAnalyze.forEach((t) => {
    if (!compMap.has(t.shortName)) {
      compMap.set(t.shortName, { total: 0, onDate: 0, before: 0, after: 0, pending: 0, blank: 0 });
    }
    const c = compMap.get(t.shortName);
    c.total += 1;
    if (t.completionType === "ON_DATE") c.onDate += 1;
    else if (t.completionType === "BEFORE_TARGET") c.before += 1;
    else if (t.completionType === "AFTER_TARGET") c.after += 1;
    else if (t.completionType === "PENDING_OVERDUE" || t.completionType === "PENDING_UPCOMING") c.pending += 1;
    else if (t.completionType === "BLANK_TARGET") c.blank += 1;
  });

  if (compMap.size > 0) {
    Array.from(compMap.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .forEach(([name, c]) => {
        res += `• 🏢 **${name}** (*${c.total} tasks*): 🎯 On Date: **${c.onDate}** | ⚡ Early: **${c.before}** | ⚠️ Delayed: **${c.after}** | ⏳ Pending: **${c.pending}**\n`;
      });
  } else {
    liveCompanies.forEach((c) => {
      res += `• 🏢 **${c.shortName}** (*${c.total} tasks*):\n`;
      res += `  - 🎯 On Date: **${c.onDateCount}** | ⚡ Before: **${c.beforeTargetCount}** | ⚠️ After: **${c.afterTargetCount}** | ⏳ Overdue: **${c.pendingOverdueCount}**\n`;
    });
  }

  if (errorCompanies.length > 0) {
    res += `\n⚠️ **Endpoints Requiring Attention** (${errorCompanies.length}):\n`;
    errorCompanies.forEach((e) => {
      res += `• ❌ **${e.shortName}**: *${e.error || "Web app configuration error"}*\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed on date report|🎯 Completed On Date (${onDate});Completed before target date report|⚡ Before Target Date (${beforeTarget});Completed after target date report|⚠️ After Target Date (${afterTarget});Download completion report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:ALL]\n[DOWNLOAD_COMPANY_AUDIT_PDF:ALL]`;

  return res;
}

/**
 * 5. Specific Company Detailed Completion Report
 */
export function getSingleCompanyCompletionReport(data, query, monthQuery = null) {
  const { allTasks = [], companySummaries = [] } = data || {};
  const cleanQ = (query || "").toLowerCase().trim();

  const matchedSummaries = companySummaries.filter(
    (s) =>
      cleanQ.includes(s.shortName.toLowerCase()) ||
      cleanQ.includes(s.name.toLowerCase()) ||
      s.shortName.toLowerCase().includes(cleanQ) ||
      s.name.toLowerCase().includes(cleanQ)
  );

  const matchedSummary = matchedSummaries.sort((a, b) => b.shortName.length - a.shortName.length)[0];

  if (!matchedSummary) return null;

  if (matchedSummary.status !== "LIVE") {
    let res = `🏢 **PMS & Work Completion Report: ${matchedSummary.shortName}**\n`;
    res += `• 📂 **Unit / Sheet**: *${matchedSummary.spreadsheetName || matchedSummary.company?.name || matchedSummary.shortName}*\n`;
    res += `• ⚠️ **Endpoint Status**: *${matchedSummary.error || "Web app configuration error"}*\n\n`;
    res += `━━━━━━━━━━━━━━━━━━━━\n`;
    res += `ℹ️ **Google Apps Script Access Notice**:\n`;
    res += `The web script for **${matchedSummary.shortName}** returned *${matchedSummary.error || "403 Forbidden"}*.\n`;
    res += `To view live tasks and completion analytics for this company in the chatbot:\n`;
    res += `1. Open the Google Apps Script project for **${matchedSummary.shortName}**.\n`;
    res += `2. Click **Deploy > Manage Deployments**.\n`;
    res += `3. Click **Edit (pencil icon)**, and ensure **Who has access** is set to **"Anyone"**.\n`;
    res += `4. Click **Deploy**. The chatbot will then automatically sync live audit records!\n\n`;
    res += `[ACTION_CHIPS:Overall work completion analysis|📊 All Companies;Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date]`;
    return res;
  }

  let compTasks = allTasks.filter((t) => t.companyId === matchedSummary.company.id);

  // Filter company tasks by month if specified
  const rawMonthQ = monthQuery || query || "";
  const { filtered: monthTasks, monthSpec } = filterTasksByMonthIfRequested(compTasks, rawMonthQ);
  if (monthSpec) {
    compTasks = monthTasks;
  }
  const monthLabel = monthSpec ? ` — ${monthSpec.label || monthSpec.monthName}` : "";

  const onDate = compTasks.filter((t) => t.completionType === "ON_DATE");
  const beforeTarget = compTasks.filter((t) => t.completionType === "BEFORE_TARGET");
  const afterTarget = compTasks.filter((t) => t.completionType === "AFTER_TARGET");
  const pendingOverdue = compTasks.filter((t) => t.completionType === "PENDING_OVERDUE");
  const pendingUpcoming = compTasks.filter((t) => t.completionType === "PENDING_UPCOMING");
  const blankTarget = compTasks.filter((t) => t.completionType === "BLANK_TARGET");

  let res = `🏢 **Work Completion Report: ${matchedSummary.shortName}${monthLabel}**\n`;
  res += `• 📂 **Spreadsheet**: *${matchedSummary.spreadsheetName}* | 📑 Sheet: *${matchedSummary.sheetName}*\n`;
  res += `• 📊 **Total Audit Tasks**: **${compTasks.length} tasks**\n`;
  res += `• 🎯 **Completed On Target Date**: **${onDate.length} tasks**\n`;
  res += `• ⚡ **Completed Before Target**: **${beforeTarget.length} tasks** (Ahead of schedule)\n`;
  res += `• ⚠️ **Completed After Target**: **${afterTarget.length} tasks** (Delayed)\n`;
  res += `• ⏳ **In Progress / Overdue**: **${pendingOverdue.length} overdue**, **${pendingUpcoming.length} upcoming**\n`;
  res += `• 📝 **Target Date Blank**: **${blankTarget.length} tasks**\n\n`;

  if (afterTarget.length > 0) {
    res += `━━━━━━━━━━━━━━━━━━━━\n`;
    res += `⚠️ **Delayed Tasks Completed Past Deadline**:\n`;
    afterTarget.slice(0, 6).forEach((t, i) => {
      res += `  ${i + 1}. **${t.particulars.slice(0, 75)}**\n`;
      res += `     • Incharge: **${t.personIncharge}** | Target: ${formatDisplayDate(t.targetDate)} | Done: ${formatDisplayDate(t.actualDate)} (+${t.diffDays} days)\n`;
    });
  }

  if (beforeTarget.length > 0) {
    res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
    res += `⚡ **Early Tasks Completed Ahead of Deadline**:\n`;
    beforeTarget.slice(0, 6).forEach((t, i) => {
      res += `  ${i + 1}. **${t.particulars.slice(0, 75)}**\n`;
      res += `     • Incharge: **${t.personIncharge}** | Target: ${formatDisplayDate(t.targetDate)} | Done: ${formatDisplayDate(t.actualDate)} (${Math.abs(t.diffDays)} days ahead)\n`;
    });
  }

  res += `\n━━━━━━━━━━━━━━━━━━━━\n`;
  res += `[ACTION_CHIPS:Completed on date report|🎯 Completed On Date;Completed before target date report|⚡ Before Target Date;Completed after target date report|⚠️ After Target Date;Download completion report|📥 Download Excel]\n\n`;
  res += `[DOWNLOAD_COMPANY_AUDIT_EXCEL:${matchedSummary.company.id}]\n[DOWNLOAD_COMPANY_AUDIT_PDF:${matchedSummary.company.id}]`;

  return res;
}

// --- EXCEL & PDF EXPORTERS ---

/**
 * Multi-Tab Styled Excel Exporter
 */
export async function exportCompanyCompletionToExcel(filterType = "ALL", companyIdOrQuery = null, monthSpec = null) {
  const data = await fetchAllCompanyAuditData();
  const { allTasks = [], companySummaries = [] } = data;

  let cleanFilterType = filterType || "ALL";
  let targetMonth = monthSpec;

  if (typeof cleanFilterType === "string" && cleanFilterType.includes(":")) {
    const parts = cleanFilterType.split(":");
    cleanFilterType = parts[0];
    targetMonth = targetMonth || parts[1];
  }

  let tasksToExport = allTasks;
  if (companyIdOrQuery && companyIdOrQuery !== "ALL") {
    const num = Number(companyIdOrQuery);
    if (!isNaN(num) && num > 0) {
      tasksToExport = allTasks.filter((t) => t.companyId === num);
    } else {
      const q = String(companyIdOrQuery).toLowerCase();
      const mSpec = parseTargetMonthFromQuery(q);
      if (mSpec && !mSpec.isAllMonths) {
        targetMonth = targetMonth || mSpec;
      } else {
        tasksToExport = allTasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
      }
    }
  }

  if (targetMonth) {
    const { filtered } = filterTasksByMonthIfRequested(tasksToExport, targetMonth);
    tasksToExport = filtered;
  }

  if (cleanFilterType === "ON_DATE") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "ON_DATE");
  } else if (cleanFilterType === "BEFORE_TARGET") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "BEFORE_TARGET");
  } else if (cleanFilterType === "AFTER_TARGET") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "AFTER_TARGET");
  } else if (
    cleanFilterType === "PENDING_OVERDUE" ||
    cleanFilterType === "OVERDUE_BLANK" ||
    cleanFilterType === "TARGET_CROSSED_BLANK_ACTUAL"
  ) {
    tasksToExport = tasksToExport.filter(
      (t) => t.completionType === "PENDING_OVERDUE" || (t.targetDate && !t.actualDate && t.targetDate < new Date())
    );
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Agrawal Jain & Co. ERP";
  workbook.created = new Date();

  // Tab 1: Executive Summary & Company Tally
  const summarySheet = workbook.addWorksheet("Executive Summary", { views: [{ showGridLines: true }] });
  summarySheet.columns = [
    { header: "Sr.", key: "sr", width: 6 },
    { header: "Company Name", key: "name", width: 32 },
    { header: "Status", key: "status", width: 14 },
    { header: "Total Tasks", key: "total", width: 14 },
    { header: "On Date (Exact)", key: "onDate", width: 16 },
    { header: "Before Target (Early)", key: "beforeTarget", width: 20 },
    { header: "After Target (Delayed)", key: "afterTarget", width: 20 },
    { header: "Pending Overdue", key: "pendingOverdue", width: 18 },
    { header: "Pending Upcoming", key: "pendingUpcoming", width: 18 },
    { header: "Blank Target Date", key: "blankTarget", width: 18 },
  ];

  // Header Banner
  summarySheet.spliceRows(1, 0, [], []);
  summarySheet.mergeCells("A1:J1");
  const ban1 = summarySheet.getCell("A1");
  ban1.value = "AGRAWAL JAIN & CO. — MULTI-COMPANY WORK COMPLETION AUDIT";
  ban1.font = { bold: true, size: 14, color: { argb: "FFFFFF" }, name: "Segoe UI" };
  ban1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "1E3A8A" } };
  ban1.alignment = { vertical: "middle", horizontal: "center" };
  summarySheet.getRow(1).height = 30;

  summarySheet.mergeCells("A2:J2");
  const ban2 = summarySheet.getCell("A2");
  ban2.value = `Generated: ${new Date().toLocaleString("en-IN")} | Scope: ${filterType} | Total Tasks: ${tasksToExport.length}`;
  ban2.font = { size: 10, italic: true, color: { argb: "FFFFFF" }, name: "Segoe UI" };
  ban2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "3B82F6" } };
  ban2.alignment = { vertical: "middle", horizontal: "center" };
  summarySheet.getRow(2).height = 20;

  const headerRow = summarySheet.getRow(3);
  headerRow.font = { bold: true, color: { argb: "FFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "1F2937" } };

  companySummaries.forEach((s, idx) => {
    const row = summarySheet.addRow({
      sr: idx + 1,
      name: s.shortName,
      status: s.status,
      total: s.total,
      onDate: s.onDateCount,
      beforeTarget: s.beforeTargetCount,
      afterTarget: s.afterTargetCount,
      pendingOverdue: s.pendingOverdueCount,
      pendingUpcoming: s.pendingUpcomingCount,
      blankTarget: s.blankTargetCount,
    });
    if (idx % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "F3F4F6" } };
    }
  });

  // Tab 2: Detailed Task List
  const detailSheet = workbook.addWorksheet(
    cleanFilterType === "ON_DATE"
      ? "Completed On Date"
      : cleanFilterType === "BEFORE_TARGET"
      ? "Completed Before Target"
      : cleanFilterType === "AFTER_TARGET"
      ? "Completed After Target"
      : cleanFilterType === "PENDING_OVERDUE" || cleanFilterType === "OVERDUE_BLANK"
      ? "Target Crossed Actual Blank"
      : "Audit Tasks Register",
    { views: [{ showGridLines: true }] }
  );

  detailSheet.columns = [
    { header: "Sr.", key: "sr", width: 6 },
    { header: "Company", key: "company", width: 22 },
    { header: "Task S.No", key: "sNo", width: 12 },
    { header: "Audit Particulars / Procedure", key: "particulars", width: 44 },
    { header: "Department", key: "department", width: 18 },
    { header: "Incharge Person", key: "personIncharge", width: 22 },
    { header: "Team / To Be Done By", key: "toBeDoneBy", width: 20 },
    { header: "Target Date", key: "targetDate", width: 14 },
    { header: "Actual Date", key: "actualDate", width: 14 },
    { header: "Variance / Days Overdue", key: "diffDays", width: 22 },
    { header: "Completion Status", key: "status", width: 22 },
  ];

  detailSheet.spliceRows(1, 0, [], []);
  detailSheet.mergeCells("A1:K1");
  const dBan1 = detailSheet.getCell("A1");
  dBan1.value = `AGRAWAL JAIN & CO. — WORK COMPLETION REGISTER (${filterType.replace(/_/g, " ")})`;
  dBan1.font = { bold: true, size: 14, color: { argb: "FFFFFF" }, name: "Segoe UI" };
  dBan1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cleanFilterType === "PENDING_OVERDUE" ? "B91C1C" : "0F766E" } };
  dBan1.alignment = { vertical: "middle", horizontal: "center" };
  detailSheet.getRow(1).height = 30;

  detailSheet.mergeCells("A2:K2");
  const dBan2 = detailSheet.getCell("A2");
  dBan2.value = `Total Records Exported: ${tasksToExport.length} | Generated: ${new Date().toLocaleString("en-IN")}`;
  dBan2.font = { size: 10, italic: true, color: { argb: "FFFFFF" }, name: "Segoe UI" };
  dBan2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cleanFilterType === "PENDING_OVERDUE" ? "DC2626" : "14B8A6" } };
  dBan2.alignment = { vertical: "middle", horizontal: "center" };
  detailSheet.getRow(2).height = 20;

  const dHeaderRow = detailSheet.getRow(3);
  dHeaderRow.font = { bold: true, color: { argb: "FFFFFF" } };
  dHeaderRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "1F2937" } };

  tasksToExport.forEach((t, idx) => {
    let varianceLabel = "-";
    if (t.diffDays !== null) {
      if (t.completionType === "PENDING_OVERDUE" || (!t.actualDate && t.targetDate)) {
        varianceLabel = `+${t.diffDays} days OVERDUE (Crossed)`;
      } else if (t.diffDays === 0) {
        varianceLabel = "0 (Exact)";
      } else if (t.diffDays < 0) {
        varianceLabel = `${Math.abs(t.diffDays)} days early`;
      } else {
        varianceLabel = `+${t.diffDays} days delay`;
      }
    }

    const row = detailSheet.addRow({
      sr: idx + 1,
      company: t.shortName,
      sNo: t.sNo,
      particulars: t.particulars,
      department: t.department,
      personIncharge: t.personIncharge,
      toBeDoneBy: t.toBeDoneBy,
      targetDate: formatDisplayDate(t.targetDate),
      actualDate: formatDisplayDate(t.actualDate),
      diffDays: varianceLabel,
      status: t.completionType.replace(/_/g, " "),
    });

    if (t.completionType === "ON_DATE") {
      row.getCell("status").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "D1FAE5" } };
    } else if (t.completionType === "BEFORE_TARGET") {
      row.getCell("status").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "E0E7FF" } };
    } else if (t.completionType === "AFTER_TARGET") {
      row.getCell("status").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FEE2E2" } };
    } else if (t.completionType === "PENDING_OVERDUE") {
      row.getCell("status").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FEE2E2" } };
    }

    if (idx % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "F9FAFB" } };
    }
  });

  // Tab 3 & 4 for PENDING_OVERDUE: Department Breakdown & Team Accountability
  if (cleanFilterType === "PENDING_OVERDUE" || cleanFilterType === "OVERDUE_BLANK") {
    // Tab 3: Department Breakdown
    const deptSheet = workbook.addWorksheet("Department Breakdown", { views: [{ showGridLines: true }] });
    deptSheet.columns = [
      { header: "Sr.", key: "sr", width: 6 },
      { header: "Department", key: "department", width: 24 },
      { header: "Overdue Tasks Count", key: "total", width: 20 },
      { header: "Companies Lagging", key: "companies", width: 35 },
      { header: "Team In-Charge Staff", key: "incharges", width: 35 },
    ];
    deptSheet.spliceRows(1, 0, [], []);
    deptSheet.mergeCells("A1:E1");
    const depBan = deptSheet.getCell("A1");
    depBan.value = "DEPARTMENT-WISE OVERDUE PMS TASKS (TARGET CROSSED & ACTUAL BLANK)";
    depBan.font = { bold: true, size: 13, color: { argb: "FFFFFF" }, name: "Segoe UI" };
    depBan.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "B91C1C" } };
    depBan.alignment = { vertical: "middle", horizontal: "center" };
    deptSheet.getRow(1).height = 28;

    const deptHeader = deptSheet.getRow(3);
    deptHeader.font = { bold: true, color: { argb: "FFFFFF" } };
    deptHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "1F2937" } };

    const deptAgg = new Map();
    tasksToExport.forEach((t) => {
      const d = t.department || "General";
      if (!deptAgg.has(d)) deptAgg.set(d, { total: 0, companies: new Set(), incharges: new Set() });
      const item = deptAgg.get(d);
      item.total += 1;
      item.companies.add(t.shortName);
      if (t.personIncharge && t.personIncharge !== "-" && t.personIncharge !== "Unassigned") {
        item.incharges.add(t.personIncharge);
      }
    });

    Array.from(deptAgg.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .forEach(([dName, dData], idx) => {
        const r = deptSheet.addRow({
          sr: idx + 1,
          department: dName,
          total: dData.total,
          companies: Array.from(dData.companies).join(", "),
          incharges: Array.from(dData.incharges).join(", ") || "Unassigned",
        });
        if (idx % 2 === 1) r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "F9FAFB" } };
      });

    // Tab 4: Team Accountability
    const teamSheet = workbook.addWorksheet("Team Accountability", { views: [{ showGridLines: true }] });
    teamSheet.columns = [
      { header: "Sr.", key: "sr", width: 6 },
      { header: "Staff Member (In-Charge)", key: "name", width: 25 },
      { header: "Role / Assigned Team", key: "role", width: 22 },
      { header: "Overdue Tasks Count", key: "total", width: 20 },
      { header: "Max Delay (Days)", key: "maxDelay", width: 16 },
      { header: "Companies", key: "companies", width: 30 },
      { header: "Departments", key: "departments", width: 30 },
    ];
    teamSheet.spliceRows(1, 0, [], []);
    teamSheet.mergeCells("A1:G1");
    const tBan = teamSheet.getCell("A1");
    tBan.value = "TEAM ACCOUNTABILITY: STAFF IN-CHARGE OF OVERDUE AUDIT TASKS";
    tBan.font = { bold: true, size: 13, color: { argb: "FFFFFF" }, name: "Segoe UI" };
    tBan.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "991B1B" } };
    tBan.alignment = { vertical: "middle", horizontal: "center" };
    teamSheet.getRow(1).height = 28;

    const teamHeader = teamSheet.getRow(3);
    teamHeader.font = { bold: true, color: { argb: "FFFFFF" } };
    teamHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "1F2937" } };

    const teamAgg = new Map();
    tasksToExport.forEach((t) => {
      const p = t.personIncharge && t.personIncharge !== "-" && t.personIncharge !== "Unassigned" ? t.personIncharge : (t.toBeDoneBy || "Unassigned");
      if (!teamAgg.has(p)) teamAgg.set(p, { total: 0, role: t.toBeDoneBy || "-", companies: new Set(), departments: new Set(), maxDelay: 0 });
      const item = teamAgg.get(p);
      item.total += 1;
      item.companies.add(t.shortName);
      item.departments.add(t.department || "General");
      item.maxDelay = Math.max(item.maxDelay, t.diffDays || 0);
    });

    Array.from(teamAgg.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .forEach(([pName, pData], idx) => {
        const r = teamSheet.addRow({
          sr: idx + 1,
          name: pName,
          role: pData.role,
          total: pData.total,
          maxDelay: `+${pData.maxDelay} days`,
          companies: Array.from(pData.companies).join(", "),
          departments: Array.from(pData.departments).join(", "),
        });
        if (idx % 2 === 1) r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "F9FAFB" } };
      });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `AJC_Work_Completion_Report_${filterType}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  saveAs(new Blob([buffer], { type: "application/octet-stream" }), filename);
  return filename;
}

/**
 * Styled PDF Exporter
 */
export async function exportCompanyCompletionToPdf(filterType = "ALL", companyIdOrQuery = null) {
  const data = await fetchAllCompanyAuditData();
  const { allTasks = [] } = data;

  let tasksToExport = allTasks;
  if (companyIdOrQuery && companyIdOrQuery !== "ALL") {
    const num = Number(companyIdOrQuery);
    if (!isNaN(num) && num > 0) {
      tasksToExport = allTasks.filter((t) => t.companyId === num);
    } else {
      const q = String(companyIdOrQuery).toLowerCase();
      tasksToExport = allTasks.filter((t) => t.companyName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q));
    }
  }

  const cleanFilterType = String(filterType || "ALL").toUpperCase();
  if (cleanFilterType === "ON_DATE") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "ON_DATE");
  } else if (cleanFilterType === "BEFORE_TARGET") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "BEFORE_TARGET");
  } else if (cleanFilterType === "AFTER_TARGET") {
    tasksToExport = tasksToExport.filter((t) => t.completionType === "AFTER_TARGET");
  } else if (
    cleanFilterType === "PENDING_OVERDUE" ||
    cleanFilterType === "OVERDUE_BLANK" ||
    cleanFilterType === "TARGET_CROSSED_BLANK_ACTUAL"
  ) {
    tasksToExport = tasksToExport
      .filter((t) => t.completionType === "PENDING_OVERDUE" || (t.targetDate && !t.actualDate && t.targetDate < new Date()))
      .sort((a, b) => (b.diffDays || 0) - (a.diffDays || 0));
  }

  const isOverdueBlank =
    cleanFilterType === "PENDING_OVERDUE" ||
    cleanFilterType === "OVERDUE_BLANK" ||
    cleanFilterType === "TARGET_CROSSED_BLANK_ACTUAL";

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "A4" });

  if (isOverdueBlank) {
    // High-urgency Dark Crimson banner for Overdue Blank tasks
    doc.setFillColor(153, 27, 27);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 50, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("AGRAWAL JAIN & CO. — OVERDUE AUDIT TASKS (TARGET CROSSED & ACTUAL DATE BLANK)", 30, 28);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Category: TARGET CROSSED & ACTUAL DATE NOT FILLED | Total Overdue Tasks: ${tasksToExport.length} | Generated: ${new Date().toLocaleString("en-IN")}`, 30, 42);

    const tableHead = [["Sr.", "Company", "Department", "Audit Particulars / Procedure", "Incharge Person", "Assigned Team / Doer", "Target Date", "Actual Date", "Days Overdue"]];
    const tableData = tasksToExport.slice(0, 300).map((t, idx) => [
      idx + 1,
      t.shortName,
      t.department || "General",
      t.particulars.length > 44 ? `${t.particulars.slice(0, 42)}...` : t.particulars,
      t.personIncharge && t.personIncharge !== "-" && t.personIncharge !== "Unassigned" ? t.personIncharge : "Unassigned",
      t.toBeDoneBy || "-",
      formatDisplayDate(t.targetDate),
      "NOT FILLED (BLANK)",
      t.diffDays !== null ? `+${t.diffDays} Days Overdue` : "Overdue",
    ]);

    autoTable(doc, {
      startY: 60,
      head: tableHead,
      body: tableData,
      theme: "striped",
      headStyles: { fillColor: [185, 28, 28], textColor: 255, fontStyle: "bold", fontSize: 8 },
      bodyStyles: { fontSize: 7, textColor: 30 },
      alternateRowStyles: { fillColor: [254, 242, 242] },
      margin: { left: 25, right: 25 },
    });
  } else {
    doc.setFillColor(30, 58, 138);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 50, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("AGRAWAL JAIN & CO. — WORK COMPLETION REPORT", 40, 30);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Category: ${filterType.replace(/_/g, " ")} | Total Records: ${tasksToExport.length} | Generated: ${new Date().toLocaleString("en-IN")}`, 40, 44);

    const tableHead = [["Sr.", "Company", "S.No", "Particulars", "Department", "Incharge", "Target", "Actual", "Variance", "Status"]];
    const tableData = tasksToExport.slice(0, 300).map((t, idx) => [
      idx + 1,
      t.shortName,
      t.sNo,
      t.particulars.length > 50 ? `${t.particulars.slice(0, 48)}...` : t.particulars,
      t.department,
      t.personIncharge,
      formatDisplayDate(t.targetDate),
      formatDisplayDate(t.actualDate),
      t.diffDays !== null ? (t.diffDays === 0 ? "On Date" : t.diffDays < 0 ? `${Math.abs(t.diffDays)}d Early` : `+${t.diffDays}d Late`) : "-",
      t.completionType.replace(/_/g, " "),
    ]);

    autoTable(doc, {
      startY: 60,
      head: tableHead,
      body: tableData,
      theme: "striped",
      headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: "bold", fontSize: 8 },
      bodyStyles: { fontSize: 7, textColor: 30 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 30, right: 30 },
    });
  }

  const filename = isOverdueBlank
    ? `AJC_Target_Crossed_Actual_Blank_Report_${new Date().toISOString().slice(0, 10)}.pdf`
    : `AJC_Work_Completion_Report_${filterType}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
  return filename;
}


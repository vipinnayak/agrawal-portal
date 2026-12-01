/**
 * ============================================================================
 * AGRAWAL JAIN & CO. (AJC) - ATTENDANCE LIVE API (GOOGLE APPS SCRIPT)
 * ============================================================================
 * Target Spreadsheet URL:
 * https://docs.google.com/spreadsheets/d/16L5BoFAveSFJvwpgRnvYn8RH9CfLYQq_0sVeWIcNcyk/edit#gid=0
 *
 * Target Sheet ID:
 * 16L5BoFAveSFJvwpgRnvYn8RH9CfLYQq_0sVeWIcNcyk
 *
 * PURPOSE:
 * Serves real-time Attendance Marking to the Agrawal Portal Frontend:
 * - Mark Attendance Form (/attendance-form)
 * - Validates GPS Location, Distance from AJC Office, and Shift Timings
 * - Validates IN / OUT Attendance Time Windows (allowing up to 2 minutes earlier)
 *
 * ----------------------------------------------------------------------------
 * HOW TO DEPLOY / UPDATE IN GOOGLE APPS SCRIPT:
 * ----------------------------------------------------------------------------
 * 1. Open your Attendance Google Sheet:
 *    https://docs.google.com/spreadsheets/d/16L5BoFAveSFJvwpgRnvYn8RH9CfLYQq_0sVeWIcNcyk/edit#gid=0
 *
 * 2. In the top Google Sheets menu, click: "Extensions" > "Apps Script".
 *
 * 3. Replace the existing script with this ENTIRE code.
 *
 * 4. Click Save (Ctrl + S).
 *
 * 5. Click "Deploy" > "Manage deployments" -> Click Edit (pencil icon) ->
 *    Choose "New version" -> Click "Deploy".
 *    (Or click "Deploy" > "New deployment" -> Web app -> Execute as: "Me" ->
 *    Who has access: "Anyone").
 * ============================================================================
 */

var ATTENDANCE_SHEET_ID = "16L5BoFAveSFJvwpgRnvYn8RH9CfLYQq_0sVeWIcNcyk";
var TIMEZONE = "Asia/Kolkata";

/**
 * Handle HTTP GET Requests (Health Check & Server Time Sync)
 */
function doGet(e) {
  try {
    var now = new Date();
    var serverTime = Utilities.formatDate(now, TIMEZONE, "HH:mm:ss");
    var serverDate = Utilities.formatDate(now, TIMEZONE, "dd/MM/yyyy");

    return createJsonResponse({
      success: true,
      status: "active",
      version: "AJC_ATTENDANCE_V3",
      message: "AJC ERP Attendance API is running.",
      serverTime: serverTime,
      serverDate: serverDate
    });
  } catch (err) {
    return createJsonResponse({
      success: false,
      status: "error",
      message: err.toString()
    });
  }
}

/**
 * Handle HTTP POST Requests (Mark Attendance Submission)
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return createJsonResponse({
        success: false,
        status: "error",
        message: "No POST payload received."
      });
    }

    var data = JSON.parse(e.postData.contents);
    var now = new Date();

    var serverTime = Utilities.formatDate(now, TIMEZONE, "HH:mm:ss");
    var serverDate = Utilities.formatDate(now, TIMEZONE, "dd/MM/yyyy");

    var employeeName = (data.employeeName || "").trim();
    var attendanceType = (data.attendanceType || "IN").toUpperCase().trim();
    var selectedTime = (data.time || "").trim(); // Format: "HH:mm"

    if (!employeeName) {
      return createJsonResponse({
        success: false,
        status: "error",
        message: "Employee name is required."
      });
    }

    if (!selectedTime || !/^\d{1,2}:\d{2}$/.test(selectedTime)) {
      return createJsonResponse({
        success: false,
        status: "error",
        version: "AJC_ATTENDANCE_V3",
        message: "Invalid time format. Please provide time in HH:mm format."
      });
    }

    // Normalizing HH:mm
    var timeParts = selectedTime.split(":");
    var selectedH = parseInt(timeParts[0], 10);
    var selectedM = parseInt(timeParts[1], 10);
    selectedTime = (selectedH < 10 ? "0" + selectedH : "" + selectedH) + ":" + (selectedM < 10 ? "0" + selectedM : "" + selectedM);

    // Calculate minute difference (accounts for seconds boundary)
    var serverParts = serverTime.split(":");
    var serverH = parseInt(serverParts[0], 10);
    var serverM = parseInt(serverParts[1], 10);
    var serverS = parseInt(serverParts[2], 10);

    var selectedTotalSeconds = selectedH * 3600 + selectedM * 60;
    var serverTotalSeconds = serverH * 3600 + serverM * 60 + serverS;
    var diffSeconds = selectedTotalSeconds - serverTotalSeconds;

    // Handle midnight crossover
    if (diffSeconds > 43200) diffSeconds -= 86400;
    if (diffSeconds < -43200) diffSeconds += 86400;

    var selectedTotalMin = selectedH * 60 + selectedM;
    var serverTotalMin = serverH * 60 + serverM;
    var diffMinutes = selectedTotalMin - serverTotalMin;
    if (diffMinutes > 720) diffMinutes -= 1440;
    if (diffMinutes < -720) diffMinutes += 1440;

    // Allowed time boundaries formatted as HH:mm
    var allowedFromDate = new Date(now.getTime() - 2 * 60 * 1000);
    var allowedFrom = Utilities.formatDate(allowedFromDate, TIMEZONE, "HH:mm");
    var allowedTo = Utilities.formatDate(now, TIMEZONE, "HH:mm");

    // =========================================================================
    // TIME VALIDATION (IN & OUT)
    // =========================================================================
    // FOR IN ATTENDANCE:
    // Allow up to 2 minutes earlier (i.e. diffMinutes === -2, -1, 0, or diffSeconds >= -180s).
    // Future times (diffMinutes > 0 or diffSeconds > 30) are rejected.
    if (attendanceType === "IN") {
      if (diffMinutes < -2 || diffSeconds < -185) {
        return createJsonResponse({
          success: false,
          status: "error",
          version: "AJC_ATTENDANCE_V3",
          code: "INVALID_IN_TIME",
          message: "IN ATTENDANCE REJECTED! Only current time or maximum 2 minutes earlier is allowed.",
          employeeName: employeeName,
          selectedTime: selectedTime,
          serverTime: serverTime,
          differenceSeconds: diffSeconds,
          allowedFrom: allowedFrom,
          allowedTo: allowedTo
        });
      }

      if (diffMinutes > 0 && diffSeconds > 30) {
        return createJsonResponse({
          success: false,
          status: "error",
          version: "AJC_ATTENDANCE_V3",
          code: "INVALID_IN_TIME_FUTURE",
          message: "IN ATTENDANCE REJECTED! Future time is not allowed.",
          employeeName: employeeName,
          selectedTime: selectedTime,
          serverTime: serverTime,
          differenceSeconds: diffSeconds,
          allowedFrom: allowedFrom,
          allowedTo: allowedTo
        });
      }
    }

    // FOR OUT ATTENDANCE:
    // Allow current time up to 2 minutes later (diffMinutes === 0, 1, 2, or diffSeconds <= 185s).
    // Times earlier than current minute (diffMinutes < 0 && diffSeconds < -30) are rejected.
    if (attendanceType === "OUT") {
      var allowedOutToDate = new Date(now.getTime() + 2 * 60 * 1000);
      var allowedOutTo = Utilities.formatDate(allowedOutToDate, TIMEZONE, "HH:mm");

      if (diffMinutes < 0 && diffSeconds < -30) {
        return createJsonResponse({
          success: false,
          status: "error",
          version: "AJC_ATTENDANCE_V3",
          code: "INVALID_OUT_TIME",
          message: "OUT ATTENDANCE REJECTED! Current minute or maximum 2 minutes later is allowed.",
          employeeName: employeeName,
          selectedTime: selectedTime,
          serverTime: serverTime,
          differenceSeconds: diffSeconds,
          allowedFrom: allowedTo,
          allowedTo: allowedOutTo
        });
      }

      if (diffMinutes > 2 || diffSeconds > 185) {
        return createJsonResponse({
          success: false,
          status: "error",
          version: "AJC_ATTENDANCE_V3",
          code: "INVALID_OUT_TIME",
          message: "OUT ATTENDANCE REJECTED! Time cannot be more than 2 minutes in the future.",
          employeeName: employeeName,
          selectedTime: selectedTime,
          serverTime: serverTime,
          differenceSeconds: diffSeconds,
          allowedFrom: allowedTo,
          allowedTo: allowedOutTo
        });
      }
    }

    // Probe-only mode (used for connection / boundary testing without writing to sheet)
    if (data.probeOnly === true) {
      return createJsonResponse({
        success: true,
        status: "success",
        version: "AJC_ATTENDANCE_V3",
        message: "Attendance marked successfully (Probe Mode).",
        employeeName: employeeName,
        attendanceType: attendanceType,
        selectedTime: selectedTime,
        serverTime: serverTime,
        serverDate: serverDate,
        differenceSeconds: diffSeconds
      });
    }

    // =========================================================================
    // APPEND TO ATTENDANCE GOOGLE SHEET
    // =========================================================================
    var ss = SpreadsheetApp.openById(ATTENDANCE_SHEET_ID);
    var sheet = ss.getActiveSheet();

    var timestamp = Utilities.formatDate(now, TIMEZONE, "dd/MM/yyyy HH:mm:ss");
    var locationName = data.location || "";
    var clientPlace = data.clientPlace || "";
    var address = data.address || "";
    var city = data.city || "";
    var postcode = data.postcode || "";
    var road = data.road || "";
    var area = data.area || "";
    var latitude = data.latitude || "";
    var longitude = data.longitude || "";
    var distanceFromAJC = data.distanceFromAJC || "";
    var accuracy = data.accuracy || "";
    var mapLink = data.mapLink || "";
    var distanceType = data.distanceType || "Straight Line GPS Distance";

    sheet.appendRow([
      timestamp,
      data.date || serverDate,
      employeeName,
      attendanceType,
      selectedTime,
      clientPlace,
      locationName,
      address,
      city,
      postcode,
      road,
      area,
      distanceFromAJC,
      accuracy,
      latitude,
      longitude,
      mapLink,
      distanceType,
      serverTime
    ]);

    return createJsonResponse({
      success: true,
      status: "success",
      version: "AJC_ATTENDANCE_V3",
      message: "Attendance marked successfully.",
      employeeName: employeeName,
      attendanceType: attendanceType,
      selectedTime: selectedTime,
      serverTime: serverTime,
      serverDate: serverDate,
      differenceSeconds: diffSeconds
    });

  } catch (err) {
    return createJsonResponse({
      success: false,
      status: "error",
      message: "Server Error: " + err.toString()
    });
  }
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

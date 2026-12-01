
import React, {
  useEffect,
  useState,
  useRef,
  useCallback
} from "react";

import "./AttendanceForm.css";

// ==========================================
// API URLS
// ==========================================

// NEW ATTENDANCE API
const ATTENDANCE_API =
  "https://script.google.com/macros/s/AKfycbzWBQFK9CVBGaQQd7meNRgkVMBX1O7hTj2dPGPEVqR78IPEPBLTxnWZPx8hxQkbwNss/exec";

// EXISTING EMPLOYEE DROPDOWN API
const EMPLOYEE_API =
  "https://script.google.com/macros/s/AKfycbx_prCPCYi3OfDUvXX5dbW319gAbqaK9NwVuGmjzk7E_1hu6pk4PZvBED0acUZ7NvvXOg/exec";

// ==========================================
// AJC OFFICE LOCATION
// ==========================================

const AJC_OFFICE = {
  latitude: 21.233827,
  longitude: 81.649594
};

// ==========================================
// DATE AND TIME HELPERS
// ==========================================

const getCurrentTime = () => {
  const now = new Date();

  return (
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0")
  );
};

const getCurrentDate = () => {
  return new Date().toLocaleDateString("en-GB");
};

const getAttendanceType = () => {
  return new Date().getHours() >= 16 ? "OUT" : "IN";
};

const addMinutes = (time, minutes) => {
  const [hours, mins] = time.split(":").map(Number);

  const total =
    (hours * 60 + mins + minutes + 1440) % 1440;

  return (
    String(Math.floor(total / 60)).padStart(2, "0") +
    ":" +
    String(total % 60).padStart(2, "0")
  );
};

// ==========================================
// DISTANCE CALCULATION
// ==========================================

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;

  const toRad = value => value * Math.PI / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;

  const c =
    2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

// ==========================================
// MAIN COMPONENT
// ==========================================

function AttendanceForm() {

  // ==========================================
  // STATES
  // ==========================================

  const [location, setLocation] = useState(
    "Fetching Location..."
  );

  const [locationDetails, setLocationDetails] =
    useState(null);

  const [mapUrl, setMapUrl] = useState("");

  const [coords, setCoords] = useState(null);

  const [accuracy, setAccuracy] = useState(null);

  const [employeeList, setEmployeeList] = useState([]);

  const [loading, setLoading] = useState(false);

  const [locationLoading, setLocationLoading] =
    useState(true);

  const [currentTime, setCurrentTime] =
    useState(getCurrentTime());

  const [timeManuallyChanged, setTimeManuallyChanged] =
    useState(false);

  const [formData, setFormData] = useState({
    date: getCurrentDate(),
    employeeName: "",
    time: getCurrentTime(),
    attendanceType: getAttendanceType(),
    clientPlace: ""
  });

  // ==========================================
  // REFS
  // ==========================================

  const watchIdRef = useRef(null);

  const timeoutIdRef = useRef(null);

  const bestPositionRef = useRef(null);

  const requestIdRef = useRef(0);

  // ==========================================
  // LIVE CLOCK AND AUTOMATIC TIME
  // ==========================================

  useEffect(() => {

    const updateClock = () => {

      const now = getCurrentTime();

      setCurrentTime(now);

      // AUTOMATICALLY FILL CURRENT TIME
      // UNLESS EMPLOYEE MANUALLY CHANGES IT

      if (!timeManuallyChanged) {

        setFormData(prev => ({
          ...prev,
          time: now
        }));

      }

    };

    updateClock();

    const timer = setInterval(updateClock, 1000);

    return () => clearInterval(timer);

  }, [timeManuallyChanged]);

  // ==========================================
  // FRONTEND TIME VALIDATION
  // FINAL VALIDATION IS DONE BY SERVER
  // ==========================================

  const getTimeValidation = (selectedTime) => {

    if (!selectedTime) {
      return { valid: false, message: "Please select an attendance time." };
    }

    const actualCurrentTime = getCurrentTime();
    const [sh, sm] = selectedTime.split(":").map(Number);
    const [ch, cm] = actualCurrentTime.split(":").map(Number);

    const selectedMinutes = sh * 60 + sm;
    const currentMinutes = ch * 60 + cm;

    let difference = selectedMinutes - currentMinutes;

    // Handle crossing midnight.
    if (difference > 720) difference -= 1440;
    if (difference < -720) difference += 1440;

    if (formData.attendanceType === "IN") {
      if (difference < -2) {
        return {
          valid: false,
          message: "IN attendance rejected! You cannot select a time more than 2 minutes earlier than the current time. Please select the current time or a time within the last 2 minutes."
        };
      }

      if (difference > 0) {
        return {
          valid: false,
          message: "IN attendance cannot be marked using a future time. Please select the current time or a time within the last 2 minutes."
        };
      }

      return { valid: true, message: "" };
    }

    if (difference < 0) {
      return {
        valid: false,
        message: "OUT attendance cannot use an earlier time. Please select the current time or a time up to 2 minutes later."
      };
    }

    if (difference > 2) {
      return {
        valid: false,
        message: "OUT attendance rejected! You cannot select a time more than 2 minutes later than the current time."
      };
    }

    return { valid: true, message: "" };

  };

  const timeValidation = getTimeValidation(formData.time);

  // ==========================================
  // TIME PICKER LIMITS
  // ==========================================

  const getMinimumTime = () => {

    if (formData.attendanceType === "IN") {
      return addMinutes(currentTime, -2);
    }

    return currentTime;

  };

  const getMaximumTime = () => {

    if (formData.attendanceType === "IN") {
      return currentTime;
    }

    return addMinutes(currentTime, 2);

  };

  // ==========================================
  // FETCH EMPLOYEE NAMES
  // ==========================================

  useEffect(() => {

    fetch(EMPLOYEE_API)

      .then(res => {

        if (!res.ok) {
          throw new Error("Employee API unavailable.");
        }

        return res.json();

      })

      .then(data => {

        if (Array.isArray(data)) {

          setEmployeeList(data);

        } else if (Array.isArray(data.employeeNames)) {

          setEmployeeList(data.employeeNames);

        } else {

          console.error("Invalid employee list response:", data);

        }

      })

      .catch(err => {

        console.error("Employee Fetch Error:", err);

      });

  }, []);

  // ==========================================
  // STOP GPS TRACKING
  // ==========================================

  const stopLocationTracking = useCallback(() => {

    if (watchIdRef.current !== null) {

      navigator.geolocation.clearWatch(
        watchIdRef.current
      );

      watchIdRef.current = null;

    }

    if (timeoutIdRef.current !== null) {

      clearTimeout(timeoutIdRef.current);

      timeoutIdRef.current = null;

    }

  }, []);

  // ==========================================
  // REVERSE GEOCODING
  // ==========================================

  const reverseGeocode = async (lat, lng, acc) => {

    const distance = calculateDistance(
      AJC_OFFICE.latitude,
      AJC_OFFICE.longitude,
      lat,
      lng
    );

    try {

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`
      );

      if (!response.ok) {
        throw new Error("Address lookup failed");
      }

      const data = await response.json();

      const addr = data.address || {};

      const road =
        addr.road ||
        addr.street ||
        addr.pedestrian ||
        addr.residential ||
        addr.footway ||
        "Not Available";

      const area =
        addr.neighbourhood ||
        addr.suburb ||
        addr.residential ||
        addr.quarter ||
        addr.village ||
        "Not Available";

      const city =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.village ||
        addr.city_district ||
        "Not Available";

      const postcode =
        addr.postcode || "Not Available";

      const fullLocation = `
CITY: ${city}
PIN CODE: ${postcode}
ROAD: ${road}
AREA: ${area}

DISTANCE FROM AJC OFFICE: ${distance.toFixed(2)} KM

GPS ACCURACY: ±${acc} METRES
      `.trim();

      return {

        city,
        postcode,
        road,
        area,

        address: [
          road,
          area,
          city,
          postcode
        ].filter(Boolean).join(", "),

        latitude: lat,
        longitude: lng,

        distanceFromAJC: distance.toFixed(2),

        accuracy: acc,

        mapLink:
          `https://www.google.com/maps?q=${lat},${lng}`,

        fullLocation

      };

    } catch (error) {

      console.error("Reverse Geocoding Error:", error);

      return {

        city: "Not Available",
        postcode: "Not Available",
        road: "Not Available",
        area: "Not Available",

        address: "Address Not Available",

        latitude: lat,
        longitude: lng,

        distanceFromAJC: distance.toFixed(2),

        accuracy: acc,

        mapLink:
          `https://www.google.com/maps?q=${lat},${lng}`,

        fullLocation: `
CITY: Not Available
PIN CODE: Not Available
ROAD: Not Available
AREA: Not Available

DISTANCE FROM AJC OFFICE: ${distance.toFixed(2)} KM

GPS ACCURACY: ±${acc} METRES
        `.trim()

      };

    }

  };

  // ==========================================
  // APPLY GPS POSITION
  // ==========================================

  const applyPosition = useCallback(async (position) => {

    const requestId = ++requestIdRef.current;

    const lat = position.coords.latitude;

    const lng = position.coords.longitude;

    const acc = Math.round(position.coords.accuracy);

    setCoords({ lat, lng });

    setAccuracy(acc);

    setMapUrl(
      `https://www.google.com/maps?q=${lat},${lng}&z=18&output=embed`
    );

    setLocation("Getting actual address...");

    const details = await reverseGeocode(lat, lng, acc);

    if (requestId !== requestIdRef.current) {
      return;
    }

    setLocationDetails(details);

    setLocation(details.fullLocation);

    setLocationLoading(false);

  }, []);

  // ==========================================
  // FETCH PRECISE LOCATION
  // ==========================================

  const fetchPreciseLocation = useCallback(() => {

    if (!navigator.geolocation) {

      setLocation("Geolocation not supported");

      setLocationLoading(false);

      return;

    }

    requestIdRef.current++;

    stopLocationTracking();

    bestPositionRef.current = null;

    setCoords(null);

    setAccuracy(null);

    setLocationDetails(null);

    setMapUrl("");

    setLocationLoading(true);

    setLocation("Fetching Location...");

    const onSuccess = (position) => {

      const currentAccuracy = position.coords.accuracy;

      if (
        !bestPositionRef.current ||
        currentAccuracy < bestPositionRef.current.coords.accuracy
      ) {

        bestPositionRef.current = position;

      }

      // ACCEPT GOOD GPS ACCURACY

      if (currentAccuracy <= 15) {

        bestPositionRef.current = position;

        stopLocationTracking();

        applyPosition(position);

      }

    };

    const onError = (error) => {

      console.error("GPS Error:", error);

      if (!bestPositionRef.current) {

        if (error.code === 1) {

          setLocation("Location Permission Denied");

        } else {

          setLocation("Unable to retrieve location");

        }

        setLocationLoading(false);

      }

    };

    try {

      watchIdRef.current =
        navigator.geolocation.watchPosition(
          onSuccess,
          onError,
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
          }
        );

    } catch (error) {

      console.error(error);

      setLocation("Unable to retrieve location");

      setLocationLoading(false);

      return;

    }

    // AFTER 10 SECONDS USE BEST AVAILABLE GPS POSITION

    timeoutIdRef.current = setTimeout(() => {

      const bestPosition = bestPositionRef.current;

      stopLocationTracking();

      if (bestPosition) {

        applyPosition(bestPosition);

      } else {

        setLocation(
          "Unable to get GPS location. Please retry."
        );

        setLocationLoading(false);

      }

    }, 10000);

  }, [applyPosition, stopLocationTracking]);

  // ==========================================
  // AUTOMATIC LOCATION ON PAGE LOAD
  // ==========================================

  useEffect(() => {

    fetchPreciseLocation();

    return () => {

      stopLocationTracking();

    };

  }, [fetchPreciseLocation, stopLocationTracking]);

  // ==========================================
  // HANDLE INPUT
  // ==========================================

  const handleChange = (e) => {

    const { name, value } = e.target;

    if (name === "time") {

      setTimeManuallyChanged(true);

    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

  };

  // ==========================================
  // CHANGE ATTENDANCE TYPE
  // ==========================================

  const changeAttendanceType = (type) => {

    setTimeManuallyChanged(false);

    setFormData(prev => ({
      ...prev,
      attendanceType: type,
      time: getCurrentTime()
    }));

  };

  // ==========================================
  // SUBMIT ATTENDANCE
  // ==========================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (loading) return;

    // ======================================
    // GET CURRENT TIME
    // ======================================

    const actualCurrentTime = getCurrentTime();

    // ======================================
    // FRONTEND TIME CHECK
    // ======================================

    const validation = getTimeValidation(formData.time);

    if (!validation.valid) {

      alert(
        "ATTENDANCE TIME REJECTED!\n\n" +
        validation.message +
        `\n\nSelected Time: ${formData.time}` +
        `\nCurrent Device Time: ${actualCurrentTime}`
      );

      setFormData(prev => ({
        ...prev,
        time: actualCurrentTime
      }));

      setTimeManuallyChanged(false);

      return;

    }

    // ======================================
    // EMPLOYEE VALIDATION
    // ======================================

    if (!formData.employeeName) {

      alert("Please select employee name.");

      return;

    }

    // ======================================
    // LOCATION VALIDATION
    // ======================================

    if (!coords || !locationDetails || locationLoading) {

      alert("Please wait until GPS location is detected.");

      return;

    }

    setLoading(true);

    // ======================================
    // FINAL ATTENDANCE DATA
    // ======================================

    const finalData = {

      ...formData,

      // LOCATION

      location,

      address: locationDetails.address,

      city: locationDetails.city,

      postcode: locationDetails.postcode,

      road: locationDetails.road,

      area: locationDetails.area,

      // GPS COORDINATES

      latitude: coords.lat,

      longitude: coords.lng,

      // AJC OFFICE DISTANCE

      distanceFromAJC:
        locationDetails.distanceFromAJC + " KM",

      officeLatitude: AJC_OFFICE.latitude,

      officeLongitude: AJC_OFFICE.longitude,

      // GPS ACCURACY

      accuracy: `${accuracy}m`,

      // GOOGLE MAP

      mapLink: locationDetails.mapLink,

      distanceType: "Straight Line GPS Distance"

    };

    try {

      // ======================================
      // SUBMIT TO NEW GOOGLE APPS SCRIPT URL
      // ======================================

      const response = await fetch(ATTENDANCE_API, {

        method: "POST",

        body: JSON.stringify(finalData)

      });

      if (!response.ok) {

        throw new Error(
          `Server connection failed: HTTP ${response.status}`
        );

      }

      const result = await response.json();

      console.log("AJC Attendance Response:", result);

      // ======================================
      // SERVER TIME REJECTION
      // ======================================

      if (
        !result ||
        result.success !== true ||
        result.status !== "success"
      ) {

        const errorMessage =
          result.message || "Attendance rejected by server.";

        const serverTimeMessage =
          result.serverTime
            ? `\nServer Time: ${result.serverTime}`
            : "";

        const allowedMessage =
          result.allowedFrom && result.allowedTo
            ? `\nAllowed Time: ${result.allowedFrom} - ${result.allowedTo}`
            : "";

        alert(
          errorMessage +
          serverTimeMessage +
          allowedMessage
        );

        // RESET TIME TO CURRENT DEVICE TIME

        setFormData(prev => ({
          ...prev,
          time: getCurrentTime()
        }));

        setTimeManuallyChanged(false);

        return;

      }

      // ======================================
      // SUCCESS
      // ======================================

      alert(
        "ATTENDANCE MARKED SUCCESSFULLY!\n\n" +
        `Employee: ${result.employeeName || formData.employeeName}\n` +
        `Type: ${result.attendanceType || formData.attendanceType}\n` +
        `Selected Time: ${result.selectedTime || formData.time}\n` +
        `Server Time: ${result.serverTime || "Verified"}`
      );

      // RESET FORM TIME

      setTimeManuallyChanged(false);

      setFormData(prev => ({
        ...prev,
        time: getCurrentTime()
      }));

    } catch (error) {

      console.error("Attendance Submission Error:", error);

      alert(
        "ATTENDANCE SUBMISSION FAILED!\n\n" +
        (error.message || "Please check your internet connection and try again.")
      );

    } finally {

      setLoading(false);

    }

  };

  // ==========================================
  // UI
  // ==========================================

  return (

    <div className="attendance-form-page">

      <div className="glass-form">

        {/* HEADER */}

        <div className="form-header">

          <h1>Mark Attendance</h1>

          <p>Agrawal Jain & Co.</p>

        </div>

        <form onSubmit={handleSubmit}>

          {/* DATE */}

          <div className="input-group">

            <label>Date</label>

            <input
              type="text"
              name="date"
              value={formData.date}
              readOnly
            />

          </div>

          {/* EMPLOYEE */}

          <div className="input-group">

            <label>Employee Name</label>

            <select
              name="employeeName"
              value={formData.employeeName}
              onChange={handleChange}
              required
            >

              <option value="">
                Select Employee
              </option>

              {employeeList.map((employee, index) => (

                <option key={index} value={employee}>
                  {employee}
                </option>

              ))}

            </select>

          </div>

          {/* CLIENT PLACE */}

          <div className="input-group">

            <label>If In Client Place</label>

            <input
              type="text"
              name="clientPlace"
              placeholder="Enter Client Place Name"
              value={formData.clientPlace}
              onChange={handleChange}
            />

          </div>

          {/* TIME */}

          <div className="input-group">

            <label>Time</label>

            <input
              type="time"
              name="time"
              value={formData.time}
              min={getMinimumTime()}
              max={getMaximumTime()}
              step="60"
              onChange={handleChange}
              required
            />

            <small style={{
              display: "block",
              marginTop: "6px",
              color: "#64748b"
            }}>

              Current Device Time: {currentTime}

              <br />

              {formData.attendanceType === "IN"
                ? `IN Allowed: ${getMinimumTime()} to ${currentTime}`
                : `OUT Allowed: ${currentTime} to ${getMaximumTime()}`}

              <br />

              <span>
                Final time verification is performed by the AJC server.
              </span>

            </small>

            {!timeValidation.valid && formData.time && (
              <div
                role="alert"
                style={{
                  marginTop: "10px",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "#FEF2F2",
                  border: "1px solid #FCA5A5",
                  color: "#B91C1C",
                  fontSize: "14px",
                  lineHeight: 1.5,
                  fontWeight: 600
                }}
              >
                ⚠️ {timeValidation.message}
              </div>
            )}

          </div>

          {/* ATTENDANCE TYPE */}

          <div className="input-group">

            <label>Attendance Type</label>

            <div className="attendance-type">

              <button
                type="button"
                className={
                  formData.attendanceType === "IN"
                    ? "active"
                    : ""
                }
                onClick={() => changeAttendanceType("IN")}
              >
                IN
              </button>

              <button
                type="button"
                className={
                  formData.attendanceType === "OUT"
                    ? "active"
                    : ""
                }
                onClick={() => changeAttendanceType("OUT")}
              >
                OUT
              </button>

            </div>

          </div>

          {/* DEVICE LOCATION */}

          <div className="input-group">

            <label>Actual Device Location</label>

            <textarea
              value={location}
              readOnly
              rows={8}
            />

            <button
              type="button"
              onClick={fetchPreciseLocation}
              disabled={locationLoading}
              style={{
                marginTop: "10px",
                padding: "10px 16px",
                cursor: locationLoading
                  ? "not-allowed"
                  : "pointer",
                borderRadius: "8px",
                border: "none"
              }}
            >

              {locationLoading
                ? "Detecting Location..."
                : "Refresh My Location"}

            </button>

          </div>

          {/* LOCATION SUMMARY */}

          {locationDetails && (

            <div
              className="input-group"
              style={{
                padding: "15px",
                borderRadius: "12px",
                background: "rgba(0,150,100,0.08)"
              }}
            >

              <h3>Location Summary</h3>

              <p>
                <strong>City:</strong>{" "}
                {locationDetails.city}
              </p>

              <p>
                <strong>PIN Code:</strong>{" "}
                {locationDetails.postcode}
              </p>

              <p>
                <strong>Road:</strong>{" "}
                {locationDetails.road}
              </p>

              <p>
                <strong>Area:</strong>{" "}
                {locationDetails.area}
              </p>

              <p>
                <strong>Distance from AJC Office:</strong>{" "}
                {locationDetails.distanceFromAJC} KM
              </p>

              <p>
                <strong>GPS Accuracy:</strong>{" "}
                ±{accuracy} metres
              </p>

              <a
                href={locationDetails.mapLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                View Location on Google Maps
              </a>

            </div>

          )}

          {/* GOOGLE MAP */}

          <div className="map-container">

            {mapUrl && (

              <iframe
                title="Google Map"
                src={mapUrl}
                width="100%"
                height="320"
                style={{
                  border: 0,
                  borderRadius: "24px"
                }}
                allowFullScreen=""
                loading="lazy"
              />

            )}

          </div>

          {/* SUBMIT BUTTON */}

          <button
            type="submit"
            className={`submit-btn ${
              loading ? "loading-btn" : ""
            }`}
            disabled={
              loading ||
              !coords ||
              !locationDetails ||
              locationLoading
            }
          >

            {loading
              ? "Submitting..."
              : "Mark Attendance"}

          </button>

        </form>

      </div>

    </div>

  );

}

export default AttendanceForm;

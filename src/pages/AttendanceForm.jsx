
import React, {
  useEffect,
  useState,
  useRef,
  useCallback
} from "react";

import "./AttendanceForm.css";

// ==========================================
// FIXED AJC OFFICE LOCATION
// ==========================================

const AJC_OFFICE = {
  latitude: 21.233827,
  longitude: 81.649594
};

// ==========================================
// DISTANCE CALCULATION
// ==========================================

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;

  const toRad = (value) => value * Math.PI / 180;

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

      mapLink: `https://www.google.com/maps?q=${lat},${lng}`,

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

      mapLink: `https://www.google.com/maps?q=${lat},${lng}`,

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
// MAIN COMPONENT
// ==========================================

function AttendanceForm() {

  const [location, setLocation] = useState(
    "Fetching Location..."
  );

  const [locationDetails, setLocationDetails] = useState(null);

  const [mapUrl, setMapUrl] = useState("");

  const [coords, setCoords] = useState(null);

  const [accuracy, setAccuracy] = useState(null);

  const [employeeList, setEmployeeList] = useState([]);

  const [loading, setLoading] = useState(false);

  const [locationLoading, setLocationLoading] = useState(true);

  const watchIdRef = useRef(null);

  const timeoutIdRef = useRef(null);

  const bestPositionRef = useRef(null);

  const requestIdRef = useRef(0);

  // ==========================================
  // ATTENDANCE TYPE
  // ==========================================

  const getAttendanceType = () => {
    const hour = new Date().getHours();
    return hour >= 16 ? "OUT" : "IN";
  };

  // ==========================================
  // CURRENT TIME
  // ==========================================

  const getCurrentTime = () => {

    const now = new Date();

    const hours = String(
      now.getHours()
    ).padStart(2, "0");

    const minutes = String(
      now.getMinutes()
    ).padStart(2, "0");

    return `${hours}:${minutes}`;
  };

  const [currentTime, setCurrentTime] = useState(getCurrentTime());

  const [formData, setFormData] = useState({
    date: "",
    employeeName: "",
    time: "",
    attendanceType: "IN",
    clientPlace: ""
  });

  // ==========================================
  // AUTO DATE AND TIME
  // ==========================================

  useEffect(() => {

    const now = new Date();

    const date = now.toLocaleDateString("en-GB");

    const time = getCurrentTime();

    setCurrentTime(time);

    setFormData((prev) => ({
      ...prev,
      date,
      time,
      attendanceType: getAttendanceType()
    }));

  }, []);

  // ==========================================
  // LIVE CLOCK
  // ==========================================

  useEffect(() => {

    const timer = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 1000);

    return () => clearInterval(timer);

  }, []);

  // ==========================================
  // FETCH EMPLOYEE NAMES
  // ==========================================

  useEffect(() => {

    fetch(
      "https://script.google.com/macros/s/AKfycbx_prCPCYi3OfDUvXX5dbW319gAbqaK9NwVuGmjzk7E_1hu6pk4PZvBED0acUZ7NvvXOg/exec"
    )
      .then((res) => res.json())

      .then((data) => {

        if (Array.isArray(data)) {

          setEmployeeList(data);

        } else if (data.employeeNames) {

          setEmployeeList(data.employeeNames);

        }

      })

      .catch((err) => {
        console.log("Employee fetch error:", err);
      });

  }, []);

  // ==========================================
  // APPLY GPS POSITION
  // ==========================================

  const applyPosition = useCallback(async (position) => {

    const requestId = ++requestIdRef.current;

    const lat = position.coords.latitude;

    const lng = position.coords.longitude;

    const acc = Math.round(position.coords.accuracy);

    setCoords({
      lat,
      lng,
      accuracy: acc
    });

    setAccuracy(acc);

    setMapUrl(
      `https://www.google.com/maps?q=${lat},${lng}&z=18&output=embed`
    );

    setLocation("Getting actual address...");

    const details = await reverseGeocode(
      lat,
      lng,
      acc
    );

    // IGNORE OLD ADDRESS RESPONSES

    if (requestId !== requestIdRef.current) {
      return;
    }

    setLocationDetails(details);

    setLocation(details.fullLocation);

    setLocationLoading(false);

  }, []);

  // ==========================================
  // PRECISE LOCATION DETECTION
  // ==========================================

  const fetchPreciseLocation = useCallback(() => {

    if (!navigator.geolocation) {

      setLocation(
        "Geolocation is not supported by your browser"
      );

      setLocationLoading(false);

      return;
    }

    requestIdRef.current++;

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

    bestPositionRef.current = null;

    setCoords(null);
    setAccuracy(null);
    setLocationDetails(null);
    setMapUrl("");

    setLocationLoading(true);

    setLocation("Fetching Location...");

    const onWatchSuccess = (position) => {

      const currentAcc = position.coords.accuracy;

      // KEEP BEST ACCURACY POSITION

      if (
        !bestPositionRef.current ||
        currentAcc < bestPositionRef.current.coords.accuracy
      ) {

        bestPositionRef.current = position;

      }

      // STOP WHEN ACCURACY IS 15 METRES OR BETTER

      if (currentAcc <= 15) {

        bestPositionRef.current = position;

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

        applyPosition(position);

      }

    };

    const onWatchError = (error) => {

      console.warn("GPS Error:", error);

      if (!bestPositionRef.current) {

        if (error.code === error.PERMISSION_DENIED) {

          setLocation("Location Permission Denied");

        } else if (error.code === error.POSITION_UNAVAILABLE) {

          setLocation("Location Signal Unavailable");

        } else if (error.code === error.TIMEOUT) {

          setLocation("Location Request Timed Out");

        } else {

          setLocation("Unable to retrieve location");

        }

        setLocationLoading(false);

      }

    };

    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    };

    try {

      watchIdRef.current =
        navigator.geolocation.watchPosition(
          onWatchSuccess,
          onWatchError,
          options
        );

    } catch (error) {

      console.error(error);

      setLocation("Unable to retrieve location");

      setLocationLoading(false);

      return;
    }

    // STOP WATCHING AFTER 10 SECONDS

    timeoutIdRef.current = setTimeout(() => {

      if (watchIdRef.current !== null) {

        navigator.geolocation.clearWatch(
          watchIdRef.current
        );

        watchIdRef.current = null;

      }

      if (bestPositionRef.current) {

        applyPosition(bestPositionRef.current);

      } else {

        setLocation(
          "Unable to get GPS location. Please retry."
        );

        setLocationLoading(false);

      }

      timeoutIdRef.current = null;

    }, 10000);

  }, [applyPosition]);

  // ==========================================
  // AUTOMATIC LOCATION ON PAGE LOAD
  // ESLINT WARNING FIXED
  // ==========================================

  useEffect(() => {

    fetchPreciseLocation();

    // SAVE REF VALUES IN LOCAL VARIABLES

    const watchId = watchIdRef.current;

    const timeoutId = timeoutIdRef.current;

    return () => {

      if (watchId !== null) {

        navigator.geolocation.clearWatch(watchId);

      }

      if (timeoutId !== null) {

        clearTimeout(timeoutId);

      }

    };

  }, [fetchPreciseLocation]);

  // ==========================================
  // HANDLE INPUT
  // ==========================================

  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

  };

  // ==========================================
  // SUBMIT ATTENDANCE
  // ==========================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (!coords || !locationDetails || locationLoading) {

      alert(
        "Please wait until your actual GPS location is detected."
      );

      return;
    }

    // PREVENT FUTURE TIME

    if (formData.time > currentTime) {

      alert(
        "Attendance time cannot be later than current time."
      );

      return;
    }

    setLoading(true);

    const finalData = {

      ...formData,

      // SHORT LOCATION TEXT

      location,

      // ADDRESS DETAILS

      address: locationDetails.address,

      city: locationDetails.city,

      postcode: locationDetails.postcode,

      road: locationDetails.road,

      area: locationDetails.area,

      // GPS COORDINATES FOR RECORD KEEPING

      latitude: coords.lat,

      longitude: coords.lng,

      // DISTANCE FROM AJC OFFICE

      distanceFromAJC:
        locationDetails.distanceFromAJC + " KM",

      officeLatitude: AJC_OFFICE.latitude,

      officeLongitude: AJC_OFFICE.longitude,

      // GPS ACCURACY

      accuracy: accuracy
        ? `${accuracy}m`
        : "",

      // GOOGLE MAP

      mapLink: locationDetails.mapLink,

      distanceType: "Straight Line GPS Distance"

    };

    try {

      const response = await fetch(

        "https://script.google.com/macros/s/AKfycbzyUfuwt9rjd7yAR4_2moI9dl0n13MOy08OAOq_Te_B7SMOxJx29mk_PXthY7vIXR56/exec",

        {
          method: "POST",
          body: JSON.stringify(finalData)
        }

      );

      const result = await response.json();

      console.log("Attendance Response:", result);

      if (
        result.success === false ||
        result.status === "error"
      ) {

        throw new Error(
          result.message || "Attendance submission failed"
        );

      }

      alert("Attendance Marked Successfully");

    } catch (error) {

      console.log(error);

      alert(
        "Error Submitting Attendance. Please try again."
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
              min="00:00"
              max={currentTime}
              onChange={handleChange}
              required
            />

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
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    attendanceType: "IN"
                  }))
                }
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
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    attendanceType: "OUT"
                  }))
                }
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
                cursor: locationLoading ? "not-allowed" : "pointer",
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
              ></iframe>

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

/* ==========================================================================
   api.js - ONE helper for every call to the PHP backend.

   Every page calls:   const res = await api("expenses/list.php", "GET", {from: "2026-11-01"});
   Every response is:  { success: true/false, message: "...", data: ... }

   SWITCHING TO THE REAL BACKEND
   -----------------------------
   While Shivam's PHP files are not ready, USE_FAKE_DATA = true makes api()
   talk to js/mock.js (a pretend backend stored in the browser).
   When his API is ready:  set USE_FAKE_DATA = false.  That is the only change.
   ========================================================================== */

const USE_FAKE_DATA = true;

// Pages live in  Expense-Tracker/public/  and the API in  Expense-Tracker/api/
// so "../api/" works whatever the project folder is called.
const API_BASE = "../api/";

function buildQuery(data) {
  const params = new URLSearchParams();
  Object.keys(data || {}).forEach(function (key) {
    const value = data[key];
    if (value !== "" && value !== null && value !== undefined) params.append(key, value);
  });
  const text = params.toString();
  return text ? "?" + text : "";
}

/**
 * api(url, method, data)
 *  - GET  : data becomes the query string (?from=...&to=...)
 *  - POST : data is sent as a JSON body
 * Never throws. On any problem you still get { success:false, message:"..." }.
 */
async function api(url, method = "GET", data = null) {
  if (USE_FAKE_DATA) return mockApi(url, method, data);

  const options = {
    method: method,
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin" // send the PHP session cookie
  };
  let path = API_BASE + url;
  if (data) {
    if (method === "GET") path += buildQuery(data);
    else options.body = JSON.stringify(data);
  }

  try {
    const res = await fetch(path, options);

    // 401 = not logged in (session expired). Send the user to the login page.
    if (res.status === 401 && !/login\.html|register\.html|index\.html/.test(location.pathname)) {
      location.href = "login.html";
      return { success: false, message: "Please log in again." };
    }

    try {
      return await res.json();
    } catch (e) {
      return { success: false, message: "The server sent an unexpected reply. Is the PHP backend running?" };
    }
  } catch (e) {
    return { success: false, message: "Cannot reach the server. Check that Apache and MySQL are running." };
  }
}

/** Download the CSV report for a date range. */
function downloadCsv(from, to) {
  if (USE_FAKE_DATA) return mockCsvDownload(from, to);
  window.location.href = API_BASE + "reports/export_csv.php" + buildQuery({ from: from, to: to });
}

/** Backends sometimes put values at the top level, sometimes inside "data". Accept both. */
function payload(res) {
  return (res && typeof res.data === "object" && res.data !== null && !Array.isArray(res.data)) ? res.data : res;
}

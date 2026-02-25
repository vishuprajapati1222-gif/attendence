let currentSessionQR = "";
let classStartTime = null;

let campusLat = 28.6767;   // Apne campus ka real latitude daal
let campusLng = 77.4444;   // Apne campus ka real longitude daal
let allowedRadius = 200;   // meters

window.onload = function () {
    loadAttendance();
};

// ================= ADMIN QR GENERATION =================

function generateQR() {

    currentSessionQR = "CLASS-" + Date.now();
    classStartTime = new Date();

    document.getElementById("qrcode").innerHTML = "";

    new QRCode(document.getElementById("qrcode"), {
        text: currentSessionQR,
        width: 150,
        height: 150
    });

    alert("New Class QR Generated!");
}


// ================= STUDENT QR SCANNER =================

function startScanner() {

    let studentId = document.getElementById("studentId").value;

    if (!studentId) {
        alert("Enter Student ID first!");
        return;
    }

    if (!currentSessionQR) {
        alert("Class QR not generated yet!");
        return;
    }

    const html5QrCode = new Html5Qrcode("reader");

    Html5Qrcode.getCameras().then(devices => {

        html5QrCode.start(
            devices[0].id,
            { fps: 10, qrbox: 250 },
            qrCodeMessage => {

                if (qrCodeMessage === currentSessionQR) {
                    html5QrCode.stop();
                    verifyLocation(studentId);
                } else {
                    alert("Invalid QR Code!");
                }
            }
        );
    });
}


// ================= GEO LOCATION CHECK =================

function verifyLocation(studentId) {

    navigator.geolocation.getCurrentPosition(position => {

        let lat = position.coords.latitude;
        let lng = position.coords.longitude;

        let distance = getDistance(lat, lng, campusLat, campusLng);

        if (distance <= allowedRadius) {
            markAttendance(studentId);
        } else {
            alert("You are outside campus!");
        }

    }, () => {
        alert("Location access denied!");
    });
}


// ================= MARK ATTENDANCE =================

function markAttendance(studentId) {

    let now = new Date();
    let date = now.toLocaleDateString();
    let time = now.toLocaleTimeString();

    let status = "Present";

    if ((now - classStartTime) / 60000 > 10) {
        status = "Late";
    }

    let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

    // Duplicate check
    let alreadyMarked = attendance.some(record =>
        record.studentId === studentId && record.date === date
    );

    if (alreadyMarked) {
        alert("Attendance already marked!");
        return;
    }

    attendance.push({ studentId, date, time, status });

    localStorage.setItem("attendance", JSON.stringify(attendance));

    addRow(studentId, date, time, status);

    alert("Attendance Marked Successfully!");
}


// ================= TABLE UPDATE =================

function addRow(studentId, date, time, status) {

    let table = document.getElementById("attendanceTable");

    let row = `<tr>
        <td>${studentId}</td>
        <td>${time}</td>
        <td>${status}</td>
    </tr>`;

    table.innerHTML += row;
}

function loadAttendance() {

    let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

    attendance.forEach(record => {
        addRow(record.studentId, record.date, record.time, record.status);
    });
}


// ================= DISTANCE FORMULA =================

function getDistance(lat1, lon1, lat2, lon2) {

    let R = 6371e3;
    let φ1 = lat1 * Math.PI / 180;
    let φ2 = lat2 * Math.PI / 180;
    let Δφ = (lat2 - lat1) * Math.PI / 180;
    let Δλ = (lon2 - lon1) * Math.PI / 180;

    let a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) *
        Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    let c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}


// ================= CSV DOWNLOAD =================

function downloadCSV() {

    let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

    let csv = "Student ID,Date,Time,Status\n";

    attendance.forEach(r => {
        csv += `${r.studentId},${r.date},${r.time},${r.status}\n`;
    });

    let blob = new Blob([csv], { type: "text/csv" });
    let url = URL.createObjectURL(blob);

    let a = document.createElement("a");
    a.href = url;
    a.download = "attendance_report.csv";
    a.click();
}


// ================= CLEAR =================

function clearAttendance() {
    localStorage.removeItem("attendance");
    document.getElementById("attendanceTable").innerHTML = "";
}


// ================= DARK MODE =================

function toggleDarkMode() {
    document.body.classList.toggle("dark");
}
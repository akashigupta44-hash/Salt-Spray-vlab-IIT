// Five illustrative NSS readings are released as the accelerated timer reaches each interval.
const simulatedReadings = [
  { hours: 0, temperature: 35, ph: 6.8, collection: 1.4, corrosion: 0 },
  { hours: 24, temperature: 35.2, ph: 6.9, collection: 1.5, corrosion: 2 },
  { hours: 48, temperature: 34.8, ph: 6.7, collection: 1.6, corrosion: 8 },
  { hours: 72, temperature: 35.1, ph: 6.8, collection: 1.4, corrosion: 18 },
  { hours: 96, temperature: 35, ph: 6.9, collection: 1.5, corrosion: 32 }
];
let releasedReadingCount = 0;
let corrosionChart = null;
let chamberTemperatureChart = null;

function renderSimulatedReadings() {
  const visible = simulatedReadings.slice(0, releasedReadingCount);
  const rows = visible.map(reading => `<tr><td>${reading.hours} h</td><td>${reading.temperature}°C</td><td>${reading.ph}</td><td>${reading.collection.toFixed(1)} ml/h</td><td>${reading.corrosion}%</td></tr>`).join("");
  document.querySelector("#simObservationTable tbody").innerHTML = rows;
  document.querySelector("#simCalculationTable tbody").innerHTML = visible.map(reading => {
    const rustArea = reading.corrosion / 100 * 100;
    return `<tr><td>${reading.hours} h</td><td>100</td><td>${rustArea.toFixed(0)}</td><td>${reading.corrosion}%</td></tr>`;
  }).join("");
  const labels = visible.map(reading => `${reading.hours} h`);
  if (corrosionChart) {
    corrosionChart.data.labels = labels;
    corrosionChart.data.datasets[0].data = visible.map(reading => reading.corrosion);
    corrosionChart.update();
    chamberTemperatureChart.data.labels = labels;
    chamberTemperatureChart.data.datasets[0].data = visible.map(reading => reading.temperature);
    chamberTemperatureChart.update();
  }
}

function initializeSimulatedObservations() {
  releasedReadingCount = 1;
  const chartOptions = (axisTitle, beginAtZero) => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    plugins: { tooltip: { enabled: true } },
    scales: {
      x: { title: { display: true, text: "Exposure Time (hours)" }, grid: { display: true } },
      y: { beginAtZero, title: { display: true, text: axisTitle }, grid: { display: true } }
    }
  });
  if (!corrosionChart) {
    corrosionChart = new Chart(document.getElementById("corrosionChart"), {
      type: "line", data: { labels: [], datasets: [{ label: "Corrosion Area (%)", data: [], borderColor: "#174a78", backgroundColor: "#174a78", pointRadius: 5, tension: 0 }] },
      options: chartOptions("Corrosion Area (%)", true)
    });
    chamberTemperatureChart = new Chart(document.getElementById("temperatureChart"), {
      type: "line", data: { labels: [], datasets: [{ label: "Chamber Temperature (°C)", data: [], borderColor: "#b45a24", backgroundColor: "#b45a24", pointRadius: 5, tension: 0 }] },
      options: chartOptions("Temperature (°C)", false)
    });
  }
  document.querySelector(".simulation-note").textContent = `Illustrative simulation readings · simulated exposure: 0 of 96 hours · real countdown: ${timerDuration} seconds. The accelerated simulated clock is not real elapsed laboratory time.`;
  renderSimulatedReadings();
}

function updateSimulatedObservations() {
  if (!timerRunning) return;
  const elapsedSeconds = timerDuration - timerRemaining;
  const simulatedHours = Math.min(96, elapsedSeconds / timerDuration * 96);
  const nextCount = Math.min(simulatedReadings.length, Math.floor(simulatedHours / 24) + 1);
  if (nextCount !== releasedReadingCount) {
    releasedReadingCount = nextCount;
    renderSimulatedReadings();
  }
  document.querySelector(".simulation-note").textContent = `Illustrative simulation readings · simulated exposure: ${Math.floor(simulatedHours)} of 96 hours · real countdown: ${timerDuration} seconds. The accelerated simulated clock is not real elapsed laboratory time.`;
  if (timerRemaining === 0) {
    releasedReadingCount = simulatedReadings.length;
    renderSimulatedReadings();
    document.querySelector(".simulation-note").textContent = "96-hour simulated experiment completed · all readings are illustrative and are not actual laboratory measurements.";
  }
}

function resetSimulatedObservations() {
  releasedReadingCount = 0;
  renderSimulatedReadings();
  document.querySelector(".simulation-note").textContent = "Illustrative simulation readings · simulated exposure: not started · readings appear at each observation interval. The selected countdown is real elapsed time; simulated time is accelerated.";
}

function renderCompletedSimulationResults() {
  const readings = simulatedReadings.slice(0, releasedReadingCount);
  if (readings.length !== simulatedReadings.length) return;
  const firstReading = readings[0];
  const finalReading = readings[readings.length - 1];
  const headers = ["Exposure Time", "Temperature", "pH", "Salt Collection Rate", "Corrosion Area"];
  const tableHead = `<thead><tr>${headers.map(header => `<th>${header}</th>`).join("")}</tr></thead>`;
  document.getElementById("finalSimObservationTable").innerHTML = `${tableHead}<tbody>${readings.map(reading => `<tr><td>${reading.hours} h</td><td>${reading.temperature}°C</td><td>${reading.ph}</td><td>${reading.collection.toFixed(1)} ml/h</td><td>${reading.corrosion}%</td></tr>`).join("")}</tbody>`;
  document.getElementById("finalSimCalculationTable").innerHTML = `<thead><tr><th>Exposure Time</th><th>Total Exposed Area (cm²)</th><th>Rust Affected Area (cm²)</th><th>Calculated Corrosion (%)</th></tr></thead><tbody>${readings.map(reading => {
    const area = 100;
    const rust = reading.corrosion / 100 * area;
    const percent = rust / area * 100;
    return `<tr><td>${reading.hours} h</td><td>${area}</td><td>${rust.toFixed(0)}</td><td>${percent.toFixed(0)}%</td></tr>`;
  }).join("")}</tbody>`;
  const first = readings[0].corrosion;
  const final = readings[readings.length - 1].corrosion;
  document.getElementById("finalCorrosionSummary").textContent = `Final calculated corrosion area: ${final}%`;
  const trend = final > first ? "Corrosion area increased" : final < first ? "Corrosion area decreased" : "Corrosion area remained unchanged";
  document.getElementById("simulationInterpretation").textContent = `${trend} from ${first}% at ${readings[0].hours} h to ${final}% at ${readings[readings.length - 1].hours} h. The final percentage is the portion of the assumed 100 cm² exposed area affected by rust in this illustrative simulation. Salt spray testing provides a controlled way to study and compare corrosion behaviour over exposure time; this percentage is not a universal corrosion resistance rating.`;
  const selectedMaterial = specimenRecords[0]?.material || "selected specimen";
  document.getElementById("simulationConclusion").textContent = `In this illustrative Neutral Salt Spray (NSS) simulation, ${selectedMaterial} exposed to 5% NaCl at a chamber temperature of 35°C for 96 hours reached a calculated corrosion area of ${final}%. Corrosion area increased over the simulated exposure period. These simulated readings are not actual laboratory measurements or a universal resistance rating.`;
  if (corrosionChart && chamberTemperatureChart) {
    document.getElementById("reportCorrosionChart").src = corrosionChart.toBase64Image();
    document.getElementById("reportTemperatureChart").src = chamberTemperatureChart.toBase64Image();
  }
}

function downloadSimulationCsv() {
  const readings = simulatedReadings.slice(0, releasedReadingCount);
  if (readings.length !== simulatedReadings.length) return;
  const lines = [["Exposure Time (h)", "Temperature (C)", "pH", "Salt Collection Rate (ml/h)", "Corrosion Area (%)", "Total Exposed Area (cm2)", "Rust Affected Area (cm2)", "Calculated Corrosion (%)"]];
  readings.forEach(reading => {
    const rust = reading.corrosion / 100 * 100;
    lines.push([reading.hours, reading.temperature, reading.ph, reading.collection.toFixed(1), reading.corrosion, 100, rust.toFixed(0), (rust / 100 * 100).toFixed(0)]);
  });
  const csv = lines.map(row => row.join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "salt-spray-simulation-readings.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function downloadSimulationPdf() {
  const readings = simulatedReadings.slice(0, releasedReadingCount);
  if (readings.length !== simulatedReadings.length) return;
  const firstReading = readings[0];
  const finalReading = readings[readings.length - 1];
  const escapePdf = value => String(value).replace(/[^\x20-\x7E]/g, "?").replace(/[\\()]/g, "\\$&");
  const textLine = (text, x, y, size = 10) => `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET\n`;
  const firstPage = [
    textLine("SALT SPRAY TEST - SIMULATION REPORT", 48, 795, 16),
    textLine("Objective: Observe simulated corrosion of mild steel during neutral salt spray exposure.", 48, 770),
    textLine("Parameters: NSS | Mild steel | 5% NaCl | 35 C | 96 simulated hours", 48, 750),
    textLine("Illustrative simulation readings; not actual laboratory measurements.", 48, 732),
    textLine("Formula: Corrosion (%) = (Rust affected area / Total exposed area) x 100", 48, 706),
    textLine(`Assumed exposed area: 100 cm2. At ${finalReading.hours} h: (${(finalReading.corrosion / 100 * 100).toFixed(0)} / 100) x 100 = ${finalReading.corrosion}%.`, 48, 688),
    textLine("OBSERVATIONS", 48, 660, 12),
    textLine("Time     Temp (C)     pH     Collection (ml/h)     Corrosion (%)", 48, 640),
    ...readings.map((reading, index) => textLine(`${reading.hours} h       ${reading.temperature}         ${reading.ph}       ${reading.collection.toFixed(1)}                 ${reading.corrosion}`, 48, 622 - index * 17)),
    textLine("CALCULATIONS (100 cm2 exposed area)", 48, 520, 12),
    textLine("Time          Exposed area          Rust area          Calculated corrosion", 48, 500),
    ...readings.map((reading, index) => textLine(`${reading.hours} h             100 cm2               ${(reading.corrosion / 100 * 100).toFixed(0)} cm2                 ${reading.corrosion}%`, 48, 482 - index * 17))
  ].join("");
  function chartPage(title, values, min, max, axisLabel) {
    const left = 92, right = 550, bottom = 180, top = 670;
    let stream = textLine(title, 48, 790, 16) + textLine("Exposure Time (hours)", 265, 130, 11);
    stream += `0.75 w ${left} ${bottom} m ${right} ${bottom} l S ${left} ${bottom} m ${left} ${top} l S\n`;
    for (let tick = 0; tick <= 4; tick++) {
      const value = min + (max - min) * tick / 4;
      const y = bottom + (top - bottom) * tick / 4;
      stream += `0.8 G ${left} ${y} m ${right} ${y} l S 0 G\n`;
      stream += textLine(Number(value.toFixed(1)).toString(), 62, y - 3, 9);
    }
    stream += `BT /F1 11 Tf 0 1 -1 0 35 340 Tm (${escapePdf(axisLabel)}) Tj ET\n`;
    const points = readings.map((reading, index) => ({
      x: left + (right - left) * index / (readings.length - 1),
      y: bottom + (values[index] - min) / (max - min) * (top - bottom),
      reading
    }));
    stream += `2 w ${points.map((point, index) => `${point.x.toFixed(1)} ${point.y.toFixed(1)} ${index === 0 ? "m" : "l"}`).join(" ")} S\n`;
    points.forEach(point => {
      stream += `0.12 0.29 0.47 rg ${point.x - 4} ${point.y - 4} 8 8 re f 0 G\n`;
      stream += textLine(`${point.reading.hours} h: ${point.reading[axisLabel === "Corrosion Area (%)" ? "corrosion" : "temperature"]}`, point.x - 18, point.y + 14, 9);
      stream += textLine(`${point.reading.hours}`, point.x - 4, bottom - 18, 9);
    });
    return stream;
  }
  const page2 = chartPage("CORROSION AREA VS EXPOSURE TIME", readings.map(r => r.corrosion), 0, 40, "Corrosion Area (%)") + textLine("INTERPRETATION", 48, 145, 12) + textLine(`Corrosion area increased from ${firstReading.corrosion}% at ${firstReading.hours} h to ${finalReading.corrosion}% at ${finalReading.hours} h.`, 48, 126, 9) + textLine("The final value is the fraction of assumed exposed area affected by rust, not a universal resistance rating.", 48, 111, 9);
  const page3 = chartPage("CHAMBER TEMPERATURE VS EXPOSURE TIME", readings.map(r => r.temperature), 34, 36, "Temperature (C)") + textLine("CONCLUSION", 48, 145, 12) + textLine(`In this illustrative NSS simulation, mild steel exposed to 5% NaCl at 35 C for 96 hours reached ${finalReading.corrosion}% corrosion area.`, 48, 126, 9) + textLine("Corrosion increased during exposure. These are simulated results, not laboratory measurements.", 48, 111, 9);
  const streams = [firstPage, page2, page3];
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  const pageRefs = [];
  streams.forEach(stream => {
    const pageNumber = objects.length + 1;
    const contentNumber = pageNumber + 1;
    pageRefs.push(`${pageNumber} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentNumber} 0 R >>`);
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  objects[1] = `<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pageRefs.length} >>`;
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  link.download = "salt-spray-simulation-report.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

resetSimulatedObservations();
document.getElementById("resetBtn").addEventListener("click", resetSimulatedObservations);
document.getElementById("downloadSimulationCsvBtn").addEventListener("click", downloadSimulationCsv);
document.getElementById("downloadSimulationPdfBtn").addEventListener("click", downloadSimulationPdf);
document.getElementById("printSimulationReportBtn").addEventListener("click", () => window.print());
document.getElementById("backFromSimulationResultsBtn").addEventListener("click", () => {
  document.getElementById("resultsScreen").hidden = true;
  document.getElementById("instructionText").scrollIntoView({ behavior: "smooth", block: "center" });
});
document.getElementById("resetFromSimulationResultsBtn").addEventListener("click", () => document.getElementById("resetBtn").click());

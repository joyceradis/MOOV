// Painel da gestão: calcula indicadores, filtra recortes e desenha o mapa ao vivo (posição esquemática).
const M = window.MOOV_METRICS;
const S = window.MOOV_STORE;
const API = window.MOOV_API;
const R = window.MOOV_ROUTES;

const ELEMENTS = {};
const state = { selectedCode: null, map: null, layers: [], markers: new Map() };
let DATA = MOOV_DATA;
const live = { user: null, dashboard: null };

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function unitName(id) {
  return DATA.units.find(unit => unit.id === id)?.name || "—";
}

function formatMin(value) {
  if (!Number.isFinite(value)) return "—";
  if (value < 60) return `${value} min`;
  if (value >= 2 * 1440) return `${Math.floor(value / 1440)} d ${Math.floor((value % 1440) / 60)} h`;
  return `${Math.floor(value / 60)} h ${String(value % 60).padStart(2, "0")} min`;
}

function formatTime(iso) {
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11, 16)}` : "—";
}

function formatDateBr(ymd) {
  return ymd ? `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}` : "—";
}

function flowLabel(flowType) {
  return flowType === "samu" ? "SAMU 192" : "Municipal";
}

function computeAll() {
  if (live.dashboard) {
    const rows = live.dashboard.requests.map(request => ({
      request,
      events: request.events,
      summary: { ...request.summary, date: request.summary.date || M.requestDate(request.events) }
    }));
    return { rows, now: live.dashboard.now, localCount: 0 };
  }
  const local = S.loadEvents();
  const now = S.demoNow(DATA);
  const rows = S.allRequests(DATA, local).map(request => {
    const events = M.eventsFor(request, local);
    return { request, events, summary: M.summarize(request, events, now, DATA.config) };
  });
  return { rows, now, localCount: local.length };
}

function syncDateOptions(rows) {
  const select = ELEMENTS.dateFilter;
  if (!select) return;
  const current = select.value;
  const dates = [...new Set(rows.map(r => r.summary.date).filter(Boolean))].sort().reverse();
  select.innerHTML = `<option value="all">Todas</option>` +
    dates.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(formatDateBr(d))}</option>`).join("");
  select.value = dates.includes(current) ? current : "all";
}

function matchesSearch(row, query) {
  if (!query) return true;
  const s = row.summary;
  const notes = row.events.map(e => e.note || "").join(" ");
  const haystack = `${s.code} ${s.regulationCode} ${s.vehicleId || ""} ${unitName(s.originId)} ${unitName(s.destinationId)} ${s.stageLabel} ${notes}`.toLowerCase();
  return haystack.includes(query);
}

function filtered(rows) {
  const f = {
    flow: ELEMENTS.flowType.value,
    stage: ELEMENTS.stageFilter.value,
    vehicle: ELEMENTS.vehicleFilter.value,
    destination: ELEMENTS.destinationFilter.value,
    date: ELEMENTS.dateFilter ? ELEMENTS.dateFilter.value : "all",
    alert: ELEMENTS.alertFilter ? ELEMENTS.alertFilter.value : "all",
    query: (ELEMENTS.searchFilter ? ELEMENTS.searchFilter.value : "").trim().toLowerCase()
  };
  return rows.filter(row => {
    const s = row.summary;
    const alertOk =
      f.alert === "all" ||
      (f.alert === "alert" && s.alerts.length > 0) ||
      (f.alert === "gap" && s.completeness.missing.length > 0) ||
      (f.alert === "retention" && s.retentionOpen);
    return (
      (f.flow === "all" || s.flowType === f.flow) &&
      (f.stage === "all" || s.stage === f.stage) &&
      (f.vehicle === "all" || s.vehicleId === f.vehicle) &&
      (f.destination === "all" || s.destinationId === f.destination) &&
      (f.date === "all" || s.date === f.date) &&
      alertOk &&
      matchesSearch(row, f.query)
    );
  });
}

function updateKPIs(rows) {
  const summaries = rows.map(r => r.summary).filter(s => s.municipal);
  const samu = rows.length - summaries.length;
  const responseVals = summaries.map(s => s.responseMin);
  const totalVals = summaries.filter(s => s.finished).map(s => s.totalMin);
  const response = M.mean(responseVals);
  const responseMed = M.median(responseVals);
  const total = M.mean(totalVals);
  const totalMed = M.median(totalVals);
  const retention = summaries.map(s => s.retentionMin).filter(Number.isFinite);
  const km = summaries.map(s => s.km).filter(Number.isFinite);
  const done = summaries.reduce((a, s) => a + s.completeness.done, 0);
  const required = summaries.reduce((a, s) => a + s.completeness.total, 0);
  const alerts = summaries.filter(s => s.alerts.length).length;

  ELEMENTS.kpiTotal.textContent = String(summaries.length);
  ELEMENTS.kpiTotalDetail.textContent = `frota municipal · ${alerts ? `${alerts} com alerta` : "nenhuma com alerta"}` +
    (samu ? ` · +${samu} SAMU 192 fora dos indicadores` : "");
  ELEMENTS.kpiResponse.textContent = formatMin(response.mean);
  ELEMENTS.kpiResponse.title = responseMed.n ? `Mediana: ${formatMin(responseMed.median)} (n=${responseMed.n})` : "";
  ELEMENTS.kpiResponseDetail.textContent = `solicitação → chegada à origem · n=${response.n}`;
  ELEMENTS.kpiTotalTime.textContent = formatMin(total.mean);
  ELEMENTS.kpiTotalTime.title = total

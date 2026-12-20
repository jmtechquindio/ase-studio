import {
  APP_TYPES,
  AUDIT_CRITERIA,
  DATA_CLASSIFICATIONS,
  PILLARS,
  PROPORTIONALITY_MATRIX,
  RISK_LEVELS,
  evaluateAuditVerdict,
  generateAuditReportMarkdown,
  generateProjectDocs,
  getProportionalityProfile,
  validateAuditInput,
  validateProjectInput,
} from './ase-domain.mjs';

const LOCAL_STORAGE_KEY = 'ase_studio_projects_v1';

const state = {
  mode: 'server',
  standard: null,
  projects: [],
  searchQuery: '',
  riskFilter: 'all',
  wizardStep: 1,
  activeDocs: null,
  activeDocName: null,
  selectedAuditProjectId: null,
};

const els = {
  alert: document.getElementById('global-alert'),
  modeIndicator: document.getElementById('mode-indicator'),
  navCountProjects: document.getElementById('nav-count-projects'),
  navCountAudits: document.getElementById('nav-count-audits'),
  kpiStrip: document.getElementById('kpi-strip'),
  tabs: document.querySelectorAll('.tab-btn'),
  panels: document.querySelectorAll('.tab-panel'),
  creatorCard: document.getElementById('creator-card'),
  btnToggleCreator: document.getElementById('btn-toggle-creator'),
  btnCloseCreator: document.getElementById('btn-close-creator'),
  btnFillTemplate: document.getElementById('btn-fill-template'),
  projectForm: document.getElementById('project-form'),
  selectAppType: document.getElementById('select-app-type'),
  selectDataClass: document.getElementById('select-data-class'),
  selectRiskLevel: document.getElementById('select-risk-level'),
  riskCards: document.querySelectorAll('.risk-card'),
  stepPills: document.querySelectorAll('.step-pill'),
  wizardSteps: document.querySelectorAll('.wizard-step'),
  creatorProportionality: document.getElementById('creator-proportionality'),
  projectSearch: document.getElementById('project-search'),
  riskFilterPills: document.querySelectorAll('#risk-filter-pills .filter-pill'),
  projectsList: document.getElementById('projects-list'),
  docsModal: document.getElementById('docs-modal'),
  docsModalTitle: document.getElementById('docs-modal-title'),
  docsTabs: document.getElementById('docs-tabs'),
  docContent: document.getElementById('doc-content'),
  btnCloseDocs: document.getElementById('btn-close-docs'),
  btnCopyDoc: document.getElementById('btn-copy-doc'),
  btnDownloadDoc: document.getElementById('btn-download-doc'),
  auditProjectSelect: document.getElementById('audit-project-select'),
  auditProjectSummary: document.getElementById('audit-project-summary'),
  auditForm: document.getElementById('audit-form'),
  auditCriteriaList: document.getElementById('audit-criteria-list'),
  liveVerdictBox: document.getElementById('live-verdict-box'),
  auditHistoryList: document.getElementById('audit-history-list'),
  standardPillars: document.getElementById('standard-pillars'),
  standardMatrix: document.getElementById('standard-matrix'),
  btnStartTour: document.getElementById('btn-start-tour'),
  btnStartTourHelp: document.getElementById('btn-start-tour-help'),
  helpGoCreate: document.getElementById('help-go-create'),
  helpGoProjects: document.getElementById('help-go-projects'),
  helpGoAudit: document.getElementById('help-go-audit'),
  tourPopover: document.getElementById('tour-popover'),
  tourStepLabel: document.getElementById('tour-step-label'),
  tourTitle: document.getElementById('tour-title'),
  tourDesc: document.getElementById('tour-desc'),
  tourPrev: document.getElementById('tour-prev'),
  tourNext: document.getElementById('tour-next'),
  tourClose: document.getElementById('tour-close'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showAlert(message, type = 'success') {
  els.alert.textContent = message;
  els.alert.className = `alert ${type}`;
  setTimeout(() => {
    els.alert.className = 'alert hidden';
  }, 4500);
}

function buildSeedProjects() {
  const sampleItems = [
    { id: 'req', status: 'cumple', evidence: 'REQUIREMENTS.md aprobado con 6 criterios verificables', notes: '' },
    { id: 'arch', status: 'cumple', evidence: 'ARCHITECTURE.md simple sin microservicios innecesarios', notes: '' },
    { id: 'code', status: 'cumple', evidence: 'Revisión modular y funciones cortas en src/', notes: '' },
    { id: 'eff', status: 'cumple', evidence: 'Consultas indexadas y caché en memoria validada', notes: '' },
    { id: 'sec', status: 'observacion', evidence: 'Sin críticos; falta rotación automática de tokens', notes: 'Planificar para v1.1' },
    { id: 'qa', status: 'cumple', evidence: 'Pruebas unitarias y de integración aprobadas', notes: '' },
    { id: 'ux', status: 'cumple', evidence: 'Estados de carga/error/vacío y contraste WCAG AA', notes: '' },
    { id: 'docs', status: 'cumple', evidence: 'PROJECT_CONTEXT.md y CHANGELOG.md al día', notes: '' },
    { id: 'ops', status: 'cumple', evidence: 'Procedimiento de rollback documentado', notes: '' },
    { id: 'auth', status: 'cumple', evidence: 'Despliegue autorizado explícitamente', notes: '' },
  ];
  const evaluation = evaluateAuditVerdict(sampleItems);

  return [
    {
      id: 'ase-demo-portal',
      createdAt: '2026-12-20T12:00:00.000Z',
      updatedAt: '2026-12-20T12:30:00.000Z',
      name: 'Portal de Reservas Clínicas',
      description: 'Sistema web para agendar citas médicas, gestionar horarios de especialistas y enviar recordatorios.',
      appType: 'Sistema Administrativo',
      riskLevel: 'alto',
      riskJustification: 'Maneja datos personales de salud y autenticación de pacientes.',
      stack: 'Node.js, PostgreSQL, HTML/CSS/JS',
      dataClassification: 'Restringido',
      users: ['Pacientes', 'Médicos', 'Administradores de clínica'],
      requirements: ['Registro e inicio de sesión seguro', 'Agenda de citas por especialidad', 'Cancelación con 24h de anticipación'],
      businessRules: ['Un médico no puede tener dos citas simultáneas', 'Los datos clínicos se cifran en tránsito y reposo'],
      acceptanceCriteria: ['El paciente recibe confirmación verificable al agendar', 'Bloqueo de doble reserva en pruebas de concurrencia'],
      entities: ['Paciente', 'Médico', 'Cita', 'RegistroAuditoria'],
      securityControls: ['Validación estricta de entradas', 'Control de acceso por rol (RBAC)', 'Lockfile verificado'],
      usesAI: false,
      audits: [
        {
          id: 'audit-demo-1',
          createdAt: '2026-12-20T12:30:00.000Z',
          auditor: 'Equipo QA / Arquitectura',
          scope: 'Release v1.0.0 — Módulo de citas',
          items: sampleItems,
          exceptions: [],
          ...evaluation,
        },
      ],
    },
  ];
}

function readLocalProjects() {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    const seed = buildSeedProjects();
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
  return JSON.parse(raw);
}

function writeLocalProjects(projects) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(projects));
}

async function detectMode() {
  try {
    const res = await fetch('./api/health');
    if (res.ok) {
      const data = await res.json();
      if (data?.status === 'ok') {
        state.mode = 'server';
        if (els.modeIndicator) els.modeIndicator.textContent = 'Servidor Node.js · Activo';
        return;
      }
    }
  } catch {
    // Modo estático
  }
  state.mode = 'static';
  if (els.modeIndicator) els.modeIndicator.textContent = 'GitHub Pages · Modo Local';
}

async function api(path, options = {}) {
  if (state.mode === 'static') return handleStaticApi(path, options);
  const url = path.startsWith('/') ? `.${path}` : path;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const details = Array.isArray(data?.details) ? ` ${data.details.join(' ')}` : '';
    throw new Error((data?.error || 'Error en la solicitud') + details);
  }
  return data;
}

function handleStaticApi(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};

  if (path === '/api/standard' && method === 'GET') {
    return {
      version: '1.2',
      pillars: PILLARS,
      auditCriteria: AUDIT_CRITERIA,
      riskLevels: RISK_LEVELS,
      appTypes: APP_TYPES,
      dataClassifications: DATA_CLASSIFICATIONS,
      proportionalityMatrix: PROPORTIONALITY_MATRIX,
    };
  }

  if (path === '/api/projects' && method === 'GET') {
    const projects = readLocalProjects().map((p) => ({
      ...p,
      proportionality: getProportionalityProfile(p.riskLevel),
    }));
    return { projects };
  }

  if (path === '/api/projects' && method === 'POST') {
    const validation = validateProjectInput(body);
    if (!validation.valid) throw new Error(`Datos inválidos. ${validation.errors.join(' ')}`);
    const projects = readLocalProjects();
    const now = new Date().toISOString();
    const project = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...validation.data, audits: [] };
    projects.unshift(project);
    writeLocalProjects(projects);
    return { project: { ...project, proportionality: getProportionalityProfile(project.riskLevel) } };
  }

  const deleteMatch = path.match(/^\/api\/projects\/([^/]+)$/);
  if (deleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(deleteMatch[1]);
    const projects = readLocalProjects();
    const next = projects.filter((p) => p.id !== id);
    if (next.length === projects.length) throw new Error('Proyecto no encontrado.');
    writeLocalProjects(next);
    return { deleted: true };
  }

  const docsMatch = path.match(/^\/api\/projects\/([^/]+)\/docs$/);
  if (docsMatch && method === 'GET') {
    const id = decodeURIComponent(docsMatch[1]);
    const project = readLocalProjects().find((p) => p.id === id);
    if (!project) throw new Error('Proyecto no encontrado.');
    return { docs: generateProjectDocs(project) };
  }

  const auditsMatch = path.match(/^\/api\/projects\/([^/]+)\/audits$/);
  if (auditsMatch && method === 'POST') {
    const id = decodeURIComponent(auditsMatch[1]);
    const projects = readLocalProjects();
    const project = projects.find((p) => p.id === id);
    if (!project) throw new Error('Proyecto no encontrado.');
    const validation = validateAuditInput(body);
    if (!validation.valid) throw new Error(`Datos de auditoría inválidos. ${validation.errors.join(' ')}`);
    const audit = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...validation.data };
    project.audits.unshift(audit);
    project.updatedAt = audit.createdAt;
    writeLocalProjects(projects);
    return { audit };
  }

  const reportMatch = path.match(/^\/api\/projects\/([^/]+)\/audits\/([^/]+)\/report$/);
  if (reportMatch && method === 'GET') {
    const projectId = decodeURIComponent(reportMatch[1]);
    const auditId = decodeURIComponent(reportMatch[2]);
    const project = readLocalProjects().find((p) => p.id === projectId);
    if (!project) throw new Error('Proyecto no encontrado.');
    const audit = project.audits.find((a) => a.id === auditId);
    if (!audit) throw new Error('Auditoría no encontrada.');
    return generateAuditReportMarkdown(project, audit);
  }

  throw new Error('Operación no soportada en modo estático.');
}

function verdictBadgeClass(verdict) {
  if (verdict === 'Aprobado') return 'badge-aprobado';
  if (verdict === 'Aprobado con observaciones') return 'badge-observaciones';
  if (verdict === 'Condicionado') return 'badge-condicionado';
  return 'badge-rechazado';
}

function verdictColor(verdict) {
  if (verdict === 'Aprobado') return '#22c55e';
  if (verdict === 'Aprobado con observaciones') return '#f59e0b';
  if (verdict === 'Condicionado') return '#f97316';
  return '#ef4444';
}

function switchTab(tabName) {
  els.tabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
  els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tabName}`));
}

function setWizardStep(step) {
  state.wizardStep = step;
  els.stepPills.forEach((p) => p.classList.toggle('active', Number(p.dataset.step) === step));
  els.wizardSteps.forEach((s) => s.classList.toggle('active', Number(s.dataset.step) === step));
}

function renderProportionalityPreview() {
  if (!state.standard) return;
  const level = els.selectRiskLevel.value;
  const profile = state.standard.proportionalityMatrix[level];
  if (!profile) return;

  els.creatorProportionality.innerHTML = `
    <strong>Proporcionalidad automática · ${escapeHtml(profile.label)}</strong>
    <span class="muted"> — ${escapeHtml(profile.description)}</span>
    <div class="prop-grid">
      <div class="prop-box"><span class="eyebrow">Documentos obligatorios</span>${escapeHtml(profile.requiredDocs.join(', '))}</div>
      <div class="prop-box"><span class="eyebrow">Pruebas mínimas</span>${escapeHtml(profile.testing)}</div>
      <div class="prop-box"><span class="eyebrow">Revisión y operación</span>${escapeHtml(profile.review)}</div>
    </div>
  `;
}

function renderKpiStrip() {
  const total = state.projects.length;
  const audited = state.projects.filter((p) => p.audits && p.audits.length > 0).length;
  const totalAudits = state.projects.reduce((acc, p) => acc + (p.audits?.length || 0), 0);
  const highRisk = state.projects.filter((p) => p.riskLevel === 'alto').length;
  const aiEnabled = state.projects.filter((p) => p.usesAI).length;

  if (els.navCountProjects) els.navCountProjects.textContent = String(total);
  if (els.navCountAudits) els.navCountAudits.textContent = String(totalAudits);
  if (!els.kpiStrip) return;

  els.kpiStrip.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></div>
      <div><span class="kpi-label">Apps registradas</span><span class="kpi-value">${total}</span></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div>
      <div><span class="kpi-label">Apps auditadas</span><span class="kpi-value">${audited} / ${total}</span></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
      <div><span class="kpi-label">Riesgo alto</span><span class="kpi-value">${highRisk}</span></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4"/></svg></div>
      <div><span class="kpi-label">Con IA / MCP</span><span class="kpi-value">${aiEnabled}</span></div>
    </div>
  `;
}

function renderProjects() {
  renderKpiStrip();
  const q = state.searchQuery.toLowerCase();
  const filtered = state.projects.filter((p) => {
    const matchesRisk = state.riskFilter === 'all' || p.riskLevel === state.riskFilter;
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.stack.toLowerCase().includes(q);
    return matchesRisk && matchesQuery;
  });

  if (filtered.length === 0) {
    els.projectsList.innerHTML = '<div class="card"><p class="muted">No hay proyectos que coincidan con el filtro actual.</p></div>';
    return;
  }

  els.projectsList.innerHTML = filtered
    .map((p) => {
      const latestAudit = p.audits?.[0];
      const auditBadge = latestAudit
        ? `<span class="badge ${verdictBadgeClass(latestAudit.verdict)}">${escapeHtml(latestAudit.verdict)} (${latestAudit.score}%)</span>`
        : '<span class="badge">Sin auditar</span>';
      const scoreBar = latestAudit
        ? `<div class="score-bar-wrap" title="Cumplimiento: ${latestAudit.score}%"><div class="score-bar-fill" style="width:${latestAudit.score}%"></div></div>`
        : '';

      return `
        <article class="project-card risk-${escapeHtml(p.riskLevel)}" data-id="${escapeHtml(p.id)}">
          <div class="badges">
            <span class="badge badge-${escapeHtml(p.riskLevel)}">Riesgo ${escapeHtml(p.riskLevel.toUpperCase())}</span>
            <span class="badge">${escapeHtml(p.appType)}</span>
            ${p.usesAI ? '<span class="badge">IA / MCP</span>' : ''}
            ${auditBadge}
          </div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="muted">${escapeHtml(p.description)}</p>
          ${scoreBar}
          <div class="project-meta">
            <span>Stack: ${escapeHtml(p.stack)}</span>
            <span>·</span>
            <span>Datos: ${escapeHtml(p.dataClassification)}</span>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-sm btn-view-docs" data-id="${escapeHtml(p.id)}">Docs y Prompt</button>
            <button type="button" class="btn btn-primary btn-sm btn-go-audit" data-id="${escapeHtml(p.id)}">Auditar</button>
            <button type="button" class="btn btn-danger btn-sm btn-delete-project" data-id="${escapeHtml(p.id)}">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.btn-view-docs').forEach((btn) =>
    btn.addEventListener('click', () => openDocsViewer(btn.dataset.id)),
  );
  document.querySelectorAll('.btn-go-audit').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.selectedAuditProjectId = btn.dataset.id;
      els.auditProjectSelect.value = btn.dataset.id;
      renderAuditProjectContext();
      switchTab('audits');
    }),
  );
  document.querySelectorAll('.btn-delete-project').forEach((btn) =>
    btn.addEventListener('click', () => deleteProject(btn.dataset.id)),
  );
}

async function openDocsViewer(projectId) {
  try {
    const project = state.projects.find((p) => p.id === projectId);
    const { docs } = await api(`/api/projects/${encodeURIComponent(projectId)}/docs`);
    state.activeDocs = docs;
    const names = Object.keys(docs);
    state.activeDocName = names[0];

    els.docsModalTitle.textContent = `Documentación ASE 1.2 — ${project?.name || ''}`;
    els.docsTabs.innerHTML = names
      .map(
        (name, idx) =>
          `<button type="button" class="doc-tab ${idx === 0 ? 'active' : ''}" data-doc="${escapeHtml(name)}">${escapeHtml(name)}</button>`,
      )
      .join('');

    els.docsTabs.querySelectorAll('.doc-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeDocName = btn.dataset.doc;
        els.docsTabs.querySelectorAll('.doc-tab').forEach((b) => b.classList.toggle('active', b === btn));
        els.docContent.textContent = state.activeDocs[state.activeDocName] || '';
      });
    });

    els.docContent.textContent = docs[state.activeDocName] || '';
    els.docsModal.classList.remove('hidden');
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

async function deleteProject(projectId) {
  try {
    await api(`/api/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
    showAlert('Proyecto eliminado correctamente.');
    await loadProjects();
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

function renderAuditControls() {
  if (!state.standard) return;
  els.auditProjectSelect.innerHTML = state.projects
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.riskLevel.toUpperCase())})</option>`)
    .join('');

  if (state.selectedAuditProjectId && state.projects.some((p) => p.id === state.selectedAuditProjectId)) {
    els.auditProjectSelect.value = state.selectedAuditProjectId;
  } else if (state.projects[0]) {
    state.selectedAuditProjectId = state.projects[0].id;
  }

  els.auditCriteriaList.innerHTML = state.standard.auditCriteria
    .map(
      (c) => `
      <div class="criterion-row" data-criterion="${escapeHtml(c.id)}" data-status="cumple">
        <div>
          <strong>${c.number}. ${escapeHtml(c.title)}</strong>
          <div class="muted"><small>Pilar: ${escapeHtml(c.pillar)}${c.critical ? ' · CRÍTICO' : ''}</small></div>
        </div>
        <div class="segmented-pills" role="group" aria-label="Estado de ${escapeHtml(c.title)}">
          <button type="button" class="seg-btn active" data-val="cumple">Cumple</button>
          <button type="button" class="seg-btn" data-val="observacion">Obs.</button>
          <button type="button" class="seg-btn" data-val="no_cumple">Falla</button>
          <button type="button" class="seg-btn" data-val="na">N/A</button>
        </div>
        <div>
          <input type="text" class="crit-evidence" placeholder="Evidencia verificable (ej. 14/14 tests OK, diff revisado)..." />
          <input type="text" class="crit-notes" placeholder="Notas opcionales" style="margin-top:0.4rem" />
        </div>
      </div>
    `,
    )
    .join('');

  els.auditCriteriaList.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.criterion-row');
      row.dataset.status = btn.dataset.val;
      row.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateLiveVerdict();
    });
  });

  els.auditCriteriaList.querySelectorAll('input').forEach((el) => {
    el.addEventListener('input', updateLiveVerdict);
  });

  updateLiveVerdict();
  renderAuditProjectContext();
}

function collectAuditItems() {
  return Array.from(els.auditCriteriaList.querySelectorAll('.criterion-row')).map((row) => ({
    id: row.dataset.criterion,
    status: row.dataset.status || 'cumple',
    evidence: row.querySelector('.crit-evidence').value.trim(),
    notes: row.querySelector('.crit-notes').value.trim(),
  }));
}

function updateLiveVerdict() {
  if (!state.standard) return;
  const rows = Array.from(els.auditCriteriaList.querySelectorAll('.criterion-row'));
  rows.forEach((row) => {
    const status = row.dataset.status || 'cumple';
    const ev = row.querySelector('.crit-evidence').value.trim();
    const needsEv = (status === 'cumple' || status === 'observacion') && ev.length < 3;
    row.classList.toggle('needs-evidence', needsEv);
  });

  const evaluation = evaluateAuditVerdict(collectAuditItems());
  const { verdict, score, summary } = evaluation;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const stroke = verdictColor(verdict);

  els.liveVerdictBox.innerHTML = `
    <div class="gauge-wrap">
      <svg class="gauge-svg" viewBox="0 0 112 112">
        <circle class="gauge-track" cx="56" cy="56" r="${radius}"></circle>
        <circle class="gauge-progress" cx="56" cy="56" r="${radius}" stroke="${stroke}"
          stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"></circle>
      </svg>
      <div class="gauge-center">${score}%</div>
    </div>
    <span class="badge ${verdictBadgeClass(verdict)}">${escapeHtml(verdict)}</span>
    <small class="muted">Cumple: ${summary.cumple} · Obs: ${summary.observacion} · Falla: ${summary.no_cumple} · Sin ev.: ${summary.missingEvidence}</small>
  `;
}

function renderAuditProjectContext() {
  const project = state.projects.find((p) => p.id === els.auditProjectSelect.value);
  if (!project) {
    els.auditProjectSummary.textContent = 'Crea o selecciona un proyecto para auditar.';
    els.auditHistoryList.innerHTML = '<p class="muted">Sin proyecto seleccionado.</p>';
    return;
  }
  state.selectedAuditProjectId = project.id;
  els.auditProjectSummary.textContent = `Riesgo: ${project.riskLevel.toUpperCase()} · Docs exigidos: ${project.proportionality?.requiredDocs?.join(', ') || ''}`;

  if (!project.audits || project.audits.length === 0) {
    els.auditHistoryList.innerHTML = '<p class="muted">Este proyecto aún no tiene auditorías registradas.</p>';
    return;
  }

  els.auditHistoryList.innerHTML = project.audits
    .map(
      (a) => `
      <div class="audit-history-item">
        <div>
          <span class="badge ${verdictBadgeClass(a.verdict)}">${escapeHtml(a.verdict)} (${a.score}%)</span>
          <strong>${escapeHtml(a.scope)}</strong>
          <div class="muted"><small>Auditor: ${escapeHtml(a.auditor)} · ${escapeHtml(new Date(a.createdAt).toLocaleString())}</small></div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-download-report" data-project="${escapeHtml(project.id)}" data-audit="${escapeHtml(a.id)}">
          Descargar Informe .md
        </button>
      </div>
    `,
    )
    .join('');

  els.auditHistoryList.querySelectorAll('.btn-download-report').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const md = await api(`/api/projects/${encodeURIComponent(btn.dataset.project)}/audits/${encodeURIComponent(btn.dataset.audit)}/report`);
        downloadMarkdown(`auditoria-${btn.dataset.audit}.md`, md);
      } catch (err) {
        showAlert(err.message, 'error');
      }
    });
  });
}

function renderStandardReference() {
  if (!state.standard) return;
  els.standardPillars.innerHTML = state.standard.pillars
    .map(
      (p) => `
      <article class="project-card">
        <div class="badges"><span class="badge">${escapeHtml(p.id)}</span></div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="muted">${escapeHtml(p.summary)}</p>
      </article>
    `,
    )
    .join('');

  els.standardMatrix.innerHTML = Object.entries(state.standard.proportionalityMatrix)
    .map(
      ([level, info]) => `
      <div class="project-card risk-${escapeHtml(level)}">
        <div class="badges"><span class="badge badge-${escapeHtml(level)}">${escapeHtml(info.label)}</span></div>
        <p class="muted">${escapeHtml(info.description)}</p>
        <small><strong>Docs:</strong> ${escapeHtml(info.requiredDocs.join(', '))}</small>
        <small><strong>Pruebas:</strong> ${escapeHtml(info.testing)}</small>
        <small><strong>Revisión:</strong> ${escapeHtml(info.review)}</small>
      </div>
    `,
    )
    .join('');
}

function downloadMarkdown(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function loadProjects() {
  const { projects } = await api('/api/projects');
  state.projects = projects;
  renderProjects();
  renderAuditControls();
}

async function init() {
  try {
    await detectMode();
    state.standard = await api('/api/standard');
    els.selectAppType.innerHTML = state.standard.appTypes
      .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
      .join('');
    els.selectDataClass.innerHTML = state.standard.dataClassifications
      .map((d) => `<option value="${escapeHtml(d)}" ${d === 'Interno' ? 'selected' : ''}>${escapeHtml(d)}</option>`)
      .join('');

    renderProportionalityPreview();
    renderStandardReference();
    await loadProjects();
  } catch (err) {
    showAlert(`Error al inicializar: ${err.message}`, 'error');
  }
}

els.tabs.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
els.btnToggleCreator.addEventListener('click', () => {
  els.creatorCard.classList.toggle('hidden');
  setWizardStep(1);
});
els.btnCloseCreator.addEventListener('click', () => els.creatorCard.classList.add('hidden'));

els.stepPills.forEach((pill) => pill.addEventListener('click', () => setWizardStep(Number(pill.dataset.step))));
document.querySelectorAll('.btn-next-step').forEach((btn) =>
  btn.addEventListener('click', () => setWizardStep(Number(btn.dataset.next))),
);
document.querySelectorAll('.btn-prev-step').forEach((btn) =>
  btn.addEventListener('click', () => setWizardStep(Number(btn.dataset.prev))),
);

els.riskCards.forEach((card) => {
  card.addEventListener('click', () => {
    const risk = card.dataset.risk;
    els.selectRiskLevel.value = risk;
    els.riskCards.forEach((c) => c.classList.toggle('active', c === card));
    renderProportionalityPreview();
  });
});

els.btnFillTemplate.addEventListener('click', () => {
  const f = els.projectForm;
  f.elements.name.value = 'Asistente de Soporte IA';
  f.elements.description.value = 'Agente web para clasificar tickets de soporte técnico y sugerir respuestas verificadas.';
  f.elements.stack.value = 'Node.js, Workers, Vectorize';
  f.elements.riskJustification.value = 'Procesa consultas internas de clientes y usa APIs de LLM.';
  f.elements.usesAI.checked = true;
  f.elements.users.value = 'Agentes de soporte\nSupervisores';
  f.elements.requirements.value = 'Clasificación automática de tickets\nHistorial auditable de respuestas';
  f.elements.businessRules.value = 'No inventar políticas ni responder sin fuente verificada';
  f.elements.acceptanceCriteria.value = 'Evals >= 90% de precisión\nPruebas de integración en verde';
  f.elements.entities.value = 'Ticket\nRespuestaSugerida\nEvaluacion';
  f.elements.securityControls.value = 'Mitigación de prompt injection\nValidación de entradas y lockfile';
  showAlert('Plantilla de ejemplo cargada en el asistente.');
});

els.projectSearch.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderProjects();
});

els.riskFilterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    state.riskFilter = pill.dataset.filter;
    els.riskFilterPills.forEach((p) => p.classList.toggle('active', p === pill));
    renderProjects();
  });
});

els.btnCloseDocs.addEventListener('click', () => els.docsModal.classList.add('hidden'));
els.docsModal.addEventListener('click', (e) => {
  if (e.target === els.docsModal) els.docsModal.classList.add('hidden');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.docsModal.classList.contains('hidden')) {
    els.docsModal.classList.add('hidden');
  }
});

els.auditProjectSelect.addEventListener('change', renderAuditProjectContext);

els.btnCopyDoc.addEventListener('click', async () => {
  if (!state.activeDocs || !state.activeDocName) return;
  await navigator.clipboard.writeText(state.activeDocs[state.activeDocName] || '');
  showAlert(`Copiado ${state.activeDocName} al portapapeles.`);
});

els.btnDownloadDoc.addEventListener('click', () => {
  if (!state.activeDocs || !state.activeDocName) return;
  downloadMarkdown(state.activeDocName, state.activeDocs[state.activeDocName] || '');
});

els.projectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(els.projectForm);
  const payload = {
    name: fd.get('name'),
    description: fd.get('description'),
    appType: fd.get('appType'),
    dataClassification: fd.get('dataClassification'),
    riskLevel: fd.get('riskLevel'),
    stack: fd.get('stack'),
    riskJustification: fd.get('riskJustification'),
    usesAI: fd.get('usesAI') === 'on',
    users: fd.get('users'),
    requirements: fd.get('requirements'),
    businessRules: fd.get('businessRules'),
    acceptanceCriteria: fd.get('acceptanceCriteria'),
    entities: fd.get('entities'),
    securityControls: fd.get('securityControls'),
  };

  try {
    const { project } = await api('/api/projects', { method: 'POST', body: JSON.stringify(payload) });
    els.projectForm.reset();
    els.creatorCard.classList.add('hidden');
    showAlert(`App "${project.name}" creada con documentación ASE 1.2.`);
    await loadProjects();
    await openDocsViewer(project.id);
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

els.auditForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const projectId = els.auditProjectSelect.value;
  if (!projectId) {
    showAlert('Selecciona un proyecto primero.', 'error');
    return;
  }
  const fd = new FormData(els.auditForm);
  const exReq = document.getElementById('ex-req').value.trim();
  const exceptions = exReq
    ? [{
        requirement: exReq,
        justification: document.getElementById('ex-just').value.trim(),
        risk: document.getElementById('ex-risk').value.trim(),
        owner: document.getElementById('ex-owner').value.trim(),
        mitigation: document.getElementById('ex-mit').value.trim(),
        expiresAt: document.getElementById('ex-exp').value,
      }]
    : [];

  try {
    const { audit } = await api(`/api/projects/${encodeURIComponent(projectId)}/audits`, {
      method: 'POST',
      body: JSON.stringify({
        auditor: fd.get('auditor'),
        scope: fd.get('scope'),
        items: collectAuditItems(),
        exceptions,
      }),
    });
    showAlert(`Auditoría guardada: ${audit.verdict} (${audit.score}%).`);
    await loadProjects();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

// TOUR GUIADO INTERACTIVO
const TOUR_STEPS = [
  {
    tab: 'projects',
    target: '#kpi-strip',
    title: '1. Resumen y Estado del Workspace',
    desc: 'Aquí ves cuántas apps tienes registradas, cuántas han sido auditadas, cuáles son de riesgo alto y cuántas usan IA o servidores MCP.',
  },
  {
    tab: 'projects',
    target: '#btn-toggle-creator',
    title: '2. Asistente de Creación ASE 1.2',
    desc: 'Haz clic en "Nueva App ASE 1.2" para abrir el asistente de 3 pasos. Puedes usar "Cargar ejemplo" para probar rápidamente cómo funciona.',
  },
  {
    tab: 'projects',
    target: '#projects-list',
    title: '3. Documentación y Prompts Automáticos',
    desc: 'En cada tarjeta puedes abrir "Docs y Prompt" para copiar o descargar los 6 entregables Markdown generados según el nivel de riesgo.',
  },
  {
    tab: 'audits',
    target: '#live-verdict-box',
    title: '4. Auditoría QA y Veredicto en Vivo',
    desc: 'Evalúa los 10 criterios de la Sección 11 adjuntando evidencia verificable. El Gauge SVG calcula automáticamente el puntaje y el veredicto.',
  },
  {
    tab: 'standard',
    target: '#standard-matrix',
    title: '5. Estándar y Proporcionalidad',
    desc: 'Consulta en cualquier momento los 8 pilares técnicos y qué documentos o pruebas aplican según el riesgo Bajo, Medio o Alto.',
  },
];

let tourIndex = -1;

function clearTourHighlight() {
  document.querySelectorAll('.tour-highlight').forEach((el) => el.classList.remove('tour-highlight'));
}

function renderTourStep(index) {
  if (index < 0 || index >= TOUR_STEPS.length) {
    closeTour();
    return;
  }
  tourIndex = index;
  const step = TOUR_STEPS[tourIndex];
  switchTab(step.tab);
  clearTourHighlight();

  const targetEl = document.querySelector(step.target);
  if (targetEl) {
    targetEl.classList.add('tour-highlight');
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  els.tourStepLabel.textContent = `Paso ${tourIndex + 1} de ${TOUR_STEPS.length}`;
  els.tourTitle.textContent = step.title;
  els.tourDesc.textContent = step.desc;
  els.tourPrev.disabled = tourIndex === 0;
  els.tourNext.textContent = tourIndex === TOUR_STEPS.length - 1 ? 'Finalizar ✓' : 'Siguiente →';
  els.tourPopover.classList.remove('hidden');
}

function closeTour() {
  tourIndex = -1;
  clearTourHighlight();
  els.tourPopover.classList.add('hidden');
}

els.btnStartTour?.addEventListener('click', () => renderTourStep(0));
els.btnStartTourHelp?.addEventListener('click', () => renderTourStep(0));
els.tourPrev?.addEventListener('click', () => renderTourStep(tourIndex - 1));
els.tourNext?.addEventListener('click', () => {
  if (tourIndex >= TOUR_STEPS.length - 1) closeTour();
  else renderTourStep(tourIndex + 1);
});
els.tourClose?.addEventListener('click', closeTour);

els.helpGoCreate?.addEventListener('click', () => {
  switchTab('projects');
  els.creatorCard.classList.remove('hidden');
  setWizardStep(1);
  els.creatorCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
els.helpGoProjects?.addEventListener('click', () => switchTab('projects'));
els.helpGoAudit?.addEventListener('click', () => switchTab('audits'));

init();

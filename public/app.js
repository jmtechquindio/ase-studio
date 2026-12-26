import {
  APP_TYPES,
  ASE_12_SECTIONS,
  ASE_IA_MAN_01_SECTIONS,
  AUDIT_CRITERIA,
  AUTONOMY_LEVELS,
  CRITICAL_BLOCKERS,
  DATA_CLASSIFICATIONS,
  INITIAL_STANDARDS,
  INITIAL_STANDARD_VERSIONS,
  PILLARS,
  PROJECT_STATUSES,
  PROPORTIONALITY_MATRIX,
  RISK_LEVELS,
  ROLES_PERMISSIONS,
  TECH_DATABASES,
  TECH_DEVOPS,
  TECH_FRAMEWORKS,
  TECH_INFRA,
  TECH_LANGUAGES,
  TECH_SECURITY,
  TECH_TESTING,
  TECH_UTILITIES,
  VERSION_STATUSES,
  buildAgentMasterPrompt,
  computeSectionDiff,
  evaluateAudit100,
  generateAuditReportMarkdown,
  generateProjectDocs,
  generateSmartRecommendations,
  getProportionalityProfile,
  hasPermission,
  validateAuditInput,
  validateProjectInput,
} from './ase-domain.mjs';

const LOCAL_DB_KEY = 'ase_studio_db_v3';
const AUTH_TOKEN_KEY = 'ase_studio_token_v1';
const LEGACY_PROJECTS_KEY = 'ase_studio_projects_v1';

const state = {
  mode: 'server',
  authToken: localStorage.getItem(AUTH_TOKEN_KEY) || '',
  currentUser: null,
  standard: null,
  users: [],
  standards: [],
  projects: [],
  dashboard: null,
  searchQuery: '',
  riskFilter: 'all',
  stdSearch: '',
  stdLevelFilter: 'all',
  wizardStep: 1,
  techFilter: '',
  selectedTech: {
    languages: new Set(),
    frameworks: new Set(),
    databases: new Set(),
    infrastructure: new Set(),
    utilities: new Set(),
    testingTools: new Set(),
    securityTools: new Set(),
    devopsTools: new Set(),
  },
  activeAutonomy: 2,
  activeDocs: null,
  activeDocName: null,
  selectedAuditProjectId: null,
};

const els = {
  authScreen: document.getElementById('auth-screen'),
  appShell: document.getElementById('app-shell'),
  authAlert: document.getElementById('auth-alert'),
  authTabLogin: document.getElementById('auth-tab-login'),
  authTabRegister: document.getElementById('auth-tab-register'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  sessionUserName: document.getElementById('session-user-name'),
  sessionUserEmail: document.getElementById('session-user-email'),
  sessionUserRole: document.getElementById('session-user-role'),
  btnLogout: document.getElementById('btn-logout'),
  alert: document.getElementById('global-alert'),
  modeIndicator: document.getElementById('mode-indicator'),
  navCountProjects: document.getElementById('nav-count-projects'),
  navCountAudits: document.getElementById('nav-count-audits'),
  tabs: document.querySelectorAll('.tab-btn'),
  panels: document.querySelectorAll('.tab-panel'),
  // Dashboard
  dashRoleEyebrow: document.getElementById('dash-role-eyebrow'),
  dashWelcomeTitle: document.getElementById('dash-welcome-title'),
  dashWelcomeSub: document.getElementById('dash-welcome-sub'),
  dashboardKpis: document.getElementById('dashboard-kpis'),
  dashboardMyWorkspace: document.getElementById('dashboard-my-workspace'),
  dashboardMyActivity: document.getElementById('dashboard-my-activity'),
  dashboardStandardsList: document.getElementById('dashboard-standards-list'),
  dashboardActivityList: document.getElementById('dashboard-activity-list'),
  dashGoStandard: document.getElementById('dash-go-standard'),
  dashGoAudit: document.getElementById('dash-go-audit'),
  btnOpenUsersModal: document.getElementById('btn-open-users-modal'),
  // Projects
  kpiStrip: document.getElementById('kpi-strip'),
  creatorCard: document.getElementById('creator-card'),
  btnToggleCreator: document.getElementById('btn-toggle-creator'),
  btnCloseCreator: document.getElementById('btn-close-creator'),
  btnFillTemplate: document.getElementById('btn-fill-template'),
  projectForm: document.getElementById('project-form'),
  selectAppType: document.getElementById('select-app-type'),
  selectDataClass: document.getElementById('select-data-class'),
  selectProjectStatus: document.getElementById('select-project-status'),
  selectRiskLevel: document.getElementById('select-risk-level'),
  riskCards: document.querySelectorAll('#risk-cards .risk-card'),
  stepPills: document.querySelectorAll('.step-pill'),
  wizardSteps: document.querySelectorAll('.wizard-step'),
  creatorProportionality: document.getElementById('creator-proportionality'),
  chipsLanguages: document.getElementById('chips-languages'),
  chipsFrameworks: document.getElementById('chips-frameworks'),
  chipsDatabases: document.getElementById('chips-databases'),
  chipsInfra: document.getElementById('chips-infra'),
  chipsUtilities: document.getElementById('chips-utilities'),
  chipsTesting: document.getElementById('chips-testing'),
  chipsSecurity: document.getElementById('chips-security'),
  chipsDevops: document.getElementById('chips-devops'),
  techFilterInput: document.getElementById('tech-filter-input'),
  btnClearTech: document.getElementById('btn-clear-tech'),
  techStackSummary: document.getElementById('tech-stack-summary'),
  projectSearch: document.getElementById('project-search'),
  riskFilterPills: document.querySelectorAll('#risk-filter-pills .filter-pill'),
  projectsList: document.getElementById('projects-list'),
  wizardProgressFill: document.getElementById('wizard-progress-fill'),
  coachTitle: document.getElementById('coach-title'),
  coachMessage: document.getElementById('coach-message'),
  btnCoachSuggest: document.getElementById('btn-coach-suggest'),
  copilotAppName: document.getElementById('copilot-app-name'),
  copilotAppMeta: document.getElementById('copilot-app-meta'),
  copilotChecklist: document.getElementById('copilot-checklist'),
  // Standard & Versions
  standardSearch: document.getElementById('standard-search'),
  standardLevelFilter: document.querySelectorAll('#standard-level-filter .filter-pill'),
  standardChapterNav: document.getElementById('standard-chapter-nav'),
  standardSectionsList: document.getElementById('standard-sections-list'),
  btnCopyStandard: document.getElementById('btn-copy-standard'),
  btnDownloadStandard: document.getElementById('btn-download-standard'),
  versionDocSelect: document.getElementById('version-doc-select'),
  versionStatusSummary: document.getElementById('version-status-summary'),
  versionsHistoryList: document.getElementById('versions-history-list'),
  diffFromSelect: document.getElementById('diff-from-select'),
  diffToSelect: document.getElementById('diff-to-select'),
  btnRunDiff: document.getElementById('btn-run-diff'),
  diffOutput: document.getElementById('diff-output'),
  btnNewStdVersion: document.getElementById('btn-new-std-version'),
  standardMatrix: document.getElementById('standard-matrix'),
  // Agent Manual
  agentProjectSelect: document.getElementById('agent-project-select'),
  autonomyCards: document.querySelectorAll('#autonomy-cards .risk-card'),
  autonomyDetailBox: document.getElementById('autonomy-detail-box'),
  agentMasterPromptPreview: document.getElementById('agent-master-prompt-preview'),
  btnCopyMasterPrompt: document.getElementById('btn-copy-master-prompt'),
  btnCopyMasterPrompt2: document.getElementById('btn-copy-master-prompt-2'),
  btnSaveAgentConfig: document.getElementById('btn-save-agent-config'),
  agentManualSections: document.getElementById('agent-manual-sections'),
  // Audits
  auditProjectSelect: document.getElementById('audit-project-select'),
  auditProjectSummary: document.getElementById('audit-project-summary'),
  auditForm: document.getElementById('audit-form'),
  auditCriteriaList: document.getElementById('audit-criteria-list'),
  liveVerdictBox: document.getElementById('live-verdict-box'),
  auditHistoryList: document.getElementById('audit-history-list'),
  btnPrintPdf: document.getElementById('btn-print-pdf'),
  findingForm: document.getElementById('finding-form'),
  findingBlocker: document.getElementById('finding-blocker'),
  projectFindingsList: document.getElementById('project-findings-list'),
  actionForm: document.getElementById('action-form'),
  projectActionsList: document.getElementById('project-actions-list'),
  smartInsightsBox: document.getElementById('smart-insights-box'),
  // Modals
  docsModal: document.getElementById('docs-modal'),
  docsModalTitle: document.getElementById('docs-modal-title'),
  docsTabs: document.getElementById('docs-tabs'),
  docContent: document.getElementById('doc-content'),
  btnCloseDocs: document.getElementById('btn-close-docs'),
  btnCopyDoc: document.getElementById('btn-copy-doc'),
  btnDownloadDoc: document.getElementById('btn-download-doc'),
  usersModal: document.getElementById('users-modal'),
  btnCloseUsers: document.getElementById('btn-close-users'),
  userCreateForm: document.getElementById('user-create-form'),
  usersList: document.getElementById('users-list'),
  versionModal: document.getElementById('version-modal'),
  btnCloseVersionModal: document.getElementById('btn-close-version-modal'),
  newVersionForm: document.getElementById('new-version-form'),
  editDraftModal: document.getElementById('edit-draft-modal'),
  editDraftSections: document.getElementById('edit-draft-sections'),
  btnCloseEditDraft: document.getElementById('btn-close-edit-draft'),
  btnSaveDraftSections: document.getElementById('btn-save-draft-sections'),
  // Help & Tour
  btnStartTour: document.getElementById('btn-start-tour'),
  btnStartTourHelp: document.getElementById('btn-start-tour-help'),
  helpGoCreate: document.getElementById('help-go-create'),
  helpGoAgent: document.getElementById('help-go-agent'),
  helpGoAudit: document.getElementById('help-go-audit'),
  tourPopover: document.getElementById('tour-popover'),
  tourStepLabel: document.getElementById('tour-step-label'),
  tourTitle: document.getElementById('tour-title'),
  tourDesc: document.getElementById('tour-desc'),
  tourPrev: document.getElementById('tour-prev'),
  tourPractice: document.getElementById('tour-practice'),
  tourNext: document.getElementById('tour-next'),
  tourClose: document.getElementById('tour-close'),
  btnFloatingAssistant: document.getElementById('btn-floating-assistant'),
  assistantProgressBar: document.getElementById('assistant-progress-bar'),
  assistantLessonPills: document.getElementById('assistant-lesson-pills'),
  assistantTipBox: document.getElementById('assistant-tip-box'),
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

function showAuthAlert(message, type = 'error') {
  els.authAlert.textContent = message;
  els.authAlert.className = `alert ${type}`;
  setTimeout(() => {
    els.authAlert.className = 'alert hidden';
  }, 4500);
}

function getActiveUser() {
  return state.currentUser || { id: '', name: 'Invitado', email: '', role: 'Consulta' };
}

function simpleHash(pw) {
  let h = 2166136261;
  const s = String(pw || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv:${(h >>> 0).toString(16)}`;
}

/* MODO ESTÁTICO LOCALSTORAGE (GITHUB PAGES) */
function readLocalDb() {
  const raw = localStorage.getItem(LOCAL_DB_KEY);
  if (raw) return JSON.parse(raw);

  // Migrar proyectos previos si existen en ase_studio_projects_v1
  let legacyProjects = [];
  try {
    const leg = localStorage.getItem(LEGACY_PROJECTS_KEY);
    if (leg) legacyProjects = JSON.parse(leg);
  } catch { /* ignorar */ }

  const audits = [];
  const projects = legacyProjects.map((p) => {
    if (Array.isArray(p.audits)) {
      for (const a of p.audits) audits.push({ projectId: p.id, ...a });
    }
    const { audits: _ignored, ...rest } = p;
    return { owner: 'Equipo de Ingeniería', platform: 'Web', version: '1.0.0', status: 'En desarrollo', ...rest };
  });

  if (projects.length === 0) {
    projects.push({
      id: 'ase-demo-portal',
      createdAt: '2026-12-20T12:00:00.000Z',
      updatedAt: '2026-12-20T12:30:00.000Z',
      name: 'Portal de Reservas Clínicas',
      description: 'Sistema web para agendar citas médicas, gestionar horarios de especialistas y enviar recordatorios.',
      appType: 'Sistema Administrativo',
      owner: 'Diana Dev',
      platform: 'Web / Cloud',
      repository: 'https://github.com/jmtechquindio/portal-reservas',
      version: '1.0.0',
      status: 'En revisión',
      riskLevel: 'alto',
      riskJustification: 'Maneja datos personales de salud y autenticación de pacientes.',
      stack: 'Node.js, PostgreSQL, HTML/CSS/JS',
      dataClassification: 'Restringido',
      users: ['Pacientes', 'Médicos'],
      requirements: ['Registro seguro', 'Agenda de citas'],
      businessRules: ['Sin doble reserva'],
      acceptanceCriteria: ['Pruebas en verde'],
      entities: ['Paciente', 'Cita'],
      securityControls: ['RBAC', 'Lockfile verificado'],
      usesAI: false,
    });
  }

  const db = {
    users: [
      { id: 'usr-admin', name: 'Ana Admin', email: 'admin@ase.local', passwordHash: simpleHash('Admin123!'), role: 'Administrador', assignedProjectIds: [] },
      { id: 'usr-auditor', name: 'Carlos Auditor', email: 'auditor@ase.local', passwordHash: simpleHash('Auditor123!'), role: 'Auditor', assignedProjectIds: [] },
      { id: 'usr-dev', name: 'Diana Dev', email: 'dev@ase.local', passwordHash: simpleHash('Dev123!'), role: 'Desarrollador', assignedProjectIds: [] },
      { id: 'usr-viewer', name: 'Luis Consulta', email: 'consulta@ase.local', passwordHash: simpleHash('Consulta123!'), role: 'Consulta', assignedProjectIds: [] },
    ],
    sessions: {},
    standards: structuredClone(INITIAL_STANDARDS),
    standardVersions: structuredClone(INITIAL_STANDARD_VERSIONS),
    projects,
    agentConfigurations: projects.map((p) => ({ id: crypto.randomUUID(), projectId: p.id, autonomyLevel: 2 })),
    audits,
    auditFindings: [],
    correctiveActions: [],
    changeHistory: [
      { id: crypto.randomUUID(), timestamp: new Date().toISOString(), actor: 'Sistema ASE', detail: 'Estándares ASE 1.2, ASE-IA-MAN-01 y ASE-AUD-01 inicializados en Borrador' },
    ],
  };
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  return db;
}

function writeLocalDb(db) {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
}

async function detectMode() {
  try {
    const res = await fetch('./api/health');
    if (res.ok) {
      const data = await res.json();
      if (data?.status === 'ok') {
        state.mode = 'server';
        els.modeIndicator.textContent = 'Servidor Node.js · Activo';
        return;
      }
    }
  } catch { /* modo estático */ }
  state.mode = 'static';
  els.modeIndicator.textContent = 'GitHub Pages · Modo Local';
}

async function api(path, options = {}) {
  if (state.mode === 'static') return handleStaticApi(path, options);
  const url = path.startsWith('/') ? `.${path}` : path;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.authToken) headers.Authorization = `Bearer ${state.authToken}`;
  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    clearSession();
  }
  if (!res.ok) {
    const details = Array.isArray(data?.details) ? ` ${data.details.join(' ')}` : '';
    throw new Error((data?.error || 'Error en la solicitud') + details);
  }
  return data;
}

function handleStaticApi(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const db = readLocalDb();
  if (!db.sessions) db.sessions = {};

  if (path === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordHash !== simpleHash(body.password)) {
      throw new Error('Credenciales inválidas.');
    }
    const token = crypto.randomUUID();
    db.sessions[token] = user.id;
    writeLocalDb(db);
    const { passwordHash: _p, ...safeUser } = user;
    return { token, user: safeUser };
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!body.name || !email || !body.password || String(body.password).length < 6) {
      throw new Error('Nombre, correo y contraseña (mínimo 6 caracteres) son obligatorios.');
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('Ya existe un usuario con ese correo.');
    }
    const user = {
      id: crypto.randomUUID(),
      name: String(body.name).trim(),
      email,
      passwordHash: simpleHash(body.password),
      role: 'Desarrollador',
      assignedProjectIds: [],
    };
    db.users.push(user);
    const token = crypto.randomUUID();
    db.sessions[token] = user.id;
    db.changeHistory.unshift({ id: crypto.randomUUID(), timestamp: new Date().toISOString(), actor: user.name, detail: `Usuario ${user.name} registrado` });
    writeLocalDb(db);
    const { passwordHash: _p, ...safeUser } = user;
    return { token, user: safeUser };
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    delete db.sessions[state.authToken];
    writeLocalDb(db);
    return { loggedOut: true };
  }

  const sessionUserId = db.sessions[state.authToken];
  const actorRaw = db.users.find((u) => u.id === sessionUserId);
  const actor = actorRaw ? (({ passwordHash: _p, ...s }) => s)(actorRaw) : null;

  if (path === '/api/auth/me' && method === 'GET') {
    if (!actor) throw new Error('No autenticado.');
    return { user: actor };
  }

  const checkPerm = (perm) => {
    if (!actor) throw new Error('No autenticado.');
    if (!hasPermission(actor.role, perm)) {
      throw new Error(`Permiso denegado para el rol "${actor.role}" (requiere: ${perm}).`);
    }
  };

  if (path === '/api/standard' && method === 'GET') {
    return {
      version: '1.2',
      pillars: PILLARS,
      auditCriteria: AUDIT_CRITERIA,
      riskLevels: RISK_LEVELS,
      appTypes: APP_TYPES,
      dataClassifications: DATA_CLASSIFICATIONS,
      projectStatuses: PROJECT_STATUSES,
      versionStatuses: VERSION_STATUSES,
      autonomyLevels: AUTONOMY_LEVELS,
      criticalBlockers: CRITICAL_BLOCKERS,
      rolesPermissions: ROLES_PERMISSIONS,
      techCatalog: {
        languages: TECH_LANGUAGES,
        frameworks: TECH_FRAMEWORKS,
        databases: TECH_DATABASES,
        infrastructure: TECH_INFRA,
        utilities: TECH_UTILITIES,
        testingTools: TECH_TESTING,
        securityTools: TECH_SECURITY,
        devopsTools: TECH_DEVOPS,
      },
      proportionalityMatrix: PROPORTIONALITY_MATRIX,
    };
  }

  if (path === '/api/users' && method === 'GET') {
    if (!actor) throw new Error('No autenticado.');
    return { users: db.users.map(({ passwordHash: _p, ...s }) => s) };
  }

  if (path === '/api/users' && method === 'POST') {
    checkPerm('users:manage');
    const user = {
      id: crypto.randomUUID(),
      name: body.name,
      email: String(body.email).trim().toLowerCase(),
      passwordHash: simpleHash(body.password || 'Temp1234!'),
      role: body.role,
      assignedProjectIds: [],
    };
    db.users.push(user);
    writeLocalDb(db);
    const { passwordHash: _p, ...safeUser } = user;
    return { user: safeUser };
  }

  const userRoleMatch = path.match(/^\/api\/users\/([^/]+)\/role$/);
  if (userRoleMatch && method === 'PATCH') {
    checkPerm('users:manage');
    const u = db.users.find((x) => x.id === decodeURIComponent(userRoleMatch[1]));
    if (!u) throw new Error('Usuario no encontrado.');
    u.role = body.role;
    writeLocalDb(db);
    const { passwordHash: _p, ...safeUser } = u;
    return { user: safeUser };
  }

  if (path === '/api/dashboard' && method === 'GET') {
    if (!actor) throw new Error('No autenticado.');
    const aseStd = db.standards.find((s) => s.id === 'std-ase-12');
    const ver = db.standardVersions.find((v) => v.id === aseStd?.currentVersionId) || db.standardVersions[0];
    const myProjects = db.projects.filter((p) => p.owner === actor.name || (actor.assignedProjectIds || []).includes(p.id));
    const myPendingActions = db.correctiveActions.filter((a) => a.owner === actor.name && a.status !== 'completada');
    const myAudits = db.audits.filter((a) => a.auditor === actor.name);
    const myRecentActivity = db.changeHistory.filter((h) => h.actor === actor.name).slice(0, 8);
    return {
      user: actor,
      standardName: 'ASE 1.2 — AI Software Engineering',
      standardVersion: ver?.versionNumber || '1.2',
      approvalStatus: ver?.approvalStatus || 'Borrador',
      projectsCount: db.projects.length,
      agentsConfigured: db.agentConfigurations.length,
      auditsCount: db.audits.length,
      pendingReviewCount: db.projects.filter((p) => p.status === 'En revisión' || !db.audits.some((a) => a.projectId === p.id)).length,
      openCriticalFindingsCount: db.auditFindings.filter((f) => f.severity === 'critico' && f.status !== 'cerrado').length,
      myProjectsCount: myProjects.length,
      myProjects: myProjects.slice(0, 5),
      myPendingActions,
      myAuditsCount: myAudits.length,
      myRecentActivity,
      recentActivity: db.changeHistory.slice(0, 12),
    };
  }

  if (path === '/api/standards' && method === 'GET') {
    return {
      standards: db.standards.map((s) => ({
        ...s,
        versions: db.standardVersions.filter((v) => v.standardId === s.id),
      })),
    };
  }

  const createVerMatch = path.match(/^\/api\/standards\/([^/]+)\/versions$/);
  if (createVerMatch && method === 'POST') {
    checkPerm('standards:create_version');
    const stdId = decodeURIComponent(createVerMatch[1]);
    const std = db.standards.find((s) => s.id === stdId);
    const prev = db.standardVersions.find((v) => v.id === std.currentVersionId);
    const ver = {
      id: crypto.randomUUID(),
      standardId: stdId,
      versionNumber: body.versionNumber,
      createdAt: new Date().toISOString(),
      author: actor.name,
      description: body.description,
      reason: body.reason,
      approvalStatus: 'Borrador',
      previousVersionId: prev?.id || null,
      sections: structuredClone(prev?.sections || []),
    };
    db.standardVersions.unshift(ver);
    db.changeHistory.unshift({ id: crypto.randomUUID(), timestamp: ver.createdAt, actor: actor.name, detail: `${std.code} v${ver.versionNumber} creada como Borrador` });
    writeLocalDb(db);
    return { version: ver };
  }

  const verStatusMatch = path.match(/^\/api\/standard-versions\/([^/]+)\/status$/);
  if (verStatusMatch && method === 'PATCH') {
    checkPerm('standards:approve');
    const ver = db.standardVersions.find((v) => v.id === decodeURIComponent(verStatusMatch[1]));
    if (!ver) throw new Error('Versión no encontrada.');
    if (ver.approvalStatus === 'Aprobado' && body.approvalStatus !== 'Obsoleto') {
      throw new Error('No se puede modificar un documento aprobado; cree una nueva versión.');
    }
    ver.approvalStatus = body.approvalStatus;
    if (body.approvalStatus === 'Aprobado') {
      db.standardVersions.forEach((o) => {
        if (o.standardId === ver.standardId && o.id !== ver.id && o.approvalStatus === 'Aprobado') o.approvalStatus = 'Obsoleto';
      });
      const std = db.standards.find((s) => s.id === ver.standardId);
      if (std) std.currentVersionId = ver.id;
    }
    db.changeHistory.unshift({ id: crypto.randomUUID(), timestamp: new Date().toISOString(), actor: actor.name, detail: `Versión ${ver.versionNumber} → ${body.approvalStatus}` });
    writeLocalDb(db);
    return { version: ver };
  }

  if (path.startsWith('/api/standard-versions/diff') && method === 'GET') {
    const url = new URL(path, 'http://localhost');
    const fromVer = db.standardVersions.find((v) => v.id === url.searchParams.get('from'));
    const toVer = db.standardVersions.find((v) => v.id === url.searchParams.get('to'));
    return {
      from: { versionNumber: fromVer?.versionNumber || '?' },
      to: { versionNumber: toVer?.versionNumber || '?' },
      changes: computeSectionDiff(fromVer?.sections || [], toVer?.sections || []),
    };
  }

  const verEditMatch = path.match(/^\/api\/standard-versions\/([^/]+)$/);
  if (verEditMatch && method === 'PUT') {
    checkPerm('standards:create_version');
    const ver = db.standardVersions.find((v) => v.id === decodeURIComponent(verEditMatch[1]));
    if (!ver) throw new Error('Versión no encontrada.');
    if (ver.approvalStatus === 'Aprobado' || ver.approvalStatus === 'Obsoleto') {
      throw new Error('Documento aprobado/obsoleto es inmutable.');
    }
    ver.sections = body.sections;
    db.changeHistory.unshift({ id: crypto.randomUUID(), timestamp: new Date().toISOString(), actor: actor.name, detail: `Contenido de borrador v${ver.versionNumber} editado` });
    writeLocalDb(db);
    return { version: ver };
  }

  if (path === '/api/projects' && method === 'GET') {
    const projects = db.projects.map((p) => ({
      ...p,
      proportionality: getProportionalityProfile(p.riskLevel),
      audits: db.audits.filter((a) => a.projectId === p.id),
      agentConfig: db.agentConfigurations.find((c) => c.projectId === p.id) || { autonomyLevel: 2 },
      findings: db.auditFindings.filter((f) => f.projectId === p.id),
      correctiveActions: db.correctiveActions.filter((a) => a.projectId === p.id),
    }));
    return { projects };
  }

  if (path === '/api/projects' && method === 'POST') {
    checkPerm('projects:write');
    const validation = validateProjectInput(body);
    if (!validation.valid) throw new Error(`Datos inválidos. ${validation.errors.join(' ')}`);
    const now = new Date().toISOString();
    const project = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...validation.data };
    db.projects.unshift(project);
    db.agentConfigurations.push({ id: crypto.randomUUID(), projectId: project.id, autonomyLevel: 2 });
    db.changeHistory.unshift({ id: crypto.randomUUID(), projectId: project.id, timestamp: now, actor: actor.name, detail: `Proyecto "${project.name}" creado` });
    writeLocalDb(db);
    return { project: { ...project, proportionality: getProportionalityProfile(project.riskLevel), audits: [], findings: [], correctiveActions: [], agentConfig: { autonomyLevel: 2 } } };
  }

  const delMatch = path.match(/^\/api\/projects\/([^/]+)$/);
  if (delMatch && method === 'DELETE') {
    checkPerm('projects:write');
    const id = decodeURIComponent(delMatch[1]);
    db.projects = db.projects.filter((p) => p.id !== id);
    db.audits = db.audits.filter((a) => a.projectId !== id);
    db.auditFindings = db.auditFindings.filter((f) => f.projectId !== id);
    db.correctiveActions = db.correctiveActions.filter((a) => a.projectId !== id);
    writeLocalDb(db);
    return { deleted: true };
  }

  const agentMatch = path.match(/^\/api\/projects\/([^/]+)\/agent$/);
  if (agentMatch && method === 'PUT') {
    checkPerm('agent:configure');
    const id = decodeURIComponent(agentMatch[1]);
    let cfg = db.agentConfigurations.find((c) => c.projectId === id);
    if (!cfg) { cfg = { id: crypto.randomUUID(), projectId: id, autonomyLevel: body.autonomyLevel }; db.agentConfigurations.push(cfg); }
    else cfg.autonomyLevel = body.autonomyLevel;
    db.changeHistory.unshift({ id: crypto.randomUUID(), projectId: id, timestamp: new Date().toISOString(), actor: actor.name, detail: `Autonomía Nivel ${body.autonomyLevel}` });
    writeLocalDb(db);
    return { agentConfig: cfg };
  }

  const docsMatch = path.match(/^\/api\/projects\/([^/]+)\/docs$/);
  if (docsMatch && method === 'GET') {
    const project = db.projects.find((p) => p.id === decodeURIComponent(docsMatch[1]));
    return { docs: generateProjectDocs(project) };
  }

  const insightsMatch = path.match(/^\/api\/projects\/([^/]+)\/smart-insights$/);
  if (insightsMatch && method === 'GET') {
    const id = decodeURIComponent(insightsMatch[1]);
    const project = db.projects.find((p) => p.id === id);
    return {
      insights: generateSmartRecommendations(
        project,
        db.audits.filter((a) => a.projectId === id),
        db.auditFindings.filter((f) => f.projectId === id),
      ),
    };
  }

  const auditsMatch = path.match(/^\/api\/projects\/([^/]+)\/audits$/);
  if (auditsMatch && method === 'POST') {
    checkPerm('audits:create');
    const id = decodeURIComponent(auditsMatch[1]);
    const findings = db.auditFindings.filter((f) => f.projectId === id);
    const validation = validateAuditInput({ ...body, findings });
    if (!validation.valid) throw new Error(`Datos inválidos. ${validation.errors.join(' ')}`);
    const audit = { id: crypto.randomUUID(), projectId: id, createdAt: new Date().toISOString(), ...validation.data };
    db.audits.unshift(audit);
    db.changeHistory.unshift({ id: crypto.randomUUID(), projectId: id, timestamp: audit.createdAt, actor: actor.name, detail: `Auditoría "${audit.scope}": ${audit.score}%` });
    writeLocalDb(db);
    return { audit };
  }

  const findingsMatch = path.match(/^\/api\/projects\/([^/]+)\/findings$/);
  if (findingsMatch && method === 'POST') {
    checkPerm('findings:create');
    const id = decodeURIComponent(findingsMatch[1]);
    const finding = { id: crypto.randomUUID(), projectId: id, createdAt: new Date().toISOString(), status: 'abierto', ...body };
    db.auditFindings.unshift(finding);
    db.changeHistory.unshift({ id: crypto.randomUUID(), projectId: id, timestamp: finding.createdAt, actor: actor.name, detail: `Hallazgo [${finding.severity}]: ${finding.title}` });
    writeLocalDb(db);
    return { finding };
  }

  const findingPatchMatch = path.match(/^\/api\/projects\/([^/]+)\/findings\/([^/]+)$/);
  if (findingPatchMatch && method === 'PATCH') {
    const f = db.auditFindings.find((x) => x.id === decodeURIComponent(findingPatchMatch[2]));
    if (f) f.status = body.status;
    writeLocalDb(db);
    return { finding: f };
  }

  const actionsMatch = path.match(/^\/api\/projects\/([^/]+)\/actions$/);
  if (actionsMatch && method === 'POST') {
    checkPerm('findings:create');
    const id = decodeURIComponent(actionsMatch[1]);
    const action = { id: crypto.randomUUID(), projectId: id, createdAt: new Date().toISOString(), status: 'pendiente', ...body };
    db.correctiveActions.unshift(action);
    writeLocalDb(db);
    return { action };
  }

  const reportMatch = path.match(/^\/api\/projects\/([^/]+)\/audits\/([^/]+)\/report$/);
  if (reportMatch && method === 'GET') {
    const projectId = decodeURIComponent(reportMatch[1]);
    const auditId = decodeURIComponent(reportMatch[2]);
    const project = db.projects.find((p) => p.id === projectId);
    const audit = db.audits.find((a) => a.id === auditId);
    return generateAuditReportMarkdown(
      project,
      audit,
      db.auditFindings.filter((f) => f.projectId === projectId),
      db.correctiveActions.filter((a) => a.projectId === projectId),
    );
  }

  throw new Error('Operación no soportada.');
}

function verdictBadgeClass(verdict) {
  const v = String(verdict || '').toLowerCase();
  if (v.includes('alto') || v === 'aprobado') return 'badge-aprobado';
  if (v.includes('satisfactorio') || v.includes('observaciones')) return 'badge-observaciones';
  if (v.includes('condicionado')) return 'badge-condicionado';
  return 'badge-rechazado';
}

function verdictColor(verdict) {
  const v = String(verdict || '').toLowerCase();
  if (v.includes('alto') || v === 'aprobado') return '#22c55e';
  if (v.includes('satisfactorio') || v.includes('observaciones')) return '#f59e0b';
  if (v.includes('condicionado')) return '#f97316';
  return '#ef4444';
}

function switchTab(tabName) {
  els.tabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
  els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tabName}`));
}

const WIZARD_COACH_STEPS = {
  1: {
    title: 'Paso 1: Elige tus lenguajes, frameworks y utilidades',
    msg: 'Define con qué herramientas construirás el sistema. Usa un preset rápido o combina lenguajes, frameworks, BD, QA y DevOps.',
  },
  2: {
    title: 'Paso 2: Diagnóstico, propósito y clasificación de riesgo',
    msg: 'Describe el problema que resuelves y justifica el nivel de riesgo (Bajo, Medio o Alto) para calcular los controles ASE 1.2.',
  },
  3: {
    title: 'Paso 3: Usuarios, requisitos y reglas de negocio',
    msg: 'Define qué debe hacer la app y cómo validarás que funciona. Puedes usar los botones de "Agregar rápido" para avanzar en segundos.',
  },
  4: {
    title: 'Paso 4: Modelo de datos y controles de seguridad',
    msg: 'Enumera las entidades principales y los controles de seguridad mínimos antes de generar toda la documentación del proyecto.',
  },
};

function setWizardStep(step) {
  state.wizardStep = step;
  els.stepPills.forEach((p) => p.classList.toggle('active', Number(p.dataset.step) === step));
  els.wizardSteps.forEach((s) => s.classList.toggle('active', Number(s.dataset.step) === step));
  if (els.wizardProgressFill) els.wizardProgressFill.style.width = `${step * 25}%`;
  const coach = WIZARD_COACH_STEPS[step];
  if (coach && els.coachTitle && els.coachMessage) {
    els.coachTitle.textContent = coach.title;
    els.coachMessage.textContent = coach.msg;
  }
  updateWizardCopilot();
}

function updateWizardCopilot() {
  if (!els.copilotChecklist || !els.projectForm) return;
  const f = els.projectForm.elements;
  const name = f.name?.value?.trim() || 'Tu nueva aplicación';
  const risk = (f.riskLevel?.value || 'medio').toUpperCase();
  const appType = f.appType?.value || 'Aplicación Web';
  const stackCount = Object.values(state.selectedTech).reduce((acc, s) => acc + s.size, 0);

  if (els.copilotAppName) els.copilotAppName.textContent = name;
  if (els.copilotAppMeta) els.copilotAppMeta.textContent = `${appType} · Riesgo ${risk} · ${stackCount} tecnología(s)`;

  const checks = [
    { label: 'Stack tecnológico seleccionado', ok: stackCount > 0 || Boolean(f.stack?.value?.trim()) },
    { label: 'Nombre y descripción del problema', ok: (f.name?.value?.trim().length || 0) >= 3 && (f.description?.value?.trim().length || 0) >= 10 },
    { label: 'Riesgo justificado (Sección 7)', ok: (f.riskJustification?.value?.trim().length || 0) >= 5 },
    { label: 'Requisitos o reglas definidos', ok: Boolean(f.requirements?.value?.trim() || f.businessRules?.value?.trim()) },
    { label: 'Entidades o controles de seguridad', ok: Boolean(f.entities?.value?.trim() || f.securityControls?.value?.trim()) },
  ];

  els.copilotChecklist.innerHTML = checks
    .map((c) => `<div class="copilot-item ${c.ok ? 'ok' : ''}"><span>${c.ok ? '✓' : '○'}</span><span>${escapeHtml(c.label)}</span></div>`)
    .join('');
}

/* RENDERERS */
function renderUsersSelector() {
  const user = getActiveUser();
  if (els.sessionUserName) els.sessionUserName.textContent = user.name;
  if (els.sessionUserEmail) els.sessionUserEmail.textContent = user.email;
  if (els.sessionUserRole) els.sessionUserRole.textContent = user.role;

  els.usersList.innerHTML = state.users
    .map(
      (u) => `
      <div class="audit-history-item">
        <div>
          <strong>${escapeHtml(u.name)}</strong>
          <div class="muted"><small>${escapeHtml(u.email)}</small></div>
        </div>
        <select class="user-role-change" data-user="${escapeHtml(u.id)}" style="width:auto">
          ${Object.keys(ROLES_PERMISSIONS).map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
    `,
    )
    .join('');

  els.usersList.querySelectorAll('.user-role-change').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await api(`/api/users/${encodeURIComponent(sel.dataset.user)}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ role: sel.value }),
        });
        showAlert('Rol actualizado.');
        await refreshAll();
      } catch (err) {
        showAlert(err.message, 'error');
        renderUsersSelector();
      }
    });
  });
}

function renderDashboard() {
  const d = state.dashboard;
  if (!d) return;
  const user = d.user || getActiveUser();
  if (els.dashRoleEyebrow) els.dashRoleEyebrow.textContent = `Dashboard Personal · Rol: ${user.role}`;
  if (els.dashWelcomeTitle) els.dashWelcomeTitle.textContent = `Hola, ${user.name}`;
  if (els.dashWelcomeSub) {
    const roleHints = {
      Administrador: 'Control de estándares normativos, aprobación de versiones, usuarios y supervisión global.',
      Auditor: 'Evaluación técnica ASE-AUD-01, registro de hallazgos críticos y emisión de informes.',
      Desarrollador: 'Gestión de tus proyectos asignados, configuración de agente IA y acciones correctivas.',
      Consulta: 'Lectura de estándares aprobados, proyectos permitidos e informes de auditoría.',
    };
    els.dashWelcomeSub.textContent = roleHints[user.role] || '';
  }

  els.dashboardKpis.innerHTML = `
    <div class="kpi-card"><div><span class="kpi-label">Mis proyectos</span><span class="kpi-value">${d.myProjectsCount ?? 0}</span><small class="muted">Total plataforma: ${d.projectsCount}</small></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Mis tareas / acciones</span><span class="kpi-value">${(d.myPendingActions || []).length}</span><small class="muted">Pendientes asignadas</small></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Estándar activo</span><span class="kpi-value">ASE ${escapeHtml(d.standardVersion)}</span><small class="badge ${d.approvalStatus === 'Aprobado' ? 'badge-aprobado' : 'badge-observaciones'}">${escapeHtml(d.approvalStatus)}</small></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Críticos abiertos</span><span class="kpi-value" style="color:${d.openCriticalFindingsCount > 0 ? '#ef4444' : '#22c55e'}">${d.openCriticalFindingsCount}</span><small class="muted">Auditorías totales: ${d.auditsCount}</small></div></div>
  `;

  const myProjHtml = (d.myProjects || []).length > 0
    ? d.myProjects.map((p) => `<div class="activity-item"><strong>${escapeHtml(p.name)}</strong> · Riesgo ${escapeHtml(p.riskLevel.toUpperCase())} · ${escapeHtml(p.status || 'En diseño')}</div>`).join('')
    : '<p class="muted">No tienes proyectos asignados como responsable aún.</p>';
  const myActHtml = (d.myPendingActions || []).length > 0
    ? d.myPendingActions.map((a) => `<div class="activity-item"><strong>Acción pendiente:</strong> ${escapeHtml(a.description)}</div>`).join('')
    : '';
  els.dashboardMyWorkspace.innerHTML = `${myProjHtml}${myActHtml ? `<div style="margin-top:0.6rem">${myActHtml}</div>` : ''}`;

  els.dashboardMyActivity.innerHTML = (d.myRecentActivity || [])
    .map((a) => `<div class="activity-item">${escapeHtml(a.detail)}<div class="muted"><small>${escapeHtml(new Date(a.timestamp).toLocaleString())}</small></div></div>`)
    .join('') || '<p class="muted">Aún no has registrado acciones en esta cuenta.</p>';

  els.dashboardStandardsList.innerHTML = state.standards
    .map((s) => {
      const cur = s.versions.find((v) => v.id === s.currentVersionId) || s.versions[0];
      return `
        <div class="audit-history-item">
          <div>
            <strong>${escapeHtml(s.code)}</strong> — ${escapeHtml(s.title)}
            <div class="muted"><small>Versión ${escapeHtml(cur?.versionNumber || '1.2')} · Autor: ${escapeHtml(cur?.author || '')}</small></div>
          </div>
          <span class="badge ${cur?.approvalStatus === 'Aprobado' ? 'badge-aprobado' : 'badge-observaciones'}">${escapeHtml(cur?.approvalStatus || 'Borrador')}</span>
        </div>
      `;
    })
    .join('');

  els.dashboardActivityList.innerHTML = (d.recentActivity || [])
    .map(
      (a) => `
      <div class="activity-item">
        <strong>${escapeHtml(a.actor)}</strong>: ${escapeHtml(a.detail)}
        <div class="muted"><small>${escapeHtml(new Date(a.timestamp).toLocaleString())}</small></div>
      </div>
    `,
    )
    .join('') || '<p class="muted">Sin actividades recientes.</p>';
}

function renderProportionalityPreview() {
  if (!state.standard) return;
  const profile = state.standard.proportionalityMatrix[els.selectRiskLevel.value];
  if (!profile) return;
  els.creatorProportionality.innerHTML = `
    <strong>Proporcionalidad automática · ${escapeHtml(profile.label)}</strong>
    <span class="muted"> — ${escapeHtml(profile.description)}</span>
    <div class="prop-grid">
      <div class="prop-box"><span class="eyebrow">Documentos</span>${escapeHtml(profile.requiredDocs.join(', '))}</div>
      <div class="prop-box"><span class="eyebrow">Pruebas</span>${escapeHtml(profile.testing)}</div>
      <div class="prop-box"><span class="eyebrow">Revisión</span>${escapeHtml(profile.review)}</div>
    </div>
  `;
}

function renderProjects() {
  const total = state.projects.length;
  const audited = state.projects.filter((p) => p.audits?.length > 0).length;
  const totalAudits = state.projects.reduce((acc, p) => acc + (p.audits?.length || 0), 0);
  const highRisk = state.projects.filter((p) => p.riskLevel === 'alto').length;
  const aiEnabled = state.projects.filter((p) => p.usesAI).length;

  els.navCountProjects.textContent = String(total);
  els.navCountAudits.textContent = String(totalAudits);
  els.kpiStrip.innerHTML = `
    <div class="kpi-card"><div><span class="kpi-label">Apps registradas</span><span class="kpi-value">${total}</span></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Apps auditadas</span><span class="kpi-value">${audited} / ${total}</span></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Riesgo alto</span><span class="kpi-value">${highRisk}</span></div></div>
    <div class="kpi-card"><div><span class="kpi-label">Con IA / MCP</span><span class="kpi-value">${aiEnabled}</span></div></div>
  `;

  const q = state.searchQuery.toLowerCase();
  const filtered = state.projects.filter((p) => {
    const matchesRisk = state.riskFilter === 'all' || p.riskLevel === state.riskFilter;
    const matchesQuery = !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.stack.toLowerCase().includes(q) || (p.owner || '').toLowerCase().includes(q);
    return matchesRisk && matchesQuery;
  });

  if (filtered.length === 0) {
    els.projectsList.innerHTML = '<div class="card"><p class="muted">No hay proyectos que coincidan con el filtro.</p></div>';
    return;
  }

  els.projectsList.innerHTML = filtered
    .map((p) => {
      const latest = p.audits?.[0];
      const auditBadge = latest
        ? `<span class="badge ${verdictBadgeClass(latest.verdict)}">${escapeHtml(latest.verdict)} (${latest.score}%)</span>`
        : '<span class="badge">Sin auditar</span>';
      return `
        <article class="project-card risk-${escapeHtml(p.riskLevel)}" data-id="${escapeHtml(p.id)}">
          <div class="badges">
            <span class="badge badge-${escapeHtml(p.riskLevel)}">Riesgo ${escapeHtml(p.riskLevel.toUpperCase())}</span>
            <span class="badge">${escapeHtml(p.status || 'En diseño')} · v${escapeHtml(p.version || '1.0.0')}</span>
            ${auditBadge}
          </div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="muted">${escapeHtml(p.description)}</p>
          <div class="project-meta">
            <span>Resp: ${escapeHtml(p.owner || 'N/D')}</span>·<span>Stack: ${escapeHtml(p.stack)}</span>·<span>Autonomía: N${p.agentConfig?.autonomyLevel || 2}</span>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-sm btn-view-docs" data-id="${escapeHtml(p.id)}">Docs</button>
            <button type="button" class="btn btn-secondary btn-sm btn-go-agent" data-id="${escapeHtml(p.id)}">Agente IA</button>
            <button type="button" class="btn btn-primary btn-sm btn-go-audit" data-id="${escapeHtml(p.id)}">Auditar</button>
            <button type="button" class="btn btn-danger btn-sm btn-delete-project" data-id="${escapeHtml(p.id)}">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.btn-view-docs').forEach((b) => b.addEventListener('click', () => openDocsViewer(b.dataset.id)));
  document.querySelectorAll('.btn-go-agent').forEach((b) => b.addEventListener('click', () => {
    els.agentProjectSelect.value = b.dataset.id;
    renderAgentPanel();
    switchTab('agent');
  }));
  document.querySelectorAll('.btn-go-audit').forEach((b) => b.addEventListener('click', () => {
    state.selectedAuditProjectId = b.dataset.id;
    els.auditProjectSelect.value = b.dataset.id;
    renderAuditProjectContext();
    switchTab('audits');
  }));
  document.querySelectorAll('.btn-delete-project').forEach((b) => b.addEventListener('click', () => deleteProject(b.dataset.id)));
}

async function openDocsViewer(projectId) {
  try {
    const project = state.projects.find((p) => p.id === projectId);
    const { docs } = await api(`/api/projects/${encodeURIComponent(projectId)}/docs`);
    state.activeDocs = docs;
    const names = Object.keys(docs);
    state.activeDocName = names[0];
    els.docsModalTitle.textContent = `Documentación ASE 1.2 — ${project?.name || ''}`;
    els.docsTabs.innerHTML = names.map((n, i) => `<button type="button" class="doc-tab ${i === 0 ? 'active' : ''}" data-doc="${escapeHtml(n)}">${escapeHtml(n)}</button>`).join('');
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
    showAlert('Proyecto eliminado.');
    await refreshAll();
  } catch (err) {
    showAlert(err.message, 'error');
  }
}

/* ESTÁNDAR ASE 1.2 + VERSIONADO */
function renderStandardReader() {
  const stdObj = state.standards.find((s) => s.id === 'std-ase-12');
  const activeVer = stdObj?.versions.find((v) => v.id === stdObj.currentVersionId) || stdObj?.versions[0];
  const sections = activeVer?.sections || ASE_12_SECTIONS;

  const q = state.stdSearch.toLowerCase();
  const filtered = sections.filter((s) => {
    const matchLevel = state.stdLevelFilter === 'all' || s.level === state.stdLevelFilter;
    const matchQ = !q || s.chapter.toLowerCase().includes(q) || s.content.toLowerCase().includes(q);
    return matchLevel && matchQ;
  });

  els.standardChapterNav.innerHTML = filtered
    .map((s) => `<button type="button" class="chapter-link" data-sec="${escapeHtml(s.id)}">${escapeHtml(s.chapter)}</button>`)
    .join('');

  els.standardSectionsList.innerHTML = filtered
    .map(
      (s) => `
      <article class="std-section-card" id="${escapeHtml(s.id)}">
        <h4>
          <span>${escapeHtml(s.chapter)}</span>
          <span class="badge ${s.level === 'obligatorio' ? 'badge-alto' : 'badge-bajo'}">${escapeHtml(s.level.toUpperCase())}</span>
        </h4>
        <p>${escapeHtml(s.content)}</p>
      </article>
    `,
    )
    .join('') || '<p class="muted">Sin coincidencias en el estándar.</p>';

  els.standardChapterNav.querySelectorAll('.chapter-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.sec)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  // Versionado
  els.versionDocSelect.innerHTML = state.standards
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.code)} — ${escapeHtml(s.title)}</option>`)
    .join('');
  renderVersionsList();

  if (state.standard) {
    els.standardMatrix.innerHTML = Object.entries(state.standard.proportionalityMatrix)
      .map(
        ([level, info]) => `
        <div class="project-card risk-${escapeHtml(level)}">
          <div class="badges"><span class="badge badge-${escapeHtml(level)}">${escapeHtml(info.label)}</span></div>
          <p class="muted">${escapeHtml(info.description)}</p>
          <small><strong>Docs:</strong> ${escapeHtml(info.requiredDocs.join(', '))}</small>
          <small><strong>Pruebas:</strong> ${escapeHtml(info.testing)}</small>
        </div>
      `,
      )
      .join('');
  }
}

function renderVersionsList() {
  const std = state.standards.find((s) => s.id === els.versionDocSelect.value) || state.standards[0];
  if (!std) return;
  const cur = std.versions.find((v) => v.id === std.currentVersionId) || std.versions[0];
  els.versionStatusSummary.textContent = `Vigente: v${cur?.versionNumber || '1.2'} (${cur?.approvalStatus || 'Borrador'}) · Total versiones: ${std.versions.length}`;

  els.versionsHistoryList.innerHTML = std.versions
    .map(
      (v) => `
      <div class="audit-history-item">
        <div>
          <span class="badge ${v.approvalStatus === 'Aprobado' ? 'badge-aprobado' : 'badge-observaciones'}">${escapeHtml(v.approvalStatus)}</span>
          <strong>v${escapeHtml(v.versionNumber)}</strong> — ${escapeHtml(v.description)}
          <div class="muted"><small>Autor: ${escapeHtml(v.author)} · Motivo: ${escapeHtml(v.reason)}</small></div>
        </div>
        <div class="header-actions">
          ${v.approvalStatus === 'Borrador' || v.approvalStatus === 'En revisión' ? `<button type="button" class="btn btn-secondary btn-sm btn-edit-draft" data-id="${escapeHtml(v.id)}">Editar Borrador</button>` : ''}
          ${v.approvalStatus === 'Borrador' ? `<button type="button" class="btn btn-secondary btn-sm btn-ver-status" data-id="${escapeHtml(v.id)}" data-status="En revisión">Enviar a Revisión</button>` : ''}
          ${v.approvalStatus !== 'Aprobado' && v.approvalStatus !== 'Obsoleto' ? `<button type="button" class="btn btn-primary btn-sm btn-ver-status" data-id="${escapeHtml(v.id)}" data-status="Aprobado">Aprobar</button>` : ''}
        </div>
      </div>
    `,
    )
    .join('');

  els.versionsHistoryList.querySelectorAll('.btn-edit-draft').forEach((btn) => {
    btn.addEventListener('click', () => openEditDraftModal(std, btn.dataset.id));
  });

  els.versionsHistoryList.querySelectorAll('.btn-ver-status').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/standard-versions/${encodeURIComponent(btn.dataset.id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ approvalStatus: btn.dataset.status }),
        });
        showAlert(`Estado actualizado a ${btn.dataset.status}.`);
        await refreshAll();
      } catch (err) {
        showAlert(err.message, 'error');
      }
    });
  });

  const opts = std.versions.map((v) => `<option value="${escapeHtml(v.id)}">v${escapeHtml(v.versionNumber)} (${escapeHtml(v.approvalStatus)})</option>`).join('');
  els.diffFromSelect.innerHTML = opts;
  els.diffToSelect.innerHTML = opts;
}

/* MANUAL DEL AGENTE ASE-IA-MAN-01 */
function syncAgentFromProject() {
  const prev = els.agentProjectSelect.value;
  els.agentProjectSelect.innerHTML = state.projects
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
    .join('');
  if (prev && state.projects.some((p) => p.id === prev)) {
    els.agentProjectSelect.value = prev;
  }
  const project = state.projects.find((p) => p.id === els.agentProjectSelect.value) || state.projects[0] || null;
  state.activeAutonomy = project?.agentConfig?.autonomyLevel || 2;
  renderAgentPanel();
}

function renderAgentPanel() {
  const project = state.projects.find((p) => p.id === els.agentProjectSelect.value) || state.projects[0] || null;

  els.autonomyCards.forEach((c) => c.classList.toggle('active', Number(c.dataset.autonomy) === state.activeAutonomy));
  const auto = AUTONOMY_LEVELS[state.activeAutonomy] || AUTONOMY_LEVELS[2];
  els.autonomyDetailBox.innerHTML = `
    <strong>${escapeHtml(auto.name)}</strong>
    <p class="muted" style="margin:0.35rem 0">${escapeHtml(auto.summary)}</p>
    <small><strong>Permitido:</strong> ${escapeHtml(auto.allowed)}<br/><strong>Requiere aprobación:</strong> ${escapeHtml(auto.requiresApproval)}</small>
  `;
  els.agentMasterPromptPreview.textContent = buildAgentMasterPrompt(project, state.activeAutonomy);

  els.agentManualSections.innerHTML = ASE_IA_MAN_01_SECTIONS
    .map(
      (s) => `
      <article class="project-card">
        <div class="badges"><span class="badge">${escapeHtml(s.level.toUpperCase())}</span></div>
        <h3>${escapeHtml(s.chapter)}</h3>
        <p class="muted" style="white-space:pre-line">${escapeHtml(s.content)}</p>
      </article>
    `,
    )
    .join('');
}

/* AUDITORÍAS ASE-AUD-01 (100 PTS) */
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

  els.findingBlocker.innerHTML = `<option value="">Ninguno</option>` + CRITICAL_BLOCKERS.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');

  els.auditCriteriaList.innerHTML = AUDIT_CRITERIA.map(
    (c) => `
      <div class="criterion-row" data-criterion="${escapeHtml(c.id)}" data-status="cumple">
        <div>
          <strong>${c.number}. ${escapeHtml(c.title)} (${c.maxPoints} pts)</strong>
          <div class="muted"><small>Pilar: ${escapeHtml(c.pillar)}${c.critical ? ' · CRÍTICO' : ''}</small></div>
        </div>
        <div class="segmented-pills" role="group" aria-label="Estado de ${escapeHtml(c.title)}">
          <button type="button" class="seg-btn active" data-val="cumple">Cumple</button>
          <button type="button" class="seg-btn" data-val="observacion">Obs.</button>
          <button type="button" class="seg-btn" data-val="no_cumple">Falla</button>
          <button type="button" class="seg-btn" data-val="na">N/A</button>
        </div>
        <div>
          <input type="text" class="crit-evidence" placeholder="Evidencia verificable obligatoria..." />
          <input type="text" class="crit-notes" placeholder="Observaciones / justificación N/A" style="margin-top:0.4rem" />
        </div>
      </div>
    `,
  ).join('');

  els.auditCriteriaList.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.criterion-row');
      row.dataset.status = btn.dataset.val;
      row.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateLiveVerdict();
    });
  });

  els.auditCriteriaList.querySelectorAll('input').forEach((el) => el.addEventListener('input', updateLiveVerdict));
  updateLiveVerdict();
  renderAuditProjectContext();
}

function collectAuditItems() {
  return Array.from(els.auditCriteriaList.querySelectorAll('.criterion-row')).map((row) => {
    const status = row.dataset.status || 'cumple';
    const noteVal = row.querySelector('.crit-notes').value.trim();
    return {
      id: row.dataset.criterion,
      status,
      evidence: row.querySelector('.crit-evidence').value.trim(),
      naJustification: status === 'na' ? noteVal : '',
      notes: noteVal,
    };
  });
}

function updateLiveVerdict() {
  const project = state.projects.find((p) => p.id === els.auditProjectSelect.value);
  const rows = Array.from(els.auditCriteriaList.querySelectorAll('.criterion-row'));
  rows.forEach((row) => {
    const status = row.dataset.status || 'cumple';
    const ev = row.querySelector('.crit-evidence').value.trim();
    row.classList.toggle('needs-evidence', (status === 'cumple' || status === 'observacion') && ev.length < 3);
  });

  const evaluation = evaluateAudit100(collectAuditItems(), project?.findings || []);
  const { verdict, score, obtainedTotal, applicableMaxPoints, blockedByCritical } = evaluation;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  els.liveVerdictBox.innerHTML = `
    <div class="gauge-wrap">
      <svg class="gauge-svg" viewBox="0 0 112 112">
        <circle class="gauge-track" cx="56" cy="56" r="${radius}"></circle>
        <circle class="gauge-progress" cx="56" cy="56" r="${radius}" stroke="${verdictColor(verdict)}"
          stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"></circle>
      </svg>
      <div class="gauge-center">${score}%</div>
    </div>
    <span class="badge ${verdictBadgeClass(verdict)}">${escapeHtml(verdict)}</span>
    <small class="muted">${obtainedTotal} / ${applicableMaxPoints} pts aplicables${blockedByCritical ? ' · BLOQUEADO POR CRÍTICO' : ''}</small>
  `;
}

async function renderAuditProjectContext() {
  const project = state.projects.find((p) => p.id === els.auditProjectSelect.value);
  if (!project) {
    els.auditProjectSummary.textContent = 'Crea o selecciona un proyecto.';
    els.auditHistoryList.innerHTML = '';
    return;
  }
  state.selectedAuditProjectId = project.id;
  els.auditProjectSummary.textContent = `Riesgo: ${project.riskLevel.toUpperCase()} · Hallazgos abiertos: ${(project.findings || []).filter((f) => f.status !== 'cerrado').length}`;
  updateLiveVerdict();

  els.projectFindingsList.innerHTML = (project.findings || [])
    .map(
      (f) => `
      <div class="audit-history-item">
        <div>
          <span class="badge ${f.severity === 'critico' ? 'badge-rechazado' : 'badge-observaciones'}">${escapeHtml(f.severity.toUpperCase())}</span>
          <strong>${escapeHtml(f.title)}</strong>
          <div class="muted"><small>Estado: ${escapeHtml(f.status)} ${f.blockerType ? `· Bloqueo: ${escapeHtml(f.blockerType)}` : ''}</small></div>
        </div>
        ${f.status !== 'cerrado' ? `<button type="button" class="btn btn-secondary btn-sm btn-close-finding" data-id="${escapeHtml(f.id)}">Cerrar</button>` : '<span class="badge badge-aprobado">Cerrado</span>'}
      </div>
    `,
    )
    .join('') || '<p class="muted">Sin hallazgos registrados en este proyecto.</p>';

  els.projectFindingsList.querySelectorAll('.btn-close-finding').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/projects/${encodeURIComponent(project.id)}/findings/${encodeURIComponent(btn.dataset.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'cerrado' }),
        });
        showAlert('Hallazgo cerrado.');
        await refreshAll();
      } catch (err) { showAlert(err.message, 'error'); }
    });
  });

  els.projectActionsList.innerHTML = (project.correctiveActions || [])
    .map((a) => `<div class="activity-item"><strong>${escapeHtml(a.description)}</strong> · Resp: ${escapeHtml(a.owner)} (${escapeHtml(a.status)})</div>`)
    .join('') || '<p class="muted">Sin acciones correctivas.</p>';

  try {
    const { insights } = await api(`/api/projects/${encodeURIComponent(project.id)}/smart-insights`);
    els.smartInsightsBox.innerHTML = `
      <span class="eyebrow">Asistencia Inteligente (Propuesta IA — requiere aprobación)</span>
      <p style="margin:0.35rem 0">${escapeHtml(insights.executiveSummary)}</p>
      <small class="muted">${escapeHtml(insights.comparison)}</small>
    `;
  } catch { /* ignorar */ }

  els.auditHistoryList.innerHTML = (project.audits || [])
    .map(
      (a) => `
      <div class="audit-history-item">
        <div>
          <span class="badge ${verdictBadgeClass(a.verdict)}">${escapeHtml(a.verdict)} (${a.score}%)</span>
          <strong>${escapeHtml(a.scope)}</strong>
          <div class="muted"><small>Evaluador: ${escapeHtml(a.auditor)} · ${a.obtainedTotal ?? a.score}/${a.applicableMaxPoints ?? 100} pts · ${escapeHtml(new Date(a.createdAt).toLocaleString())}</small></div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-download-report" data-project="${escapeHtml(project.id)}" data-audit="${escapeHtml(a.id)}">Informe .md</button>
      </div>
    `,
    )
    .join('') || '<p class="muted">Sin auditorías registradas.</p>';

  els.auditHistoryList.querySelectorAll('.btn-download-report').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const md = await api(`/api/projects/${encodeURIComponent(btn.dataset.project)}/audits/${encodeURIComponent(btn.dataset.audit)}/report`);
        downloadMarkdown(`auditoria-${btn.dataset.audit}.md`, md);
      } catch (err) { showAlert(err.message, 'error'); }
    });
  });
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

async function refreshAll() {
  const [usersRes, stdsRes, projRes, dashRes] = await Promise.all([
    api('/api/users'),
    api('/api/standards'),
    api('/api/projects'),
    api('/api/dashboard'),
  ]);
  state.users = usersRes.users;
  state.standards = stdsRes.standards;
  state.projects = projRes.projects;
  state.dashboard = dashRes;

  renderUsersSelector();
  renderDashboard();
  renderProjects();
  renderStandardReader();
  syncAgentFromProject();
  renderAuditControls();
}

function setSession(token, user) {
  state.authToken = token;
  state.currentUser = user;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  els.authScreen.classList.add('hidden');
  els.appShell.classList.remove('hidden');
  els.btnFloatingAssistant?.classList.remove('hidden');
}

function clearSession() {
  state.authToken = '';
  state.currentUser = null;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  els.appShell.classList.add('hidden');
  els.btnFloatingAssistant?.classList.add('hidden');
  els.tourPopover?.classList.add('hidden');
  els.authScreen.classList.remove('hidden');
}

async function init() {
  try {
    await detectMode();
    state.standard = await api('/api/standard');
    els.selectAppType.innerHTML = state.standard.appTypes.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    els.selectDataClass.innerHTML = state.standard.dataClassifications.map((d) => `<option value="${escapeHtml(d)}" ${d === 'Interno' ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('');
    els.selectProjectStatus.innerHTML = PROJECT_STATUSES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    renderTechSelectors();
    renderProportionalityPreview();

    if (state.authToken) {
      try {
        const { user } = await api('/api/auth/me');
        setSession(state.authToken, user);
        await refreshAll();
        return;
      } catch {
        clearSession();
      }
    } else {
      clearSession();
    }
  } catch (err) {
    showAuthAlert(`Error al inicializar: ${err.message}`, 'error');
  }
}

/* EVENTOS DE AUTENTICACIÓN */
els.authTabLogin?.addEventListener('click', () => {
  els.authTabLogin.classList.add('active');
  els.authTabRegister.classList.remove('active');
  els.loginForm.classList.remove('hidden');
  els.registerForm.classList.add('hidden');
});

els.authTabRegister?.addEventListener('click', () => {
  els.authTabRegister.classList.add('active');
  els.authTabLogin.classList.remove('active');
  els.registerForm.classList.remove('hidden');
  els.loginForm.classList.add('hidden');
});

document.querySelectorAll('.demo-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    document.getElementById('login-email').value = btn.dataset.email;
    document.getElementById('login-password').value = btn.dataset.pass;
    els.loginForm.requestSubmit();
  });
});

els.loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { token, user } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value,
      }),
    });
    setSession(token, user);
    await refreshAll();
    showAlert(`Bienvenido, ${user.name} (${user.role}).`);
  } catch (err) {
    showAuthAlert(err.message, 'error');
  }
});

els.registerForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { token, user } = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
      }),
    });
    els.registerForm.reset();
    setSession(token, user);
    await refreshAll();
    showAlert(`Cuenta creada. Bienvenido, ${user.name}.`);
  } catch (err) {
    showAuthAlert(err.message, 'error');
  }
});

els.btnLogout?.addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch { /* ignorar */ }
  clearSession();
});

/* EVENTOS */
els.tabs.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
els.dashGoStandard.addEventListener('click', () => switchTab('standard'));
els.dashGoAudit.addEventListener('click', () => switchTab('audits'));

els.btnOpenUsersModal.addEventListener('click', () => els.usersModal.classList.remove('hidden'));
els.btnCloseUsers.addEventListener('click', () => els.usersModal.classList.add('hidden'));
els.userCreateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('new-user-name').value,
        email: document.getElementById('new-user-email').value,
        password: document.getElementById('new-user-password').value,
        role: document.getElementById('new-user-role').value,
      }),
    });
    els.userCreateForm.reset();
    showAlert('Usuario creado.');
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});

els.btnToggleCreator.addEventListener('click', () => { els.creatorCard.classList.toggle('hidden'); setWizardStep(1); });
els.btnCloseCreator.addEventListener('click', () => els.creatorCard.classList.add('hidden'));
els.stepPills.forEach((pill) => pill.addEventListener('click', () => setWizardStep(Number(pill.dataset.step))));
document.querySelectorAll('.btn-next-step').forEach((b) => b.addEventListener('click', () => setWizardStep(Number(b.dataset.next))));
document.querySelectorAll('.btn-prev-step').forEach((b) => b.addEventListener('click', () => setWizardStep(Number(b.dataset.prev))));

els.riskCards.forEach((card) => card.addEventListener('click', () => {
  els.selectRiskLevel.value = card.dataset.risk;
  els.riskCards.forEach((c) => c.classList.toggle('active', c === card));
  renderProportionalityPreview();
}));

function renderTechSelectors() {
  const catalog = state.standard?.techCatalog || {
    languages: TECH_LANGUAGES,
    frameworks: TECH_FRAMEWORKS,
    databases: TECH_DATABASES,
    infrastructure: TECH_INFRA,
    utilities: TECH_UTILITIES,
    testingTools: TECH_TESTING,
    securityTools: TECH_SECURITY,
    devopsTools: TECH_DEVOPS,
  };
  const q = state.techFilter.toLowerCase();
  const groups = [
    { el: els.chipsLanguages, key: 'languages', items: catalog.languages },
    { el: els.chipsFrameworks, key: 'frameworks', items: catalog.frameworks },
    { el: els.chipsDatabases, key: 'databases', items: catalog.databases },
    { el: els.chipsInfra, key: 'infrastructure', items: catalog.infrastructure },
    { el: els.chipsUtilities, key: 'utilities', items: catalog.utilities },
    { el: els.chipsTesting, key: 'testingTools', items: catalog.testingTools },
    { el: els.chipsSecurity, key: 'securityTools', items: catalog.securityTools },
    { el: els.chipsDevops, key: 'devopsTools', items: catalog.devopsTools },
  ];
  for (const g of groups) {
    if (!g.el) continue;
    const filtered = (g.items || []).filter((item) => !q || item.toLowerCase().includes(q));
    g.el.innerHTML = filtered
      .map((item) => {
        const active = state.selectedTech[g.key].has(item) ? 'active' : '';
        return `<button type="button" class="tech-chip ${active}" data-group="${g.key}" data-val="${escapeHtml(item)}">${escapeHtml(item)}</button>`;
      })
      .join('') || '<small class="muted">Sin coincidencias</small>';
    g.el.querySelectorAll('.tech-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const set = state.selectedTech[btn.dataset.group];
        if (set.has(btn.dataset.val)) set.delete(btn.dataset.val);
        else set.add(btn.dataset.val);
        btn.classList.toggle('active');
        updateTechStackSummary();
      });
    });
  }
  updateTechStackSummary();
}

function updateTechStackSummary() {
  if (!els.techStackSummary) return;
  const all = [
    ...state.selectedTech.languages,
    ...state.selectedTech.frameworks,
    ...state.selectedTech.databases,
    ...state.selectedTech.infrastructure,
    ...state.selectedTech.utilities,
    ...state.selectedTech.testingTools,
    ...state.selectedTech.securityTools,
    ...state.selectedTech.devopsTools,
  ];
  const extra = els.projectForm?.elements?.stack?.value?.trim();
  if (extra) all.push(extra);
  els.techStackSummary.innerHTML = all.length > 0
    ? `<strong>Stack seleccionado (${all.length}):</strong> ${escapeHtml(all.join(' · '))}`
    : '<strong>Stack seleccionado:</strong> <span class="muted">Ninguno seleccionado aún (puedes elegir uno o varios arriba).</span>';
  updateWizardCopilot();
}

const TECH_PRESETS = {
  'fullstack-ts': {
    languages: ['TypeScript', 'SQL'],
    frameworks: ['Next.js', 'React'],
    databases: ['PostgreSQL'],
    infrastructure: ['Vercel'],
    utilities: ['TailwindCSS', 'Zod / Valibot', 'Prisma ORM', 'ESLint + Prettier'],
    testingTools: ['Vitest', 'Playwright (E2E)'],
    securityTools: ['JWT / OAuth 2.0', 'RBAC (Control por Roles)'],
    devopsTools: ['Git + Conventional Commits', 'GitHub Actions (CI/CD)'],
  },
  'python-ai': {
    languages: ['Python', 'SQL'],
    frameworks: ['Django / FastAPI'],
    databases: ['PostgreSQL', 'Redis'],
    infrastructure: ['Docker / Contenedores'],
    utilities: ['Swagger / OpenAPI'],
    testingTools: ['Pytest'],
    securityTools: ['JWT / OAuth 2.0', 'Rate Limiting'],
    devopsTools: ['Poetry / uv', 'Docker Compose', 'GitHub Actions (CI/CD)'],
  },
  'node-light': {
    languages: ['JavaScript (Node.js)', 'HTML5 / CSS3'],
    frameworks: ['Vanilla HTML/CSS/JS'],
    databases: ['JSON / LocalStorage'],
    infrastructure: ['GitHub Pages'],
    utilities: [],
    testingTools: ['Node Test Runner'],
    securityTools: ['Argon2 / Bcrypt / Scrypt', 'RBAC (Control por Roles)'],
    devopsTools: ['Git + Conventional Commits', 'npm / pnpm / bun'],
  },
  'flutter-mobile': {
    languages: ['Dart', 'SQL'],
    frameworks: ['Flutter'],
    databases: ['Supabase', 'SQLite'],
    infrastructure: ['AWS / GCP / Azure'],
    utilities: ['i18n (Multilenguaje)'],
    testingTools: ['Axe / Lighthouse (A11y)'],
    securityTools: ['JWT / OAuth 2.0'],
    devopsTools: ['Git + Conventional Commits', 'GitHub Actions (CI/CD)'],
  },
};

function clearTechSelections() {
  for (const key of Object.keys(state.selectedTech)) {
    state.selectedTech[key] = new Set();
  }
  renderTechSelectors();
}

els.techFilterInput?.addEventListener('input', (e) => {
  state.techFilter = e.target.value;
  renderTechSelectors();
});

els.btnClearTech?.addEventListener('click', clearTechSelections);

document.querySelectorAll('.preset-stack-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = TECH_PRESETS[btn.dataset.preset];
    if (!preset) return;
    for (const [k, arr] of Object.entries(preset)) {
      state.selectedTech[k] = new Set(arr);
    }
    renderTechSelectors();
    showAlert(`Preset aplicado: ${btn.textContent.replace('Preset: ', '')}.`);
  });
});

els.projectForm?.elements?.stack?.addEventListener('input', updateTechStackSummary);
els.projectForm?.addEventListener('input', updateWizardCopilot);

els.btnCoachSuggest?.addEventListener('click', () => {
  const f = els.projectForm.elements;
  if (state.wizardStep === 1) {
    state.selectedTech.languages = new Set(['TypeScript', 'SQL']);
    state.selectedTech.frameworks = new Set(['React', 'Express / Fastify']);
    state.selectedTech.databases = new Set(['PostgreSQL']);
    state.selectedTech.infrastructure = new Set(['Cloudflare Workers / Pages']);
    state.selectedTech.testingTools = new Set(['Vitest']);
    state.selectedTech.securityTools = new Set(['JWT / OAuth 2.0', 'RBAC (Control por Roles)']);
    renderTechSelectors();
    if (!f.techJustification.value) f.techJustification.value = 'Stack moderno, tipado y simple de mantener.';
  } else if (state.wizardStep === 2) {
    if (!f.name.value) f.name.value = 'Mi Aplicación ASE 1.2';
    if (!f.description.value) f.description.value = 'Plataforma web para gestionar procesos internos con trazabilidad y control de acceso.';
    if (!f.riskJustification.value) f.riskJustification.value = 'Gestiona usuarios autenticados y base de datos operativa.';
    if (!f.owner.value) f.owner.value = getActiveUser().name;
  } else if (state.wizardStep === 3) {
    if (!f.users.value) f.users.value = 'Administradores\nUsuarios registrados';
    if (!f.requirements.value) f.requirements.value = 'Inicio de sesión seguro\nPanel de gestión principal';
    if (!f.businessRules.value) f.businessRules.value = 'Validar permisos en servidor antes de cada cambio';
    if (!f.acceptanceCriteria.value) f.acceptanceCriteria.value = 'Todas las pruebas unitarias e integración en verde';
  } else if (state.wizardStep === 4) {
    if (!f.entities.value) f.entities.value = 'Usuario\nProyecto\nRegistroAuditoria';
    if (!f.securityControls.value) f.securityControls.value = 'Validación estricta de entradas\nLockfiles verificados\nProtección de secretos';
  }
  updateWizardCopilot();
  showAlert(`Sugerencia aplicada al Paso ${state.wizardStep}.`);
});

document.querySelectorAll('.quick-add-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const field = els.projectForm?.elements?.[btn.dataset.field];
    if (!field) return;
    const val = btn.dataset.val;
    const current = field.value.trim();
    if (!current.split('\n').map((x) => x.trim()).includes(val)) {
      field.value = current ? `${current}\n${val}` : val;
    }
    updateWizardCopilot();
  });
});

els.btnFillTemplate.addEventListener('click', () => {
  const f = els.projectForm;
  state.selectedTech.languages = new Set(['TypeScript', 'JavaScript (Node.js)']);
  state.selectedTech.frameworks = new Set(['React', 'Express / Fastify']);
  state.selectedTech.databases = new Set(['PostgreSQL']);
  state.selectedTech.infrastructure = new Set(['Cloudflare Workers / Pages']);
  state.selectedTech.utilities = new Set(['TailwindCSS', 'Zod / Valibot']);
  state.selectedTech.testingTools = new Set(['Vitest']);
  state.selectedTech.securityTools = new Set(['JWT / OAuth 2.0', 'RBAC (Control por Roles)']);
  state.selectedTech.devopsTools = new Set(['Git + Conventional Commits']);
  renderTechSelectors();
  f.elements.techJustification.value = 'Stack tipado y ligero, sin microservicios innecesarios (ASE-ARCH).';
  f.elements.name.value = 'Asistente de Soporte IA';
  f.elements.description.value = 'Agente web para clasificar tickets de soporte técnico y sugerir respuestas verificadas.';
  f.elements.owner.value = 'Diana Dev';
  f.elements.platform.value = 'Web / Cloudflare';
  f.elements.riskJustification.value = 'Procesa consultas internas de clientes y usa APIs de LLM.';
  f.elements.usesAI.checked = true;
  showAlert('Plantilla cargada con lenguajes y stack.');
});

els.projectSearch.addEventListener('input', (e) => { state.searchQuery = e.target.value; renderProjects(); });
els.riskFilterPills.forEach((p) => p.addEventListener('click', () => {
  state.riskFilter = p.dataset.filter;
  els.riskFilterPills.forEach((x) => x.classList.toggle('active', x === p));
  renderProjects();
}));

els.projectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(els.projectForm);
  const payload = Object.fromEntries(fd.entries());
  payload.usesAI = fd.get('usesAI') === 'on';
  payload.languages = Array.from(state.selectedTech.languages);
  payload.frameworks = Array.from(state.selectedTech.frameworks);
  payload.databases = Array.from(state.selectedTech.databases);
  payload.infrastructure = Array.from(state.selectedTech.infrastructure);
  payload.utilities = Array.from(state.selectedTech.utilities);
  payload.testingTools = Array.from(state.selectedTech.testingTools);
  payload.securityTools = Array.from(state.selectedTech.securityTools);
  payload.devopsTools = Array.from(state.selectedTech.devopsTools);
  try {
    const { project } = await api('/api/projects', { method: 'POST', body: JSON.stringify(payload) });
    els.projectForm.reset();
    clearTechSelections();
    els.creatorCard.classList.add('hidden');
    showAlert(`Proyecto "${project.name}" creado.`);
    await refreshAll();
    await openDocsViewer(project.id);
  } catch (err) { showAlert(err.message, 'error'); }
});

/* ESTÁNDAR & VERSIONES */
els.standardSearch.addEventListener('input', (e) => { state.stdSearch = e.target.value; renderStandardReader(); });
els.standardLevelFilter.forEach((p) => p.addEventListener('click', () => {
  state.stdLevelFilter = p.dataset.level;
  els.standardLevelFilter.forEach((x) => x.classList.toggle('active', x === p));
  renderStandardReader();
}));
els.btnCopyStandard.addEventListener('click', async () => {
  const txt = ASE_12_SECTIONS.map((s) => `## ${s.chapter} [${s.level}]\n${s.content}`).join('\n\n');
  await navigator.clipboard.writeText(txt);
  showAlert('Estándar ASE 1.2 copiado al portapapeles.');
});
els.btnDownloadStandard.addEventListener('click', () => {
  const txt = ASE_12_SECTIONS.map((s) => `## ${s.chapter} [${s.level}]\n${s.content}`).join('\n\n');
  downloadMarkdown('ASE-1.2-Estandar.md', `# Estándar ASE 1.2\n\n${txt}`);
});
els.versionDocSelect.addEventListener('change', renderVersionsList);
els.btnNewStdVersion.addEventListener('click', () => els.versionModal.classList.remove('hidden'));
els.btnCloseVersionModal.addEventListener('click', () => els.versionModal.classList.add('hidden'));
els.newVersionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api(`/api/standards/${encodeURIComponent(els.versionDocSelect.value)}/versions`, {
      method: 'POST',
      body: JSON.stringify({
        versionNumber: document.getElementById('ver-number').value,
        description: document.getElementById('ver-desc').value,
        reason: document.getElementById('ver-reason').value,
      }),
    });
    els.newVersionForm.reset();
    els.versionModal.classList.add('hidden');
    showAlert('Nueva versión borrador creada.');
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});
els.btnRunDiff.addEventListener('click', async () => {
  try {
    const res = await api(`/api/standard-versions/diff?from=${encodeURIComponent(els.diffFromSelect.value)}&to=${encodeURIComponent(els.diffToSelect.value)}`);
    els.diffOutput.innerHTML = res.changes.length === 0
      ? '<p class="muted">Sin diferencias entre las versiones seleccionadas.</p>'
      : res.changes.map((c) => `<div class="diff-item"><strong>[${escapeHtml(c.type.toUpperCase())}]</strong> ${escapeHtml(c.chapter)}</div>`).join('');
  } catch (err) { showAlert(err.message, 'error'); }
});

/* AGENTE IA */
els.agentProjectSelect.addEventListener('change', () => {
  const project = state.projects.find((p) => p.id === els.agentProjectSelect.value);
  state.activeAutonomy = project?.agentConfig?.autonomyLevel || 2;
  renderAgentPanel();
});
els.autonomyCards.forEach((c) => c.addEventListener('click', () => {
  state.activeAutonomy = Number(c.dataset.autonomy);
  renderAgentPanel();
}));
const copyPromptHandler = async () => {
  await navigator.clipboard.writeText(els.agentMasterPromptPreview.textContent || '');
  showAlert('Prompt del agente ASE 1.2 copiado.');
};
els.btnCopyMasterPrompt.addEventListener('click', copyPromptHandler);
els.btnCopyMasterPrompt2.addEventListener('click', copyPromptHandler);
els.btnSaveAgentConfig.addEventListener('click', async () => {
  try {
    await api(`/api/projects/${encodeURIComponent(els.agentProjectSelect.value)}/agent`, {
      method: 'PUT',
      body: JSON.stringify({ autonomyLevel: state.activeAutonomy }),
    });
    showAlert(`Autonomía Nivel ${state.activeAutonomy} guardada en el proyecto.`);
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});

/* AUDITORÍA */
els.auditProjectSelect.addEventListener('change', renderAuditProjectContext);
els.btnPrintPdf.addEventListener('click', () => window.print());

els.auditForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const projectId = els.auditProjectSelect.value;
  if (!projectId) return;
  const fd = new FormData(els.auditForm);
  const exReq = document.getElementById('ex-req').value.trim();
  const exceptions = exReq ? [{
    requirement: exReq,
    justification: document.getElementById('ex-just').value.trim(),
    risk: document.getElementById('ex-risk').value.trim(),
    owner: document.getElementById('ex-owner').value.trim(),
    mitigation: document.getElementById('ex-mit').value.trim(),
    expiresAt: document.getElementById('ex-exp').value,
  }] : [];
  try {
    const { audit } = await api(`/api/projects/${encodeURIComponent(projectId)}/audits`, {
      method: 'POST',
      body: JSON.stringify({
        auditor: fd.get('auditor'),
        scope: fd.get('scope'),
        versionEvaluated: fd.get('versionEvaluated'),
        items: collectAuditItems(),
        exceptions,
      }),
    });
    showAlert(`Auditoría guardada: ${audit.verdict} (${audit.score}%).`);
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});

els.findingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const projectId = els.auditProjectSelect.value;
  try {
    await api(`/api/projects/${encodeURIComponent(projectId)}/findings`, {
      method: 'POST',
      body: JSON.stringify({
        title: document.getElementById('finding-title').value,
        severity: document.getElementById('finding-severity').value,
        blockerType: els.findingBlocker.value,
        description: document.getElementById('finding-desc').value,
      }),
    });
    els.findingForm.reset();
    showAlert('Hallazgo registrado.');
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});

els.actionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const projectId = els.auditProjectSelect.value;
  try {
    await api(`/api/projects/${encodeURIComponent(projectId)}/actions`, {
      method: 'POST',
      body: JSON.stringify({
        description: document.getElementById('action-desc').value,
        owner: document.getElementById('action-owner').value,
      }),
    });
    els.actionForm.reset();
    showAlert('Acción correctiva asignada.');
    await refreshAll();
  } catch (err) { showAlert(err.message, 'error'); }
});

/* MODALES DOCS & TOUR */
els.btnCloseDocs.addEventListener('click', () => els.docsModal.classList.add('hidden'));
els.btnCopyDoc.addEventListener('click', async () => {
  if (!state.activeDocs || !state.activeDocName) return;
  await navigator.clipboard.writeText(state.activeDocs[state.activeDocName] || '');
  showAlert(`Copiado ${state.activeDocName}.`);
});
els.btnDownloadDoc.addEventListener('click', () => {
  if (!state.activeDocs || !state.activeDocName) return;
  downloadMarkdown(state.activeDocName, state.activeDocs[state.activeDocName] || '');
});

const ASSISTANT_PROGRESS_KEY = 'ase_assistant_done_v1';
const TOUR_STEPS = [
  {
    id: 'lesson-1',
    tab: 'dashboard',
    target: '#dashboard-kpis',
    title: '1. Tu Dashboard y Roles',
    desc: 'Aquí ves tus proyectos asignados, acciones correctivas pendientes y el estado general de los estándares ASE 1.2.',
    tip: 'Consejo: Cada rol (Administrador, Auditor, Desarrollador, Consulta) tiene permisos específicos validados en servidor.',
  },
  {
    id: 'lesson-2',
    tab: 'projects',
    target: '#btn-toggle-creator',
    title: '2. Lenguajes, Frameworks y Utilidades',
    desc: 'Antes de programar, abre "Nueva App ASE 1.2" para elegir lenguajes, frameworks, bases de datos, utilidades, QA y DevOps en el Paso 1.',
    tip: 'Consejo: Puedes usar los Presets rápidos (ej. Fullstack TS o Python + IA) o filtrar tecnologías por nombre.',
    action: () => { els.creatorCard.classList.remove('hidden'); setWizardStep(1); },
  },
  {
    id: 'lesson-3',
    tab: 'projects',
    target: '#projects-list',
    title: '3. Documentación Automática por Proyecto',
    desc: 'Al crear una app se generan 6 documentos Markdown (incluyendo ARCHITECTURE.md y PROMPT_ASE_1.2.md) aislados por proyecto.',
    tip: 'Consejo: Haz clic en "Docs" en cualquier tarjeta para copiar o descargar los entregables.',
  },
  {
    id: 'lesson-4',
    tab: 'standard',
    target: '#standard-sections-list',
    title: '4. Estándar ASE 1.2 y Versiones',
    desc: 'Consulta los 8 pilares, filtra requisitos obligatorios/recomendados, crea borradores y compara diferencias (Diff) entre versiones.',
    tip: 'Consejo: Las versiones aprobadas son inmutables; para cambiarlas se crea un nuevo Borrador.',
  },
  {
    id: 'lesson-5',
    tab: 'agent',
    target: '#btn-copy-master-prompt',
    title: '5. Manual del Agente IA (ASE-IA-MAN-01)',
    desc: 'Configura la autonomía (Nivel 1, 2 o 3) por proyecto y copia el Prompt Maestro listo para tu asistente de programación.',
    tip: 'Consejo: El Nivel 2 (Controlado) es el predeterminado y nunca otorga permisos reales en servidor.',
  },
  {
    id: 'lesson-6',
    tab: 'audits',
    target: '#live-verdict-box',
    title: '6. Auditoría ASE-AUD-01 (100 puntos)',
    desc: 'Evalúa las 10 dimensiones con evidencia verificable. Cero puntos sin evidencia; hallazgos críticos abiertos bloquean la aprobación.',
    tip: 'Consejo: Usa "Exportar Informe PDF" para imprimir o guardar el dictamen oficial.',
  },
];

let tourIndex = 0;
function getCompletedLessons() {
  try {
    return new Set(JSON.parse(localStorage.getItem(ASSISTANT_PROGRESS_KEY) || '[]'));
  } catch { return new Set(); }
}

function markLessonDone(id) {
  const done = getCompletedLessons();
  done.add(id);
  localStorage.setItem(ASSISTANT_PROGRESS_KEY, JSON.stringify(Array.from(done)));
}

function renderTourStep(i) {
  if (i < 0 || i >= TOUR_STEPS.length) {
    document.querySelectorAll('.tour-highlight').forEach((el) => el.classList.remove('tour-highlight'));
    els.tourPopover.classList.add('hidden');
    return;
  }
  tourIndex = i;
  const s = TOUR_STEPS[i];
  markLessonDone(s.id);
  const done = getCompletedLessons();

  switchTab(s.tab);
  document.querySelectorAll('.tour-highlight').forEach((el) => el.classList.remove('tour-highlight'));
  const targetEl = document.querySelector(s.target);
  if (targetEl) {
    targetEl.classList.add('tour-highlight');
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const pct = Math.round((done.size / TOUR_STEPS.length) * 100);
  if (els.assistantProgressBar) els.assistantProgressBar.style.width = `${pct}%`;
  els.tourStepLabel.textContent = `Lección ${i + 1} de ${TOUR_STEPS.length} · ${done.size}/${TOUR_STEPS.length} completadas`;

  if (els.assistantLessonPills) {
    els.assistantLessonPills.innerHTML = TOUR_STEPS.map((st, idx) => {
      const cls = [
        'assistant-pill',
        idx === i ? 'active' : '',
        done.has(st.id) ? 'done' : '',
      ].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-idx="${idx}">${idx + 1}</button>`;
    }).join('');
    els.assistantLessonPills.querySelectorAll('.assistant-pill').forEach((b) => {
      b.addEventListener('click', () => renderTourStep(Number(b.dataset.idx)));
    });
  }

  els.tourTitle.textContent = s.title;
  els.tourDesc.textContent = s.desc;
  if (els.assistantTipBox) els.assistantTipBox.textContent = s.tip;
  els.tourPrev.disabled = i === 0;
  els.tourNext.textContent = i === TOUR_STEPS.length - 1 ? 'Finalizar ✓' : 'Siguiente →';
  els.tourPopover.classList.remove('hidden');
}

els.btnFloatingAssistant?.addEventListener('click', () => {
  if (els.tourPopover.classList.contains('hidden')) renderTourStep(tourIndex);
  else {
    document.querySelectorAll('.tour-highlight').forEach((el) => el.classList.remove('tour-highlight'));
    els.tourPopover.classList.add('hidden');
  }
});
els.btnStartTour?.addEventListener('click', () => renderTourStep(0));
els.btnStartTourHelp?.addEventListener('click', () => renderTourStep(0));
els.tourPrev?.addEventListener('click', () => renderTourStep(tourIndex - 1));
els.tourPractice?.addEventListener('click', () => {
  const s = TOUR_STEPS[tourIndex];
  switchTab(s.tab);
  if (typeof s.action === 'function') s.action();
  showAlert(`Practicando: ${s.title}`);
});
els.tourNext?.addEventListener('click', () => (tourIndex >= TOUR_STEPS.length - 1 ? renderTourStep(-1) : renderTourStep(tourIndex + 1)));
els.tourClose?.addEventListener('click', () => renderTourStep(-1));
els.helpGoCreate?.addEventListener('click', () => { switchTab('projects'); els.creatorCard.classList.remove('hidden'); });
els.helpGoAgent?.addEventListener('click', () => switchTab('agent'));
els.helpGoAudit?.addEventListener('click', () => switchTab('audits'));

let editingVersionRef = null;
function openEditDraftModal(std, versionId) {
  const ver = std.versions.find((v) => v.id === versionId);
  if (!ver) return;
  editingVersionRef = ver;
  els.editDraftSections.innerHTML = (ver.sections || [])
    .map(
      (s, idx) => `
      <div class="std-section-card" data-idx="${idx}">
        <label>${escapeHtml(s.chapter)}
          <textarea class="draft-sec-text" rows="2">${escapeHtml(s.content)}</textarea>
        </label>
      </div>
    `,
    )
    .join('');
  els.editDraftModal.classList.remove('hidden');
}

els.btnCloseEditDraft?.addEventListener('click', () => els.editDraftModal.classList.add('hidden'));
els.btnSaveDraftSections?.addEventListener('click', async () => {
  if (!editingVersionRef) return;
  const textareas = els.editDraftSections.querySelectorAll('.draft-sec-text');
  const updatedSections = (editingVersionRef.sections || []).map((s, idx) => ({
    ...s,
    content: textareas[idx]?.value ?? s.content,
  }));
  try {
    await api(`/api/standard-versions/${encodeURIComponent(editingVersionRef.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ sections: updatedSections }),
    });
    els.editDraftModal.classList.add('hidden');
    showAlert('Borrador actualizado.');
    await refreshAll();
  } catch (err) {
    showAlert(err.message, 'error');
  }
});

init();

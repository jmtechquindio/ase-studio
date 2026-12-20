const state = {
  standard: null,
  projects: [],
  activeDocs: null,
  activeDocName: null,
  selectedAuditProjectId: null,
};

const els = {
  alert: document.getElementById('global-alert'),
  tabs: document.querySelectorAll('.tab-btn'),
  panels: document.querySelectorAll('.tab-panel'),
  creatorCard: document.getElementById('creator-card'),
  btnToggleCreator: document.getElementById('btn-toggle-creator'),
  btnCloseCreator: document.getElementById('btn-close-creator'),
  projectForm: document.getElementById('project-form'),
  selectAppType: document.getElementById('select-app-type'),
  selectDataClass: document.getElementById('select-data-class'),
  selectRiskLevel: document.getElementById('select-risk-level'),
  creatorProportionality: document.getElementById('creator-proportionality'),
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

async function api(url, options = {}) {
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

function verdictBadgeClass(verdict) {
  if (verdict === 'Aprobado') return 'badge-aprobado';
  if (verdict === 'Aprobado con observaciones') return 'badge-observaciones';
  if (verdict === 'Condicionado') return 'badge-condicionado';
  return 'badge-rechazado';
}

function switchTab(tabName) {
  els.tabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
  els.panels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tabName}`));
}

function renderProportionalityPreview() {
  if (!state.standard) return;
  const level = els.selectRiskLevel.value;
  const profile = state.standard.proportionalityMatrix[level];
  if (!profile) return;

  els.creatorProportionality.innerHTML = `
    <strong>Proporcionalidad automática (${escapeHtml(profile.label)}):</strong>
    ${escapeHtml(profile.description)}<br/>
    <strong>Documentos obligatorios:</strong> ${escapeHtml(profile.requiredDocs.join(', '))}<br/>
    <strong>Pruebas mínimas:</strong> ${escapeHtml(profile.testing)}
  `;
}

function renderProjects() {
  if (state.projects.length === 0) {
    els.projectsList.innerHTML = '<div class="card"><p class="muted">No hay proyectos registrados. Crea tu primera aplicación con el botón "+ Nueva App ASE 1.2".</p></div>';
    return;
  }

  els.projectsList.innerHTML = state.projects
    .map((p) => {
      const latestAudit = p.audits?.[0];
      const auditBadge = latestAudit
        ? `<span class="badge ${verdictBadgeClass(latestAudit.verdict)}">${escapeHtml(latestAudit.verdict)} (${latestAudit.score}%)</span>`
        : '<span class="badge">Sin auditar</span>';

      return `
        <article class="project-card" data-id="${escapeHtml(p.id)}">
          <div class="badges">
            <span class="badge badge-${escapeHtml(p.riskLevel)}">Riesgo ${escapeHtml(p.riskLevel.toUpperCase())}</span>
            <span class="badge">${escapeHtml(p.appType)}</span>
            ${p.usesAI ? '<span class="badge">IA / MCP</span>' : ''}
            ${auditBadge}
          </div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="muted">${escapeHtml(p.description)}</p>
          <small class="muted">Stack: ${escapeHtml(p.stack)} · Datos: ${escapeHtml(p.dataClassification)}</small>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-view-docs" data-id="${escapeHtml(p.id)}">Ver Docs y Prompt</button>
            <button type="button" class="btn btn-primary btn-go-audit" data-id="${escapeHtml(p.id)}">Auditar</button>
            <button type="button" class="btn btn-danger btn-delete-project" data-id="${escapeHtml(p.id)}">Eliminar</button>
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
    els.docsModal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      <div class="criterion-row" data-criterion="${escapeHtml(c.id)}">
        <div>
          <strong>${c.number}. ${escapeHtml(c.title)}</strong>
          <div class="muted"><small>Pilar: ${escapeHtml(c.pillar)}${c.critical ? ' · CRÍTICO' : ''}</small></div>
        </div>
        <select class="crit-status" aria-label="Estado de ${escapeHtml(c.title)}">
          <option value="cumple">Cumple</option>
          <option value="observacion">Observación</option>
          <option value="no_cumple">No cumple</option>
          <option value="na">N/A</option>
        </select>
        <div>
          <input type="text" class="crit-evidence" placeholder="Evidencia verificable (ej. 14/14 tests OK, diff revisado)..." />
          <input type="text" class="crit-notes" placeholder="Notas opcionales" style="margin-top:0.4rem" />
        </div>
      </div>
    `,
    )
    .join('');

  els.auditCriteriaList.querySelectorAll('select, input').forEach((el) => {
    el.addEventListener('input', updateLiveVerdict);
    el.addEventListener('change', updateLiveVerdict);
  });

  updateLiveVerdict();
  renderAuditProjectContext();
}

function collectAuditItems() {
  return Array.from(els.auditCriteriaList.querySelectorAll('.criterion-row')).map((row) => ({
    id: row.dataset.criterion,
    status: row.querySelector('.crit-status').value,
    evidence: row.querySelector('.crit-evidence').value.trim(),
    notes: row.querySelector('.crit-notes').value.trim(),
  }));
}

function updateLiveVerdict() {
  if (!state.standard) return;
  const items = collectAuditItems();
  const criticalIds = new Set(state.standard.auditCriteria.filter((c) => c.critical).map((c) => c.id));
  let cumple = 0;
  let obs = 0;
  let fail = 0;
  let missingEv = 0;
  let criticalFail = false;

  for (const item of items) {
    const hasEv = item.evidence.length >= 3;
    if (item.status === 'cumple') {
      cumple += 1;
      if (!hasEv) missingEv += 1;
    } else if (item.status === 'observacion') {
      obs += 1;
      if (!hasEv) missingEv += 1;
    } else if (item.status === 'no_cumple') {
      fail += 1;
      if (criticalIds.has(item.id)) criticalFail = true;
    }
  }

  const applicable = cumple + obs + fail;
  const score = applicable > 0 ? Math.round(((cumple + obs * 0.7) / applicable) * 100) : 0;
  let verdict = 'Aprobado';
  if (applicable === 0 || criticalFail) verdict = 'Rechazado';
  else if (fail > 0 || missingEv > 0) verdict = 'Condicionado';
  else if (obs > 0) verdict = 'Aprobado con observaciones';

  els.liveVerdictBox.innerHTML = `
    <strong>Vista previa del veredicto:</strong>
    <span class="badge ${verdictBadgeClass(verdict)}">${escapeHtml(verdict)} (${score}%)</span>
    <span class="muted"> · Cumple: ${cumple} · Obs: ${obs} · No cumple: ${fail} · Sin evidencia: ${missingEv}</span>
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
        <button type="button" class="btn btn-secondary btn-download-report" data-project="${escapeHtml(project.id)}" data-audit="${escapeHtml(a.id)}">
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
      <div class="project-card">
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

// Eventos UI
els.tabs.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
els.btnToggleCreator.addEventListener('click', () => els.creatorCard.classList.toggle('hidden'));
els.btnCloseCreator.addEventListener('click', () => els.creatorCard.classList.add('hidden'));
els.selectRiskLevel.addEventListener('change', renderProportionalityPreview);
els.btnCloseDocs.addEventListener('click', () => els.docsModal.classList.add('hidden'));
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

init();

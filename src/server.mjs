import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_TYPES,
  AUDIT_CRITERIA,
  AUTONOMY_LEVELS,
  CRITICAL_BLOCKERS,
  DATA_CLASSIFICATIONS,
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
  computeSectionDiff,
  generateAuditReportMarkdown,
  generateProjectDocs,
  generateSmartRecommendations,
  getProportionalityProfile,
  hasPermission,
  validateAuditInput,
  validateProjectInput,
} from './ase-domain.mjs';
import { createStore } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DEFAULT_STORE_PATH = path.join(ROOT_DIR, 'data', 'store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
};

const MAX_BODY_BYTES = 512 * 1024;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(text),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload demasiado grande.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) { resolve({}); return; }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON inválido en el cuerpo de la solicitud.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${safePath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Acceso denegado.' });
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    sendJson(res, 404, { error: 'Recurso no encontrado.' });
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const content = fs.readFileSync(resolved);
  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': content.length,
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(content);
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function resolveActor(req, store) {
  const token = extractBearerToken(req);
  if (!token) return null;
  return store.getUserByToken(token);
}

function requirePerm(actor, permission, res) {
  if (!actor) {
    sendJson(res, 401, { error: 'Usuario no autenticado o inexistente.' });
    return false;
  }
  if (!hasPermission(actor.role, permission)) {
    sendJson(res, 403, { error: `Permiso denegado para el rol "${actor.role}" (requiere: ${permission}).` });
    return false;
  }
  return true;
}

/**
 * Crea la instancia del servidor HTTP de ASE Studio.
 * @param {{ storePath?: string }} [options]
 */
export function createAppServer(options = {}) {
  const store = createStore(options.storePath || DEFAULT_STORE_PATH);

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const pathname = url.pathname;
      const method = (req.method || 'GET').toUpperCase();

      if (pathname === '/api/health' && method === 'GET') {
        sendJson(res, 200, { status: 'ok', standard: 'ASE 1.2', timestamp: new Date().toISOString() });
        return;
      }

      if (pathname === '/api/standard' && method === 'GET') {
        sendJson(res, 200, {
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
        });
        return;
      }

      // AUTENTICACIÓN (LOGIN, REGISTRO, LOGOUT, SESIÓN)
      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.email || !body.password) {
          sendJson(res, 400, { error: 'Correo y contraseña requeridos.' });
          return;
        }
        const session = store.authenticate(body.email, body.password);
        if (!session) {
          sendJson(res, 401, { error: 'Credenciales inválidas.' });
          return;
        }
        sendJson(res, 200, session);
        return;
      }

      if (pathname === '/api/auth/register' && method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.name || !body.email || !body.password || String(body.password).length < 6) {
          sendJson(res, 400, { error: 'Nombre, correo y contraseña (mínimo 6 caracteres) son obligatorios.' });
          return;
        }
        // El registro público siempre asigna el rol Desarrollador por seguridad
        const created = store.createUser({
          name: body.name,
          email: body.email,
          password: body.password,
          role: 'Desarrollador',
        });
        if (created.error) {
          sendJson(res, created.status, { error: created.error });
          return;
        }
        const session = store.authenticate(body.email, body.password);
        sendJson(res, 201, session);
        return;
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        store.revokeToken(extractBearerToken(req));
        sendJson(res, 200, { loggedOut: true });
        return;
      }

      const actor = resolveActor(req, store);

      if (pathname === '/api/auth/me' && method === 'GET') {
        if (!actor) { sendJson(res, 401, { error: 'No autenticado.' }); return; }
        sendJson(res, 200, { user: actor });
        return;
      }

      if (pathname === '/api/dashboard' && method === 'GET') {
        if (!requirePerm(actor, 'standards:read', res)) return;
        const db = store.getSnapshot();
        const standards = store.listStandardsWithVersions();
        const aseStd = standards.find((s) => s.id === 'std-ase-12');
        const currentVer = aseStd?.versions.find((v) => v.id === aseStd.currentVersionId) || aseStd?.versions[0];
        const openCriticalFindings = db.auditFindings.filter(
          (f) => f.severity === 'critico' && f.status !== 'cerrado',
        );
        const pendingReviewProjects = db.projects.filter(
          (p) => p.status === 'En revisión' || !db.audits.some((a) => a.projectId === p.id),
        );

        const myProjects = db.projects.filter(
          (p) => p.owner === actor.name || (actor.assignedProjectIds || []).includes(p.id),
        );
        const myPendingActions = db.correctiveActions.filter(
          (a) => a.owner === actor.name && a.status !== 'completada',
        );
        const myAudits = db.audits.filter((a) => a.auditor === actor.name);
        const myRecentActivity = db.changeHistory.filter((h) => h.actor === actor.name).slice(0, 8);

        sendJson(res, 200, {
          user: actor,
          standardName: 'ASE 1.2 — AI Software Engineering',
          standardVersion: currentVer?.versionNumber || '1.2',
          approvalStatus: currentVer?.approvalStatus || 'Borrador',
          projectsCount: db.projects.length,
          agentsConfigured: db.agentConfigurations.length,
          auditsCount: db.audits.length,
          pendingReviewCount: pendingReviewProjects.length,
          openCriticalFindingsCount: openCriticalFindings.length,
          myProjectsCount: myProjects.length,
          myProjects: myProjects.slice(0, 5),
          myPendingActions,
          myAuditsCount: myAudits.length,
          myRecentActivity,
          recentActivity: db.changeHistory.slice(0, 12),
        });
        return;
      }

      // USUARIOS Y ROLES
      if (pathname === '/api/users' && method === 'GET') {
        if (!actor) { sendJson(res, 401, { error: 'No autenticado.' }); return; }
        sendJson(res, 200, { users: store.listUsers(), roles: ROLES_PERMISSIONS });
        return;
      }

      if (pathname === '/api/users' && method === 'POST') {
        if (!requirePerm(actor, 'users:manage', res)) return;
        const body = await readJsonBody(req);
        if (!body.name || !body.email || !ROLES_PERMISSIONS[body.role]) {
          sendJson(res, 400, { error: 'Nombre, email y rol válido son obligatorios.' });
          return;
        }
        const resCreate = store.createUser(body, actor);
        if (resCreate.error) { sendJson(res, resCreate.status, { error: resCreate.error }); return; }
        sendJson(res, 201, { user: resCreate.user });
        return;
      }

      const userRoleMatch = pathname.match(/^\/api\/users\/([^/]+)\/role$/);
      if (userRoleMatch && method === 'PATCH') {
        if (!requirePerm(actor, 'users:manage', res)) return;
        const userId = decodeURIComponent(userRoleMatch[1]);
        const body = await readJsonBody(req);
        if (!ROLES_PERMISSIONS[body.role]) {
          sendJson(res, 400, { error: 'Rol inválido.' });
          return;
        }
        const updated = store.updateUserRole(userId, body.role, actor);
        if (!updated) { sendJson(res, 404, { error: 'Usuario no encontrado.' }); return; }
        sendJson(res, 200, { user: updated });
        return;
      }

      // ESTÁNDARES Y VERSIONES
      if (pathname === '/api/standards' && method === 'GET') {
        if (!requirePerm(actor, 'standards:read', res)) return;
        sendJson(res, 200, { standards: store.listStandardsWithVersions() });
        return;
      }

      if (pathname === '/api/standard-versions/diff' && method === 'GET') {
        if (!requirePerm(actor, 'standards:read', res)) return;
        const fromId = url.searchParams.get('from');
        const toId = url.searchParams.get('to');
        const fromVer = store.getStandardVersion(fromId);
        const toVer = store.getStandardVersion(toId);
        if (!fromVer || !toVer) {
          sendJson(res, 404, { error: 'Versión no encontrada para comparar.' });
          return;
        }
        sendJson(res, 200, {
          from: { id: fromVer.id, versionNumber: fromVer.versionNumber },
          to: { id: toVer.id, versionNumber: toVer.versionNumber },
          changes: computeSectionDiff(fromVer.sections, toVer.sections),
        });
        return;
      }

      const createVerMatch = pathname.match(/^\/api\/standards\/([^/]+)\/versions$/);
      if (createVerMatch && method === 'POST') {
        if (!requirePerm(actor, 'standards:create_version', res)) return;
        const standardId = decodeURIComponent(createVerMatch[1]);
        const body = await readJsonBody(req);
        if (!body.versionNumber || !body.description || !body.reason) {
          sendJson(res, 400, { error: 'Número de versión, descripción y motivo son obligatorios.' });
          return;
        }
        const result = store.createStandardVersion(standardId, body, actor);
        if (result.error) { sendJson(res, result.status, { error: result.error }); return; }
        sendJson(res, 201, { version: result.version });
        return;
      }

      const verStatusMatch = pathname.match(/^\/api\/standard-versions\/([^/]+)\/status$/);
      if (verStatusMatch && method === 'PATCH') {
        if (!requirePerm(actor, 'standards:approve', res)) return;
        const versionId = decodeURIComponent(verStatusMatch[1]);
        const body = await readJsonBody(req);
        const result = store.updateStandardVersionStatus(versionId, body.approvalStatus, actor);
        if (result.error) { sendJson(res, result.status, { error: result.error }); return; }
        sendJson(res, 200, { version: result.version });
        return;
      }

      const verEditMatch = pathname.match(/^\/api\/standard-versions\/([^/]+)$/);
      if (verEditMatch && method === 'PUT') {
        if (!requirePerm(actor, 'standards:create_version', res)) return;
        const versionId = decodeURIComponent(verEditMatch[1]);
        const body = await readJsonBody(req);
        if (!Array.isArray(body.sections)) {
          sendJson(res, 400, { error: 'Se requiere un arreglo de secciones válido.' });
          return;
        }
        const result = store.updateDraftVersionContent(versionId, body.sections, actor);
        if (result.error) { sendJson(res, result.status, { error: result.error }); return; }
        sendJson(res, 200, { version: result.version });
        return;
      }

      // PROYECTOS
      if (pathname === '/api/projects' && method === 'GET') {
        if (!actor) { sendJson(res, 401, { error: 'Usuario no autenticado.' }); return; }
        const projects = store.listProjects(actor).map((p) => ({
          ...p,
          proportionality: getProportionalityProfile(p.riskLevel),
        }));
        sendJson(res, 200, { projects });
        return;
      }

      if (pathname === '/api/projects' && method === 'POST') {
        if (!requirePerm(actor, 'projects:write', res)) return;
        const body = await readJsonBody(req);
        const validation = validateProjectInput(body);
        if (!validation.valid) {
          sendJson(res, 400, { error: 'Datos inválidos.', details: validation.errors });
          return;
        }
        const created = store.createProject(validation.data, actor);
        sendJson(res, 201, {
          project: { ...created, proportionality: getProportionalityProfile(created.riskLevel) },
        });
        return;
      }

      const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
      if (projectMatch) {
        const id = decodeURIComponent(projectMatch[1]);
        if (method === 'GET') {
          if (!actor) { sendJson(res, 401, { error: 'Usuario no autenticado.' }); return; }
          const project = store.getProject(id);
          if (!project) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
          sendJson(res, 200, { project: { ...project, proportionality: getProportionalityProfile(project.riskLevel) } });
          return;
        }
        if (method === 'DELETE') {
          if (!requirePerm(actor, 'projects:write', res)) return;
          const deleted = store.deleteProject(id, actor);
          if (!deleted) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
          sendJson(res, 200, { deleted: true });
          return;
        }
      }

      const agentMatch = pathname.match(/^\/api\/projects\/([^/]+)\/agent$/);
      if (agentMatch && method === 'PUT') {
        if (!requirePerm(actor, 'agent:configure', res)) return;
        const id = decodeURIComponent(agentMatch[1]);
        const body = await readJsonBody(req);
        const level = Number(body.autonomyLevel);
        if (![1, 2, 3].includes(level)) {
          sendJson(res, 400, { error: 'El nivel de autonomía debe ser 1, 2 o 3.' });
          return;
        }
        const config = store.updateAgentConfig(id, level, actor);
        if (!config) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        sendJson(res, 200, { agentConfig: config });
        return;
      }

      const docsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/docs$/);
      if (docsMatch && method === 'GET') {
        const id = decodeURIComponent(docsMatch[1]);
        const project = store.getProject(id);
        if (!project) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        sendJson(res, 200, { docs: generateProjectDocs(project) });
        return;
      }

      const insightsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/smart-insights$/);
      if (insightsMatch && method === 'GET') {
        const id = decodeURIComponent(insightsMatch[1]);
        const project = store.getProject(id);
        if (!project) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        sendJson(res, 200, {
          insights: generateSmartRecommendations(project, project.audits, project.findings),
        });
        return;
      }

      // AUDITORÍAS, HALLAZGOS Y ACCIONES CORRECTIVAS
      const auditsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/audits$/);
      if (auditsMatch && method === 'POST') {
        if (!requirePerm(actor, 'audits:create', res)) return;
        const id = decodeURIComponent(auditsMatch[1]);
        const project = store.getProject(id);
        if (!project) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        const body = await readJsonBody(req);
        const validation = validateAuditInput({ ...body, findings: project.findings });
        if (!validation.valid) {
          sendJson(res, 400, { error: 'Datos de auditoría inválidos.', details: validation.errors });
          return;
        }
        const audit = store.addAudit(id, validation.data, actor);
        sendJson(res, 201, { audit });
        return;
      }

      const findingsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/findings$/);
      if (findingsMatch && method === 'POST') {
        if (!requirePerm(actor, 'findings:create', res)) return;
        const id = decodeURIComponent(findingsMatch[1]);
        const body = await readJsonBody(req);
        if (!body.title) { sendJson(res, 400, { error: 'Título del hallazgo requerido.' }); return; }
        const finding = store.addFinding(id, body, actor);
        if (!finding) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        sendJson(res, 201, { finding });
        return;
      }

      const findingStatusMatch = pathname.match(/^\/api\/projects\/([^/]+)\/findings\/([^/]+)$/);
      if (findingStatusMatch && method === 'PATCH') {
        if (!actor || !['Auditor', 'Desarrollador', 'Administrador'].includes(actor.role)) {
          sendJson(res, 403, { error: 'Permiso denegado.' });
          return;
        }
        const projectId = decodeURIComponent(findingStatusMatch[1]);
        const findingId = decodeURIComponent(findingStatusMatch[2]);
        const body = await readJsonBody(req);
        const updated = store.updateFindingStatus(projectId, findingId, body.status || 'cerrado', actor);
        if (!updated) { sendJson(res, 404, { error: 'Hallazgo no encontrado.' }); return; }
        sendJson(res, 200, { finding: updated });
        return;
      }

      const actionsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/actions$/);
      if (actionsMatch && method === 'POST') {
        if (!requirePerm(actor, 'findings:create', res)) return;
        const id = decodeURIComponent(actionsMatch[1]);
        const body = await readJsonBody(req);
        if (!body.description) { sendJson(res, 400, { error: 'Descripción de acción correctiva requerida.' }); return; }
        const action = store.addCorrectiveAction(id, body, actor);
        if (!action) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        sendJson(res, 201, { action });
        return;
      }

      const actionStatusMatch = pathname.match(/^\/api\/projects\/([^/]+)\/actions\/([^/]+)$/);
      if (actionStatusMatch && method === 'PATCH') {
        if (!actor || !['Auditor', 'Desarrollador', 'Administrador'].includes(actor.role)) {
          sendJson(res, 403, { error: 'Permiso denegado.' });
          return;
        }
        const projectId = decodeURIComponent(actionStatusMatch[1]);
        const actionId = decodeURIComponent(actionStatusMatch[2]);
        const body = await readJsonBody(req);
        const updated = store.updateCorrectiveActionStatus(projectId, actionId, body.status || 'completada', actor);
        if (!updated) { sendJson(res, 404, { error: 'Acción correctiva no encontrada.' }); return; }
        sendJson(res, 200, { action: updated });
        return;
      }

      const reportMatch = pathname.match(/^\/api\/projects\/([^/]+)\/audits\/([^/]+)\/report$/);
      if (reportMatch && method === 'GET') {
        const projectId = decodeURIComponent(reportMatch[1]);
        const auditId = decodeURIComponent(reportMatch[2]);
        const project = store.getProject(projectId);
        if (!project) { sendJson(res, 404, { error: 'Proyecto no encontrado.' }); return; }
        const audit = project.audits.find((a) => a.id === auditId);
        if (!audit) { sendJson(res, 404, { error: 'Auditoría no encontrada.' }); return; }
        const markdown = generateAuditReportMarkdown(project, audit, project.findings, project.correctiveActions);
        sendText(res, 200, markdown, 'text/markdown; charset=utf-8');
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'Endpoint no encontrado.' });
        return;
      }

      serveStatic(pathname, res);
    } catch (err) {
      const status = err?.statusCode || 500;
      sendJson(res, status, { error: err?.message || 'Error interno del servidor.' });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4310);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`ASE 1.2 Studio escuchando en http://127.0.0.1:${port}`);
  });
}

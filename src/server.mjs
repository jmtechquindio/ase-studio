import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_TYPES,
  AUDIT_CRITERIA,
  DATA_CLASSIFICATIONS,
  PILLARS,
  PROPORTIONALITY_MATRIX,
  RISK_LEVELS,
  generateAuditReportMarkdown,
  generateProjectDocs,
  getProportionalityProfile,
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

const MAX_BODY_BYTES = 256 * 1024; // 256 KB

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
      if (chunks.length === 0) {
        resolve({});
        return;
      }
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
          proportionalityMatrix: PROPORTIONALITY_MATRIX,
        });
        return;
      }

      if (pathname === '/api/projects' && method === 'GET') {
        const projects = store.listProjects().map((p) => ({
          ...p,
          proportionality: getProportionalityProfile(p.riskLevel),
        }));
        sendJson(res, 200, { projects });
        return;
      }

      if (pathname === '/api/projects' && method === 'POST') {
        const body = await readJsonBody(req);
        const validation = validateProjectInput(body);
        if (!validation.valid) {
          sendJson(res, 400, { error: 'Datos inválidos.', details: validation.errors });
          return;
        }
        const created = store.createProject(validation.data);
        sendJson(res, 201, {
          project: {
            ...created,
            proportionality: getProportionalityProfile(created.riskLevel),
          },
        });
        return;
      }

      const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
      if (projectMatch) {
        const id = decodeURIComponent(projectMatch[1]);
        if (method === 'GET') {
          const project = store.getProject(id);
          if (!project) {
            sendJson(res, 404, { error: 'Proyecto no encontrado.' });
            return;
          }
          sendJson(res, 200, {
            project: { ...project, proportionality: getProportionalityProfile(project.riskLevel) },
          });
          return;
        }
        if (method === 'DELETE') {
          const deleted = store.deleteProject(id);
          if (!deleted) {
            sendJson(res, 404, { error: 'Proyecto no encontrado.' });
            return;
          }
          sendJson(res, 200, { deleted: true });
          return;
        }
      }

      const docsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/docs$/);
      if (docsMatch && method === 'GET') {
        const id = decodeURIComponent(docsMatch[1]);
        const project = store.getProject(id);
        if (!project) {
          sendJson(res, 404, { error: 'Proyecto no encontrado.' });
          return;
        }
        const docs = generateProjectDocs(project);
        sendJson(res, 200, { docs });
        return;
      }

      const auditsMatch = pathname.match(/^\/api\/projects\/([^/]+)\/audits$/);
      if (auditsMatch && method === 'POST') {
        const id = decodeURIComponent(auditsMatch[1]);
        const project = store.getProject(id);
        if (!project) {
          sendJson(res, 404, { error: 'Proyecto no encontrado.' });
          return;
        }
        const body = await readJsonBody(req);
        const validation = validateAuditInput(body);
        if (!validation.valid) {
          sendJson(res, 400, { error: 'Datos de auditoría inválidos.', details: validation.errors });
          return;
        }
        const audit = store.addAudit(id, validation.data);
        sendJson(res, 201, { audit });
        return;
      }

      const reportMatch = pathname.match(/^\/api\/projects\/([^/]+)\/audits\/([^/]+)\/report$/);
      if (reportMatch && method === 'GET') {
        const projectId = decodeURIComponent(reportMatch[1]);
        const auditId = decodeURIComponent(reportMatch[2]);
        const project = store.getProject(projectId);
        if (!project) {
          sendJson(res, 404, { error: 'Proyecto no encontrado.' });
          return;
        }
        const audit = project.audits.find((a) => a.id === auditId);
        if (!audit) {
          sendJson(res, 404, { error: 'Auditoría no encontrada.' });
          return;
        }
        const markdown = generateAuditReportMarkdown(project, audit);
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

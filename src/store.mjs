import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { evaluateAuditVerdict } from './ase-domain.mjs';

/**
 * Crea un almacenamiento persistente en archivo JSON para proyectos y auditorías.
 * @param {string} filePath
 */
export function createStore(filePath) {
  const dir = path.dirname(filePath);

  function ensureInitialized() {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      const seed = buildSeedData();
      fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), 'utf8');
    }
  }

  function readData() {
    ensureInitialized();
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  }

  function writeData(data) {
    ensureInitialized();
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  return {
    listProjects() {
      const db = readData();
      return db.projects;
    },

    getProject(id) {
      const db = readData();
      return db.projects.find((p) => p.id === id) || null;
    },

    createProject(projectData) {
      const db = readData();
      const now = new Date().toISOString();
      const project = {
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        ...projectData,
        audits: [],
      };
      db.projects.unshift(project);
      writeData(db);
      return project;
    },

    deleteProject(id) {
      const db = readData();
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      db.projects.splice(idx, 1);
      writeData(db);
      return true;
    },

    addAudit(projectId, auditData) {
      const db = readData();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return null;
      const audit = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        ...auditData,
      };
      project.audits.unshift(audit);
      project.updatedAt = audit.createdAt;
      writeData(db);
      return audit;
    },
  };
}

function buildSeedData() {
  const sampleItems = [
    { id: 'req', status: 'cumple', evidence: 'REQUIREMENTS.md aprobado con 6 criterios verificables', notes: '' },
    { id: 'arch', status: 'cumple', evidence: 'ARCHITECTURE.md simple sin microservicios innecesarios', notes: '' },
    { id: 'code', status: 'cumple', evidence: 'Revisión modular y funciones cortas en src/', notes: '' },
    { id: 'eff', status: 'cumple', evidence: 'Consultas indexadas y caché en memoria validada', notes: '' },
    { id: 'sec', status: 'observacion', evidence: 'npm audit sin críticos; falta rotación automática de tokens', notes: 'Planificar para v1.1' },
    { id: 'qa', status: 'cumple', evidence: '14/14 tests unitarios y de integración aprobados', notes: '' },
    { id: 'ux', status: 'cumple', evidence: 'Estados de carga/error/vacío y contraste WCAG AA', notes: '' },
    { id: 'docs', status: 'cumple', evidence: 'PROJECT_CONTEXT.md y CHANGELOG.md al día', notes: '' },
    { id: 'ops', status: 'cumple', evidence: 'Procedimiento de rollback documentado en DEPLOYMENT.md', notes: '' },
    { id: 'auth', status: 'cumple', evidence: 'Despliegue autorizado explícitamente por el responsable', notes: '' },
  ];
  const evaluation = evaluateAuditVerdict(sampleItems);

  return {
    projects: [
      {
        id: 'ase-demo-portal',
        createdAt: '2026-12-20T12:00:00.000Z',
        updatedAt: '2026-12-20T12:30:00.000Z',
        name: 'Portal de Reservas Clínicas (Ejemplo)',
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
    ],
  };
}

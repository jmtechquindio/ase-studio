import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  INITIAL_STANDARDS,
  INITIAL_STANDARD_VERSIONS,
  ROLES_PERMISSIONS,
  VERSION_STATUSES,
  evaluateAudit100,
} from './ase-domain.mjs';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

/**
 * Almacenamiento persistente normalizado en JSON para ASE 1.2 Studio.
 * Incluye migración automática desde versiones previas de store.json.
 * @param {string} filePath
 */
export function createStore(filePath) {
  const dir = path.dirname(filePath);
  const sessions = new Map();

  function ensureInitialized() {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      const seed = buildSeedData();
      fs.writeFileSync(filePath, JSON.stringify(seed, null, 2), 'utf8');
    }
  }

  function migrateIfNeeded(db) {
    let changed = false;
    if (!db.roles) {
      db.roles = Object.keys(ROLES_PERMISSIONS);
      changed = true;
    }
    if (!db.users) {
      db.users = buildDefaultUsers();
      changed = true;
    } else {
      for (const u of db.users) {
        if (!u.passwordHash) {
          const defaultPw =
            u.role === 'Administrador' ? 'Admin123!'
              : u.role === 'Auditor' ? 'Auditor123!'
                : u.role === 'Desarrollador' ? 'Dev123!' : 'Consulta123!';
          u.passwordHash = hashPassword(defaultPw);
          changed = true;
        }
      }
    }
    if (!db.standards) {
      db.standards = structuredClone(INITIAL_STANDARDS);
      changed = true;
    }
    if (!db.standardVersions) {
      db.standardVersions = structuredClone(INITIAL_STANDARD_VERSIONS);
      changed = true;
    }
    if (!db.agentConfigurations) {
      db.agentConfigurations = [];
      changed = true;
    }
    if (!db.audits) {
      db.audits = [];
      changed = true;
    }
    if (!db.auditFindings) {
      db.auditFindings = [];
      changed = true;
    }
    if (!db.correctiveActions) {
      db.correctiveActions = [];
      changed = true;
    }
    if (!db.changeHistory) {
      db.changeHistory = [];
      changed = true;
    }
    if (!Array.isArray(db.projects)) {
      db.projects = [];
      changed = true;
    }

    // Migrar auditorías embebidas antiguas a colección normalizada db.audits
    for (const proj of db.projects) {
      if (!proj.owner) { proj.owner = 'Equipo de Ingeniería'; changed = true; }
      if (!proj.platform) { proj.platform = 'Web'; changed = true; }
      if (!proj.version) { proj.version = '1.0.0'; changed = true; }
      if (!proj.status) { proj.status = 'En desarrollo'; changed = true; }

      if (Array.isArray(proj.audits) && proj.audits.length > 0) {
        for (const legacyAudit of proj.audits) {
          if (!db.audits.some((a) => a.id === legacyAudit.id)) {
            db.audits.push({ projectId: proj.id, ...legacyAudit });
            changed = true;
          }
        }
        delete proj.audits;
        changed = true;
      }

      if (!db.agentConfigurations.some((c) => c.projectId === proj.id)) {
        db.agentConfigurations.push({
          id: crypto.randomUUID(),
          projectId: proj.id,
          autonomyLevel: 2,
          updatedAt: proj.updatedAt || new Date().toISOString(),
          updatedBy: proj.owner,
        });
        changed = true;
      }
    }

    if (changed) {
      writeData(db);
    }
    return db;
  }

  function readData() {
    ensureInitialized();
    const raw = fs.readFileSync(filePath, 'utf8');
    return migrateIfNeeded(JSON.parse(raw));
  }

  function writeData(data) {
    ensureInitialized();
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  function recordHistory(db, entry) {
    db.changeHistory.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...entry,
    });
  }

  function enrichProject(db, project) {
    const audits = db.audits
      .filter((a) => a.projectId === project.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const agentConfig = db.agentConfigurations.find((c) => c.projectId === project.id) || {
      projectId: project.id,
      autonomyLevel: 2,
    };
    const findings = db.auditFindings.filter((f) => f.projectId === project.id);
    const correctiveActions = db.correctiveActions.filter((a) => a.projectId === project.id);
    const history = db.changeHistory.filter((h) => h.projectId === project.id);
    return {
      ...project,
      audits,
      agentConfig,
      findings,
      correctiveActions,
      history,
    };
  }

  return {
    getSnapshot() {
      return readData();
    },

    listUsers() {
      return readData().users.map(sanitizeUser);
    },

    getUserById(id) {
      return sanitizeUser(readData().users.find((u) => u.id === id) || null);
    },

    authenticate(email, password) {
      const db = readData();
      const normalized = String(email || '').trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return null;
      }
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, { userId: user.id, createdAt: Date.now() });
      return { token, user: sanitizeUser(user) };
    },

    getUserByToken(token) {
      if (!token) return null;
      const sess = sessions.get(token);
      if (!sess) return null;
      return this.getUserById(sess.userId);
    },

    revokeToken(token) {
      if (token) sessions.delete(token);
    },

    createUser({ name, email, password, role, assignedProjectIds = [] }, actor) {
      const db = readData();
      const normalizedEmail = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { error: 'Ya existe un usuario con ese correo electrónico.', status: 409 };
      }
      const user = {
        id: crypto.randomUUID(),
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(password || 'Temp1234!'),
        role,
        assignedProjectIds,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      recordHistory(db, {
        entityType: 'User',
        entityId: user.id,
        action: 'create',
        actor: actor?.name || user.name,
        detail: `Usuario ${user.name} registrado con rol ${user.role}`,
      });
      writeData(db);
      return { user: sanitizeUser(user) };
    },

    updateUserRole(userId, role, actor) {
      const db = readData();
      const user = db.users.find((u) => u.id === userId);
      if (!user) return null;
      const prev = user.role;
      user.role = role;
      recordHistory(db, {
        entityType: 'User',
        entityId: user.id,
        action: 'update_role',
        actor: actor?.name || 'Sistema',
        detail: `Rol de ${user.name} cambiado de ${prev} a ${role}`,
      });
      writeData(db);
      return sanitizeUser(user);
    },

    listStandardsWithVersions() {
      const db = readData();
      return db.standards.map((std) => ({
        ...std,
        versions: db.standardVersions
          .filter((v) => v.standardId === std.id)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      }));
    },

    getStandardVersion(versionId) {
      return readData().standardVersions.find((v) => v.id === versionId) || null;
    },

    createStandardVersion(standardId, payload, actor) {
      const db = readData();
      const std = db.standards.find((s) => s.id === standardId);
      if (!std) return { error: 'Estándar no encontrado.', status: 404 };

      const prevVersion = db.standardVersions.find((v) => v.id === std.currentVersionId);
      const newVersion = {
        id: crypto.randomUUID(),
        standardId,
        versionNumber: String(payload.versionNumber || '').trim(),
        createdAt: new Date().toISOString(),
        author: actor?.name || payload.author || 'Administrador',
        description: String(payload.description || '').trim(),
        reason: String(payload.reason || '').trim(),
        approvalStatus: 'Borrador',
        previousVersionId: prevVersion ? prevVersion.id : null,
        sections: Array.isArray(payload.sections) && payload.sections.length > 0
          ? payload.sections
          : structuredClone(prevVersion?.sections || []),
      };
      db.standardVersions.unshift(newVersion);
      recordHistory(db, {
        entityType: 'StandardVersion',
        entityId: newVersion.id,
        action: 'create_version',
        actor: actor?.name || 'Administrador',
        detail: `${std.code} v${newVersion.versionNumber} creada como Borrador`,
      });
      writeData(db);
      return { version: newVersion };
    },

    updateStandardVersionStatus(versionId, nextStatus, actor) {
      if (!VERSION_STATUSES.includes(nextStatus)) {
        return { error: 'Estado de versión inválido.', status: 400 };
      }
      const db = readData();
      const ver = db.standardVersions.find((v) => v.id === versionId);
      if (!ver) return { error: 'Versión no encontrada.', status: 404 };
      if (ver.approvalStatus === 'Aprobado' && nextStatus !== 'Obsoleto') {
        return { error: 'No se puede modificar silenciosamente un documento aprobado; cree una nueva versión.', status: 409 };
      }
      if (ver.approvalStatus === 'Obsoleto') {
        return { error: 'Una versión obsoleta es inmutable.', status: 409 };
      }

      const prevStatus = ver.approvalStatus;
      ver.approvalStatus = nextStatus;

      if (nextStatus === 'Aprobado') {
        const std = db.standards.find((s) => s.id === ver.standardId);
        // Marcar versión aprobada previa como Obsoleto
        for (const other of db.standardVersions) {
          if (other.standardId === ver.standardId && other.id !== ver.id && other.approvalStatus === 'Aprobado') {
            other.approvalStatus = 'Obsoleto';
          }
        }
        if (std) std.currentVersionId = ver.id;
      }

      recordHistory(db, {
        entityType: 'StandardVersion',
        entityId: ver.id,
        action: 'status_change',
        actor: actor?.name || 'Administrador',
        detail: `Versión ${ver.versionNumber}: ${prevStatus} → ${nextStatus}`,
      });
      writeData(db);
      return { version: ver };
    },

    updateDraftVersionContent(versionId, sections, actor) {
      const db = readData();
      const ver = db.standardVersions.find((v) => v.id === versionId);
      if (!ver) return { error: 'Versión no encontrada.', status: 404 };
      if (ver.approvalStatus === 'Aprobado' || ver.approvalStatus === 'Obsoleto') {
        return { error: 'Documento aprobado/obsoleto es inmutable. Cree una nueva versión.', status: 409 };
      }
      ver.sections = sections;
      recordHistory(db, {
        entityType: 'StandardVersion',
        entityId: ver.id,
        action: 'edit_draft',
        actor: actor?.name || 'Administrador',
        detail: `Contenido de borrador v${ver.versionNumber} actualizado`,
      });
      writeData(db);
      return { version: ver };
    },

    listProjects(user = null) {
      const db = readData();
      let list = db.projects;
      if (user && (user.role === 'Desarrollador' || user.role === 'Consulta') && Array.isArray(user.assignedProjectIds) && user.assignedProjectIds.length > 0) {
        list = list.filter((p) => user.assignedProjectIds.includes(p.id));
      }
      return list.map((p) => enrichProject(db, p));
    },

    getProject(id) {
      const db = readData();
      const project = db.projects.find((p) => p.id === id);
      return project ? enrichProject(db, project) : null;
    },

    createProject(projectData, actor) {
      const db = readData();
      const now = new Date().toISOString();
      const project = {
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        ...projectData,
      };
      db.projects.unshift(project);
      db.agentConfigurations.push({
        id: crypto.randomUUID(),
        projectId: project.id,
        autonomyLevel: 2,
        updatedAt: now,
        updatedBy: actor?.name || project.owner,
      });
      recordHistory(db, {
        projectId: project.id,
        entityType: 'Project',
        entityId: project.id,
        action: 'create',
        actor: actor?.name || 'Sistema',
        detail: `Proyecto "${project.name}" creado (riesgo ${project.riskLevel})`,
      });
      writeData(db);
      return enrichProject(db, project);
    },

    deleteProject(id, actor) {
      const db = readData();
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      const [removed] = db.projects.splice(idx, 1);
      db.audits = db.audits.filter((a) => a.projectId !== id);
      db.auditFindings = db.auditFindings.filter((f) => f.projectId !== id);
      db.correctiveActions = db.correctiveActions.filter((a) => a.projectId !== id);
      db.agentConfigurations = db.agentConfigurations.filter((c) => c.projectId !== id);
      recordHistory(db, {
        entityType: 'Project',
        entityId: id,
        action: 'delete',
        actor: actor?.name || 'Sistema',
        detail: `Proyecto "${removed.name}" eliminado`,
      });
      writeData(db);
      return true;
    },

    updateAgentConfig(projectId, autonomyLevel, actor) {
      const db = readData();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return null;
      let cfg = db.agentConfigurations.find((c) => c.projectId === projectId);
      const now = new Date().toISOString();
      if (!cfg) {
        cfg = { id: crypto.randomUUID(), projectId, autonomyLevel, updatedAt: now, updatedBy: actor?.name || 'Sistema' };
        db.agentConfigurations.push(cfg);
      } else {
        cfg.autonomyLevel = autonomyLevel;
        cfg.updatedAt = now;
        cfg.updatedBy = actor?.name || 'Sistema';
      }
      recordHistory(db, {
        projectId,
        entityType: 'AgentConfiguration',
        entityId: cfg.id,
        action: 'update_autonomy',
        actor: actor?.name || 'Sistema',
        detail: `Nivel de autonomía configurado a Nivel ${autonomyLevel}`,
      });
      writeData(db);
      return cfg;
    },

    addAudit(projectId, auditData, actor) {
      const db = readData();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return null;
      const projectFindings = db.auditFindings.filter((f) => f.projectId === projectId);
      const reEvaluated = evaluateAudit100(auditData.items, projectFindings);
      const now = new Date().toISOString();
      const audit = {
        id: crypto.randomUUID(),
        projectId,
        createdAt: now,
        ...auditData,
        ...reEvaluated,
      };
      db.audits.unshift(audit);
      project.updatedAt = now;
      recordHistory(db, {
        projectId,
        entityType: 'Audit',
        entityId: audit.id,
        action: 'create_audit',
        actor: actor?.name || audit.auditor,
        detail: `Auditoría "${audit.scope}": ${audit.score}% (${audit.verdict})`,
      });
      writeData(db);
      return audit;
    },

    addFinding(projectId, findingData, actor) {
      const db = readData();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return null;
      const finding = {
        id: crypto.randomUUID(),
        projectId,
        createdAt: new Date().toISOString(),
        title: String(findingData.title || '').trim(),
        description: String(findingData.description || '').trim(),
        severity: String(findingData.severity || 'medio').toLowerCase(),
        blockerType: String(findingData.blockerType || '').trim(),
        dimensionId: String(findingData.dimensionId || 'sec'),
        status: 'abierto',
        author: actor?.name || 'Auditor',
      };
      db.auditFindings.unshift(finding);
      recordHistory(db, {
        projectId,
        entityType: 'AuditFinding',
        entityId: finding.id,
        action: 'create_finding',
        actor: actor?.name || 'Auditor',
        detail: `Hallazgo [${finding.severity.toUpperCase()}]: ${finding.title}`,
      });
      writeData(db);
      return finding;
    },

    updateFindingStatus(projectId, findingId, status, actor) {
      const db = readData();
      const finding = db.auditFindings.find((f) => f.id === findingId && f.projectId === projectId);
      if (!finding) return null;
      finding.status = status;
      recordHistory(db, {
        projectId,
        entityType: 'AuditFinding',
        entityId: finding.id,
        action: 'update_finding',
        actor: actor?.name || 'Sistema',
        detail: `Hallazgo "${finding.title}" → ${status}`,
      });
      writeData(db);
      return finding;
    },

    addCorrectiveAction(projectId, actionData, actor) {
      const db = readData();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return null;
      const action = {
        id: crypto.randomUUID(),
        projectId,
        findingId: actionData.findingId || null,
        description: String(actionData.description || '').trim(),
        owner: String(actionData.owner || 'Desarrollador').trim(),
        dueDate: String(actionData.dueDate || ''),
        status: 'pendiente',
        createdAt: new Date().toISOString(),
      };
      db.correctiveActions.unshift(action);
      recordHistory(db, {
        projectId,
        entityType: 'CorrectiveAction',
        entityId: action.id,
        action: 'create_action',
        actor: actor?.name || 'Auditor',
        detail: `Acción correctiva asignada a ${action.owner}`,
      });
      writeData(db);
      return action;
    },

    updateCorrectiveActionStatus(projectId, actionId, status, actor) {
      const db = readData();
      const action = db.correctiveActions.find((a) => a.id === actionId && a.projectId === projectId);
      if (!action) return null;
      action.status = status;
      recordHistory(db, {
        projectId,
        entityType: 'CorrectiveAction',
        entityId: action.id,
        action: 'update_action',
        actor: actor?.name || 'Desarrollador',
        detail: `Acción correctiva → ${status}`,
      });
      writeData(db);
      return action;
    },
  };
}

function buildDefaultUsers() {
  return [
    { id: 'usr-admin', name: 'Ana Admin', email: 'admin@ase.local', passwordHash: hashPassword('Admin123!'), role: 'Administrador', assignedProjectIds: [] },
    { id: 'usr-auditor', name: 'Carlos Auditor', email: 'auditor@ase.local', passwordHash: hashPassword('Auditor123!'), role: 'Auditor', assignedProjectIds: [] },
    { id: 'usr-dev', name: 'Diana Dev', email: 'dev@ase.local', passwordHash: hashPassword('Dev123!'), role: 'Desarrollador', assignedProjectIds: [] },
    { id: 'usr-viewer', name: 'Luis Consulta', email: 'consulta@ase.local', passwordHash: hashPassword('Consulta123!'), role: 'Consulta', assignedProjectIds: [] },
  ];
}

function buildSeedData() {
  const sampleItems = [
    { id: 'req', status: 'cumple', evidence: 'REQUIREMENTS.md aprobado con 6 criterios verificables', notes: '' },
    { id: 'arch', status: 'cumple', evidence: 'ARCHITECTURE.md simple sin microservicios innecesarios', notes: '' },
    { id: 'sec', status: 'observacion', evidence: 'npm audit sin críticos; falta rotación automática de tokens', notes: 'Planificar para v1.1' },
    { id: 'code', status: 'cumple', evidence: 'Revisión modular y funciones cortas en src/', notes: '' },
    { id: 'eff', status: 'cumple', evidence: 'Consultas indexadas y caché en memoria validada', notes: '' },
    { id: 'qa', status: 'cumple', evidence: '14/14 tests unitarios y de integración aprobados', notes: '' },
    { id: 'ux', status: 'cumple', evidence: 'Estados de carga/error/vacío y contraste WCAG AA', notes: '' },
    { id: 'ops', status: 'cumple', evidence: 'Procedimiento de rollback documentado en DEPLOYMENT.md', notes: '' },
    { id: 'docs', status: 'cumple', evidence: 'PROJECT_CONTEXT.md y CHANGELOG.md al día', notes: '' },
    { id: 'gov', status: 'cumple', evidence: 'Despliegue autorizado explícitamente por el responsable', notes: '' },
  ];
  const evaluation = evaluateAudit100(sampleItems, []);

  return {
    roles: Object.keys(ROLES_PERMISSIONS),
    users: buildDefaultUsers(),
    standards: structuredClone(INITIAL_STANDARDS),
    standardVersions: structuredClone(INITIAL_STANDARD_VERSIONS),
    projects: [
      {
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
        users: ['Pacientes', 'Médicos', 'Administradores de clínica'],
        requirements: ['Registro e inicio de sesión seguro', 'Agenda de citas por especialidad', 'Cancelación con 24h de anticipación'],
        businessRules: ['Un médico no puede tener dos citas simultáneas', 'Los datos clínicos se cifran en tránsito y reposo'],
        acceptanceCriteria: ['El paciente recibe confirmación verificable al agendar', 'Bloqueo de doble reserva en pruebas de concurrencia'],
        entities: ['Paciente', 'Médico', 'Cita', 'RegistroAuditoria'],
        securityControls: ['Validación estricta de entradas', 'Control de acceso por rol (RBAC)', 'Lockfile verificado'],
        usesAI: false,
      },
    ],
    agentConfigurations: [
      { id: 'cfg-demo-1', projectId: 'ase-demo-portal', autonomyLevel: 2, updatedAt: '2026-12-20T12:00:00.000Z', updatedBy: 'Ana Admin' },
    ],
    audits: [
      {
        id: 'audit-demo-1',
        projectId: 'ase-demo-portal',
        createdAt: '2026-12-20T12:30:00.000Z',
        auditor: 'Carlos Auditor',
        scope: 'Release v1.0.0 — Módulo de citas',
        versionEvaluated: '1.0.0',
        items: sampleItems,
        exceptions: [],
        ...evaluation,
      },
    ],
    auditFindings: [],
    correctiveActions: [],
    changeHistory: [
      {
        id: 'hist-seed-1',
        projectId: 'ase-demo-portal',
        entityType: 'StandardVersion',
        entityId: 'ver-ase-12-v12',
        action: 'init',
        actor: 'Sistema ASE',
        timestamp: '2026-12-20T12:00:00.000Z',
        detail: 'Estándares ASE 1.2, ASE-IA-MAN-01 y ASE-AUD-01 inicializados en estado Borrador',
      },
    ],
  };
}

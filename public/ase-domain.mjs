/**
 * Dominio central de ASE 1.2: reglas de negocio, matriz de proporcionalidad,
 * evaluación objetiva ASE-AUD-01 (100 pts + N/A + críticos), diff de versiones
 * y funciones inteligentes asistidas.
 */
import {
  ASE_12_SECTIONS,
  ASE_AUD_01_SECTIONS,
  ASE_IA_MAN_01_SECTIONS,
  AUDIT_DIMENSIONS_100,
  AUTONOMY_LEVELS,
  CRITICAL_BLOCKERS,
  INITIAL_STANDARDS,
  INITIAL_STANDARD_VERSIONS,
  buildAgentMasterPrompt,
} from './ase-standards-data.mjs';

export {
  ASE_12_SECTIONS,
  ASE_AUD_01_SECTIONS,
  ASE_IA_MAN_01_SECTIONS,
  AUDIT_DIMENSIONS_100,
  AUTONOMY_LEVELS,
  CRITICAL_BLOCKERS,
  INITIAL_STANDARDS,
  INITIAL_STANDARD_VERSIONS,
  buildAgentMasterPrompt,
};

export const RISK_LEVELS = /** @type {const} */ (['bajo', 'medio', 'alto']);

export const APP_TYPES = [
  'Aplicación Web',
  'Aplicación Móvil',
  'Sistema Administrativo',
  'Plataforma Educativa',
  'API / Integración',
  'Agente de IA / Automatización',
  'Servidor / Servicio MCP',
  'No-Code / Low-Code',
];

export const DATA_CLASSIFICATIONS = ['Público', 'Interno', 'Confidencial', 'Restringido'];

export const TECH_LANGUAGES = [
  'TypeScript', 'JavaScript (Node.js)', 'Python', 'Go', 'Java', 'C# (.NET)', 'PHP', 'Rust', 'Dart', 'Swift', 'Kotlin', 'Ruby', 'SQL', 'HTML5 / CSS3',
];

export const TECH_FRAMEWORKS = [
  'React', 'Next.js', 'Astro', 'Vue / Nuxt', 'Angular', 'SvelteKit', 'Express / Fastify', 'Hono', 'NestJS', 'Django / FastAPI', 'Flask', 'Spring Boot', 'Laravel', 'Flutter', 'React Native', 'Vanilla HTML/CSS/JS',
];

export const TECH_DATABASES = [
  'PostgreSQL', 'MySQL / MariaDB', 'SQLite', 'MongoDB', 'Redis', 'Supabase', 'Firebase / Firestore', 'Cloudflare D1 / KV', 'DynamoDB', 'JSON / LocalStorage', 'Sin base de datos',
];

export const TECH_INFRA = [
  'Cloudflare Workers / Pages', 'Vercel', 'Netlify', 'Docker / Contenedores', 'Kubernetes', 'AWS / GCP / Azure', 'Railway / Render', 'VPS / Linux', 'GitHub Pages',
];

export const TECH_UTILITIES = [
  'TailwindCSS', 'Zod / Valibot', 'Prisma ORM', 'Drizzle ORM', 'SQLAlchemy', 'Swagger / OpenAPI', 'GraphQL / tRPC', 'WebSockets / Socket.io', 'ESLint + Prettier', 'Stripe / Pasarela de Pagos', 'i18n (Multilenguaje)',
];

export const TECH_TESTING = [
  'Vitest', 'Jest', 'Node Test Runner', 'Playwright (E2E)', 'Cypress', 'Pytest', 'JUnit', 'Supertest', 'k6 (Carga)', 'Axe / Lighthouse (A11y)',
];

export const TECH_SECURITY = [
  'JWT / OAuth 2.0', 'Cookies HttpOnly / Sesiones', 'RBAC (Control por Roles)', 'Argon2 / Bcrypt / Scrypt', 'Rate Limiting', 'Helmet / CSP / CORS estricto', 'Clerk / Auth0 / Supabase Auth', 'Turnstile / Anti-Bot',
];

export const TECH_DEVOPS = [
  'Git + Conventional Commits', 'GitHub Actions (CI/CD)', 'npm / pnpm / bun', 'Docker Compose', 'Poetry / uv', 'Sentry / Observabilidad', 'Logs estructurados JSON', 'Terraform / IaC',
];

export const PROJECT_STATUSES = ['En diseño', 'En desarrollo', 'En revisión', 'Aprobado', 'En producción'];

export const VERSION_STATUSES = ['Borrador', 'En revisión', 'Aprobado', 'Obsoleto'];

export const ROLES_PERMISSIONS = {
  Administrador: {
    label: 'Administrador',
    permissions: [
      'standards:read', 'standards:create_version', 'standards:approve',
      'users:manage', 'projects:read_all', 'projects:write',
      'agent:configure', 'audits:read',
    ],
  },
  Auditor: {
    label: 'Auditor',
    permissions: [
      'standards:read', 'projects:read_all', 'audits:create',
      'audits:read', 'findings:create', 'findings:update', 'reports:export',
    ],
  },
  Desarrollador: {
    label: 'Desarrollador',
    permissions: [
      'standards:read', 'projects:read_assigned', 'projects:write',
      'agent:configure', 'findings:read', 'actions:update', 'audits:read',
    ],
  },
  Consulta: {
    label: 'Consulta',
    permissions: ['standards:read', 'projects:read_assigned', 'audits:read', 'reports:export'],
  },
};

export function hasPermission(role, permission) {
  const def = ROLES_PERMISSIONS[role];
  return Boolean(def && def.permissions.includes(permission));
}

export const PILLARS = [
  { id: 'ASE-PROD', name: 'Ingeniería y producto', summary: 'Problema, usuarios, requisitos, reglas de negocio y criterios de aceptación.' },
  { id: 'ASE-ARCH', name: 'Arquitectura y diseño', summary: 'Selección tecnológica justificada, modularidad, contratos y gestión de errores.' },
  { id: 'ASE-SEC', name: 'Seguridad y privacidad', summary: 'Auth, validación, secretos, clasificación de datos, lockfiles y seguridad IA/MCP.' },
  { id: 'ASE-CC', name: 'Calidad del código (Clean Code)', summary: 'Nombres claros, cohesión, bajo acoplamiento, sin código muerto ni sobre-ingeniería.' },
  { id: 'ASE-EC', name: 'Eficiencia (Efficient Code)', summary: 'Complejidad, consultas BD, red, caché y control de costos de infraestructura/IA.' },
  { id: 'ASE-QA', name: 'Calidad y validación', summary: 'Estrategia de pruebas, evals para IA y evidencia verificable obligatoria.' },
  { id: 'ASE-UX', name: 'Experiencia y accesibilidad', summary: 'Usabilidad, estados de carga/error/vacío y accesibilidad WCAG 2.2 AA.' },
  { id: 'ASE-OPS', name: 'Operaciones y evolución', summary: 'Versionado, Conventional Commits, monitoreo, respaldos y reversión probada.' },
];

export const AUDIT_CRITERIA = AUDIT_DIMENSIONS_100;

export const PROPORTIONALITY_MATRIX = {
  bajo: {
    label: 'Nivel Bajo',
    description: 'Prototipos, apps personales y herramientas internas sin datos sensibles.',
    phases: ['1. Diagnóstico', '2. Requisitos (breve)', '5. Planificación (breve)', '6. Implementación', '7. Pruebas', '8. Revisión'],
    requiredDocs: ['PROJECT_CONTEXT.md', 'CHANGELOG.md'],
    testing: 'Pruebas funcionales básicas y verificación manual con evidencia.',
    review: 'Autorevisión + evidencia de ejecución.',
    operations: 'Variables de entorno seguras y respaldo básico.',
  },
  medio: {
    label: 'Nivel Medio',
    description: 'Aplicaciones con usuarios, bases de datos, integraciones o información empresarial.',
    phases: ['1. Diagnóstico', '2. Requisitos', '3. Datos y arquitectura', '4. Seguridad', '5. Planificación', '6. Implementación', '7. Pruebas', '8. Revisión', '9. Despliegue', '10. Auditoría'],
    requiredDocs: ['PROJECT_CONTEXT.md', 'REQUIREMENTS.md', 'ARCHITECTURE.md', 'DATA_MODEL.md', 'SECURITY.md', 'TESTING.md', 'CHANGELOG.md'],
    testing: 'Pruebas unitarias, de integración y regresión en rutas críticas.',
    review: 'Revisión técnica de cambios, dependencias y seguridad.',
    operations: 'Monitoreo, logs, Conventional Commits y plan de reversión.',
  },
  alto: {
    label: 'Nivel Alto',
    description: 'Sistemas con datos sensibles, pagos, operaciones críticas o servicios esenciales.',
    phases: ['Todas las fases (1–10) con puertas de calidad formales'],
    requiredDocs: ['PROJECT_CONTEXT.md', 'REQUIREMENTS.md', 'ARCHITECTURE.md', 'DATA_MODEL.md', 'SECURITY.md', 'TESTING.md', 'CHANGELOG.md', 'DEPLOYMENT.md', 'OPERATIONS.md', 'ADR'],
    testing: 'Cobertura amplia + seguridad, rendimiento/carga, recuperación y evals (si aplica IA).',
    review: 'Revisión independiente + auditoría formal con evidencias.',
    operations: 'Monitoreo, alertas, respaldo cifrado, reversión probada y control de cambios estricto.',
  },
};

export function getProportionalityProfile(riskLevel) {
  const key = String(riskLevel || '').toLowerCase();
  return PROPORTIONALITY_MATRIX[key] || PROPORTIONALITY_MATRIX.medio;
}

export function validateProjectInput(input) {
  const errors = [];
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  const appType = typeof input?.appType === 'string' ? input.appType.trim() : '';
  const riskLevel = typeof input?.riskLevel === 'string' ? input.riskLevel.trim().toLowerCase() : '';
  const riskJustification = typeof input?.riskJustification === 'string' ? input.riskJustification.trim() : '';
  const stack = typeof input?.stack === 'string' ? input.stack.trim() : '';
  const owner = typeof input?.owner === 'string' ? input.owner.trim() : '';
  const platform = typeof input?.platform === 'string' ? input.platform.trim() : '';
  const repository = typeof input?.repository === 'string' ? input.repository.trim() : '';
  const version = typeof input?.version === 'string' ? input.version.trim() : '';
  const status = typeof input?.status === 'string' ? input.status.trim() : 'En diseño';
  const dataClassification = typeof input?.dataClassification === 'string' ? input.dataClassification.trim() : 'Interno';

  if (name.length < 3 || name.length > 100) {
    errors.push('El nombre del proyecto debe tener entre 3 y 100 caracteres.');
  }
  if (description.length < 10) {
    errors.push('La descripción del problema/propósito debe tener al menos 10 caracteres.');
  }
  if (!appType) {
    errors.push('Debe seleccionar el tipo de aplicación.');
  }
  if (!RISK_LEVELS.includes(/** @type {any} */ (riskLevel))) {
    errors.push('El nivel de riesgo debe ser bajo, medio o alto.');
  }
  if (riskJustification.length < 5) {
    errors.push('Debe justificar el nivel de riesgo seleccionado (ASE 1.2 Sección 7).');
  }

  const normalizeList = (val) =>
    Array.isArray(val)
      ? val.map((x) => String(x).trim()).filter(Boolean)
      : typeof val === 'string'
        ? val.split('\n').map((x) => x.trim()).filter(Boolean)
        : [];

  const languages = normalizeList(input?.languages);
  const frameworks = normalizeList(input?.frameworks);
  const databases = normalizeList(input?.databases);
  const infrastructure = normalizeList(input?.infrastructure);
  const utilities = normalizeList(input?.utilities);
  const testingTools = normalizeList(input?.testingTools);
  const securityTools = normalizeList(input?.securityTools);
  const devopsTools = normalizeList(input?.devopsTools);
  const techJustification = typeof input?.techJustification === 'string' ? input.techJustification.trim() : '';

  const combinedParts = [
    ...languages,
    ...frameworks,
    ...databases,
    ...infrastructure,
    ...utilities,
    ...testingTools,
    ...securityTools,
    ...devopsTools,
  ];
  if (stack) combinedParts.push(stack);
  const resolvedStack = combinedParts.length > 0 ? Array.from(new Set(combinedParts)).join(', ') : 'Por definir';

  return {
    valid: errors.length === 0,
    errors,
    data: {
      name,
      description,
      appType,
      riskLevel,
      riskJustification,
      stack: resolvedStack,
      languages,
      frameworks,
      databases,
      infrastructure,
      utilities,
      testingTools,
      securityTools,
      devopsTools,
      techJustification,
      owner: owner || 'Equipo de Ingeniería',
      platform: platform || 'Web',
      repository,
      version: version || '1.0.0',
      status: PROJECT_STATUSES.includes(status) ? status : 'En diseño',
      dataClassification: DATA_CLASSIFICATIONS.includes(dataClassification) ? dataClassification : 'Interno',
      users: normalizeList(input?.users),
      requirements: normalizeList(input?.requirements),
      businessRules: normalizeList(input?.businessRules),
      acceptanceCriteria: normalizeList(input?.acceptanceCriteria),
      entities: normalizeList(input?.entities),
      securityControls: normalizeList(input?.securityControls),
      usesAI: Boolean(input?.usesAI),
    },
  };
}

/**
 * Clasifica la puntuación normalizada (0-100) según ASE-AUD-01.
 * @param {number} score
 */
export function classifyScoreRange(score) {
  if (score >= 90) return 'Cumplimiento alto';
  if (score >= 80) return 'Cumplimiento satisfactorio';
  if (score >= 70) return 'Cumplimiento condicionado';
  if (score >= 60) return 'Cumplimiento insuficiente';
  return 'No aprobado';
}

/**
 * Evalúa una auditoría bajo la matriz de 100 puntos de ASE-AUD-01.
 * - No otorga puntos si falta evidencia verificable.
 * - Normaliza sobre puntos aplicables cuando hay dimensiones en N/A justificadas.
 * - Bloquea aprobación si existen hallazgos críticos abiertos.
 * @param {Array<{id: string, status?: string, obtainedPoints?: number, evidence?: string, naJustification?: string, findings?: string, recommendations?: string, notes?: string}>} items
 * @param {Array<{severity?: string, status?: string, title?: string, blockerType?: string}>} [findings]
 */
export function evaluateAudit100(items, findings = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      verdict: 'No aprobado',
      classification: 'No aprobado',
      blockedByCritical: false,
      criticalBlockers: [],
      score: 0,
      obtainedTotal: 0,
      applicableMaxPoints: 0,
      excludedDimensions: [],
      reasons: ['No se han evaluado dimensiones de auditoría.'],
      summary: { cumple: 0, observacion: 0, no_cumple: 0, na: 0, missingEvidence: 0 },
      dimensions: [],
    };
  }

  const dimMap = new Map(AUDIT_DIMENSIONS_100.map((d) => [d.id, d]));
  const summary = { cumple: 0, observacion: 0, no_cumple: 0, na: 0, missingEvidence: 0 };
  const reasons = [];
  const excludedDimensions = [];
  const evaluatedDimensions = [];

  let obtainedTotal = 0;
  let applicableMaxPoints = 0;

  for (const item of items) {
    const meta = dimMap.get(item.id);
    const maxPts = meta ? meta.maxPoints : 10;
    const title = meta ? meta.title : item.id;
    const status = item.status || 'cumple';
    const evidence = typeof item.evidence === 'string' ? item.evidence.trim() : '';
    const hasEvidence = evidence.length >= 3;
    const naJust = typeof item.naJustification === 'string' ? item.naJustification.trim() : '';

    if (status === 'na') {
      summary.na += 1;
      excludedDimensions.push({ id: item.id, title, maxPoints: maxPts, justification: naJust || 'Sin justificación' });
      if (!naJust) {
        reasons.push(`"${title}" marcada como N/A sin justificación obligatoria.`);
      }
      evaluatedDimensions.push({ ...item, title, maxPoints: maxPts, awardedPoints: 0 });
      continue;
    }

    applicableMaxPoints += maxPts;
    let awarded = 0;

    if (typeof item.obtainedPoints === 'number' && !Number.isNaN(item.obtainedPoints)) {
      awarded = Math.max(0, Math.min(maxPts, item.obtainedPoints));
    } else if (status === 'cumple') {
      awarded = maxPts;
    } else if (status === 'observacion') {
      awarded = Math.round(maxPts * 0.7 * 10) / 10;
    } else {
      awarded = 0;
    }

    if (status === 'cumple') summary.cumple += 1;
    else if (status === 'observacion') summary.observacion += 1;
    else if (status === 'no_cumple') summary.no_cumple += 1;

    if ((status === 'cumple' || status === 'observacion' || awarded > 0) && !hasEvidence) {
      summary.missingEvidence += 1;
      awarded = 0; // Regla ASE-AUD-01: cero puntos sin evidencia verificable
      reasons.push(`"${title}": 0 pts otorgados porque falta evidencia verificable.`);
    }

    obtainedTotal += awarded;
    evaluatedDimensions.push({ ...item, title, maxPoints: maxPts, awardedPoints: awarded });
  }

  const normalizedScore = applicableMaxPoints > 0 ? Math.round((obtainedTotal / applicableMaxPoints) * 100) : 0;
  const openCriticals = (Array.isArray(findings) ? findings : []).filter(
    (f) => String(f?.severity).toLowerCase() === 'critico' && String(f?.status || 'abierto').toLowerCase() !== 'cerrado',
  );
  const hasCriticalDimFail = evaluatedDimensions.some((d) => dimMap.get(d.id)?.critical && d.status === 'no_cumple');
  const blockedByCritical = openCriticals.length > 0 || hasCriticalDimFail;

  let classification = classifyScoreRange(normalizedScore);
  let verdict = classification;

  if (applicableMaxPoints === 0) {
    classification = 'No aprobado';
    verdict = 'No aprobado';
    reasons.push('Todas las dimensiones fueron marcadas como N/A.');
  } else if (blockedByCritical) {
    verdict = 'Bloqueado — No aprobado';
    reasons.push('Aprobación bloqueada por hallazgos críticos abiertos o fallo en dimensión crítica.');
  } else if (summary.missingEvidence > 0 && normalizedScore >= 80) {
    verdict = 'Cumplimiento condicionado';
  }

  return {
    verdict,
    classification,
    blockedByCritical,
    criticalBlockers: openCriticals.map((c) => c.title || c.blockerType || 'Hallazgo crítico abierto'),
    score: normalizedScore,
    obtainedTotal: Math.round(obtainedTotal * 10) / 10,
    applicableMaxPoints,
    excludedDimensions,
    reasons,
    summary,
    dimensions: evaluatedDimensions,
  };
}

/**
 * Compatibilidad con evaluaciones simples previas (devuelve veredicto clásico + métricas).
 */
export function evaluateAuditVerdict(items, findings = []) {
  const res = evaluateAudit100(items, findings);
  let legacyVerdict = 'Aprobado';
  if (res.blockedByCritical || res.applicableMaxPoints === 0 || res.score < 60) {
    legacyVerdict = 'Rechazado';
  } else if (res.summary.no_cumple > 0 || res.summary.missingEvidence > 0 || res.score < 80) {
    legacyVerdict = 'Condicionado';
  } else if (res.summary.observacion > 0 || res.score < 90) {
    legacyVerdict = 'Aprobado con observaciones';
  }
  return { ...res, legacyVerdict };
}

export function validateAuditInput(input) {
  const errors = [];
  const auditor = typeof input?.auditor === 'string' ? input.auditor.trim() : '';
  const scope = typeof input?.scope === 'string' ? input.scope.trim() : '';
  const versionEvaluated = typeof input?.versionEvaluated === 'string' ? input.versionEvaluated.trim() : '1.0.0';
  const rawItems = Array.isArray(input?.items) ? input.items : [];
  const exceptions = Array.isArray(input?.exceptions) ? input.exceptions : [];
  const findings = Array.isArray(input?.findings) ? input.findings : [];

  if (auditor.length < 2) errors.push('Debe indicar el nombre o rol del auditor.');
  if (scope.length < 3) errors.push('Debe especificar el alcance auditado.');
  if (rawItems.length === 0) errors.push('Debe incluir al menos una dimensión evaluada.');

  const allowedStatuses = new Set(['cumple', 'observacion', 'no_cumple', 'na']);
  const items = rawItems.map((item) => ({
    id: String(item?.id || ''),
    status: allowedStatuses.has(item?.status) ? item.status : 'na',
    obtainedPoints: typeof item?.obtainedPoints === 'number' ? item.obtainedPoints : undefined,
    evidence: typeof item?.evidence === 'string' ? item.evidence.trim() : '',
    naJustification: typeof item?.naJustification === 'string' ? item.naJustification.trim() : '',
    findings: typeof item?.findings === 'string' ? item.findings.trim() : '',
    recommendations: typeof item?.recommendations === 'string' ? item.recommendations.trim() : '',
    notes: typeof item?.notes === 'string' ? item.notes.trim() : '',
  }));

  const normalizedExceptions = exceptions
    .filter((ex) => ex && typeof ex.requirement === 'string' && ex.requirement.trim())
    .map((ex) => ({
      requirement: String(ex.requirement).trim(),
      justification: String(ex.justification || '').trim(),
      risk: String(ex.risk || '').trim(),
      owner: String(ex.owner || '').trim(),
      mitigation: String(ex.mitigation || '').trim(),
      expiresAt: String(ex.expiresAt || '').trim(),
    }));

  const evaluation = evaluateAudit100(items, findings);

  return {
    valid: errors.length === 0,
    errors,
    data: {
      auditor,
      scope,
      versionEvaluated,
      items,
      exceptions: normalizedExceptions,
      ...evaluation,
    },
  };
}

/**
 * Calcula un diff legible línea a línea entre dos versiones de un estándar.
 */
export function computeSectionDiff(oldSections = [], newSections = []) {
  const oldMap = new Map(oldSections.map((s) => [s.id, s]));
  const newMap = new Map(newSections.map((s) => [s.id, s]));
  const changes = [];

  for (const [id, sec] of newMap) {
    const prev = oldMap.get(id);
    if (!prev) {
      changes.push({ type: 'added', id, chapter: sec.chapter, detail: sec.content });
    } else if (prev.content !== sec.content || prev.chapter !== sec.chapter || prev.level !== sec.level) {
      changes.push({
        type: 'modified',
        id,
        chapter: sec.chapter,
        before: prev.content,
        after: sec.content,
      });
    }
  }
  for (const [id, prev] of oldMap) {
    if (!newMap.has(id)) {
      changes.push({ type: 'removed', id, chapter: prev.chapter, detail: prev.content });
    }
  }
  return changes;
}

/**
 * Funciones inteligentes asistidas (Sección 8 del Prompt Maestro).
 * Todas se devuelven etiquetadas como propuestas que requieren aprobación humana.
 */
export function generateSmartRecommendations(project, audits = [], findings = []) {
  const latest = audits[0];
  const openFindings = findings.filter((f) => f.status !== 'cerrado');

  const checklist = [
    `Verificar criterios de aceptación de ${project?.name || 'el proyecto'} (riesgo ${String(project?.riskLevel || 'medio').toUpperCase()}).`,
    'Confirmar lockfiles y ausencia de secretos expuestos en el repositorio.',
    'Ejecutar suite de pruebas automatizadas y adjuntar salida real como evidencia.',
    ...(project?.usesAI ? ['Ejecutar evals de precisión/seguridad y validar mitigación de prompt injection.'] : []),
  ];

  const proposedActions = openFindings.map((f) => ({
    label: 'Propuesta IA — requiere aprobación',
    findingTitle: f.title,
    severity: f.severity,
    suggestedAction:
      f.severity === 'critico'
        ? `Bloquear despliegue y remediar de inmediato: ${f.title}. Verificar con prueba de regresión.`
        : `Planificar corrección en próximo incremento para "${f.title}" con evidencia de verificación.`,
  }));

  let comparison = 'Se requieren al menos 2 auditorías en el proyecto para comparar evolución.';
  if (audits.length >= 2) {
    const prev = audits[1];
    const diff = latest.score - prev.score;
    const sign = diff >= 0 ? '+' : '';
    comparison = `Evolución respecto a auditoría anterior (${prev.scope}): ${prev.score}% → ${latest.score}% (${sign}${diff} pts).`;
  }

  const recurring = {};
  for (const a of audits) {
    for (const d of a.dimensions || a.items || []) {
      if (d.status === 'no_cumple' || d.status === 'observacion') {
        recurring[d.title || d.id] = (recurring[d.title || d.id] || 0) + 1;
      }
    }
  }
  const recurringList = Object.entries(recurring)
    .filter(([, count]) => count >= 2)
    .map(([dim, count]) => `${dim} (${count} auditorías)`);

  const executiveSummary = latest
    ? `[Propuesta IA — pendiente de aprobación] ${project?.name}: Última auditoría "${latest.scope}" obtuvo ${latest.score}% (${latest.verdict}) sobre ${latest.applicableMaxPoints || 100} pts aplicables, con ${openFindings.length} hallazgo(s) abierto(s).`
    : `[Propuesta IA — pendiente de aprobación] ${project?.name}: Proyecto sin auditorías registradas aún.`;

  return {
    requiresHumanApproval: true,
    checklist,
    proposedActions,
    comparison,
    recurringList,
    executiveSummary,
  };
}

export function generateProjectDocs(project) {
  const profile = getProportionalityProfile(project.riskLevel);
  const bullet = (arr, fallback) =>
    arr && arr.length > 0 ? arr.map((item) => `- ${item}`).join('\n') : `- ${fallback}`;

  const projectContext = `# PROJECT_CONTEXT.md — ${project.name}

- **Tipo:** ${project.appType}
- **Responsable:** ${project.owner || 'Equipo de Ingeniería'}
- **Plataforma / Versión:** ${project.platform || 'Web'} · v${project.version || '1.0.0'}
- **Repositorio:** ${project.repository || 'No especificado'}
- **Nivel de riesgo:** ${profile.label} (${project.riskJustification})
- **Clasificación de datos:** ${project.dataClassification}
- **Stack tecnológico:** ${project.stack}
- **Usa componentes de IA / MCP:** ${project.usesAI ? 'Sí' : 'No'}

## Propósito y problema
${project.description}
`;

  const requirements = `# REQUIREMENTS.md — ${project.name}

## Usuarios objetivo
${bullet(project.users, 'Por definir usuarios y roles.')}

## Requisitos funcionales y no funcionales
${bullet(project.requirements, 'Por definir requisitos aprobados.')}

## Reglas de negocio
${bullet(project.businessRules, 'Por definir reglas de negocio.')}

## Criterios de aceptación
${bullet(project.acceptanceCriteria, 'Cada funcionalidad debe contar con criterios verificables.')}
`;

  const architecture = `# ARCHITECTURE.md — ${project.name}

- **Stack seleccionado:** ${project.stack}
${project.languages?.length ? `- **Lenguajes:** ${project.languages.join(', ')}\n` : ''}${project.frameworks?.length ? `- **Frameworks / Librerías:** ${project.frameworks.join(', ')}\n` : ''}${project.databases?.length ? `- **Base de datos / Persistencia:** ${project.databases.join(', ')}\n` : ''}${project.infrastructure?.length ? `- **Infraestructura / Despliegue:** ${project.infrastructure.join(', ')}\n` : ''}${project.utilities?.length ? `- **Utilidades / ORMs / Estilos:** ${project.utilities.join(', ')}\n` : ''}${project.testingTools?.length ? `- **Herramientas QA / Testing:** ${project.testingTools.join(', ')}\n` : ''}${project.securityTools?.length ? `- **Seguridad / Auth:** ${project.securityTools.join(', ')}\n` : ''}${project.devopsTools?.length ? `- **DevOps / CI-CD / Paquetes:** ${project.devopsTools.join(', ')}\n` : ''}${project.techJustification ? `- **Justificación tecnológica:** ${project.techJustification}\n` : ''}- **Principio ASE-ARCH:** Preferir soluciones simples, modulares y justificadas.

## Entidades / Modelo de datos preliminar
${bullet(project.entities, 'Por definir entidades y relaciones.')}

## Fases obligatorias según nivel de riesgo (${profile.label})
${profile.phases.map((p) => `- ${p}`).join('\n')}
`;

  const security = `# SECURITY.md — ${project.name}

- **Clasificación de datos:** ${project.dataClassification}
- **Nivel de riesgo:** ${profile.label}

## Controles definidos
${bullet(project.securityControls, 'Validación de entradas, control de secretos y verificación de dependencias (lockfiles).')}
${project.usesAI ? '\n## Controles específicos IA / MCP\n- No enviar secretos ni datos sensibles no autorizados en prompts.\n- Mitigar prompt injection y validar salidas de herramientas.\n- Controlar consumo y límites de inferencia.' : ''}

## Registro de excepciones (ASE 1.2 Sección 12)
_Sin excepciones registradas._
`;

  const testing = `# TESTING.md — ${project.name}

- **Estrategia según riesgo (${profile.label}):** ${profile.testing}
- **Revisión requerida:** ${profile.review}
- **Operación:** ${profile.operations}
${project.usesAI ? '- **Evaluaciones IA (evals):** Definir casos de prueba y umbrales mínimos de aceptación.' : ''}
`;

  const prompt = buildAgentMasterPrompt(project, 2);

  return {
    'PROJECT_CONTEXT.md': projectContext,
    'REQUIREMENTS.md': requirements,
    'ARCHITECTURE.md': architecture,
    'SECURITY.md': security,
    'TESTING.md': testing,
    'PROMPT_ASE_1.2.md': prompt,
  };
}

export function generateAuditReportMarkdown(project, audit, findings = [], actions = []) {
  const dimMap = new Map(AUDIT_DIMENSIONS_100.map((d) => [d.id, d]));
  const rows = (audit.dimensions || audit.items || [])
    .map((item) => {
      const meta = dimMap.get(item.id);
      const label = meta ? `${meta.number}. ${meta.title}` : item.id;
      const maxPts = item.maxPoints ?? meta?.maxPoints ?? 10;
      const awarded = item.awardedPoints ?? 0;
      return `| ${label} | ${awarded}/${maxPts} | ${item.status} | ${item.evidence || '—'} | ${item.recommendations || item.notes || '—'} |`;
    })
    .join('\n');

  const excludedText =
    audit.excludedDimensions && audit.excludedDimensions.length > 0
      ? audit.excludedDimensions.map((e) => `- ${e.title} (${e.maxPoints} pts): ${e.justification}`).join('\n')
      : '- Ninguna dimensión excluida (denominador completo: 100 pts).';

  const findingsText =
    findings.length > 0
      ? findings.map((f) => `- **[${String(f.severity).toUpperCase()}]** ${f.title} (${f.status}) — ${f.description || ''}`).join('\n')
      : '- Sin hallazgos registrados.';

  const actionsText =
    actions.length > 0
      ? actions.map((a) => `- ${a.description} | Responsable: ${a.owner || 'N/D'} | Estado: ${a.status}`).join('\n')
      : '- Sin acciones correctivas registradas.';

  return `# Informe de Auditoría Técnica ASE-AUD-01 — ${project.name}

- **Proyecto:** ${project.name} (v${audit.versionEvaluated || project.version || '1.0.0'})
- **Fecha:** ${audit.createdAt}
- **Evaluador:** ${audit.auditor}
- **Alcance:** ${audit.scope}
- **Metodología:** ASE 1.2 / ASE-AUD-01 (Matriz 100 puntos)
- **Puntuación obtenida:** ${audit.obtainedTotal ?? audit.score} / ${audit.applicableMaxPoints ?? 100} pts (**${audit.score}%**)
- **Clasificación:** ${audit.classification || audit.verdict}
- **Dictamen final:** **${audit.verdict}**

## Puntuación por Dimensión
| Dimensión | Puntos | Estado | Evidencia verificable | Observaciones / Recomendaciones |
| :--- | :---: | :---: | :--- | :--- |
${rows}

## Criterios Excluidos (N/A)
${excludedText}

## Hallazgos
${findingsText}

## Acciones Correctivas
${actionsText}
`;
}

/**
 * Dominio central de ASE 1.2: reglas de negocio, matriz de proporcionalidad,
 * evaluación objetiva de auditorías y generación de documentación.
 */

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

export const AUDIT_CRITERIA = [
  { id: 'req', number: 1, title: 'Cumplimiento de requisitos', pillar: 'ASE-PROD', critical: false },
  { id: 'arch', number: 2, title: 'Arquitectura y diseño', pillar: 'ASE-ARCH', critical: false },
  { id: 'code', number: 3, title: 'Calidad del código', pillar: 'ASE-CC', critical: false },
  { id: 'eff', number: 4, title: 'Eficiencia y costos', pillar: 'ASE-EC', critical: false },
  { id: 'sec', number: 5, title: 'Seguridad y privacidad', pillar: 'ASE-SEC', critical: true },
  { id: 'qa', number: 6, title: 'Pruebas y evidencias', pillar: 'ASE-QA', critical: true },
  { id: 'ux', number: 7, title: 'Experiencia de usuario y accesibilidad', pillar: 'ASE-UX', critical: false },
  { id: 'docs', number: 8, title: 'Documentación y trazabilidad', pillar: 'ASE-PROD', critical: false },
  { id: 'ops', number: 9, title: 'Operaciones y recuperación', pillar: 'ASE-OPS', critical: false },
  { id: 'auth', number: 10, title: 'Cumplimiento de autorizaciones', pillar: 'ASE-IA', critical: true },
];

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

/**
 * Devuelve el perfil de proporcionalidad para un nivel de riesgo dado.
 * @param {string} riskLevel
 */
export function getProportionalityProfile(riskLevel) {
  const key = String(riskLevel || '').toLowerCase();
  return PROPORTIONALITY_MATRIX[key] || PROPORTIONALITY_MATRIX.medio;
}

/**
 * Valida y normaliza la entrada para crear o actualizar un proyecto ASE 1.2.
 * @param {Record<string, unknown>} input
 */
export function validateProjectInput(input) {
  const errors = [];
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  const appType = typeof input?.appType === 'string' ? input.appType.trim() : '';
  const riskLevel = typeof input?.riskLevel === 'string' ? input.riskLevel.trim().toLowerCase() : '';
  const riskJustification = typeof input?.riskJustification === 'string' ? input.riskJustification.trim() : '';
  const stack = typeof input?.stack === 'string' ? input.stack.trim() : '';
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

  return {
    valid: errors.length === 0,
    errors,
    data: {
      name,
      description,
      appType,
      riskLevel,
      riskJustification,
      stack: stack || 'Por definir',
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
 * Evalúa objetivamente el veredicto de una auditoría ASE 1.2.
 * Reglas:
 * - Cualquier criterio crítico en "no_cumple" -> Rechazado.
 * - Cualquier criterio "cumple" sin evidencia verificable -> Rechazado (o Condicionado si no es crítico, pero ASE 1.2 Sec. 11 prohíbe aprobar sin evidencia).
 * - Cualquier criterio en "no_cumple" (no crítico) o falta de evidencia -> Condicionado.
 * - Cualquier criterio en "observacion" (sin "no_cumple") -> Aprobado con observaciones.
 * - Todos los criterios aplicables en "cumple" con evidencia -> Aprobado.
 * @param {Array<{id: string, status: string, evidence?: string, notes?: string}>} items
 */
export function evaluateAuditVerdict(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      verdict: 'Rechazado',
      score: 0,
      reasons: ['No se han evaluado criterios de auditoría.'],
      summary: { cumple: 0, observacion: 0, no_cumple: 0, na: 0, missingEvidence: 0 },
    };
  }

  const criteriaById = new Map(AUDIT_CRITERIA.map((c) => [c.id, c]));
  const summary = { cumple: 0, observacion: 0, no_cumple: 0, na: 0, missingEvidence: 0 };
  const reasons = [];
  let hasCriticalFail = false;

  for (const item of items) {
    const meta = criteriaById.get(item.id);
    const title = meta ? meta.title : item.id;
    const status = item.status;
    const hasEvidence = typeof item.evidence === 'string' && item.evidence.trim().length >= 3;

    if (status === 'cumple') {
      summary.cumple += 1;
      if (!hasEvidence) {
        summary.missingEvidence += 1;
        reasons.push(`"${title}" marcado como Cumple sin evidencia verificable.`);
      }
    } else if (status === 'observacion') {
      summary.observacion += 1;
      if (!hasEvidence) {
        summary.missingEvidence += 1;
        reasons.push(`"${title}" tiene observación sin evidencia de respaldo.`);
      }
    } else if (status === 'no_cumple') {
      summary.no_cumple += 1;
      if (meta?.critical) {
        hasCriticalFail = true;
        reasons.push(`Fallo crítico en "${title}" (${meta.pillar}).`);
      } else {
        reasons.push(`Incumplimiento en "${title}".`);
      }
    } else {
      summary.na += 1;
    }
  }

  const applicable = summary.cumple + summary.observacion + summary.no_cumple;
  const weightedPoints = summary.cumple * 1 + summary.observacion * 0.7;
  const score = applicable > 0 ? Math.round((weightedPoints / applicable) * 100) : 0;

  let verdict = 'Aprobado';
  if (applicable === 0) {
    verdict = 'Rechazado';
    reasons.push('Todos los criterios fueron marcados como N/A.');
  } else if (hasCriticalFail) {
    verdict = 'Rechazado';
  } else if (summary.no_cumple > 0 || summary.missingEvidence > 0) {
    verdict = 'Condicionado';
  } else if (summary.observacion > 0) {
    verdict = 'Aprobado con observaciones';
  }

  return { verdict, score, reasons, summary };
}

/**
 * Valida la entrada de una auditoría antes de guardarla.
 * @param {Record<string, unknown>} input
 */
export function validateAuditInput(input) {
  const errors = [];
  const auditor = typeof input?.auditor === 'string' ? input.auditor.trim() : '';
  const scope = typeof input?.scope === 'string' ? input.scope.trim() : '';
  const rawItems = Array.isArray(input?.items) ? input.items : [];
  const exceptions = Array.isArray(input?.exceptions) ? input.exceptions : [];

  if (auditor.length < 2) {
    errors.push('Debe indicar el nombre o rol del auditor.');
  }
  if (scope.length < 3) {
    errors.push('Debe especificar el alcance auditado (ej. versión, módulo o entrega).');
  }
  if (rawItems.length === 0) {
    errors.push('Debe incluir al menos un criterio evaluado.');
  }

  const allowedStatuses = new Set(['cumple', 'observacion', 'no_cumple', 'na']);
  const items = rawItems.map((item) => ({
    id: String(item?.id || ''),
    status: allowedStatuses.has(item?.status) ? item.status : 'na',
    evidence: typeof item?.evidence === 'string' ? item.evidence.trim() : '',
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

  const evaluation = evaluateAuditVerdict(items);

  return {
    valid: errors.length === 0,
    errors,
    data: {
      auditor,
      scope,
      items,
      exceptions: normalizedExceptions,
      ...evaluation,
    },
  };
}

/**
 * Genera el paquete de documentación obligatoria ASE 1.2 para un proyecto.
 * @param {Record<string, any>} project
 */
export function generateProjectDocs(project) {
  const profile = getProportionalityProfile(project.riskLevel);
  const bullet = (arr, fallback) =>
    arr && arr.length > 0 ? arr.map((item) => `- ${item}`).join('\n') : `- ${fallback}`;

  const projectContext = `# PROJECT_CONTEXT.md — ${project.name}

- **Tipo:** ${project.appType}
- **Nivel de riesgo:** ${profile.label} (${project.riskJustification})
- **Clasificación de datos:** ${project.dataClassification}
- **Stack tecnológico:** ${project.stack}
- **Usa componentes de IA / MCP:** ${project.usesAI ? 'Sí' : 'No'}

## Propósito y problema
${project.description}

## Estado actual y continuidad
- **Fase actual:** Fase 2 / Fase 3 (Diseño y planificación)
- **Supuestos activos:** Pendiente de validar dependencias y entorno de pruebas.
- **Próximos pasos:** Aprobar \`REQUIREMENTS.md\`, diseñar \`DATA_MODEL.md\` y ejecutar plan incremental.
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
- **Principio ASE-ARCH:** Preferir soluciones simples, modulares y justificadas.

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

## Evidencia mínima exigida
Toda entrega debe adjuntar salida real de pruebas/compilación/linter y verificación de criterios de aceptación.
`;

  const prompt = `# PROMPT OPERATIVO ASE 1.2 — ${project.name}

Actúa como un equipo senior de ingeniería de software aplicando el estándar **ASE 1.2**.

## Contexto del proyecto
- **Proyecto:** ${project.name} (${project.appType})
- **Riesgo:** ${profile.label} — ${project.riskJustification}
- **Stack:** ${project.stack}
- **Datos:** ${project.dataClassification}
- **Documentos obligatorios:** ${profile.requiredDocs.join(', ')}

## Reglas obligatorias
1. Revisa \`PROJECT_CONTEXT.md\`, \`REQUIREMENTS.md\` y \`ARCHITECTURE.md\` antes de modificar código.
2. Trabaja incrementalmente (flujo completo para cambios nuevos/medios; flujo abreviado para correcciones menores reversibles).
3. Verifica que toda dependencia exista realmente y mantén lockfiles.
4. Solicita aprobación para cambios de arquitectura, modelo de datos o reglas de negocio; y autorización expresa para producción, gastos o datos reales.
5. No declares nada terminado sin entregar evidencia verificable (salida real de pruebas, lint y verificación).
`;

  return {
    'PROJECT_CONTEXT.md': projectContext,
    'REQUIREMENTS.md': requirements,
    'ARCHITECTURE.md': architecture,
    'SECURITY.md': security,
    'TESTING.md': testing,
    'PROMPT_ASE_1.2.md': prompt,
  };
}

/**
 * Genera un informe de auditoría ASE 1.2 en formato Markdown.
 * @param {Record<string, any>} project
 * @param {Record<string, any>} audit
 */
export function generateAuditReportMarkdown(project, audit) {
  const criteriaById = new Map(AUDIT_CRITERIA.map((c) => [c.id, c]));
  const rows = audit.items
    .map((item) => {
      const meta = criteriaById.get(item.id);
      const label = meta ? `${meta.number}. ${meta.title} (${meta.pillar})` : item.id;
      return `| ${label} | ${item.status} | ${item.evidence || '—'} | ${item.notes || '—'} |`;
    })
    .join('\n');

  const reasons =
    audit.reasons && audit.reasons.length > 0
      ? audit.reasons.map((r) => `- ${r}`).join('\n')
      : '- Todos los criterios aplicables cumplen con evidencia verificable.';

  const exceptions =
    audit.exceptions && audit.exceptions.length > 0
      ? audit.exceptions
          .map(
            (ex) =>
              `- **${ex.requirement}** | Riesgo: ${ex.risk || 'N/D'} | Responsable: ${ex.owner || 'N/D'} | Vence: ${ex.expiresAt || 'N/D'}\n  - Justificación: ${ex.justification}\n  - Mitigación: ${ex.mitigation}`,
          )
          .join('\n')
      : '- Sin excepciones registradas.';

  return `# Informe de Auditoría ASE 1.2 — ${project.name}

- **Fecha:** ${audit.createdAt}
- **Auditor:** ${audit.auditor}
- **Alcance:** ${audit.scope}
- **Nivel de riesgo del proyecto:** ${project.riskLevel.toUpperCase()}
- **Veredicto:** **${audit.verdict}** (${audit.score}%)

## Evaluación por criterios (Sección 11)
| Criterio | Estado | Evidencia verificable | Notas |
| :--- | :--- | :--- | :--- |
${rows}

## Hallazgos y observaciones del veredicto
${reasons}

## Registro de excepciones (Sección 12)
${exceptions}
`;
}

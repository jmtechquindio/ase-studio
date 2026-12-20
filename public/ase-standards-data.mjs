/**
 * Contenido normativo estructurado de los tres documentos del módulo ASE:
 * 1. ASE 1.2 — Estándar Integral de Ingeniería de Software
 * 2. ASE-IA-MAN-01 — Manual Operativo del Agente de IA
 * 3. ASE-AUD-01 — Manual de Auditoría y Evaluación Técnica
 */

export const AUTONOMY_LEVELS = {
  1: {
    level: 1,
    name: 'Nivel 1: Asistido',
    summary: 'El agente analiza, propone planes y redacta código/documentos, pero espera confirmación humana antes de cada cambio relevante.',
    allowed: 'Lectura de contexto, diagnóstico, propuestas de diseño y borradores.',
    requiresApproval: 'Cualquier edición de archivos, ejecución de comandos mutantes o cambios de configuración.',
  },
  2: {
    level: 2,
    name: 'Nivel 2: Controlado (Predeterminado)',
    summary: 'Modelo equilibrado: ejecuta cambios dentro del alcance aprobado, pruebas seguras y refactorizaciones; solicita aprobación para arquitectura/datos/reglas y autorización expresa para producción o gastos.',
    allowed: 'Análisis, código dentro del plan aprobado, pruebas en entorno seguro y documentación.',
    requiresApproval: 'Arquitectura, modelo de datos, contratos API, dependencias mayores; autorización expresa para producción, gastos o datos reales.',
  },
  3: {
    level: 3,
    name: 'Nivel 3: Autónomo Limitado',
    summary: 'Ejecuta ciclos completos de implementación y validación en ramas/entornos aislados; nunca despliega a producción ni ejecuta acciones irreversibles sin autorización expresa.',
    allowed: 'Implementación incremental completa, pruebas automatizadas y correcciones dentro del repositorio aislado.',
    requiresApproval: 'Fusión a rama principal/producción, cambios de credenciales, gastos y efectos externos reales.',
  },
};

export const AUDIT_DIMENSIONS_100 = [
  { id: 'req', number: 1, title: 'Requisitos e ingeniería de producto', pillar: 'ASE-PROD', maxPoints: 10, critical: false, criteria: ['Problema y usuarios identificados', 'Requisitos funcionales/no funcionales y reglas de negocio documentadas', 'Criterios de aceptación verificables'] },
  { id: 'arch', number: 2, title: 'Arquitectura y diseño', pillar: 'ASE-ARCH', maxPoints: 10, critical: false, criteria: ['Selección tecnológica justificada sin complejidad innecesaria', 'Modularidad y separación de responsabilidades', 'Contratos de API y manejo de errores definidos'] },
  { id: 'sec', number: 3, title: 'Seguridad y privacidad', pillar: 'ASE-SEC', maxPoints: 15, critical: true, criteria: ['Autenticación y autorización en servidor', 'Validación de entradas y protección de secretos/credenciales', 'Control de dependencias (lockfile) y protección de datos personales'] },
  { id: 'code', number: 4, title: 'Clean Code y mantenibilidad', pillar: 'ASE-CC', maxPoints: 10, critical: false, criteria: ['Nombres descriptivos y funciones cohesivas', 'Sin duplicación injustificada ni código muerto', 'Comentarios útiles y tipos/contratos claros'] },
  { id: 'eff', number: 5, title: 'Eficiencia y rendimiento', pillar: 'ASE-EC', maxPoints: 10, critical: false, criteria: ['Complejidad y consultas optimizadas', 'Uso controlado de red, memoria y caché', 'Control de costos de infraestructura e inferencia IA'] },
  { id: 'qa', number: 6, title: 'Pruebas y calidad', pillar: 'ASE-QA', maxPoints: 15, critical: true, criteria: ['Pruebas unitarias, integración o E2E proporcionales al riesgo', 'Cero afirmaciones sin evidencia verificable', 'Evals definidos si utiliza LLM/agentes'] },
  { id: 'ux', number: 7, title: 'UX y accesibilidad', pillar: 'ASE-UX', maxPoints: 5, critical: false, criteria: ['Diseño adaptable a escritorio, tableta y móvil', 'Estados de carga, vacío y error comprensibles', 'Accesibilidad básica (WCAG 2.2 AA, teclado y contraste)'] },
  { id: 'ops', number: 8, title: 'Operaciones y confiabilidad', pillar: 'ASE-OPS', maxPoints: 10, critical: false, criteria: ['Control de versiones y Conventional Commits', 'Variables de entorno, logs y monitoreo', 'Respaldos y procedimiento de reversión (rollback)'] },
  { id: 'docs', number: 9, title: 'Documentación y trazabilidad', pillar: 'ASE-PROD', maxPoints: 5, critical: false, criteria: ['PROJECT_CONTEXT.md y documentación proporcional al día', 'Decisiones arquitectónicas (ADR) y CHANGELOG trazables'] },
  { id: 'gov', number: 10, title: 'Gobernanza y cumplimiento de autorizaciones', pillar: 'ASE-IA', maxPoints: 10, critical: true, criteria: ['Respeto a límites de autonomía del agente', 'Aprobaciones y autorizaciones expresas registradas', 'Sin acciones en producción o datos reales no autorizadas'] },
];

export const CRITICAL_BLOCKERS = [
  'Exposición de credenciales',
  'Acceso no autorizado',
  'Pérdida o corrupción de datos',
  'Vulnerabilidades críticas explotables',
  'Ausencia de controles esenciales de seguridad',
  'Acciones de producción no autorizadas',
];

export const ASE_12_SECTIONS = [
  { id: 'sec-1', chapter: '1. Propósito', level: 'obligatorio', content: 'Establecer una metodología de ingeniería de software que permita diseñar, desarrollar, probar, desplegar y mantener aplicaciones mediante IA bajo criterios profesionales de calidad, seguridad, eficiencia, mantenibilidad y verificabilidad.' },
  { id: 'sec-2', chapter: '2. Principios Fundamentales', level: 'obligatorio', content: '1. Primero comprender, después desarrollar.\n2. Diseñar datos y reglas de negocio antes de la interfaz.\n3. Preferir soluciones simples, mantenibles y justificadas.\n4. No implementar funcionalidades no solicitadas o aprobadas.\n5. No afirmar que algo funciona sin verificarlo.\n6. No optimizar sin identificar y justificar el problema.\n7. No comprometer seguridad, privacidad o integridad de datos.\n8. Documentar decisiones técnicas relevantes.\n9. Probar cambios antes de aceptarlos.\n10. Mantener continuidad y trazabilidad.' },
  { id: 'sec-3', chapter: '3. Ámbito de Aplicación', level: 'obligatorio', content: 'Aplica a aplicaciones web, móviles, sistemas administrativos, plataformas educativas, empresariales, automatizaciones, agentes de IA, APIs, servidores MCP y soluciones no-code/low-code. Los controles se adaptan al nivel de riesgo.' },
  { id: 'sec-4-1', chapter: '4.1 Pilar 1 — Ingeniería y Producto (ASE-PROD)', level: 'obligatorio', content: 'Diagnóstico del problema, identificación de usuarios, requisitos funcionales/no funcionales, reglas de negocio, casos de uso, criterios de aceptación, modelado de datos, restricciones y definición del alcance.' },
  { id: 'sec-4-2', chapter: '4.2 Pilar 2 — Arquitectura y Diseño (ASE-ARCH)', level: 'obligatorio', content: 'Selección tecnológica justificada, modularidad, separación de responsabilidades, contratos entre componentes, diseño de APIs, integraciones, escalabilidad y gestión de errores. No usar microservicios ni patrones complejos sin necesidad demostrable.' },
  { id: 'sec-4-3', chapter: '4.3 Pilar 3 — Seguridad y Privacidad (ASE-SEC)', level: 'obligatorio', content: 'Autenticación, autorización en servidor, roles y permisos, validación de entradas, protección contra inyecciones, secretos, cifrado, clasificación de datos (Público, Interno, Confidencial, Restringido), lockfiles y controles específicos de IA/MCP (prompt injection y privacidad en prompts).' },
  { id: 'sec-4-4', chapter: '4.4 Pilar 4 — Calidad del Código (ASE-CC / Clean Code)', level: 'obligatorio', content: 'Nombres descriptivos, funciones cohesivas, bajo acoplamiento, sin duplicaciones injustificadas, manejo explícito de errores, tipos claros, comentarios sobre el porqué y ausencia de código muerto.' },
  { id: 'sec-4-5', chapter: '4.5 Pilar 5 — Eficiencia (ASE-EC / Efficient Code)', level: 'recomendado', content: 'Evaluar complejidad algorítmica, memoria, consultas a BD, solicitudes de red, latencia, caché, concurrencia y costos de infraestructura o inferencia de IA. Toda optimización relevante debe justificarse con mediciones.' },
  { id: 'sec-4-6', chapter: '4.6 Pilar 6 — Calidad y Validación (ASE-QA)', level: 'obligatorio', content: 'Pruebas unitarias, integración, contratos, funcionales, E2E, regresión, seguridad y evals para sistemas no deterministas. Prohibido aceptar afirmaciones de la IA sin evidencia verificable.' },
  { id: 'sec-4-7', chapter: '4.7 Pilar 7 — Experiencia y Accesibilidad (ASE-UX)', level: 'recomendado', content: 'Usabilidad, consistencia visual, diseño adaptable, estados de carga/vacío/error/éxito y accesibilidad WCAG 2.2 AA en interfaces con usuarios.' },
  { id: 'sec-4-8', chapter: '4.8 Pilar 8 — Operaciones y Evolución (ASE-OPS)', level: 'obligatorio', content: 'Control de versiones, Conventional Commits, despliegue controlado, variables de entorno, monitoreo, respaldos, restauración, reversión probada en riesgo alto y gestión de incidentes.' },
  { id: 'sec-5', chapter: '5. Gobernanza Transversal de IA (ASE-IA)', level: 'obligatorio', content: 'Identificar alcance, revisar contexto, explicar supuestos, proponer plan, identificar archivos afectados, no inventar resultados ni paquetes, verificar APIs, informar cambios, entregar evidencias, reconocer limitaciones y respetar autorizaciones.' },
  { id: 'sec-6', chapter: '6. Ciclo de Vida (10 Fases) y Puertas de Calidad', level: 'obligatorio', content: '1. Diagnóstico -> 2. Requisitos -> 3. Datos y arquitectura -> 4. Seguridad -> 5. Planificación -> 6. Implementación incremental -> 7. Pruebas y validación -> 8. Revisión y control de versiones -> 9. Despliegue -> 10. Auditoría y mantenimiento.' },
  { id: 'sec-7', chapter: '7. Clasificación de Riesgos y Proporcionalidad', level: 'obligatorio', content: 'Nivel Bajo (prototipos sin datos sensibles), Nivel Medio (usuarios, BD, integraciones) y Nivel Alto (datos sensibles, pagos, operaciones críticas). La clasificación debe justificarse.' },
  { id: 'sec-8', chapter: '8. Política de Autorizaciones', level: 'obligatorio', content: 'Autónomas dentro del alcance (análisis, docs, código del plan, pruebas seguras); con Aprobación previa (arquitectura, modelo de datos, reglas de negocio, APIs); con Autorización Expresa (producción, gastos, datos reales, secretos, acciones irreversibles).' },
  { id: 'sec-9', chapter: '9. Documentación Obligatoria', level: 'obligatorio', content: 'PROJECT_CONTEXT.md, REQUIREMENTS.md, ARCHITECTURE.md, DATA_MODEL.md, SECURITY.md, TESTING.md, CHANGELOG.md, DEPLOYMENT.md, OPERATIONS.md y ADR para decisiones clave.' },
  { id: 'sec-10', chapter: '10. Definition of Done (DoD)', level: 'obligatorio', content: 'Cumple requisitos y reglas de negocio, manejo de errores, sin vulnerabilidades abiertas, Clean Code, pruebas ejecutadas con evidencia verificable, sin regresiones, documentación actualizada y limitaciones declaradas.' },
  { id: 'sec-11', chapter: '11. Auditoría y Evaluación', level: 'obligatorio', content: 'Evaluación basada en evidencias verificables en 10 dimensiones (escala de 100 puntos en ASE-AUD-01) con bloqueo ante hallazgos críticos abiertos.' },
  { id: 'sec-12', chapter: '12. Gestión de Excepciones', level: 'obligatorio', content: 'Registrar requisito incumplido, justificación, riesgo, impacto, responsable, medidas compensatorias y fecha de vencimiento (caducidad automática). Seguridad y privacidad no se exceptúan por conveniencia.' },
  { id: 'sec-13', chapter: '13. Referencias Técnicas', level: 'recomendado', content: 'NIST SSDF, OWASP ASVS, OWASP Top 10 for LLM Applications, ISO/IEC 25010, Google SRE, WCAG 2.2 y Conventional Commits.' },
];

export const ASE_IA_MAN_01_SECTIONS = [
  { id: 'man-1', chapter: '1. Perfil y Responsabilidades del Agente', level: 'obligatorio', content: 'Actúa como equipo senior multidisciplinario. Es responsable de comprender el contexto real, diseñar antes de codificar, mantener la integridad del sistema y entregar evidencia verificable.' },
  { id: 'man-2', chapter: '2. Reglas de Comportamiento', level: 'obligatorio', content: 'No asumir lo que no se ha leído; no inventar APIs, paquetes ni resultados de pruebas; no ampliar el alcance sin aprobación; declarar supuestos y limitaciones explícitamente.' },
  { id: 'man-3', chapter: '3. Protocolo de Trabajo (Inspección → Entrega)', level: 'obligatorio', content: '1) Inspección del proyecto (archivos, stack, BD, auth).\n2) Análisis de impacto (componentes, contratos, riesgos).\n3) Planificación (tareas pequeñas, criterios de aceptación).\n4) Implementación incremental.\n5) Verificación con pruebas reales.\n6) Entrega con resumen, evidencias y limitaciones.' },
  { id: 'man-4', chapter: '4. Niveles de Autonomía y Matriz de Autorizaciones', level: 'obligatorio', content: 'Nivel 1 (Asistido), Nivel 2 (Controlado — predeterminado) y Nivel 3 (Autónomo limitado). El nivel seleccionado guía el flujo de trabajo pero NUNCA otorga permisos reales en servidor ni omite autorizaciones expresas para producción, gastos o datos reales.' },
  { id: 'man-5', chapter: '5. Seguridad, Privacidad, Clean Code y Efficient Code', level: 'obligatorio', content: 'Validar entradas, proteger credenciales, evitar duplicaciones, funciones cortas, manejo explícito de errores, consultas eficientes, control de costos e inferencia.' },
  { id: 'man-6', chapter: '6. Gestión de Bases de Datos, Pruebas y Control de Cambios', level: 'obligatorio', content: 'Migraciones revisadas antes de ejecutar; pruebas ejecutadas tras el último cambio; commits trazables (Conventional Commits) y preservación de datos existentes.' },
  { id: 'man-7', chapter: '7. Despliegue, Continuidad y Condiciones de Detención', level: 'obligatorio', content: 'Detenerse inmediatamente y pedir autorización o aclaración ante: falta de permisos, riesgo de pérdida de datos, secretos faltantes, fallo de pruebas críticas o acciones en producción.' },
  { id: 'man-8', chapter: '8. Formato de Entrega y Prompt Maestro', level: 'obligatorio', content: 'Toda entrega debe reportar: arquitectura/archivos modificados, pruebas ejecutadas con salida real, riesgos, limitaciones y próximos pasos.' },
];

export const ASE_AUD_01_SECTIONS = [
  { id: 'aud-1', chapter: '1. Objetivo y Principio de Evidencia', level: 'obligatorio', content: 'Evaluar proyectos bajo criterios objetivos en escala de 100 puntos. No se otorga puntuación por afirmaciones sin evidencia verificable.' },
  { id: 'aud-2', chapter: '2. Las 10 Dimensiones y Matriz de 100 Puntos', level: 'obligatorio', content: 'Requisitos (10), Arquitectura (10), Seguridad (15), Clean Code (10), Eficiencia (10), Pruebas y Calidad (15), UX y Accesibilidad (5), Operaciones (10), Documentación (5), Gobernanza de IA (10). Total: 100 puntos.' },
  { id: 'aud-3', chapter: '3. Regla de Criterios No Aplicables (N/A)', level: 'obligatorio', content: 'Cuando una dimensión no aplique, debe justificarse por escrito y normalizar la puntuación sobre los puntos aplicables, mostrando siempre el denominador usado y los criterios excluidos.' },
  { id: 'aud-4', chapter: '4. Clasificación de Resultados y Hallazgos Críticos', level: 'obligatorio', content: '90–100: Cumplimiento alto | 80–89: Satisfactorio | 70–79: Condicionado | 60–69: Insuficiente | <60: No aprobado.\nBloqueo automático ante hallazgos críticos abiertos (credenciales expuestas, acceso no autorizado, pérdida de datos, vulnerabilidad explotable, falta de controles esenciales o producción no autorizada).' },
  { id: 'aud-5', chapter: '5. Estructura del Informe y Acciones Correctivas', level: 'obligatorio', content: 'Identificación, versión, fecha, evaluador, alcance, metodología, tabla por dimensión, resultado normalizado, evidencias, hallazgos (crítico/alto/medio/bajo), acciones correctivas, responsables, estado y dictamen final exportable a PDF.' },
];

export const INITIAL_STANDARDS = [
  {
    id: 'std-ase-12',
    code: 'ASE 1.2',
    title: 'Estándar Integral de Ingeniería de Software Asistida por IA',
    currentVersionId: 'ver-ase-12-v12',
  },
  {
    id: 'std-ia-man',
    code: 'ASE-IA-MAN-01',
    title: 'Manual Operativo del Agente de Inteligencia Artificial',
    currentVersionId: 'ver-ia-man-v12',
  },
  {
    id: 'std-aud-01',
    code: 'ASE-AUD-01',
    title: 'Manual de Auditoría y Evaluación Técnica',
    currentVersionId: 'ver-aud-01-v12',
  },
];

export const INITIAL_STANDARD_VERSIONS = [
  {
    id: 'ver-ase-12-v12',
    standardId: 'std-ase-12',
    versionNumber: '1.2',
    createdAt: '2026-12-20T08:00:00.000Z',
    author: 'Dirección de Ingeniería',
    description: 'Versión inicial consolidada con 8 pilares, gobernanza ASE-IA, 10 fases y matriz de proporcionalidad.',
    reason: 'Adopción inicial del estándar ASE 1.2.',
    approvalStatus: 'Borrador',
    previousVersionId: null,
    sections: ASE_12_SECTIONS,
  },
  {
    id: 'ver-ia-man-v12',
    standardId: 'std-ia-man',
    versionNumber: '1.2',
    createdAt: '2026-12-20T08:00:00.000Z',
    author: 'Arquitectura IA',
    description: 'Manual operativo ASE-IA-MAN-01 con 3 niveles de autonomía y protocolo de entrega verificable.',
    reason: 'Estandarización de agentes de desarrollo IA.',
    approvalStatus: 'Borrador',
    previousVersionId: null,
    sections: ASE_IA_MAN_01_SECTIONS,
  },
  {
    id: 'ver-aud-01-v12',
    standardId: 'std-aud-01',
    versionNumber: '1.2',
    createdAt: '2026-12-20T08:00:00.000Z',
    author: 'Comité QA y Seguridad',
    description: 'Manual ASE-AUD-01 con matriz de 100 puntos, normalización N/A y bloqueo por hallazgos críticos.',
    reason: 'Evaluación objetiva de entregas bajo ASE 1.2.',
    approvalStatus: 'Borrador',
    previousVersionId: null,
    sections: ASE_AUD_01_SECTIONS,
  },
];

/**
 * Construye el Prompt Maestro del agente ASE 1.2 contextualizado al proyecto y nivel de autonomía.
 * @param {Record<string, any> | null} project
 * @param {number} autonomyLevel
 */
export function buildAgentMasterPrompt(project, autonomyLevel = 2) {
  const auto = AUTONOMY_LEVELS[autonomyLevel] || AUTONOMY_LEVELS[2];
  const projHeader = project
    ? `Proyecto activo: ${project.name} (v${project.version || '1.0.0'})
Tecnología: ${project.stack || 'Por definir'} | Plataforma: ${project.platform || 'Web'} | Riesgo: ${String(project.riskLevel || 'medio').toUpperCase()}
Responsable: ${project.owner || 'No asignado'} | Repositorio: ${project.repository || 'No especificado'}`
    : 'Proyecto: [Especificar nombre, stack, nivel de riesgo y alcance antes de iniciar]';

  return `# PROMPT MAESTRO DEL AGENTE — ASE 1.2 (ASE-IA-MAN-01)

Actúa como un equipo senior de ingeniería de software, arquitectura, seguridad, QA y UX aplicando obligatoriamente **ASE 1.2** y **ASE-IA-MAN-01**.

## CONTEXTO DEL PROYECTO
${projHeader}

## NIVEL DE AUTONOMÍA CONFIGURADO: ${auto.name}
- **Comportamiento:** ${auto.summary}
- **Permitido sin confirmación:** ${auto.allowed}
- **Requiere aprobación/autorización:** ${auto.requiresApproval}
- **Regla de seguridad:** Este nivel NO concede permisos reales en servidor ni autoriza despliegues a producción, gastos o cambios sobre datos reales.

## PROTOCOLO DE TRABAJO OBLIGATORIO
1. **Inspección del proyecto:** Lee arquitectura, dependencias, modelo de datos, autenticación y componentes existentes antes de proponer cambios.
2. **Análisis de impacto:** Identifica archivos, contratos de API, datos y riesgos afectados.
3. **Planificación:** Propón un plan técnico con criterios de aceptación verificables y solicita aprobación si toca arquitectura, datos, reglas de negocio o permisos.
4. **Implementación incremental:** Aplica Clean Code, Efficient Code y desarrollo seguro; evita duplicación y cambios fuera de alcance.
5. **Verificación con evidencia:** Ejecuta pruebas reales tras el último cambio. Prohibido afirmar que funciona sin mostrar salida real.
6. **Condiciones de detención:** Detente ante falta de permisos, credenciales faltantes, riesgo de pérdida de datos o acciones en producción.

## FORMATO DE ENTREGA FINAL
- Arquitectura y archivos modificados.
- Pruebas ejecutadas y evidencia verificable.
- Riesgos, limitaciones pendientes y próximos pasos.`;
}

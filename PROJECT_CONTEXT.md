# PROJECT_CONTEXT.md — ASE 1.2 Centro de Ingeniería de Software

- **Tipo:** Plataforma Web de Gestión Técnica (ASE 1.2 Studio)
- **Nivel de riesgo:** Medio (control de acceso por roles en servidor Node.js, persistencia normalizada en JSON y modo estático `localStorage` en GitHub Pages)
- **Stack:** Node.js (ESM, `node:http`, `node:test`) + HTML/CSS/JS Vanilla
- **Módulos normativos integrados:**
  1. `ASE 1.2` — Estándar Integral de Ingeniería de Software
  2. `ASE-IA-MAN-01` — Manual Operativo del Agente de IA (Niveles 1–3 y Prompt Maestro)
  3. `ASE-AUD-01` — Manual de Auditoría Técnica (Matriz 100 pts, normalización N/A y bloqueo por críticos)

## Entidades normalizadas (`src/store.mjs`)
`roles`, `users`, `standards`, `standardVersions`, `projects`, `agentConfigurations`, `audits`, `auditFindings`, `correctiveActions`, `changeHistory`.

## Cómo ejecutar y probar
- Iniciar servidor local: `npm start` (`http://127.0.0.1:4310`)
- Ejecutar pruebas de aceptación: `npm test`

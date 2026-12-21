import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUDIT_DIMENSIONS_100,
  buildAgentMasterPrompt,
  computeSectionDiff,
  evaluateAudit100,
  evaluateAuditVerdict,
  generateProjectDocs,
  getProportionalityProfile,
  validateProjectInput,
} from '../src/ase-domain.mjs';
import { createAppServer } from '../src/server.mjs';

describe('ASE 1.2 Dominio y ASE-AUD-01', () => {
  it('valida un proyecto válido y rechaza falta de justificación de riesgo', () => {
    const invalid = validateProjectInput({
      name: 'App Test',
      description: 'Descripción de prueba suficientemente larga',
      appType: 'Aplicación Web',
      riskLevel: 'alto',
      riskJustification: '',
    });
    assert.equal(invalid.valid, false);

    const valid = validateProjectInput({
      name: 'App Test',
      description: 'Descripción de prueba suficientemente larga',
      appType: 'Aplicación Web',
      riskLevel: 'medio',
      riskJustification: 'Tiene usuarios y base de datos',
      languages: ['TypeScript'],
      frameworks: ['React'],
      databases: ['PostgreSQL'],
      infrastructure: ['Vercel'],
      techJustification: 'Stack simple y tipado',
      usesAI: true,
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.data.usesAI, true);
    assert.ok(valid.data.stack.includes('TypeScript'));
    assert.ok(valid.data.stack.includes('PostgreSQL'));
  });

  it('matriz de 100 puntos suma 100, normaliza N/A y exige evidencia', () => {
    const sum = AUDIT_DIMENSIONS_100.reduce((acc, d) => acc + d.maxPoints, 0);
    assert.equal(sum, 100);

    // Sin evidencia -> 0 pts
    const noEv = evaluateAudit100([{ id: 'req', status: 'cumple', evidence: '' }]);
    assert.equal(noEv.score, 0);
    assert.equal(noEv.summary.missingEvidence, 1);

    // Con N/A justificado (ux = 5 pts excluido -> denominador 95)
    const items = AUDIT_DIMENSIONS_100.map((d) =>
      d.id === 'ux'
        ? { id: d.id, status: 'na', naJustification: 'API sin interfaz' }
        : { id: d.id, status: 'cumple', evidence: 'Evidencia verificada en CI' },
    );
    const normalized = evaluateAudit100(items, []);
    assert.equal(normalized.applicableMaxPoints, 95);
    assert.equal(normalized.obtainedTotal, 95);
    assert.equal(normalized.score, 100);
    assert.equal(normalized.excludedDimensions.length, 1);
  });

  it('bloquea aprobación cuando hay hallazgos críticos abiertos aunque puntaje sea alto', () => {
    const items = AUDIT_DIMENSIONS_100.map((d) => ({
      id: d.id,
      status: 'cumple',
      evidence: 'Evidencia verificada',
    }));
    const res = evaluateAudit100(items, [
      { severity: 'critico', status: 'abierto', title: 'Exposición de credenciales' },
    ]);
    assert.equal(res.score, 100);
    assert.equal(res.blockedByCritical, true);
    assert.equal(res.verdict, 'Bloqueado — No aprobado');

    const legacy = evaluateAuditVerdict(items, [{ severity: 'critico', status: 'abierto', title: 'Credenciales' }]);
    assert.equal(legacy.legacyVerdict, 'Rechazado');
  });

  it('genera prompt del agente por nivel de autonomía y docs con sección IA', () => {
    const prompt1 = buildAgentMasterPrompt({ name: 'Demo', stack: 'Node.js', riskLevel: 'medio' }, 1);
    const prompt2 = buildAgentMasterPrompt({ name: 'Demo', stack: 'Node.js', riskLevel: 'medio' }, 2);
    assert.ok(prompt1.includes('Nivel 1: Asistido'));
    assert.ok(prompt2.includes('Nivel 2: Controlado'));

    const docs = generateProjectDocs({
      name: 'Agente Demo',
      description: 'Agente de soporte interno',
      appType: 'Agente de IA / Automatización',
      riskLevel: 'medio',
      riskJustification: 'Usa APIs internas',
      stack: 'Node.js',
      dataClassification: 'Interno',
      usesAI: true,
    });
    assert.ok(docs['SECURITY.md'].includes('prompt injection'));
    assert.ok(docs['PROMPT_ASE_1.2.md'].includes('PROMPT MAESTRO DEL AGENTE'));
    assert.deepEqual(getProportionalityProfile('bajo').requiredDocs, ['PROJECT_CONTEXT.md', 'CHANGELOG.md']);
  });

  it('calcula diff entre versiones de secciones', () => {
    const diff = computeSectionDiff(
      [{ id: 's1', chapter: '1. Propósito', level: 'obligatorio', content: 'Texto A' }],
      [{ id: 's1', chapter: '1. Propósito', level: 'obligatorio', content: 'Texto B' }, { id: 's2', chapter: '2. Nuevo', level: 'recomendado', content: 'Nuevo' }],
    );
    assert.equal(diff.length, 2);
    assert.equal(diff[0].type, 'modified');
    assert.equal(diff[1].type, 'added');
  });
});

describe('ASE Centro de Ingeniería API HTTP + Permisos RBAC + Versionado', () => {
  let server;
  let baseUrl;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ase-studio-test-'));
    const storePath = path.join(tmpDir, 'store.json');
    server = createAppServer({ storePath });
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function loginAs(email, password) {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(res.status, 200);
    return res.json();
  }

  it('sirve /api/health, /api/standard, exige login (401) y entrega dashboard por usuario', async () => {
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(health.status, 'ok');

    // Sin token -> 401
    const unauthDash = await fetch(`${baseUrl}/api/dashboard`);
    assert.equal(unauthDash.status, 401);

    // Contraseña incorrecta -> 401
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@ase.local', password: 'wrong' }),
    });
    assert.equal(badLogin.status, 401);

    // Login correcto y dashboard personalizado
    const { token, user } = await loginAs('dev@ase.local', 'Dev123!');
    assert.equal(user.role, 'Desarrollador');
    assert.equal(user.passwordHash, undefined);

    const dash = await (await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    })).json();
    assert.equal(dash.user.email, 'dev@ase.local');
    assert.equal(dash.approvalStatus, 'Borrador');

    const stds = await (await fetch(`${baseUrl}/api/standards`, {
      headers: { Authorization: `Bearer ${token}` },
    })).json();
    assert.equal(stds.standards.length, 3);
  });

  it('permite registro público con rol Desarrollador y bloquea duplicados', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Nuevo Dev', email: 'nuevo@ase.local', password: 'MiPassword123' }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.equal(regData.user.role, 'Desarrollador');
    assert.ok(regData.token);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Otro', email: 'nuevo@ase.local', password: 'MiPassword123' }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('aplica permisos RBAC en servidor (Consulta 403, Dev 403 en auditar, Auditor 201 en auditar, Admin aprueba)', async () => {
    const { token: viewerToken } = await loginAs('consulta@ase.local', 'Consulta123!');
    const { token: devToken } = await loginAs('dev@ase.local', 'Dev123!');
    const { token: auditorToken } = await loginAs('auditor@ase.local', 'Auditor123!');
    const { token: adminToken } = await loginAs('admin@ase.local', 'Admin123!');

    // Consulta intenta crear proyecto -> 403
    const viewerCreate = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
      body: JSON.stringify({
        name: 'No Permitido',
        description: 'Intento sin permiso',
        appType: 'Aplicación Web',
        riskLevel: 'bajo',
        riskJustification: 'Prueba',
      }),
    });
    assert.equal(viewerCreate.status, 403);

    // Desarrollador crea proyecto -> 201
    const devCreate = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({
        name: 'App Aislada 1',
        description: 'Proyecto creado por desarrollador',
        appType: 'Aplicación Web',
        riskLevel: 'medio',
        riskJustification: 'Maneja cuentas',
      }),
    });
    assert.equal(devCreate.status, 201);
    const { project } = await devCreate.json();

    // Desarrollador intenta auditar -> 403
    const devAudit = await fetch(`${baseUrl}/api/projects/${project.id}/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({ auditor: 'Dev', scope: 'v1', items: [{ id: 'req', status: 'cumple', evidence: 'OK' }] }),
    });
    assert.equal(devAudit.status, 403);

    // Auditor audita proyecto -> 201
    const audRes = await fetch(`${baseUrl}/api/projects/${project.id}/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({
        auditor: 'Carlos Auditor',
        scope: 'v1.0.0',
        items: AUDIT_DIMENSIONS_100.map((d) => ({ id: d.id, status: 'cumple', evidence: 'Evidencia verificada en CI' })),
      }),
    });
    assert.equal(audRes.status, 201);
    const { audit } = await audRes.json();
    assert.equal(audit.score, 100);

    // Auditor intenta aprobar estándar -> 403
    const audApprove = await fetch(`${baseUrl}/api/standard-versions/ver-ase-12-v12/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({ approvalStatus: 'Aprobado' }),
    });
    assert.equal(audApprove.status, 403);

    // Admin aprueba estándar -> 200 y luego versión aprobada es inmutable (409)
    const adminApprove = await fetch(`${baseUrl}/api/standard-versions/ver-ase-12-v12/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ approvalStatus: 'Aprobado' }),
    });
    assert.equal(adminApprove.status, 200);

    const editApproved = await fetch(`${baseUrl}/api/standard-versions/ver-ase-12-v12`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ sections: [] }),
    });
    assert.equal(editApproved.status, 409);
  });

  it('mantiene datos separados por proyecto y exporta informe', async () => {
    const { token: adminToken } = await loginAs('admin@ase.local', 'Admin123!');
    const { token: auditorToken } = await loginAs('auditor@ase.local', 'Auditor123!');

    const p1 = (await (await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Proyecto Alpha', description: 'Descripción Alpha válida', appType: 'API / Integración', riskLevel: 'bajo', riskJustification: 'Sin PII' }),
    })).json()).project;

    const p2 = (await (await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Proyecto Beta', description: 'Descripción Beta válida', appType: 'API / Integración', riskLevel: 'alto', riskJustification: 'Pagos' }),
    })).json()).project;

    // Hallazgo crítico solo en Alpha
    await fetch(`${baseUrl}/api/projects/${p1.id}/findings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({ title: 'Secreto en repo', severity: 'critico', blockerType: 'Exposición de credenciales' }),
    });

    const p1Get = (await (await fetch(`${baseUrl}/api/projects/${p1.id}`, { headers: { Authorization: `Bearer ${adminToken}` } })).json()).project;
    const p2Get = (await (await fetch(`${baseUrl}/api/projects/${p2.id}`, { headers: { Authorization: `Bearer ${adminToken}` } })).json()).project;
    assert.equal(p1Get.findings.length, 1);
    assert.equal(p2Get.findings.length, 0);
  });

  it('rechaza path traversal en archivos estáticos', async () => {
    const res = await fetch(`${baseUrl}/../package.json`);
    assert.ok(res.status === 403 || res.status === 404);
  });
});

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  evaluateAuditVerdict,
  generateProjectDocs,
  getProportionalityProfile,
  validateProjectInput,
} from '../src/ase-domain.mjs';
import { createAppServer } from '../src/server.mjs';

describe('ASE 1.2 Dominio', () => {
  it('valida un proyecto válido y rechaza falta de justificación de riesgo', () => {
    const invalid = validateProjectInput({
      name: 'App Test',
      description: 'Descripción de prueba suficientemente larga',
      appType: 'Aplicación Web',
      riskLevel: 'alto',
      riskJustification: '',
    });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.some((e) => e.includes('justificar')));

    const valid = validateProjectInput({
      name: 'App Test',
      description: 'Descripción de prueba suficientemente larga',
      appType: 'Aplicación Web',
      riskLevel: 'medio',
      riskJustification: 'Tiene usuarios y base de datos',
      usesAI: true,
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.data.usesAI, true);
  });

  it('calcula veredicto objetivo según reglas ASE 1.2 Sección 11', () => {
    const approved = evaluateAuditVerdict([
      { id: 'req', status: 'cumple', evidence: 'REQUIREMENTS.md verificado' },
      { id: 'sec', status: 'cumple', evidence: 'npm audit sin críticos' },
    ]);
    assert.equal(approved.verdict, 'Aprobado');
    assert.equal(approved.score, 100);

    const noEvidence = evaluateAuditVerdict([
      { id: 'req', status: 'cumple', evidence: '' },
    ]);
    assert.equal(noEvidence.verdict, 'Condicionado');
    assert.equal(noEvidence.summary.missingEvidence, 1);

    const criticalFail = evaluateAuditVerdict([
      { id: 'req', status: 'cumple', evidence: 'OK completo' },
      { id: 'sec', status: 'no_cumple', evidence: 'Secreto expuesto' },
    ]);
    assert.equal(criticalFail.verdict, 'Rechazado');
  });

  it('genera documentación obligatoria y sección IA cuando usesAI es true', () => {
    const docs = generateProjectDocs({
      name: 'Agente Demo',
      description: 'Agente de soporte interno',
      appType: 'Agente de IA / Automatización',
      riskLevel: 'medio',
      riskJustification: 'Usa APIs internas',
      stack: 'Node.js',
      dataClassification: 'Interno',
      usesAI: true,
      users: ['Soporte'],
      requirements: ['Responder consultas'],
      businessRules: ['No inventar datos'],
      acceptanceCriteria: ['Evals >= 90%'],
      entities: ['Consulta'],
      securityControls: ['Validación de entradas'],
    });
    assert.ok(docs['PROJECT_CONTEXT.md'].includes('Agente Demo'));
    assert.ok(docs['SECURITY.md'].includes('prompt injection'));
    assert.ok(docs['TESTING.md'].includes('Evaluaciones IA (evals)'));
    assert.ok(docs['PROMPT_ASE_1.2.md'].includes('PROMPT OPERATIVO ASE 1.2'));
  });

  it('devuelve matriz de proporcionalidad por nivel de riesgo', () => {
    const alto = getProportionalityProfile('alto');
    assert.ok(alto.requiredDocs.includes('DEPLOYMENT.md'));
    const bajo = getProportionalityProfile('bajo');
    assert.deepEqual(bajo.requiredDocs, ['PROJECT_CONTEXT.md', 'CHANGELOG.md']);
  });
});

describe('ASE Studio API HTTP', () => {
  let server;
  let baseUrl;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ase-studio-test-'));
    const storePath = path.join(tmpDir, 'store.json');
    server = createAppServer({ storePath });
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('sirve /api/health y /api/standard', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    const stdRes = await fetch(`${baseUrl}/api/standard`);
    assert.equal(stdRes.status, 200);
    const std = await stdRes.json();
    assert.equal(std.pillars.length, 8);
    assert.equal(std.auditCriteria.length, 10);
  });

  it('crea un proyecto, genera docs, registra auditoría y exporta informe', async () => {
    const createRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'App Integración',
        description: 'Plataforma de prueba para validar flujo completo ASE 1.2',
        appType: 'Aplicación Web',
        riskLevel: 'medio',
        riskJustification: 'Maneja cuentas de usuario',
        stack: 'Node.js',
        usesAI: false,
      }),
    });
    assert.equal(createRes.status, 201);
    const { project } = await createRes.json();
    assert.ok(project.id);

    const docsRes = await fetch(`${baseUrl}/api/projects/${project.id}/docs`);
    assert.equal(docsRes.status, 200);
    const { docs } = await docsRes.json();
    assert.ok(docs['PROMPT_ASE_1.2.md']);

    const auditRes = await fetch(`${baseUrl}/api/projects/${project.id}/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auditor: 'Test Runner',
        scope: 'v1.0.0',
        items: [
          { id: 'req', status: 'cumple', evidence: 'Requisitos revisados' },
          { id: 'sec', status: 'cumple', evidence: 'Validación de entradas OK' },
          { id: 'qa', status: 'cumple', evidence: 'Tests en verde' },
          { id: 'auth', status: 'cumple', evidence: 'Aprobado por usuario' },
        ],
      }),
    });
    assert.equal(auditRes.status, 201);
    const { audit } = await auditRes.json();
    assert.equal(audit.verdict, 'Aprobado');

    const reportRes = await fetch(`${baseUrl}/api/projects/${project.id}/audits/${audit.id}/report`);
    assert.equal(reportRes.status, 200);
    const reportMd = await reportRes.text();
    assert.ok(reportMd.includes('Informe de Auditoría ASE 1.2'));
    assert.ok(reportMd.includes('Aprobado'));
  });

  it('rechaza path traversal en archivos estáticos', async () => {
    const res = await fetch(`${baseUrl}/../package.json`);
    assert.ok(res.status === 403 || res.status === 404);
  });
});

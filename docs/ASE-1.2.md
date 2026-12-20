# ASE 1.2 — AI Software Engineering
### Estándar integral de ingeniería de software asistida por inteligencia artificial

**Versión:** 1.2 (Final Validada)  
**Estado:** Aprobado para implementación  
**Aplicación:** Todos los proyectos de software desarrollados con asistencia de IA  
**Modelo de autorización:** Equilibrado  
**Enfoque:** Calidad, seguridad, eficiencia, mantenibilidad y verificabilidad.

---

## Mejoras de validación incorporadas en esta versión final
1. **Clasificación de datos y retención (Pilar 3 — `ASE-SEC`):** exige clasificar datos (Público, Interno, Confidencial, Restringido) y definir retención/borrado seguro.
2. **Criterios objetivos de veredicto en auditoría (Sección 11):** reglas deterministas para emitir *Aprobado*, *Aprobado con observaciones*, *Condicionado* o *Rechazado*.
3. **Control de cambios de alcance (Sección 8 y 9):** todo cambio de alcance aprobado debe quedar trazado en `REQUIREMENTS.md` y `CHANGELOG.md`.
4. **Accesibilidad verificable (Pilar 7 — `ASE-UX`):** contraste, navegación por teclado y semántica alineados con WCAG 2.2 AA en interfaces de usuario.
5. **Reversión verificada en riesgo alto (Fase 9 — `ASE-OPS`):** el procedimiento de *rollback* debe probarse antes del despliegue en producción.

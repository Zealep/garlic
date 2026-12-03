# Outcomes del ERP

Cada entrega del `docs/erp/PLAN.md` tiene aquí un archivo (`E0.md`, `E1.md`, …) escrito **antes** del código.

## Formato

Cada outcome:

```
### O-E<n>.<m> Título corto
- **Dado** <estado de partida>
- **Cuando** <acción del usuario o del sistema>
- **Entonces** <resultado observable de negocio>
- **Verificación:** <test automático que lo prueba: clase IT, spec de Playwright o job de CI>
- **Estado:** pendiente | en curso | ✅ (fecha)
```

## Reglas

- Un outcome describe un resultado de negocio, no una tarea técnica.
- Cada outcome tiene al menos una verificación automática. Si no puede automatizarse (ej. despliegue), se describe
  la prueba manual exacta y quién la hace.
- Una entrega está **hecha** solo cuando todas sus verificaciones pasan en CI y se probó en el ambiente de pruebas.
- Los specs de Playwright se nombran por outcome: `erp-web/e2e/o-e0-1-login.spec.ts`.
- Los IT del backend mencionan el outcome en el `@DisplayName`.
- Si un outcome depende de una pregunta abierta del funcional (§10), se marca **[BLOQUEADO Pn]**.

# Contrato del evaluador CLC (solo lectura)

Fuentes: Pisos 1–4 de `docs/notebooklm/`, especialmente Piso 2 L12 (flujo estimado), L6 (reacción), L10 (cinco patrones) y Piso 4 L1–L8. Prevalece el contrato explícito del usuario del 19-dic: R:R neto mínimo 1.5. El ejemplo 2:1 de la lección no modifica ese mínimo autorizado.

`scripts/clc.mjs` es puro: requiere hora de evaluación y observaciones explícitas con disponibilidad. No inventa mapa, RVOL, gamma, absorciones ni un tipo de día definitivo. Un proveedor debe aportar contexto, mapa y evidencia fechada; recibir `/estado` únicamente no basta para declarar un setup. Las banderas manuales/sintéticas conservan procedencia de simulación.

Secuencia de evaluación: contexto → hora/participación → ubicación → flujo real y reacción → playbook → capa secundaria opcional. La lista profesional del curso continúa con gestión y revisión: las resuelve el motor de riesgo y el diario, no un oscilador. El tipo de día es hipótesis hasta el cierre; IB usa 09:30–10:30 NY. RVOL compara igual franja e igual duración de días anteriores, excluyendo futuro y el día presente.

Nueve playbooks con listas independientes: RECHAZO_BORDE, SUBASTA_FALLIDA, RUPTURA_Y_ACEPTACION, DEFENSA_LVN, TITANIC, BREAKING_ICE, DOUBLE_WHAMMY, DUMB_AND_DUMBER y STOP_HOLD. Cada uno exige todas sus precondiciones y una reacción posterior a la acción (reclaim, quiebre menor o retesteo débil), nunca la vela de ruptura. Los cinco últimos requieren fase 6 aprobada y flujo real; gamma requiere fases 3 y 7. La integración mantiene esas autorizaciones apagadas.

La cercanía a un borde se configura por contrato (`borde_max_ticks` y `naked_poc_max_pts`); la falta de configuración impide declarar ubicación válida. No se heredan distancias NQ a ES. POC/HVN y VWAP central son referencias/objetivos, no autorización para marcar un borde en mitad del valor. Las observaciones ausentes muestran `disponible:false`.

Los módulos secundarios `indicadores.mjs` y `confluencia.mjs` se conservan como comparativa experimental offline. No sustituyen el núcleo CLC y no pueden habilitar alertas por sí solos. La integración y la validación en la extensión real se registran por separado; las pruebas sintéticas no acreditan ventaja ni una sesión de mercado.

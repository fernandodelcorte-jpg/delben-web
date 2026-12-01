# Estado Actual del Proyecto

> El "reporte de avance de obra" y la **bitácora** del proyecto. `DISENO_SISTEMA.md`
> describe la visión completa; ESTE dice qué existe HOY, qué falta y qué se tocó
> cada día. Es lo primero que Claude Code debe leer al empezar una sesión.
>
> Estructura del documento:
> - **Foto del estado** — tabla de rebanadas + qué se construyó (por bloque).
> - **Deuda técnica y riesgos** — lo que falta o hay que vigilar.
> - **Bitácora cronológica** — registro inverso de cambios, fecha a fecha.
>   Agregar una entrada aquí al cerrar cada trabajo importante.

Última actualización: 2026-09-24 — dos trabajos: (1) **rebanada B cerrada** — el cálculo ya usa
el ajuste por par categoría × subcategoría en desarmado (Magenta 25% en baños y complementos);
(2) **P2b** — el panel "Agregar producto" muestra el precio en vivo, que era lo que los
comerciales veían como "no se actualiza el precio". El motor no se tocó. **Antes del deploy**:
cargar la matriz de Magenta (13 categorías) en `/admin/ajustes-par` — ver **Estado de
despliegue § (4)**.

---

## Estado de despliegue — 2026-06-05 ⚠️ LEER ANTES DE TOCAR

> **"Implementado" ≠ "desplegado".** El deploy a producción es aparte (reglas a mano en la
> consola; app por push a `main` → Netlify auto-construye). Actualizado tras el incidente del
> guardado del 2026-06-05 (ver bitácora).

### (1) Desplegado en producción
- **Reglas de Firestore (TODO `firestore.rules`)** — el dueño las publicó **manualmente** en
  Firebase Console el **2026-06-05**. Incluye: contador del consecutivo (`match /contadores/{anio}`),
  **corte de la fuga de precio de venta a `delben_facturacion`** (quitado `esFacturacionDelben()`
  del `collectionGroup` + gate del dashboard), field-lock de `sigla`, lectura de `distribuidores`
  por facturación. → La fuga a facturación queda cerrada en backend; el contador ya tiene permiso.
- **App (Netlify): consecutivo + motor IVA por sede + tanda de PDFs YA estaban en producción**
  (push previo a `main`). El incidente del guardado lo confirmó: el app nuevo escribía el contador
  pero las reglas aún no estaban → fallo. Ya resuelto al publicar las reglas.
- `[confirmar con el dueño]` que la gente **ya guarda sin error** tras publicar las reglas (esperado: sí).

### (2) Desplegado, pendiente de configuración operativa
- **`iva_pct` en sedes de exportación (Venezuela)**: el motor IVA por sede está en prod, pero el
  default de export siembra 0 → **sin configurar `iva_pct` no se cobra IVA al exterior**. Pendiente.
- **Siglas**: el único distribuidor activo (Del Corte Angarita) y sus 3 sedes (COL/VEN/CVEN) **ya
  tienen sigla** — no hay faltantes hoy. Configurar siglas al dar de alta nuevos distribuidores/sedes
  (sin sigla, el número queda **pendiente**, ya no bloquea el guardado — ver Opción B en bitácora).

### (3) Desplegado por push a `main` del 2026-06-05 (Netlify auto-build)
- **Opción B — desacople del número consecutivo del guardado** (commit `94f66a1`): guardar nunca lo
  bloquea numerar. Hace el sistema robusto ante futuros desfases reglas↔app.
- **Número de consecutivo en el PDF de la cotización** (`cotizacion-pdf.tsx`): "N.º
  SIGLA-SIGLA-AÑO-####" bajo el título. Por decisión del dueño NO va en la orden de compra a Delben.
- **Descargas de la valoración: PDF + Excel** (solo costo Delben). Nueva dependencia `exceljs` en
  `apps/portal`. Verificado por el dueño en local antes del push.

### (4) Pendiente
- **Reimport del catálogo: HECHO el 2026-09-23** (2.079 módulos, 16.791 precios, 123 desactivados).
  Deja tres tareas de configuración, todas en el admin:
  - **(a) Re-subir fotos** en `/admin/importar` → Imágenes: los ~92 módulos que cambiaron de id (los
    que antes se truncaban) y los curvos se quedaron sin `imagen_url`. Hoy **1.946 de 2.079** módulos
    tienen foto.
  - **(b) Configurar el descuento** de **PUERTAS DE PASO, DECORACIÓN, MULTI STORE y QUALITA** en
    `/admin/categorias`: siguen en 0%, así que en desarmado el costo Delben sale igual al precio de
    lista. El import ya no toca ese campo, así que basta con ponerlo una vez.
  - **(c) Asignar las categorías de lista a sus macros** en `/admin/categorias`.
- **Matriz de Magenta en `/admin/ajustes-par` (rebanada B, 2026-09-24)** — el cálculo ya consume los
  pares en desarmado, así que **antes de desplegar** hay que completar la matriz. Se edita entera
  desde esa pantalla, **sin tocar código**.
  - Faltan **5 categorías sin par**, que hoy caen al **12% plano**: **MUEBLES CURVOS, PUERTAS DE
    PASO, DECORACIÓN, MULTI STORE y QUALITA**.
  - Para que Magenta **NO descuente** en una categoría (las curvas van armadas, por ejemplo),
    Fernando carga el par con **descuento 0%** — no basta con dejarlo vacío: sin par manda el 12%
    plano de la subcategoría.
  - El resto de la matriz: 12% en cocinas, closets, zonas de ropas y entretenimiento; **25% en
    baños y complementos**. En tradicional no cambia nada (siempre 12%).
- **Configuración operativa**: `iva_pct` en sedes de exportación (ver (2)); siglas al alta de nuevos
  distribuidores/sedes.
- **Resto de la sesión 2026-06-04** (rendimiento del carrito, catálogo `modulos_busqueda`
  —requiere reimport—, campo "N.º de OP" en valoraciones): estado de deploy a confirmar con el dueño.
- **Opción C (deuda §1/§10)**: la venta sigue llegando a facturación dentro de `resultado`; el fix de
  fondo es servir cálculos por endpoint que filtre por rol.

---

## Resumen rápido

| Rebanada | Estado |
|---|---|
| 0 — Cimiento | ✅ Cerrada — motor validado en 5 caminos, 6/6 tests verde |
| 1 — Camino mínimo | ✅ Cerrada — cotizador completo punta a punta |
| 2 — Ancho de catálogo | ✅ Cerrada — catálogo real en Firestore, imágenes en Storage |
| 3 — Multi-tenant + cotizador real | ✅ Cerrada — panel distribuidores, usuarios, cotizador conectado |
| 4 — Persistencia + documentos + roles | ✅ Cerrada — ver detalle abajo |
| 5 — Config avanzada + campañas | ✅ Cerrada — ver detalle abajo |
| 6 — Seguridad + configuración global | ✅ Cerrada — ver detalle abajo |
| Mejoras transversales | ✅ Entregadas — categoría en cotización, costos fijos, desglose Delben |
| Vista Delben cotizaciones | ✅ Entregada — lista global + detalle con desglose Delben |
| Mejoras PDF | ✅ Entregadas — logos, sin precio u., dirección cliente, categoría |
| 7 — Proyectos (R8) | ✅ Cerrada — ver detalle abajo |
| Design polish | ✅ Entregado — sistema de diseño, animaciones, skeletons, logos, home |
| Resumen de proyecto PDF | ✅ Entregado — PDF consolidado con versiones seleccionadas desde ProyectoCard |
| Muebles especiales + totales canónicos | ✅ Entregado — total único, especiales por el motor (2026-06-01) |
| Sedes por distribuidor | ✅ Entregada — config de cálculo por sede, aislamiento por sede (2026-06-02) |
| Catálogo de consulta de precios | ✅ Entregado — `/catalogo` con costo filtrado server-side (2026-06-02) |
| Rebanada B — ajuste por par categoría × subcategoría | ✅ Cerrada — el cálculo ya consume `/ajustes_par` en desarmado (2026-09-24) |

## Rebanada 0 — qué se construyó (verificado en navegador)

Estructura real creada:

```
delben-web/
├── package.json + turbo.json       npm workspaces + Turborepo
├── netlify.toml                    @netlify/plugin-nextjs
├── .env.example / .env.local       Firebase conectado
├── packages/
│   ├── core/      motor-calculo.ts + 8 tests Vitest (8/8 verde)
│   ├── firebase/  tipos Rol, ETIQUETA_ROL, 6 roles definidos
│   ├── ui/        stub vacío (para Rebanada 1+)
│   └── config/    tsconfig base + nextjs
└── apps/portal/
    ├── /login     split asimétrico, Geist, acento caoba OKLCH
    └── /          dashboard protegido, NavBar con email + badge rol
```

## Decisiones técnicas tomadas durante la construcción

Estas NO estaban en el diseño original (que las dejaba abiertas); se
resolvieron así durante la Rebanada 0. Son razonables y quedan registradas:

- **Auth**: Firebase JS SDK client-side + `AuthProvider` context. El
  middleware es un STUB. La verificación real server-side con Admin SDK
  llega en Rebanada 4 (cuando entra el multi-tenant real). Coherente con
  el plan: la seguridad estricta por rol es de esa rebanada.
- **Motor**: copiado exacto desde `docs/_referencia_codigo/`, sin tocar la
  lógica. Tests en archivo separado. (Cumple la regla de oro del CLAUDE.md.)
- **Diseño visual**: Geist Sans, paleta stone + caoba OKLCH, layout
  asimétrico. Decisión deliberada de NO usar Inter ni púrpura "IA".
- **Packages**: `@delben/firebase` por ahora solo exporta tipos de roles.
  El Firebase SDK vive en `apps/portal`, no en el package. Se reevaluará
  si otra app necesita Firebase.

Ninguna de estas decisiones contradice el diseño; son detalles de
implementación que el diseño dejaba abiertos.

## Afinamientos del diseño hechos después de Rebanada 0

Estos se descubrieron afinando el diseño con el usuario; ya están
reflejados en `DISENO_SISTEMA.md`. Relevantes al construir la ficha del
módulo (Rebanada 1):

- **Acabado de estructura es CONDICIONAL al tipo de estructura**: si el
  tipo es "Blanca" → estructura blanca fija, sin selector. Si es
  "Premium" → el comercial escoge color de la lista de colores Melamina.
  Mismo patrón condicional que vidrio/metal. Ver §4 de DISENO_SISTEMA.
- **El sobreprecio Premium ya está en el precio base del Excel** (no es
  un ajuste del motor). Verificado con datos reales. El motor NO se toca.
  Ver nota en §2 de DISENO_SISTEMA.
- Colores de estructura premium = misma lista de colores del tipo de
  fachada Melamina (base de trabajo).

## ✅ Validación del motor — 5 CAMINOS VERIFICADOS

El motor (motor_calculo.ts compilado, el real) fue ejecutado y verificado
contra cálculo a mano en sus 5 caminos principales. TODOS coinciden:

| Caso | Camino | Precio final |
|---|---|---|
| 1 | desarmado / cocina / Colombia | 1.562.495 ✓ |
| 2 | tradicional / mueble 35% / Colombia | 1.450.889 ✓ |
| 3 | exportación / Venezuela / IVA sede 16% / USD (tasa 4000) | 380,78 USD ✓ (sin IVA: 328,26) |
| 4 | magenta +12% recargo / desarmado / Colombia | 1.749.995 ✓ |
| 5 | campaña global −10% / desarmado / Colombia | 1.406.246 ✓ |

Esto confirma que el motor NO tiene errores de cálculo (orden de pasos,
margin vs markup, IVA al final, conversión USD, recargo magenta, campaña).
La mecánica del motor está verificada.

**Matiz honesto (no bloquea):** la verificación confirma que el motor es
internamente correcto y consistente con las reglas del diseño. NO puede
confirmar que los números base de las reglas (ej. "cocina desarmado = 30%",
"gestión comercial = margin") sean los que Delben usa en la realidad —
eso solo lo confirma el usuario con Delben. Es una verificación de
MECÁNICA, no de si las reglas de negocio son las reales. Pendiente
menor: que el usuario confirme los números base con su papá cuando pueda.
Ya NO es bloqueante: la mecánica está sólida.

## Estos 5 casos = los tests del motor

Reemplazan los 8 tests de ejemplo en `packages/core`. Claude Code debe
volverlos tests de Vitest, SIN tocar la lógica del motor. Datos exactos
de cada caso en la conversación de diseño / se pueden regenerar.

## Verificación recomendada (independiente)

1. `npm test` en `packages/core`: 8/8 verde, caso 1.562.495 correcto.
2. Rebanada 3 (vistas por rol): `distribuidor_comercial` nunca recibe
   costo Delben.

## Rebanada 1 — qué se construyó

Cotizador mínimo punta a punta:

```
apps/portal/src/
├── app/(portal)/cotizaciones/
│   ├── nueva/page.tsx    form: cliente, proyecto, modalidad
│   └── page.tsx          carrito principal (módulos + totales + PDF)
├── components/cotizador/
│   ├── buscador-modulos.tsx   overlay: búsqueda de módulos (5 cocina demo)
│   ├── ficha-modulo.tsx       overlay: configuración completa (estructura,
│   │                          fachada, subcategoría, acabado, condicionales)
│   ├── cotizacion-pdf.tsx     documento PDF (react-pdf/renderer)
│   └── cotizacion-pdf-button.tsx  botón descarga (dynamic, ssr: false)
├── lib/datos-demo.ts          seed data: módulos, fachadas, categorías
└── store/carrito.ts           Zustand store (cotización, ítems, overlays)
```

Decisiones técnicas:
- **Datos**: hardcoded para R1 (5 módulos cocina, 3 fachadas, subcategorías).
  Se reemplaza con Firestore en Rebanada 2.
- **Estado**: Zustand en memoria (sin persistencia). Suficiente para feedback
  con un comercial real. Firestore en R3.
- **PDF**: @react-pdf/renderer v4. Importado dinámico con ssr:false para
  evitar conflictos ESM. transpilePackages en next.config.ts.
- **Precio en ficha**: NO se muestra en la ficha (solo en el carrito).
  Cumple el diseño de §4 DISENO_SISTEMA.
- **Campos condicionales**: acabado de estructura (solo si Premium);
  vidrio + metal (solo si Aluminio Vidrio). Idéntico al §4 del diseño.
- **filtrarPorRol**: aún no aplicado en R1 (un solo rol de demo). Se aplica
  con los roles reales en R4.

## Rebanada 2 — qué se construyó

Catálogo real en Firestore + panel de importación:

```
apps/portal/src/
├── app/(portal)/admin/
│   ├── layout.tsx              guarda: solo super_admin
│   └── importar/page.tsx       3 pestañas: Módulos / Herrajes / Imágenes
├── components/admin/
│   ├── importar-modulos.tsx    upload → parse → preview → confirm → Firestore
│   ├── importar-herrajes.tsx   ídem para herrajes
│   └── subir-imagenes.tsx      upload a Storage + actualiza imagen_url en Firestore
├── lib/importar/
│   ├── parser-modulos.ts       lee LISTA DE PRECIOS TOTALES.xlsx
│   ├── parser-herrajes.ts      lee Excel de herrajes (columnas con espacios)
│   ├── writer-firestore.ts     escribe en lotes de 400 (idempotente)
│   └── slugify.ts              IDs deterministas
├── lib/firestore/
│   ├── catalogo.ts             getTiposEstructura, getTiposFachada, getSubcategorias,
│   │                           getAcabados, getCategorias
│   └── modulos.ts              buscarModulos, getPreciosModulo
├── lib/firebase/tipos-firestore.ts  tipos canónicos de todos los documentos
└── components/providers/auth-provider.tsx  fallback de rol a Firestore
                                            (sin custom claims en bootstrap)
```

Colecciones Firestore creadas:
- `tipos_estructura` (5 docs)
- `tipos_fachada` (5 docs)
- `categorias` (12 docs)
- `subcategorias` (5 docs — una "Estándar" por fachada)
- `acabados` (colores por subcategoría)
- `modulos` (~2.076 docs) + subcolección `precios` por módulo
- `accesorios` (447 docs)
- `usuarios` (doc del super_admin con `rol: "super_admin"`)

Firebase Storage:
- `imagenes/modulos/` — imágenes de módulos
- `imagenes/herrajes/` — imágenes de herrajes
- `imagen_url` actualizado en Firestore vía matching por `imagen_nombre`

Decisiones técnicas:
- **Importación desde el browser** (no CLI): el super_admin reimporta
  directamente desde `/admin/importar` cuando cambian los precios.
  Idempotente — reimportar actualiza sin duplicar.
- **`imagen_nombre`** guardado en cada documento para hacer matching al
  subir imágenes. Se actualiza a `imagen_url` (URL de Storage) al subir.
- **Subcategorías auto-creadas**: una "Estándar" por tipo de fachada.
  Delben agrega Magenta +12% etc. en el panel admin (Rebanada 4).
- **Rol desde Firestore**: mientras no hay custom claims configurados,
  `auth-provider` lee el rol desde `usuarios/{uid}`. Cuando en R3/R4 se
  implemente gestión de usuarios con Admin SDK, el JWT claim toma precedencia.
- **`packageManager`** añadido al `package.json` raíz (requerido por Turbo 2.x).

## Rebanada 3 — qué se construyó

Multi-tenant completo + cotizador conectado a datos reales:

```
apps/portal/src/
├── app/(portal)/admin/
│   ├── layout.tsx                    nav con pestañas admin
│   ├── distribuidores/page.tsx       lista de distribuidores
│   ├── distribuidores/nuevo/page.tsx form crear distribuidor (Zod)
│   └── distribuidores/[id]/page.tsx  detalle: config + usuarios + crear usuario
├── lib/firestore/
│   ├── distribuidores.ts             CRUD distribuidores + usuarios
│   └── modulos.ts                    caché sesión, buscarModulos, buscarAccesorios,
│                                     getVariantesModulo, getPreciosModulo
├── components/cotizador/
│   ├── buscador-modulos.tsx          2 tabs: Módulos + Herrajes (busqueda real)
│   └── ficha-modulo.tsx              dimensiones por catálogo (mm), herrajes borrador
├── store/carrito.ts                  HerrajeAsociado, ItemHerrajeCarrito,
│                                     buildMotorParams(dist), datos reales del motor
└── app/(portal)/cotizaciones/
    └── page.tsx                      total con herrajesAsociados + herrajes sueltos
```

Decisiones técnicas:
- **Caché de módulos en sesión**: los 2.076 módulos y 447 herrajes se cargan
  una sola vez y quedan en memoria del módulo (no en React state). Búsquedas
  subsecuentes son instantáneas.
- **Deduplicación de módulos**: el buscador muestra un resultado por nombre único;
  las dimensiones se eligen en la ficha vía `getVariantesModulo`.
- **Dimensiones por catálogo**: la ficha muestra solo los combos altura × profundidad
  disponibles en Firestore (no input libre), en mm.
- **Herrajes en ficha**: el comercial agrega herrajes asociados al módulo desde dentro
  de la ficha. Al guardar en carrito, van embebidos como `herrajesAsociados[]`.
- **Motor conectado**: `buildMotorParams(dist)` construye los parámetros del motor
  desde el doc real del distribuidor en Firestore. Si no hay distribuidor, cae a DEMO.
- **Creación de usuarios**: app Firebase secundaria para `createUserWithEmailAndPassword`
  sin cerrar sesión del admin.
- **Sin `orderBy` en queries `where`**: Firestore no tiene los índices compuestos
  necesarios. Se ordena client-side en todos los casos.

Colecciones Firestore nuevas:
- `distribuidores/{id}` — config completa del distribuidor (descuentos, servicios,
  universo, flags acceso_tradicional/desarmado, ciudad, país)
- `usuarios/{uid}` — existente, ahora incluye `distribuidor_id`

## Rebanada 4 — qué se construyó

Persistencia completa + dos PDFs + vistas por rol + herramientas de gestión:

```
apps/portal/src/
├── app/(portal)/cotizaciones/
│   ├── nueva/page.tsx          form: cliente, proyecto, modalidad → /borrador
│   ├── borrador/page.tsx       carrito activo: módulos, herrajes, guardar, PDFs
│   ├── [id]/page.tsx           vista detalle: snapshot, PDFs, acciones
│   └── page.tsx                lista con edición inline de nombre
├── components/cotizador/
│   ├── cotizacion-pdf.tsx      PDF cotización cliente (refactorizado a tipos normalizados)
│   ├── cotizacion-pdf-button.tsx
│   ├── orden-compra-pdf.tsx    PDF orden de compra (CONFIDENCIAL, solo roles con costo)
│   └── orden-compra-pdf-button.tsx
├── lib/
│   ├── pdf-helpers.ts          tipos normalizados ItemPDF/HerrajePDF/InfoPDF + conversores
│   ├── firestore/cotizaciones.ts  guardar, actualizar, listar, detalle, renombrar, cambiarEstado
│   └── firestore/recalcular.ts   recalcularCotizacion (motor + Firestore fresco)
└── store/carrito.ts            + cotizacionGuardadaId, guardar, reabrirBorrador,
                                  copiarBorrador, cargarBorrador (persist en localStorage)
```

Funcionalidades entregadas:
- **Guardar cotización** como snapshot inmutable en Firestore (todos los números congelados)
- **Lista** de cotizaciones por distribuidor con badges de estado/modalidad y total
- **Vista detalle** con desglose expandible de ítems, herrajes, costo Delben (solo roles con acceso)
- **Vista borrador** activo con motor conectado, buscador, ficha, guardar/actualizar
- **Dos PDFs**: cotización cliente + orden de compra Delben (esta última solo para roles con costo)
- **Continuar editando** un borrador guardado desde cualquier sesión/dispositivo
- **Duplicar** cotización (carga en borrador para revisar antes de guardar nueva)
- **Actualizar precios**: refetcha distribuidor + catálogo actual + re-corre el motor completo
- **Edición inline de nombre** (proyecto + cliente) en lista y vista detalle
- **Vistas por rol**: `distribuidor_comercial` nunca ve costo Delben en ninguna pantalla ni PDF

Decisiones técnicas:
- **Snapshot inmutable**: los campos calculados (costo_delben, precio_final_unitario, etc.)
  se guardan como números planos. Cambiar precios en el catálogo NO afecta cotizaciones viejas.
- **Persistencia localStorage**: el borrador activo sobrevive recarga de página (Zustand persist).
- **Sin Security Rules reales**: reglas permisivas temporales (`if request.auth != null`).
  Es la deuda técnica más crítica — queda para cierre antes de producción.
- **IDs en snapshot**: a partir de R4 los snapshots incluyen `tipoEstructuraId`, `tipoFachadaId`,
  `subcategoriaId` en config, permitiendo el recálculo de precios en cotizaciones futuras.
  Las cotizaciones anteriores sin IDs usan el resultado original como fallback.
- **Recálculo paralelo**: `Promise.all` para los fetches de items y herrajes.

## Rebanada 5 — qué se construyó

```
apps/portal/src/
├── app/(portal)/admin/
│   ├── acabados/page.tsx        panel subcategorías y acabados (super_admin)
│   └── campanas/page.tsx        panel campañas (super_admin)
├── app/(portal)/configuracion/
│   └── page.tsx                 configuración del distribuidor_admin
├── lib/firestore/
│   ├── catalogo.ts              + crearSubcategoria, crearAcabado, toggle activo,
│   │                              getAllSubcategoriasAdmin
│   └── campanas.ts              getCampanas, getCampanasActivas, crearCampana,
│                                toggleCampanaActiva, campanaToMotor
└── store/carrito.ts             + campanasDisponibles (no persistido), setCampanas
```

Funcionalidades entregadas:
- **Panel subcategorías y acabados**: crear líneas (ej. Magenta +12%) por tipo de fachada,
  agregar colores, activar/desactivar sin borrar.
- **Configuración del distribuidor_admin**: ver condiciones Delben (solo lectura), editar
  universo propio (transporte/instalación/imprevistos/utilidad/IVA), gestionar equipo
  (crear costos y comercial; admin solo lo crea Delben).
- **Campañas**: el super_admin crea descuentos temporales por distribuidor (segmentada)
  o para todos (global), con filtro opcional por categoría y línea de acabado.
  Motor conectado: borrador y recálculo reciben campañas activas reales.
  Estado automático en UI: Vigente / Programada / Vencida / Inactiva.

Decisiones técnicas:
- **campanasDisponibles no persiste** en localStorage: se refresca en cada sesión
  al abrir el borrador. Evita campañas vencidas aplicándose desde caché vieja.
- **cambiarEstado descartado**: prematuro sin CRM ni emails reales. La función
  `cambiarEstado` queda en `cotizaciones.ts` para uso futuro sin UI.

## Rebanada 6 — qué se construyó ✅

```
apps/portal/src/
├── app/(portal)/admin/
│   ├── config/page.tsx              tasa USD: historial, actualizar, fallback 4000 COP
│   └── distribuidores/[id]/page.tsx + condiciones Delben editables (form Zod),
│                                      sección universo solo-lectura, historial de condiciones
├── app/(portal)/configuracion/
│   └── page.tsx                     + transporte/instalación: toggle porcentual/fijo
├── lib/firestore/
│   ├── config.ts                    getTasaUsdActual, getTasaUsdHistorial, actualizarTasaUsd
│   └── distribuidores.ts            + guardarHistorialCondiciones, getHistorialCondiciones
└── firestore.rules                  reglas completas desplegadas en Firebase Console
```

Funcionalidades entregadas:
- **Firestore Security Rules** desplegadas manualmente en Firebase Console. Aislamiento
  completo por tenant. Catálogo solo lectura para usuarios; escritura solo super_admin.
  Cotizaciones solo accesibles por el propio tenant. Usuarios: reglas granulares por rol.
  Subcoleción `historial_condiciones` y `tasa_usd_historial` cubiertas.
- **Tasa USD configurable**: el super_admin actualiza la tasa desde `/admin/config`.
  Se guarda en `tasa_usd_historial` con historial completo. El motor y el recálculo
  siempre usan la tasa más reciente de Firestore (fallback: 4000 COP).
- **Historial de condiciones**: al guardar condiciones Delben de un distribuidor
  (descuentos + servicios), se crea automáticamente un snapshot en
  `/distribuidores/{id}/historial_condiciones`. La UI muestra los últimos 10.
- **Universo configurable con modo fijo**: el distribuidor_admin puede configurar
  transporte e instalación como porcentual (% del subtotal) o fijo por proyecto.

Mecanismo de reglas: `get(/usuarios/{uid})` para rol + distribuidor_id. Cacheado por request.

---

## Mejoras transversales entregadas (post-R6)

### 1. Categoría obligatoria al crear cotización

`cotizaciones/nueva/page.tsx` — ahora tiene 4 campos: cliente, proyecto, **categoría**
(selección visual de tarjetas cargadas de Firestore), modalidad. La categoría es obligatoria.

El buscador de módulos filtra automáticamente por la categoría seleccionada. El placeholder
del buscador muestra la categoría activa. `CotizacionInfo` ahora incluye `categoriaId` +
`categoriaNombre`; se persiste con la cotización en Firestore.

### 2. Costos fijos de transporte e instalación por proyecto

Cuando el distribuidor configura modo "fijo" en `/configuracion`, el borrador muestra
una sección "Costos fijos del proyecto" con inputs de transporte e instalación (en la
moneda del país del distribuidor). El motor recibe 0 para esos porcentajes; los montos
se suman al total del proyecto y se guardan en `TotalesCotizacion.transporteFijo` e
`instalacionFija`. La vista detalle los muestra como líneas separadas.

### 3. Desglose completo de costos por ítem (roles con acceso)

En la vista detalle de una cotización (`/cotizaciones/[id]/page.tsx`), al expandir un
módulo, los roles `distribuidor_costos`, `distribuidor_admin`, `super_admin` y
`delben_*` ven el desglose completo derivado matemáticamente del snapshot:

```
Precio base (tras descuentos y campaña)
+ Diseño X%
+ Cotización X%
+ Producción X%
+ Logística X%
+ Gestión comercial X% (margin)
→ Costo Delben
+ Transporte X%  (si porcentual; si fijo: se muestra a nivel de proyecto)
+ Instalación X%
+ Imprevistos X%
+ Utilidad X% (margin)
→ Sin IVA
+ IVA X%
→ Precio final
```

El desglose se calcula en el cliente usando el snapshot (`costo_tras_descuentos`,
`servicios_subtotal1`, `costo_delben`, `distribuidor_subtotal2`) + las condiciones
actuales del distribuidor (cargadas al abrir el detalle). Nota: si las condiciones
cambiaron desde que se guardó la cotización, los montos individuales son aproximados;
los subtotales del snapshot siguen siendo los valores reales.

### Archivos modificados en mejoras transversales

- `lib/firebase/tipos-firestore.ts` — universo con `transporte_tipo?/instalacion_tipo?`,
  `TotalesCotizacion` con `transporteFijo?/instalacionFija?`, `CotizacionDoc` con
  `categoriaId?/categoriaNombre?`
- `store/carrito.ts` — `CotizacionInfo` con los 4 campos nuevos, `buildMotorParams`
  pasa 0 cuando modo fijo, nuevo action `actualizarCostosProyecto`
- `lib/firestore/cotizaciones.ts` — `guardarCotizacion` y `actualizarCotizacion`
  guardan los nuevos campos
- `lib/firestore/recalcular.ts` — `recalcularCotizacion` mapea los nuevos campos
- `cotizaciones/nueva/page.tsx` — selector de categoría
- `components/cotizador/buscador-modulos.tsx` — filtra por categoría
- `cotizaciones/borrador/page.tsx` — sección costos fijos + moneda derivada del país
- `cotizaciones/[id]/page.tsx` — carga distribuidor, desglose completo por ítem,
  muestra costos fijos del proyecto en totales
- `configuracion/page.tsx` — toggle porcentual/fijo para transporte e instalación

---

## Vista Delben de cotizaciones — qué se construyó

```
apps/portal/src/app/(portal)/admin/
├── layout.tsx                               + link "Cotizaciones" en nav admin
├── cotizaciones/page.tsx                    lista global con filtro por distribuidor
└── cotizaciones/[distribuidorId]/[id]/page.tsx  detalle completo: desglose Delben por proyecto,
                                                 módulos expandibles, herrajes sueltos (solo lectura)
lib/firestore/cotizaciones.ts                + getCotizacionesTodas() (collectionGroup)
firestore.rules                              + regla collectionGroup para super_admin
```

Desglose de costos: nivel de proyecto (suma de todos los ítems y herrajes), no por módulo.
El detalle es de solo lectura — las ediciones las hace el distribuidor desde su propia vista.

## Mejoras PDF — qué se construyó

```
apps/portal/src/
├── components/cotizador/
│   ├── cotizacion-pdf.tsx   logo distribuidor en cabecera, sin columna "Precio u.",
│   │                        dirección del cliente bajo el nombre, categoría en cabecera
│   └── orden-compra-pdf.tsx logo distribuidor + logo Delben en cabecera izquierda
├── lib/pdf-helpers.ts       InfoPDF ampliado: logoDistribuidorUrl, logoDelbenUrl,
│                            clienteDireccion, categoriaNombre
│                            cotizacionInfoToInfoPDF acepta logos opcionales
├── lib/firebase/tipos-firestore.ts  DistribuidorDoc.logo_url, CotizacionDoc.clienteDireccion
├── lib/firestore/config.ts  + getLogoDelben, setLogoDelben (colección config/delben)
├── store/carrito.ts         CotizacionInfo.clienteDireccion
├── cotizaciones/nueva/page.tsx  campo dirección del cliente (opcional)
├── cotizaciones/borrador/page.tsx  pasa logos (distribuidor + Delben) al PDF
├── cotizaciones/[id]/page.tsx      ídem
├── app/(portal)/admin/config/page.tsx      sección "Logo de Delben" con upload a Storage
└── app/(portal)/configuracion/page.tsx    sección "Logo de la empresa" con upload a Storage
firestore.rules              + regla colección /config (lectura: autenticados, escritura: super_admin)
```

**Pendiente post-despliegue**: actualizar reglas en Firebase Console (`firebase deploy --only firestore:rules`). Las reglas de Storage (logos en `logos/delben` y `logos/distribuidores/{id}`) deben permitir escritura a usuarios autenticados con el rol correcto — verificar en Firebase Console si están restrictivas.

## Rebanada 7 (R8) — qué se construyó ✅

```
apps/portal/src/
├── app/(portal)/cotizaciones/
│   ├── nueva/page.tsx      form 2 pasos con Suspense: paso 1 datos proyecto,
│   │                       paso 2 selección macro categoría + modalidad
│   ├── page.tsx            ProyectoCard: espacios × versiones agrupados, estado editable
│   └── [id]/page.tsx       + Suspense + useSearchParams para ?pid= (ruta directa Firestore)
├── lib/firestore/
│   ├── proyectos.ts        crearProyecto, getProyectos, getProyecto, actualizarProyecto
│   └── cotizaciones.ts     getCotizaciones sin collectionGroup (fetch por proyecto)
└── lib/firebase/tipos-firestore.ts  ProyectoDoc, CategoriaMacroDoc, CategoriaDoc extendido
```

```
apps/portal/src/app/(portal)/admin/
└── categorias/page.tsx     CRUD macros + asignación categorías de lista a macros + Sembrar
```

Colecciones Firestore nuevas:
- `/distribuidores/{id}/proyectos/{id}` — documento de proyecto (cliente, estado, timestamps)
- `/distribuidores/{id}/proyectos/{id}/cotizaciones/{id}` — cotizaciones anidadas
- `categorias_macro` — 6 macros: Cocina, Closet, Muebles de Baño, Centros de Entretenimiento, Carpintería, Otros
- `categorias` — actualizado con `categorias_macro_ids[]` y `mostrar_en_todas`

Funcionalidades entregadas:
- **Proyectos y espacios**: nueva cotización crea/reutiliza proyecto; espacios agrupan versiones del mismo ambiente
- **Estado del proyecto editable**: badge "En proceso / Aceptado / Perdido" con dropdown inline en la tarjeta
- **Macro categorías**: el cotizador muestra Cocina/Closet/etc. en paso 2; el buscador filtra módulos por macro → categorías de lista
- **Admin macros**: super_admin crea/edita/elimina macros y asigna categorías de lista a cada macro
- **Sembrar datos**: botón idempotente que crea macros + categorías de lista si no existen

## Design polish — qué se construyó ✅

Sistema de diseño documentado y aplicado en todo el portal:

```
PRODUCT.md                       descripción del producto, usuarios, registro, anti-referencias
DESIGN.md                        paleta stone + caoba OKLCH, tipografía Geist, tokens de animación,
                                 patrones de componentes, reglas de skeleton loaders

apps/portal/src/
├── components/
│   ├── logo-delben.tsx          LogoDelbenNav + LogoDelbenAdmin: carga logo desde
│   │                            Firestore (config/delben.logo_url), caché a nivel módulo
│   └── nav-portal.tsx           NavLink con active state real (usePathname), logo dinámico,
│                                redirect super_admin/delben_facturacion a /admin
├── app/(portal)/
│   ├── page.tsx                 Home distribuidor: saludo, 3 stats, proyectos recientes,
│   │                            CTA "Nuevo proyecto". super_admin → redirect /admin
│   ├── layout.tsx               bg-stone-50 min-h-[100dvh], NavPortal, max-w-7xl px py-10
│   ├── admin/layout.tsx         LogoDelbenAdmin en sidebar; animate-aparecer en secciones
│   ├── cotizaciones/
│   │   ├── page.tsx             SkeletonProyectoCard (animate-pulse), stagger en ProyectoCards
│   │   ├── [id]/page.tsx        Skeleton header + 4 content cards (animate-pulse)
│   │   ├── nueva/page.tsx       Sin double wrapper, skeleton grid para categorías,
│   │   │                        skeleton list para proyectos
│   │   └── borrador/page.tsx    Sin double wrapper/padding, breadcrumb con ArrowLeft,
│   │                            animate-aparecer en outer container
│   └── components/cotizador/
│       └── ficha-modulo.tsx     Skeleton form completo al cargar catálogo (en lugar de spinner)
└── tailwind.config.ts           animate-desplegarse (dropdowns), animate-aparecer
                                 (stagger con animationDelay), --ease-out-fuerte,
                                 .tactil (scale 0.97 en :active)
```

Principios aplicados (Emil Kowalski / impeccable skill):
- Skeletons que coinciden en forma con el contenido real (no spinners genéricos para estados lentos)
- `.tactil` en todos los elementos interactivos: `transform: scale(0.97)` en `:active`
- `animate-aparecer` con stagger escalonado (0/60/120/180ms) para entradas de lista
- Nunca `scale(0)` en animaciones de entrada — siempre `scale(0.96)` + opacity
- `animate-desplegarse` en dropdowns con `origin-top-left`
- Logos cargados desde Firestore con caché a nivel módulo (sin re-fetch entre navegaciones)

---

## Resumen de proyecto PDF — qué se construyó ✅

```
apps/portal/src/
├── components/cotizador/
│   ├── resumen-proyecto-pdf.tsx        Documento @react-pdf/renderer: header logos,
│   │                                   info proyecto/cliente, tabla versiones
│   │                                   (Espacio | Ver. | Descripción | Modalidad | Total),
│   │                                   total consolidado, nota al pie
│   └── resumen-proyecto-pdf-button.tsx Botón descarga, mismo patrón dynamic + PDFDownloadLink
│                                       que los otros PDFs del sistema
└── app/(portal)/cotizaciones/page.tsx  ProyectoCard ampliada:
                                        · Botón "Resumen" (solo si hay cotizaciones)
                                        · Panel expandido con:
                                          - Checkboxes por versión
                                          - Campo descripción editable (pre-relleno con version_nombre)
                                          - Total en vivo de versiones seleccionadas
                                          - Botón PDF cuando hay ≥1 seleccionada
                                        · Logos cargados de forma diferida al abrir el panel
                                        · Versiones ordenadas: por espacio → por número de versión
```

Caso de uso: el distribuidor tiene "Apartamento 302" con Cocina v1/v2 y Closet v1. Abre el panel "Resumen", desmarca la versión que no quiere presentar, agrega descripciones ("Con isla grande", "Sin isla"), descarga el PDF consolidado para el cliente final.

---

## Muebles especiales + totales canónicos — qué se construyó ✅ (2026-06-01)

Sesión de corrección a partir de cotizaciones reales. Cuatro arreglos
encadenados sobre el cotizador y las cotizaciones guardadas:

### 1. Total único y consistente (carrito = guardado = PDFs)
Antes el total se calculaba con tres fórmulas distintas (el carrito sumaba
especiales pero no costos fijos; `guardar()` sumaba fijos pero descartaba
especiales; el PDF no sumaba ni uno ni otro). Ahora hay UNA función,
`calcularTotalesCotizacion()` en `store/carrito.ts`, fuente de verdad del total:

```
total = módulos + herrajes asociados + herrajes sueltos
      + muebles especiales + transporte fijo + instalación fija
```

La usan la pantalla del carrito, `guardar()`, `guardarValoracion()` y de ahí
derivan los PDFs. Los cuatro números coinciden.

### 2. Muebles especiales: persistencia
Antes NO se guardaban en Firestore (solo vivían en memoria del carrito y se
perdían al guardar/reabrir). Ahora se persisten (`itemsEspeciales` en
cotizaciones y valoraciones), sobreviven al refresco (`partialize`), se
restauran al reabrir/copiar/recalcular y se muestran como ítems en el detalle
(distribuidor y admin) y en ambos PDFs (cotización = precio cliente; orden de
compra = costo Delben; los fijos NO entran en la orden de compra).

> Pérdida histórica: las cotizaciones guardadas ANTES de este cambio no tienen
> especiales (nunca se escribieron). No recuperables; hay que rehacerlas.

### 3. Muebles especiales: cálculo por el MOTOR completo
Regla de negocio confirmada con el dueño. El campo que se ingresa es el
**precio de lista base** (como el `precio_cop` del catálogo). El especial pasa
por `calcularItem()` (el motor validado, sin tocarlo) con `tipo_item: 'mueble'`:
descuento + ajuste de acabado + campaña + servicios Delben → costo Delben, y
luego la capa distribuidor → precio al cliente. Así su costo queda idéntico al
de un módulo del catálogo del mismo precio de lista. La categoría (para el
descuento en desarmado y la segmentación de campañas) se resuelve del módulo de
referencia, o de la categoría de la cotización.

> Decisión previa descartada: "lista − descuento" (dejaba el costo demasiado
> bajo porque omitía los servicios Delben).

### 4. Desglose de la cotización guardada
- Bug corregido en `calcularDesglose`: la utilidad daba ≈0 (`subtotal2 −
  universo_aditivo`, valores idénticos). Ahora es `precio_sin_iva − subtotal2`.
- Los especiales se **funden** en el desglose por capas (entran en Precio base,
  Precio Delben, utilidad e IVA). Los nuevos guardan su `resultado` del motor;
  los viejos se reconstruyen con `reconstruirResultadoEspecial()` desde su costo
  Delben + parámetros del distribuidor. Desaparece la línea suelta "Muebles
  especiales" del desglose por capas.

### Archivos clave
`store/carrito.ts`, `lib/firebase/tipos-firestore.ts`,
`lib/firestore/{cotizaciones,valoraciones,recalcular}.ts`, `lib/pdf-helpers.ts`,
`components/cotizador/{buscador-modulos,cotizacion-pdf,orden-compra-pdf,
cotizacion-pdf-button,orden-compra-pdf-button}.tsx`,
`cotizaciones/{borrador,[id]}/page.tsx`,
`admin/cotizaciones/[distribuidorId]/[id]/page.tsx`.

### Limitaciones conocidas
- "Actualizar precios" recalcula los módulos pero NO los especiales. **Parcialmente
  desbloqueado (2026-06-29):** los especiales nuevos ya guardan `precioListaBase`,
  `monedaBase` y `tasaUsdAplicada`, así que el dato para recalcular existe; falta
  ACTIVAR el recálculo en `recalcular.ts` (fuera del alcance de esa rebanada). Los
  especiales viejos no traen esos campos (caen a `0`), por lo que seguirían sin
  poder recalcularse; habría que recrearlos.
- La reconstrucción del desglose de especiales viejos usa los parámetros
  ACTUALES del distribuidor; si cambiaron desde el guardado, el reparto entre
  capas puede variar (el costo Delben y el total se mantienen exactos).

---

## Sedes por distribuidor — qué se construyó ✅ (2026-06-02)

Las condiciones de cálculo pasaron del distribuidor a una subcolección
`distribuidores/{id}/sedes/{sedeId}`. Diseño completo en `DISENO_SISTEMA.md`
(§1 Sedes y §3 datos).

```
apps/portal/src/
├── lib/firebase/tipos-firestore.ts   SedeDoc; config de cálculo movida del
│                                      DistribuidorDoc a la sede; sede_id en
│                                      cotización/valoración; sedes en usuarios
├── lib/firestore/sedes.ts            CRUD de sedes + lectura de la sede activa
├── lib/firestore/distribuidores.ts   distribuidor identitario; helpers por sede
├── app/(portal)/admin/distribuidores/[id]/page.tsx  super_admin crea/edita sedes (capa Delben)
├── app/(portal)/configuracion/page.tsx              distribuidor_admin: universo POR sede
├── app/(portal)/cotizaciones/nueva/page.tsx         selector de sede al iniciar
├── store/carrito.ts                  arrastra sede_id; el motor lee condiciones de la sede
└── firestore.rules                   aislamiento por sede (comercial de A no ve cotizaciones de B)
```

- **Capa Delben** (descuentos, servicios, gestión comercial): la define el super_admin por sede.
- **Capa Distribuidor** (universo): la configura el distribuidor_admin por sede; la sede queda
  "lista para cotizar" cuando el universo está completo.
- **País/moneda/IVA** se derivan de la sede. El motor NO se tocó (caso 1.562.495 intacto).
- **Sin migración legacy**: la data previa era de prueba; no se construyó compatibilidad
  con el esquema plano viejo del distribuidor.
- Pregunta operativa que quedó abierta en el diseño: la asignación de usuarios a sedes
  (pantalla de equipo existente vs. nueva). Verificar cómo se resolvió en la implementación.

## Catálogo de consulta de precios — qué se construyó ✅ (2026-06-02)

```
apps/portal/src/
├── app/(portal)/catalogo/page.tsx    módulos y herrajes con precio lista − descuento
│                                      por modalidad; módulos muestran "Desde {precio_min}"
├── app/api/catalogo/route.ts         calcula y FILTRA el costo server-side (Admin SDK vía ADC):
│                                      el distribuidor_comercial NO recibe el costo
├── lib/firebase/admin.ts             init del Firebase Admin SDK
├── lib/catalogo-precios.ts           lista − descuento principal por modalidad
├── lib/catalogo-tipos.ts             tipos del catálogo de consulta
└── lib/importar/parser-modulos.ts    + backfill de precio_min sobre el catálogo existente
tests/catalogo/SEGURIDAD.md           verificación de la regla de oro #2 (ver el doc)
tests/catalogo/check-comercial.mjs    script: falla si el comercial recibe el costo
```

- Delben elige distribuidor → sede → modalidad; el distribuidor ve su propia sede.
- **Separación real (regla de oro #2)**: `precioConDescuento`/`descuentoPct` solo se adjuntan
  a la respuesta si el rol puede ver costo; para el comercial el campo no existe en el JSON.
  El rol sale del token verificado, no del cliente. Detalle y verificación en
  `tests/catalogo/SEGURIDAD.md`.
- Límite conocido: el catálogo aplica solo lista − descuento principal (no expone servicios
  ni gestión comercial). Ver deuda técnica §1.

---

## Deuda técnica y riesgos

> Absorbido del antiguo `RESUMEN_PROYECTO_COMPLETO.md`. Lo accionable que falta o
> hay que vigilar.

### 1. ⚠️ Seguridad: el costo Delben es alcanzable por `distribuidor_comercial`
La regla de oro #2 dice que el comercial **jamás** debe recibir el costo Delben
("separación real en backend, no visual"). Sin embargo, las cotizaciones guardadas
almacenan `costo_delben` y los pasos internos **dentro de cada `resultado`** del
snapshot, y las Security Rules de cotizaciones permiten leer a cualquier miembro
del tenant (incluido el comercial). `filtrarPorRol()` existe pero hoy solo se
aplica en la UI. **Mitigación posible**: no persistir los campos de costo en el
snapshot legible por ese rol, separarlos en otro documento/colección con reglas
que excluyan al comercial, o servir los cálculos por un endpoint que filtre antes
de responder (como ya hace `/api/catalogo`). El catálogo de consulta ya sigue el
patrón correcto; las cotizaciones aún no.

**Caso inverso relacionado (valoraciones de `delben_facturacion`):** la regla de oro
dice que facturación ve costo Delben pero **nunca** precio de venta. La UI del borrador
de valoración lo respeta (solo muestra `costo_delben`/`costo_tras_descuentos`). Pero el
motor calcula `precio_final_unitario` y `guardarValoracion` lo **persiste dentro de
`resultado`** en el doc de la valoración; no se muestra, pero el dato de venta queda
almacenado y sería alcanzable por facturación si algún día se expone `resultado` crudo.
Misma clase de problema que arriba (campos sensibles dentro de `resultado` del snapshot).
**No se arregla ahora**; mitigación futura: no persistir los campos de venta en
valoraciones, o separarlos. Detectado al arreglar el bug de selectores (2026-06-04).

**Mitad facturación↔precio de venta — CERRADA (2026-06-04):** se cortó la fuga por la que
`delben_facturacion` alcanzaba el precio de venta de cotizaciones de distribuidores (regla del
`collectionGroup` + dashboard sin gate). Quitado `esFacturacionDelben()` de los reads de cotizaciones
y gateado el dashboard. **La mitad de ESTA sección (comercial↔`costo_delben`) sigue abierta** con la
misma causa raíz (snapshot monolítico). Solución sistémica común: Opción C. Ver bitácora 2026-06-04.

### 2. Inconsistencia de roles documentación ↔ código
`delben_comercial` aparece en `CLAUDE.md` y `DISENO_SISTEMA.md`, pero el código
tiene **5 roles** (`packages/firebase/src/roles.ts`), sin ese rol. Decidir si se
implementa o se elimina de la documentación, e igualar.

### 3. Auth server-side parcial
El middleware de auth fue un STUB en la Rebanada 0; la verificación fuerte
server-side con Admin SDK estaba prevista para multi-tenant. `/api/catalogo` ya
verifica el token con Admin SDK; conviene confirmar el estado de la verificación
de sesión en el resto de rutas server-side.

### 4. Estado de servidor
El diseño menciona TanStack Query, pero en la práctica las páginas leen Firestore
directamente (client SDK). No es un bug; tenerlo presente para caché/revalidación.

### 5. Despliegue de Security Rules
Las reglas (`firestore.rules`, `storage.rules`) viven en el repo. Verificar que la
versión desplegada coincide (`firebase deploy --only firestore:rules`). `.firebaserc`
tenía placeholder `REEMPLAZA_CON_TU_PROJECT_ID`: confirmar el project ID real.

### 6. Snapshots históricos congelados
Cotizaciones guardadas con código anterior conservan totales viejos (sin especiales
o sin costos fijos consistentes) y no tienen muebles especiales (nunca se escribieron).
Para corregir una: abrir → "Actualizar precios" → guardar. Los especiales viejos no
son recuperables; hay que rehacerlos.

### 7. Pendientes de obra
- **Web institucional** (`apps/web/`): la ruta existe en el monorepo pero está vacía.
- **Tipo MELAMINA PREMIUM en `tipos_estructura`**: el usuario lo eliminará manualmente
  desde Firebase Console (no tiene datos de precios asociados).
- ✅ **GitHub**: conectado, `origin/main` con el trabajo pusheado.

### 8. Pendientes funcionales abiertos (de la sesión 2026-06-04)
- ✅ **Número de consecutivo en el PDF** — RESUELTO 2026-06-05: se muestra en `cotizacion-pdf.tsx`
  (cotización al cliente). Por decisión del dueño NO va en la orden de compra a Delben.
- **Saludo con nombre**: el saludo del home/dashboard debe usar el **nombre real** del usuario,
  no el prefijo del email u otro placeholder.
- **Mueble especial en pesos en pantalla**: revisar que el mueble especial se muestre/ingrese
  en **pesos** en la pantalla (hoy no es consistente). Solo display/entrada; no toca el motor.
- **Configurar `iva_pct` en sedes de exportación** tras desplegar el motor de IVA (ver despliegue).
- **Configurar siglas** de todos los distribuidores/sedes activos (hoy solo Del Corte Angarita).

### 9. Permisos del `distribuidor_admin`
Revisar y acotar el alcance de lo que el `distribuidor_admin` puede escribir/editar. Hoy escribe
el doc del distribuidor (p. ej. su logo en `/configuracion`), por lo que la `sigla` se protegió con
**field-lock** (solo super_admin la cambia) en vez de restringir todo el doc. Verificar que no haya
otros campos sensibles que el admin pueda tocar y que el conjunto de permisos sea el deseado.

### 10. Seguridad §1 sigue abierta: `distribuidor_comercial` ↔ `costo_delben`
La mitad **facturación↔precio de venta** se cerró el 2026-06-04 (ver §1). La mitad
**`distribuidor_comercial` alcanza el `costo_delben`** del snapshot de cotización **sigue abierta**,
con la misma causa raíz (snapshot monolítico legible entero; `filtrarPorRol` solo en UI). Solución
sistémica común (Opción C): separar costo/venta en otro doc/colección o servir por endpoint que
filtre por rol. Ver §1 y bitácora 2026-06-04.

### 11. Pendientes abiertos (sesión 2026-06-30)
- **Cotización anómala `SCA-SCA-2026-0005` (SCALATTO STUDIO)** — corrección **manual** pendiente: está en
  `desarmado` en una sede solo-tradicional (creada con el bug del selector, ya arreglado). En **borrador**,
  no enviada. Acción tras desplegar el fix: **recrearla en `tradicional`** y **anular la vieja**. Única
  anómala de 153 (ver bitácora 2026-06-30 y la auditoría `scripts-sueltos/auditar-modalidad-sede.mjs`).
- **Rebanada 2b — `resumen-proyecto-pdf.tsx` multi-moneda:** sigue en `formatCOP` (`:167/:176`). Es el PDF
  de resumen desde la lista `/cotizaciones`, cuyo tipo no carga la moneda y podría mezclar versiones de
  sedes con monedas distintas. Requiere decisión aparte; los PDFs de cotización y orden de compra ya están
  correctos (`formatMoneda(n, info.moneda)`). Ver bitácora 2026-06-29.
- **Herrajes sin `imagen_url` en Firestore:** la UI ya pinta la imagen del herraje cuando existe, pero
  varios accesorios no tienen `imagen_url` poblado y caen al fallback de iniciales. Pendiente: completar
  las imágenes faltantes (datos, no código). Ver bitácora 2026-06-29.

---

## Bitácora cronológica

> Registro inverso de cambios relevantes (lo más nuevo arriba). Agregar una entrada
> cada vez que se implemente o corrija algo importante: fecha, qué cambió, archivos.
> Antes vivía en la sección "Actualizaciones" de `README.md`; se consolidó aquí.

### 2026-12-01 — Display: moneda real en todo el detalle de cotización + "Total valoración" en el PDF

Solo display: no se tocó ningún cálculo, el motor ni los datos.
- **`cotizaciones/[id]/page.tsx`:** los 15 `formatCOP` que quedaban (renglones, "c/u", "costo:",
  detalle expandido, herrajes asociados y desglose por capas con `FilaCosto`) pasan a
  `formatMoneda(…, moneda)`. `moneda` es la moneda del snapshot (`monedaPdf`, la misma de los PDFs, el
  Excel y el total) y se pasa como prop a `ItemGuardadoRow`, `HerrajeGuardadoRow`, `EspecialGuardadoRow`,
  `DetalleGridSnapshot`, `HerrajesAsociadosSnapshot` y `FilaCosto`. En el archivo ya no queda ningún `formatCOP`.
- **Borrador:** no tenía el problema; ya usaba `formatMoneda` con la moneda de la sede.
- **PDF de valoración:** la línea final de totales ahora es `Total ${titulo.toLowerCase()}`, es decir
  "Total valoración" en la valoración y, con el `titulo` por defecto, el mismo "Total orden de compra"
  de siempre en la orden de compra.
- **PENDIENTE (sin tocar, a decidir):** `admin/cotizaciones/[distribuidorId]/[id]/page.tsx` tiene el
  mismo problema. Son 14 `formatCOP` repartidos en varios subcomponentes (renglones, "costo:" y
  desglose por proyecto), y la página no deriva la moneda en ningún sitio. Arreglarlo es más que un par
  de líneas.

### 2026-12-01 — Valoraciones: el Excel trae Observaciones (usa el generador de orden de compra)

Facturación reportó que el Excel de valoración no traía las observaciones. `valoracion-excel-button.tsx`
(2026-06-05) armaba sus propias columnas sin ese campo.
- **Ahora usa `construirOrdenCompraExcel`** con la variante `{ titulo: 'Valoración', etiquetaNumero: 'N.º OP' }`,
  igual que el PDF de valoración reutiliza `OrdenCompraPDF` con `titulo`. Encajó sin refactor: la
  valoración ya entrega los mismos tipos normalizados (sus conversores de solo costo dejan la venta en 0).
- **Cambia respecto al Excel anterior:** son las mismas columnas que la orden de compra, con Tipo,
  Módulo padre y Observaciones, y las celdas se rellenan igual. La fila 1 dice "N.º OP" (o "Sin número").
  El encabezado está congelado y tiene autofiltro. El total se llama "Total valoración" en lugar de
  "TOTAL COSTO DELBEN". Los herrajes y especiales ya no llevan un unitario calculado por división (ese
  campo no existe). El archivo se llama `{OP|id}_{proyecto}_Valoracion.xlsx`. El texto del botón
  ("Valoración Excel") y su condición de visibilidad no cambian.
- **Regla #2:** pasa por la lista blanca `aEntradaOrdenCompraExcel` (solo costo). El test le pasa datos
  con venta e IVA distintos de 0 y verifica que ni la entrada ni el workbook contienen precio, IVA,
  transporte ni instalación.
- Nota: el PDF de valoración sigue diciendo "Total orden de compra" en su bloque de totales, porque
  `titulo` no cambia esa etiqueta. No se tocó.
- Archivos: `components/cotizador/valoracion-excel-button.tsx`, `lib/excel/{orden-compra-excel,comun}.ts`,
  `admin/valoraciones/[id]/page.tsx`, `lib/excel/excel-documentos.test.ts`.

### 2026-12-01 — Excel: unitario sin IVA y totales fijos; moneda en el resumen del detalle

- **Cotización Excel:** la columna pasa a llamarse **"Unitario sin IVA"** (`precioSinIva` =
  `precio_sin_iva` del motor). El bloque final muestra siempre tres líneas, Subtotal sin IVA, IVA n% y
  Total, aunque el IVA sea 0. Esto difiere a propósito del PDF, que oculta la línea de IVA cuando vale 0.
  **Redondeo:** el motor redondea por separado `precio_sin_iva`, `iva_monto` y `subtotal_linea`. Por eso
  `cantidad × unitario` puede diferir del "Subtotal sin IVA" del renglón (= Total − IVA) en hasta una
  unidad monetaria por pieza. Se mantuvo Total − IVA para que cada fila cumpla Subtotal + IVA = Total
  y la columna sume lo mismo que el bloque del PDF. El motor no se tocó. Los herrajes y especiales
  siguen sin unitario: `HerrajePDF`/`EspecialPDF` no tienen precio unitario.
- **Detalle de cotización (`cotizaciones/[id]`):** el resumen "N módulos · N herrajes · COP" tenía
  `COP` escrito a mano, y el "Total final" de encima usaba `formatCOP`. Por eso la cotización USD
  DCA-VEN-2026-0032 se veía en pesos. Ambos usan ahora la moneda del snapshot (`monedaPdf`, la misma que
  usan los PDFs y el Excel). Es solo display. El borrador ya usaba la moneda de la sede.
  **Pendiente:** el resto del detalle (renglones, desglose por capas, "costo:") sigue con `formatCOP`
  fijo; son unos 15 usos que no se tocaron.

### 2026-12-01 — Seguridad (visual): bloques de costo en pantalla con lista de roles

Cierra el pendiente de la entrada siguiente. En `cotizaciones/{borrador,[id]}/page.tsx`,
`puedeVerCosto` pasa de `rol !== 'distribuidor_comercial'` a `!!rol && puedeVerCostoDelben(rol)`. Es
una sola línea por página, y todos los bloques que la usan heredan el cambio: desglose por capas,
resumen de la orden de compra, costos fijos, "costo:" por renglón, módulo, herraje y especial. Para
los roles reales el conjunto es el mismo de antes (super_admin, facturación, admin, costos). La
diferencia es que mientras `rol` es `null` ya no se muestra costo. No cambia ningún cálculo ni dato.
- Hay dos usos que no son bloques de costo y también cambian, pero solo durante la carga:
  1. El botón "Actualizar precios" del detalle queda oculto hasta que llega el rol.
  2. El "c/u" con el precio cliente, que se muestra con `!puedeVerCosto`, puede verse un instante
     mientras carga. Es precio cliente, no costo, así que no hay fuga.
- **Visual: la deuda §1 sigue abierta** (el snapshot con `costo_delben` sigue siendo legible por el
  comercial en Firestore).
- tsc, 7/7 core, 38/38 portal, `next build` OK.

### 2026-12-01 — Seguridad (visual/de ruta): visibilidad por rol de los PDFs

Corrige los hallazgos (a) y (b) de la entrada siguiente (Excel).
- **Una sola condición por documento, igual para PDF y Excel**, en `cotizaciones/{borrador,[id]}/page.tsx`.
  Es una lista de roles permitidos y exige que el rol ya esté cargado (mientras `rol` es `null` no se
  muestra nada):
  - `puedeDocCotizacion = rol && rol !== 'delben_facturacion'`: "Cotización PDF" ya no se le muestra
    a facturación.
  - `puedeDocOrdenCompra = rol && puedeVerCostoDelben(rol)`: sustituye a `rol !== 'distribuidor_comercial'`
    en "Orden de compra PDF", así el botón ya no aparece mientras carga el rol.
- **`/cotizaciones/borrador` bloquea a `delben_facturacion`:** no renderiza nada y redirige a
  `/admin/valoraciones`. Así facturación ya no ve la cotización cliente de su valoración abierta a
  través del carrito persistido, que es compartido.
- **Esto es solo visual/de ruta: la deuda §1 sigue abierta.** El snapshot con `costo_delben` sigue
  siendo legible por el comercial en Firestore, y el carrito persistido conserva el precio de venta en
  el localStorage de facturación.
- **Pendiente, fuera del alcance de este cambio:** la variable `puedeVerCosto = rol !== 'distribuidor_comercial'`
  se sigue usando en los bloques de costo de la UI del borrador y del detalle (desglose, resumen,
  costos fijos). Tiene la misma ventana mientras `rol` es `null`. No se cambió porque el encargo se
  limitaba a los PDFs.
- Archivos: `cotizaciones/borrador/page.tsx`, `cotizaciones/[id]/page.tsx`. tsc, 7/7 core, 38/38 portal, `next build` OK.

### 2026-12-01 — Exportar a Excel la cotización cliente y la orden de compra

Junto a cada botón PDF hay ahora un botón **Excel** (.xlsx pensado para trabajar con los datos, no
para presentarlos). Se genera en el cliente con `exceljs`, que se carga con `import()` dinámico al
hacer clic, así que no entra al bundle inicial. No toca el motor.

- **Fuente de datos:** los mismos tipos normalizados del PDF (`ItemPDF`/`HerrajePDF`/`EspecialPDF`/
  `InfoPDF`) y sus conversores. No se recalcula nada. Los totales salen de dos funciones nuevas en
  `pdf-helpers.ts` (`calcularTotalesCotizacionDoc`, `calcularTotalOrdenCompraDoc`), que **ahora usan
  también los dos PDFs**: es un refactor puro con la misma fórmula, y deja una única fuente para el
  bloque de totales.
- **Formato:** una hoja. En las filas 1-6 van N.º, distribuidor, cliente, proyecto, modalidad y moneda, con la fecha en D1/E1
  como fecha real. Desde la fila 8, la tabla tiene encabezado congelado, autofiltro y una fila por renglón;
  la columna `Tipo` distingue Módulo, Herraje asociado (con `Módulo padre`), Herraje suelto, Mueble especial
  y Herraje de especial. En la cotización hay además Transporte fijo e Instalación fija. Los importes
  se escriben como `number`, con formato de moneda (COP sin decimales, USD con 2). Los totales
  son los mismos que en el PDF: la cotización muestra Subtotal sin IVA, IVA n% y Total (sin IVA,
  solo Total); la orden de compra muestra Subtotal y Total, SIN IVA siempre. El nombre del archivo es
  `{numero_consecutivo|id}_{proyecto}_{Cotizacion|OrdenCompra}.xlsx`, con los caracteres saneados.
- **Regla de oro #2:** la cotización cliente pasa primero por `aEntradaCotizacionExcel`, una lista
  blanca campo a campo. Con eso, la función que escribe el Excel no recibe ningún campo de costo, ni
  en el tipo ni en runtime (hay un test que lo verifica). Las condiciones de rol usan allowlist con el
  rol ya cargado:
  `Cotización Excel` = `rol && rol !== 'delben_facturacion'`; `Orden de compra Excel` =
  `rol && puedeVerCostoDelben(rol)` (nunca `distribuidor_comercial`). **Hereda la deuda §1** y no la cierra.
- **Hallazgos sin corregir (reportados):** (a) `Cotización PDF` no tiene ninguna condición de rol, y
  el store `delben-carrito` lo comparten valoraciones y cotizaciones. Si `delben_facturacion` tiene
  una valoración abierta y entra por URL a `/cotizaciones/borrador`, puede descargar el PDF con el
  precio de venta. (b) `puedeVerCosto = rol !== 'distribuidor_comercial'` vale `true` mientras `rol` es
  `null` (cargando), así que el botón de orden de compra PDF puede aparecer un instante antes de que
  cargue el rol. (c) La vista admin `admin/cotizaciones/[distribuidorId]/[id]` no tiene PDFs, así que
  tampoco tiene Excel.
- **Campos que no existen en los tipos normalizados (no se inventaron):** dimensiones del módulo y
  acabado/fachada por separado (solo existe `configLinea`; en los especiales esa línea ya incluye
  las medidas); nombre de la sede; código del módulo en las cotizaciones guardadas. Este último se
  verificó: el snapshot NO lo persiste (`serializarItems` solo guarda `modulo_id/nombre/tipologia`),
  así que no es culpa del conversor. Por la misma razón, al reabrir una cotización en el borrador,
  `codigo_excel` vuelve a quedar en `''`. Persistirlo afectaría solo a las cotizaciones nuevas y
  queda pendiente de decisión; unitario de herrajes y especiales (solo existe el
  subtotal, así que esa celda queda vacía, igual que en el PDF de la orden de compra). La
  cotización cliente en Excel **sí muestra importes por renglón**, aunque el PDF no los muestra.
- `vitest.config.ts`: se añadió el alias `@` para poder importar `calcularTotalesCotizacion` desde los tests.
- Archivos: `lib/excel/{comun,cotizacion-excel,orden-compra-excel,descargar}.ts`,
  `lib/excel/excel-documentos.test.ts`, `lib/pdf-helpers.ts`,
  `components/cotizador/{excel-boton-base,cotizacion-excel-button,orden-compra-excel-button,
  cotizacion-pdf,orden-compra-pdf}.tsx`, `cotizaciones/{borrador,[id]}/page.tsx`, `vitest.config.ts`.

- **No-regresión de los PDFs:** `lib/pdf-helpers.test.ts` copia literalmente las fórmulas de totales
  que tenían antes los dos PDFs y exige que las funciones nuevas den el mismo resultado exacto (`toEqual`
  y `toBe`, sin aproximaciones) en 500 casos aleatorios con decimales. El orden de suma del IVA se
  mantuvo igual que antes, para que el resultado coincida bit a bit.

`tsc` limpio sin `any`. `packages/core` pasa 7/7 y no se tocó. `apps/portal` pasa 38/38 (13 tests nuevos).
**Sin probar en el navegador.**

### 2026-09-24 — P2b: precio en vivo en el panel "Agregar producto"

**Síntoma reportado por los comerciales:** al cambiar la subcategoría a Magenta "no se actualiza el
precio". **Causa:** no era un bug de cálculo — `PanelConfigModulo` (`buscador-modulos.tsx`) no
mostraba NINGÚN precio calculado. Lo único visible era el "Desde $X" de la lista, que es el
`precio_min` de lista y no depende de fachada, subcategoría ni acabado. El precio real solo aparecía
al llegar al carrito, así que cualquier cambio de configuración parecía no tener efecto.

- **Una sola fuente de cálculo.** Se extrajo de `agregarItem` la función pura
  `calcularResultadoModulo()` (`store/carrito.ts`), que devuelve `{ resultado, ajusteAcabado }` y
  ahora usan **los dos**: el carrito al agregar y la previsualización del panel. Lo que el comercial
  ve antes de agregar es, por construcción, lo que se agrega — no hay una segunda implementación que
  se pueda desincronizar. Mismos parámetros que siempre: `buildMotorParams` de la sede, campañas,
  pares vía `resolverLineaAcabado` (rebanada B) y tasa.
- **Bloque de precio en vivo** bajo Cantidad, reactivo a estructura × fachada × subcategoría ×
  cantidad: "Precio al cliente" unitario, subtotal cuando la cantidad ≠ 1, y la línea del ajuste
  aplicado ("Magenta −25% (par)") cuando existe. Moneda de la sede con `formatMoneda`. Mientras
  cargan los precios, skeleton; si la combinación no tiene precio de lista no se muestra el bloque
  (ya está el aviso de P1).
- **Regla de oro #2 respetada**: "Costo Delben" solo se renderiza si `puedeVerCostoDelben(rol)` —
  la allowlist compartida de `@delben/firebase`, no una negación ad-hoc. Para
  `distribuidor_comercial` el bloque JSX del costo ni se construye; solo ve precio al cliente y
  subtotal. No se añadió ningún campo nuevo a `resultado` ni se cambió `filtrarPorRol`.
- **"Desde $X" pasa a "Lista desde $X"** en la lista de resultados, para que no se confunda con el
  precio al cliente del panel.
- Se añadió `porcentajeAjuste()` al helper de la rebanada B ("−25%", sin paréntesis) y
  `etiquetaAjuste()` ahora se apoya en él: un único sitio decide el signo.

`tsc` limpio sin `any`; **7/7** en `packages/core` (intacto: `git status` vacío ahí) y **25/25** en
`apps/portal`; `next build` exit 0.

> **Sin probar en el navegador.** Falta la pasada manual: en un mueble de baño en desarmado, cambiar
> de Estándar a Magenta y ver moverse el precio; cambiar la cantidad; y entrar con un usuario
> `distribuidor_comercial` para confirmar que NO aparece "Costo Delben". El cálculo en sí está
> cubierto por la verificación numérica de la rebanada B (entrada anterior).

### 2026-09-24 — Rebanada B (Push 2): el cálculo ya usa el par categoría × subcategoría

Cierra la rebanada B abierta el 2026-06-18. Desde junio existían la colección `/ajustes_par` y la
pantalla `/admin/ajustes-par`, pero **ningún punto de cálculo las leía**: el motor solo recibía el
ajuste plano de `/subcategorias`, así que Magenta aplicaba su 12% en TODAS las categorías cuando el
diseño pide 12% en cocinas/closets/ropas/entretenimiento y **25% en baños y complementos**.

**Reglas confirmadas por el dueño (2026-09-22):**
- **Desarmado**: si existe un doc ACTIVO en `/ajustes_par` para el par (categoría, subcategoría), ese
  ajuste **reemplaza** al plano de la subcategoría. Sin doc, el plano de siempre.
- **Tradicional**: siempre el plano de la subcategoría (Magenta 12%). Los pares no aplican.
- La cascada la sigue haciendo el motor: precio × (1 − desc_base) × (1 − ajuste).

**El motor NO se tocó** (`git status` de `packages/core` vacío, 7/7 verde). Se resuelve en la app:
qué número recibe `linea_acabado` lo decide ahora un helper, no la subcategoría directamente.

- **Helper puro `lib/ajuste-acabado.ts`**: `resolverLineaAcabado(subcategoria, categoriaId,
  modalidad, ajustesPar)` devuelve `{ id, tipo_ajuste, ajuste_pct, origen }`. `aLineaAcabado()`
  quita `origen` para el motor y `etiquetaAjuste()` arma el " (−25%)" de los selectores. Sin
  Firebase → testeable: **11 tests** (desarmado con par, sin par, tradicional, par inactivo,
  subcategoría `'ninguno'` + par, recargo, sin categoría, pares de otra categoría/subcategoría).
- **Carga de los pares**: estado `ajustesPar` en `store/carrito.ts`, **no persistido** (mismo trato
  que `campanasDisponibles`: fuera del `partialize`, se recarga por sesión). Se cargan donde ya se
  cargaban las campañas — `cotizaciones/borrador` y `admin/valoraciones/borrador` (facturación
  valora con el mismo `agregarItem`) — filtrando `activo`.
- **Un fallo de lectura NO se traga** (corregido en revisión, 2026-09-24): un `[]` por error es
  indistinguible de "no hay pares", y esa confusión cobra de menos — un baño con Magenta caería al
  12% plano en vez del 25% del par. Por eso: en los dos recálculos, `listarAjustesPar()` va **sin
  `.catch`** y el error rompe "Actualizar precios" igual que si fallara la sede o las campañas; en
  los borradores hay flag `ajustesParCargados` en el store (mismo patrón que `tasaUsdCargada`,
  y por el mismo motivo: `ajustesPar.length === 0` puede ser el valor real), banner rojo con
  **Reintentar**, y "Agregar al carrito" / "Agregar especial" deshabilitados mientras tanto.
- **Los tres puntos de cálculo** pasan por el helper: `agregarItem` (carrito), el panel de muebles
  especiales de `buscador-modulos.tsx`, y `recomputeItemModulo` (recálculo de cotizaciones y
  valoraciones). En el recálculo, `ajustesPar` es **parámetro obligatorio**: sin él un "Actualizar
  precios" en desarmado devolvería el plano y cambiaría precios en silencio, así que TypeScript
  obliga a `recalcular.ts` y `recalcular-valoracion.ts` a cargarlos junto a las campañas. Los
  herrajes no cambian (siguen en `'ninguno'`).
- **Trazabilidad**: `ConfiguracionItem` y el snapshot del ítem ganan un campo OPCIONAL
  `ajusteAcabado: { tipo_ajuste, ajuste_pct, origen: 'par' | 'subcategoria' }` con el ajuste
  realmente aplicado. Los snapshots viejos no lo traen y se leen igual; al serializar se omite si no
  existe (Firestore rechaza `undefined`).
- **UI mínima**: el selector de subcategoría (ficha, panel del buscador y panel de especiales) ya no
  muestra el % plano sino **el que se va a aplicar** — en desarmado, el del par cuando existe.

**Seguridad**: el ajuste es capa Delben y afecta `costo_delben`, pero no se añadió ningún campo nuevo
al `resultado`; `filtrarPorRol` (motor, intacto) sigue recortando la capa Delben para
`distribuidor_comercial`. Lo único nuevo que ve el comercial es el % del selector, que ya veía.

**Verificación numérica** (motor + helper compilados tal cual del repo, contra cálculo a mano; lista
de 1.000.000; Magenta 12% plano; pares cocina 12% y baños 25%; desc. base cocina 30%, baños 15%):

| Caso | Ajuste aplicado (origen) | costo_tras_descuentos | A mano |
|---|---|---|---|
| Cocina + Magenta, desarmado | 12% (par) | 616.000 | 1.000.000 × 0,70 × 0,88 ✓ |
| **Baño + Magenta, desarmado** | **25% (par)** | **637.500** | 1.000.000 × 0,85 × 0,75 ✓ |
| Baño + Magenta, tradicional | 12% (subcategoría) | 704.000 | 1.000.000 × 0,80 × 0,88 ✓ |
| Baño + Estándar, desarmado | ninguno | 850.000 | 1.000.000 × 0,85 ✓ |
| Zona ropas + Magenta, desarmado | 12% (subcategoría) | 616.000 | igual que hoy ✓ |

Sin regresión: cocina con par 12% da el mismo número que el plano de 12%, y zona ropas (sin par)
tampoco se mueve. `tsc` limpio sin `any`; `npm test` **7/7** en `packages/core` y **24/24** en
`apps/portal`; `next build` exit 0.

> **Lo que NO se probó en el navegador ni contra producción.** La verificación numérica se hizo con
> el motor y el helper compilados y fixtures redondos, no leyendo la sede real: la credencial de
> Google (ADC) caducó a mitad de sesión. Falta correr en local, con sesión iniciada: agregar un
> mueble de baño con Magenta en desarmado, el mismo en tradicional, y **"Actualizar precios" en una
> cotización guardada con Magenta en baño** (debe pasar a aplicar el par).

> **Pendiente operativo ANTES del deploy**: cargar la **matriz completa de Magenta (13 categorías)**
> en `/admin/ajustes-par`. Hoy solo hay pares para algunas; una categoría sin par se queda con el
> 12% plano, que para baños y complementos es el número equivocado. Ver **Estado de despliegue § (4)**.

### 2026-09-23 — Reimport del catálogo en producción: P1b verificado con datos reales

El dueño corrió el reimport desde localhost contra **producción** (`/admin/importar` → Módulos). Es
la verificación que faltaba del trabajo del 2026-09-22: no se pudo hacer en emulador (la máquina no
tiene Java) y se hizo contra la base real.

Resultado: **2.079 módulos**, **16.791 precios**, **123 docs desactivados** (ids viejos truncados más
lo que ya no viene en el Excel; ninguno borrado).

Comprobado a mano después del import:
- **`/admin/categorias` conserva los porcentajes** configurados por el admin (curvos 10%, acabados
  x m² 25%) — el import ya no los pisa.
- **"VETA CONTINUA" devuelve 2 puertas**, con 1.269.100 (ANCHO 1000) y 1.215.300 (ANCHO 700/800/900):
  el producto que el slug truncado perdía está de vuelta y con su precio propio.
- **"curvo" devuelve 4 módulos sin duplicados** — el cambio de id no duplicó docs.
- **"Actualizar precios" en una cotización vieja recalcula sin error**: los `modulo_id` guardados
  siguen resolviendo, incluidos los de módulos ahora desactivados.

Pendientes operativos que deja el reimport (imágenes, porcentajes y macros): ver
**Estado de despliegue § (4)**.

### 2026-09-22 — Importador: el slug truncado a 80 caracteres perdía productos (P1b)

**Bug de datos.** `slugify` cortaba a 80 caracteres. El id de módulo sale de slugificar
"categoría + nombre + altura + profundidad" y el de búsqueda "categoria_id + nombre"; con nombres
largos el corte caía ANTES de la parte que distingue las variantes, dos productos distintos recibían
el mismo id y el segundo pisaba al primero en `modulos`, en `modulos/{id}/precios` y en
`modulos_busqueda`. Caso real: PUERTA DE PASO
COMPLEMENTO SUPERIOR E INFERIOR VETA CONTINUA / TRANSVERSAL, ANCHO 1000 vs ANCHO 700/800/900 — el
Excel trae 4 productos y Firestore tenía 2, con el doc mezclado (nombre de una variante, precio de
la otra). Silencioso: nada en el importador lo señalaba.

**Fix (`slugify.ts`, `parser-modulos.ts`, `writer-firestore.ts`, `categorias-import.ts` nuevo, y el
preview de `/admin/importar`):**
- **slugify**: los ids que caben en 80 caracteres **no cambian** (un id no puede moverse: queda
  guardado como `modulo_id` en el snapshot de cada cotización). Solo cuando el slug completo pasa
  de 80: `primeros 71 + '-' + 8 hex` de un FNV-1a del slug completo. FNV-1a de 32 bits escrito a
  mano en el propio archivo: hace falta síncrono (el parser corre en un bucle en el browser) y sin
  dependencias nuevas; `crypto.subtle` es async. Tests en `slugify.test.ts` (7).
- **parser**: guardia anti-pisado ANTES de escribir. Si dos claves naturales distintas
  (categoría|nombre|alto|prof, y categoría|nombre para búsqueda) producen el mismo id, se
  registran en `colisiones[]`, el preview las lista en rojo y el botón de importar se deshabilita;
  `escribirModulos` además se niega a escribir. Los grupos de búsqueda ahora se agrupan por clave
  natural, no por id — agrupar por id era justamente lo que fundía dos grupos en silencio.
- **writer — categorías: el import deja de pisar al admin**. Antes reescribía
  `desc_desarmado_base_pct` y `activo` en CADA import, así que un reimport devolvía el descuento de
  cada categoría al valor de la tabla `DESC_CATEGORIA` del parser (0% en varias) y el motor pasaba a
  cobrar con ese número. Ahora el mask depende del doc: si la categoría YA existe se escriben **solo
  `nombre` y `orden`**; `desc_desarmado_base_pct`, `activo`, `categorias_macro_ids` y
  `mostrar_en_todas` se escriben **únicamente al crearla**. La tabla del parser vuelve a ser lo que
  siempre debió ser: un valor de arranque. Las reglas viven en `categorias-import.ts` (módulo puro,
  sin Firebase, testeable) y `escribirLotes` pasa ahora el id al resolver el mask.
- **writer — la advertencia de "descuento 0%" sale del valor REAL**: la calcula
  `analizarAntesDeImportar` leyendo Firestore (parser para las nuevas, Firestore para las que ya
  existen), no la tabla del parser. Antes avisaba de categorías que el admin ya tenía configuradas.
- **writer**: bajas. El import era solo upsert, así que un producto retirado del Excel quedaba
  activo para siempre (2.108 activos en Firestore contra 2.078 variantes del Excel).
  `analizarAntesDeImportar` compara antes de escribir —una sola lectura de Firestore sirve para las
  bajas y para saber qué categorías existen—, el preview muestra "N módulos se desactivarán" con la
  lista y el botón lo confirma; al final del import se marcan `activo: false`. Ese previo es
  parámetro **obligatorio** de `escribirModulos`: sin él no se sabe qué categorías existen, así que
  TypeScript impide llamarla sin hacer la lectura.
  **No se borra nada**: verificado que `recompute-core.ts` lee `modulos/{id}` por id y NO filtra por
  `activo`, así que las cotizaciones guardadas siguen recalculando contra un módulo desactivado.

**Verificación:** parser corrido de verdad contra `data/LISTA DE PRECIOS TOTALES.xlsx`: 16.790 filas
válidas → **2.078 variantes con 2.078 ids únicos** (antes 2.076: los 2 productos perdidos
reaparecen), **0 colisiones**, 729 docs de búsqueda con 729 ids únicos. Las dos VETA CONTINUA salen
separadas con sus precios correctos (**1.215.300** para ANCHO 700/800/900 y **1.269.100** para ANCHO
1000), y PUERTAS DE PASO pasa de 8 a 10 módulos. `tsc` limpio sin `any`; `npm test` 7/7 en
`packages/core` y **13/13** en `apps/portal` (7 de `slugify` + 6 de las reglas de categorías:
mask reducido en las existentes, completo en las nuevas, y la advertencia de 0% saliendo del valor
real); `next build` exit 0.

> **La escritura en Firestore SÍ se verificó, con datos reales — no en emulador.** Cuando se escribió
> el código quedó sin probar (no hay emuladores en `firebase.json` y la máquina no tiene Java, que el
> emulador de Firestore necesita). El **2026-09-23** el dueño corrió el reimport contra **producción**
> desde localhost y confirmó las tres partes: bajas, mask de categorías e ids sin colisión. Ver la
> entrada del 2026-09-23 arriba.

> **Corrección de una cifra del diagnóstico:** se habló de 111 nombres en el límite de 80. El conteo
> real sobre el Excel es **80 ids de `modulos`** y **12 de `modulos_busqueda`** que pasan de 80 y por
> tanto cambian de id con el fix (más 18 que miden exactamente 80 sin pasarse y NO cambian).

> **Nueva dependencia:** `vitest` como devDependency de `apps/portal` (+ `vitest.config.ts` y script
> `test`), para poder testear `slugify` sin tocar `packages/core`. Es el mismo runner que ya usa el
> motor, no un cambio de stack.

> **Pendiente operativo:** el reimport en producción lo hace Fernando desde `/admin/importar` con el
> Excel vigente — ver **Estado de despliegue § (4)** arriba.

### 2026-09-22 — Cotizador: módulos de UNA sola dimensión real (PUERTAS DE PASO) + aviso de combinación sin precio

**Bug:** las PUERTAS DE PASO no se podían agregar al carrito. En el Excel (filas 16303–16312)
traen ALTURA (2400/2800) pero PROFUNDIDAD y TIPO ESTRUCTURA vacíos; el parser
(`Number(r['PROFUNDIDAD'])` con `defval: ''`) las guarda con `profundidad: 0`. La ficha
(`components/cotizador/ficha-modulo.tsx`) solo contemplaba dos casos —módulo plano (0/0,
selectores ocultos) y módulo con alto y profundidad reales— gobernados por un único
`tieneDimensiones = altura > 0 || profundidad > 0`. Con una sola dimensión real mostraba el
selector de Prof. con un absurdo "0 mm" y, al cambiar de alto, `profundidadSeleccionada` quedaba
en `null` sin opción que la repusiera: `listo` no se cumplía y "Agregar al carrito" quedaba muerto.

**Confirmado con Admin SDK** (`scripts-sueltos/diagnostico-puertas-magenta.mjs`, solo lectura):
los 8 docs de `categoria_id = 'puertas-de-paso'` tienen `altura` 2400/2800 y `profundidad: 0`
(number), con un único precio `sin-estructura` + `melamina`.

**Fix (`ficha-modulo.tsx` + `buscador-modulos.tsx`, sin tocar el parser ni el motor):**
- Cada dimensión se evalúa por separado: `tieneAltura` / `tieneProfundidad`. Se muestra el
  selector de cada una solo si es real; el grid pasa de 2 a 1 columna cuando solo hay una. La
  selección interna sigue siendo la variante real (altura, `profundidad: 0`), igual que en los
  planos, para que la búsqueda de precio por sentinel y `hayVarianteSeleccionada` funcionen.
- Al cambiar el alto, si ese alto admite una sola profundidad se autoselecciona; si admite varias,
  el `<select>` muestra un placeholder "Elige una profundidad…" en vez de aparentar un valor que
  el estado no tiene (antes el select controlado mostraba la primera opción con el estado en `null`).
- **Combinación estructura × fachada sin precio de lista** (vale para todo el catálogo, no solo
  puertas): antes `handleAgregar` hacía `return` en silencio y el botón parecía roto. Ahora
  `precioSeleccionado` es un derivado, entra en `listo` —el botón se deshabilita— y bajo los
  selectores aparece "Sin precio de lista para esta combinación". Se agregó `cargandoPrecios`
  (reset en `.finally`; si la lectura de precios falla, `precios` queda en `[]` → sale el aviso y
  el botón off, nunca un estado a medias) para no mostrar el aviso mientras aún cargan.
- **`PanelConfigModulo` (`buscador-modulos.tsx`) — el modal "Agregar producto", que es el que usa
  el comercial a diario**: mostraba SIEMPRE los dos selectores, sin `tieneDimensiones` de ningún
  tipo; los planos enseñaban un "0 mm" sin sentido y las puertas, el mismo callejón. Ahora usa la
  misma lógica `tieneAltura` / `tieneProfundidad` y el grid a una columna. Su aviso de combinación
  sin precio y su `cargandoPrecios` ya existían (con `.catch` + `.finally`), no se tocaron.

**Verificación:** `tsc` limpio sin `any`; `npm test` en `packages/core` 7/7 (incl. 1.562.495);
`next build` del portal OK. El motor se corrió aparte (compilado a un temporal, sin tocar
`packages/core`) con el precio base real de la PUERTA DE PASO LISA ANCHO 700/800/900 (971.900) y la
config real de las sedes de Colombia: calcula sin `NaN` y el costo Delben sale del descuento de la
sede, como cualquier otro módulo. **Verificado en el navegador por el dueño**: puerta LISA se agrega,
otra fachada muestra el aviso y deja el botón off, y un módulo de cocina (alto y profundidad reales)
y un tubo de colgar (plano) siguen igual.

> **Hallazgo operativo (datos, no código):** `categorias/puertas-de-paso` tiene
> `desc_desarmado_base_pct: 0` y `desc_desarmado_premium_pct: 0`. En modalidad desarmado el costo
> Delben de una puerta sale IGUAL al precio de lista (sin descuento de categoría). Configurar en el
> admin antes de cotizar puertas en desarmado.

> **Pendiente P1b (no se hizo aquí):** el parser guarda `profundidad: 0` para celdas vacías, y
> `slugify` corta a 80 caracteres, lo que hace **colisionar** los ids de "COMPLEMENTO SUPERIOR E
> INFERIOR VETA CONTINUA/TRANSVERSAL ANCHO 1000" con los de "ANCHO 700/800/900" (en `modulos` quedó
> el nombre de una y en `modulos_busqueda` el de la otra, con un solo precio). Requiere tocar el
> parser + reimportar.

### 2026-08-21 — Editar valoración no seteaba el distribuidor (bug latente desde su origen)

Facturación no podía guardar al editar una valoración: "Falta información del distribuidor."
Reportado como "pasa desde la casa, en la oficina no" — la ubicación resultó irrelevante.

- **Causa**: `handleEditar` (`admin/valoraciones/[id]/page.tsx`) resolvía la sede pero NO el
  distribuidor, y `reabrirValoracion` (`store/carrito.ts`) ni lo recibía en su firma ni lo incluía
  en su `set({...})`. Zustand con `set` parcial conserva el valor previo, así que `distribuidorData`
  quedaba con el residuo de la sesión anterior — o `null` en estado limpio.
- **Por qué no se había visto**: el `partialize` persiste `distribuidorData` en `localStorage`. En
  máquinas de uso continuo siempre había un distribuidor de una sesión previa y el flujo funcionaba
  *de prestado*. Una máquina nueva (sin localStorage) lo dejó al descubierto. El bug existía desde
  que se escribió `handleEditar`; no fue una regresión.
- **El riesgo real no era el error visible**: con estado previo de OTRA valoración, `handleGuardar`
  escribía `guardarValoracion(distribuidorData.id, ...)` con el distribuidor equivocado, sin error
  y sin señal alguna. El fallo ruidoso era el caso afortunado.
- **Fix** (simétrico con `handleActualizarPrecios`, que ya lo hacía bien): `reabrirValoracion` recibe
  `distribuidor: Distribuidor` como tercer parámetro **obligatorio** (TS impide llamarla sin él) y lo
  setea en el `set`. `handleEditar` resuelve distribuidor + sede con `Promise.all`; si el distribuidor
  no resuelve, **no navega** al borrador y muestra `errorEditar`. La sede conserva su tolerancia a `null`.
- Motor intacto. `tsc` limpio sin `any`, `npm test` 7/7 (incl. 1.562.495). Verificado en local con
  localStorage limpio (incógnito): editar y guardar funcionan. Commit `3020a86`, desplegado.

> **Pendiente — auditoría de datos**: hay 58 valoraciones. Las editadas antes de este fix pudieron
> guardarse con el `distribuidor_id` de otra valoración vista previamente. Revisar en
> `/admin/valoraciones` comparando cliente/proyecto contra el distribuidor mostrado; priorizar las
> que tengan `updatedAt ≠ createdAt`. No corregido: primero hay que confirmar si ocurrió.

> **Deuda menor detectada**: el mensaje de `handleGuardar` dice "Falta información del distribuidor"
> para la condición `if (!usuario || !distribuidorData)`. Cuando el null es `usuario`, el mensaje
> apunta al lugar equivocado — costó dos rondas de diagnóstico. Separar los dos casos.

### 2026-06-30 — Fix selector de modalidad: respeta las banderas `acceso_*` de la sede + auditoría

**Bug:** el selector de modalidad en `cotizaciones/nueva/page.tsx` tenía **hardcodeado**
`['desarmado', 'tradicional']` y con default fijo `'desarmado'`, **sin leer** `acceso_tradicional` /
`acceso_desarmado` de la sede. Violaba la regla del diseño ("el comercial solo ve/cotiza las modalidades
habilitadas; si solo tiene una, el selector no aparece y queda fija"). Riesgo real: cotizar en una
modalidad no habilitada aplica una **lógica de descuento que no corresponde** a ese cliente.

**Fix (solo `cotizaciones/nueva/page.tsx`, motor intacto):**
- **Lista derivada de la sede:** nuevo helper `modalidadesDeSede(sede)` (mismo criterio que `sedeHabilitada`
  en `tipos-firestore.ts:226-232` y la lista de `/catalogo`). El selector mapea sobre eso, no sobre el literal.
- **Default según sede:** `useEffect` keyed en `sedeSelId` — si la modalidad actual no está habilitada
  (p. ej. el viejo default `desarmado` en una sede solo-tradicional), salta a la primera disponible.
- **Una sola modalidad → fija y sin selector:** con `length === 1` se muestra una tarjeta de solo lectura
  (mismo patrón que el selector de sede que autoselecciona si hay una).
- **Validación de respaldo** en `onSubmitEspacio`: si `data.modalidad` no está habilitada, bloquea con
  `setError('modalidad', …)`. Defensa de fondo aunque la UI ya filtre.
- **Caso sin ninguna habilitada:** mensaje ámbar "configura el acceso antes de cotizar" (en la práctica
  inalcanzable: `sedeHabilitada` ya filtra esas sedes de la lista, pero queda cubierto).

**Alcance del bug (diagnóstico):** estaba **solo** en el selector inicial. La modalidad se fija al crear y
es inmutable después (borrador, ficha, detalle solo la **leen**). Arreglar el selector cierra la entrada.

**Auditoría (solo lectura, Admin SDK — `~/Desarrollo/scripts-sueltos/auditar-modalidad-sede.mjs`):**
cruzó `modalidad` vs banderas de la sede en todo Firestore. Resultado: **153 cotizaciones, 1 anómala**,
0 finalizadas, 0 valoraciones anómalas. La anómala: **`SCA-SCA-2026-0005`** (SCALATTO STUDIO), `desarmado`
en una sede **solo-tradicional**, en estado **borrador** (no enviada → no llegó al cliente). Pendiente
manual post-deploy (ver Deuda §11): recrearla en `tradicional` y anular la vieja. El script no modifica nada.

- **Archivos:** `app/(portal)/cotizaciones/nueva/page.tsx`, `docs/ESTADO_ACTUAL.md`. Auditoría fuera del
  monorepo (`scripts-sueltos/`). **No tocados:** `packages/core` (motor, 7/7). `tsc` limpio, sin `any`.

### 2026-06-30 — Fix "Error al guardar" en especiales con campos USD `undefined` (borradores pre-deploy)

**Síntoma:** una cotización de exportación con un mueble especial fallaba al guardar con el genérico
"Error al guardar. Intenta de nuevo." — solo esa, no todas.

**Causa (confirmada):** el deploy del 2026-06-29 (commit `6e7d039`) agregó tres campos al especial
(`precioListaBase`, `monedaBase`, `tasaUsdAplicada`). Un especial agregado a un borrador **antes** de ese
deploy quedó en el carrito persistido en `localStorage` (Zustand `persist`, clave `delben-carrito`) **sin**
esos campos. Al rehidratar hoy, ese camino NO pasa por `buildEspecialDesdeSnapshot` (que sí tiene fallback),
así que los campos llegaban `undefined`; `serializarEspeciales` los pasaba directo y **Firestore rechaza
`undefined`**. El reabrir de cotizaciones ya guardadas NO estaba afectado (ese sí pasa por el snapshot con
fallback). Además el `catch` del guardado tragaba el error real (sin `console.error`).

**Tres correcciones:**
- **(1) Guard de fondo** en `serializarEspeciales` de `lib/firestore/cotizaciones.ts` y `lib/firestore/valoraciones.ts`:
  `item.precioListaBase ?? 0`, `monedaBase ?? 'COP'`, `tasaUsdAplicada ?? 0` (mismo criterio que
  `buildEspecialDesdeSnapshot`). Cierra el bug para siempre, venga el `undefined` de donde venga.
- **(2) Migración del persist** (`store/carrito.ts`): `version: 1` + `migrate` que rellena esos tres campos
  en `itemsEspeciales` viejos (v0) sin pisar los que ya existen (`??`). Sana el borrador atascado del
  comercial **sin perder su trabajo**.
- **(3) `console.error(e)`** en el `catch` del guardado (`cotizaciones/borrador/page.tsx` y
  `admin/valoraciones/borrador/page.tsx`): el mensaje al usuario sigue siendo el genérico; el error real
  ahora queda visible en consola para no volver a quedar ciegos.

- **Archivos:** `lib/firestore/cotizaciones.ts`, `lib/firestore/valoraciones.ts`, `store/carrito.ts`,
  `app/(portal)/cotizaciones/borrador/page.tsx`, `app/(portal)/admin/valoraciones/borrador/page.tsx`, `docs/ESTADO_ACTUAL.md`.
- **No tocados:** `packages/core` (motor, 7/7 incluido 1.562.495). `tsc` limpio en `apps/portal`, sin `any`.

### 2026-06-29 — Rebanada 2: moneda de sede en TODA la UI del cotizador (cierre display USD)

En sedes de exportación, la pantalla del cotizador ya **no muestra ningún monto en COP**: todo en
**US$ con 2 decimales**. En Colombia, todo sigue en COP idéntico a antes. Es SOLO display — el motor y
la magnitud no se tocaron (la Rebanada 1 ya arregló la magnitud del especial).

**Helper centralizado:** nuevo `monedaDeSede(pais)` en `lib/datos-demo.ts` (misma derivación que el
motor: Colombia → COP, cualquier otro país → USD; sin país → COP). Reemplaza los checks frágiles
hardcodeados `pais === 'Venezuela' || pais === 'USA'` (borrador `:331/:350` y la etiqueta "· COP" del
total) — ahora cualquier país de exportación funciona, no solo esos dos strings.

**Dos tipos de cambio (clave para no romper magnitud):**
- **A) Montos que YA pasan por el motor** (magnitud ya en moneda de sede): solo se cambió el formato,
  `formatCOP(x)` → `formatMoneda(x, moneda)`. Pantalla borrador completa (totales, líneas de módulo,
  herrajes, especiales, desglose por capas — se enhebró `moneda` como prop por `CarritoItemRow`,
  `HerrajeItemRow`, `EspecialItemRow`, `DetalleGrid`, `HerrajesAsociadosList`).
- **B) Precios de catálogo CRUDOS** (no pasan por el motor → hay que convertir ÷ tasa Y formatear):
  `formatMoneda(convertirMoneda(precio_cop, moneda, tasaUsd), moneda)`. Header "Ref:" del panel especial,
  herraje en `PanelConfigModulo`, "Desde…" en `PanelBusquedaModulos`, lista + staging de `PanelHerrajes`,
  y el herraje en `ficha-modulo.tsx`. NO se doble-convierte: A nunca pasa por `convertirMoneda`.

**C)** Se quitaron del panel de especiales las dos líneas de preview ("Costo Delben…" / "Precio al
cliente calculado"): el resultado se ve en la lista del carrito. El cálculo que las alimentaba
(`costoDelben`/`precioClienteCalculado`) NO quedó huérfano: `handleAgregar` lo sigue usando para construir
el ítem.

**Fuera de alcance / pendiente:** `resumen-proyecto-pdf.tsx` (`:167/:176`) sigue en `formatCOP` — es un
caso distinto (PDF de resumen de proyecto desde la lista `/cotizaciones`, cuyo tipo no carga la moneda y
podría mezclar versiones de sedes con monedas distintas). Requiere decisión aparte; NO se tocó. Los PDFs
de cotización y orden de compra ya estaban correctos (`formatMoneda(n, info.moneda)`).

- **Archivos:** `lib/datos-demo.ts` (helper `monedaDeSede`), `app/(portal)/cotizaciones/borrador/page.tsx`,
  `components/cotizador/buscador-modulos.tsx`, `components/cotizador/ficha-modulo.tsx`, `docs/ESTADO_ACTUAL.md`.
- **No tocados:** `packages/core` (motor, git vacío, 7/7), magnitud de cálculos, PDFs correctos, `resumen-proyecto-pdf`.
- `tsc` limpio en `apps/portal`, sin `any`.

### 2026-06-29 — Fix magnitud: precarga del especial-desde-referencia en USD (exportación)

**Bug:** al crear un especial a partir de un módulo de catálogo en sede de exportación, el campo
"Precio de lista Delben (USD)" se precargaba con el `precio_cop` CRUDO (pesos, ej. 254.500). Como el
flujo nuevo multiplica por la tasa antes del motor y el motor vuelve a dividir, el round-trip se cancela
y "Costo Delben" salía en magnitud-pesos (229.050 = 254.500×0,9) en vez de ~57 USD.

**Fix (SOLO magnitud, rebanada acotada):** las dos precargas del campo ahora convierten el precio de
referencia a la moneda de la sede con `convertirMoneda` (helper canónico del catálogo): en exportación
`precio_cop ÷ tasa` a 2 decimales (254.500 ÷ 4000 → `63.63`), en Colombia `precio_cop` entero tal cual.
Mismo criterio de exportación que el resto del panel (`esExportacion` / `sedeData.pais !== 'colombia'`).

Cadena confirmada (sin doble multiplicación/división): precarga `63.63` USD → panel ×4000 = 254.520 →
motor ÷4000 = 63.63 → desc 10% → ~57,27. El `precioListaBase` guardado en el snapshot es el **USD**
precargado/editado (~63.63), no el COP — coherente con "USD como fuente de verdad".

**Fuera de alcance (queda para Rebanada 2):** el display sigue usando `formatCOP` (símbolo "$" peso, sin
decimales) en el panel y en toda la pantalla del cotizador; los precios de catálogo crudos del buscador
siguen en magnitud-COP. Es un trabajo transversal de "moneda de sede en la UI", aún pendiente.

- **Archivos:** `components/cotizador/buscador-modulos.tsx` (import `convertirMoneda` + 2 precargas),
  `docs/ESTADO_ACTUAL.md`.
- **No tocados:** `packages/core` (motor, git status vacío, 7/7 incl. 1.562.495), display/formato.
- `tsc` limpio en `apps/portal`, sin `any`.

### 2026-06-29 — Muebles especiales: entrada del precio de lista base en USD (sedes de exportación)

En sedes de exportación (no Colombia) el comercial ahora **ingresa y ve el precio de lista base
del especial en USD**; en Colombia sigue en COP. El **motor NO se tocó** (7/7, caso 1.562.495 intacto):
sigue recibiendo `precio_base_cop` en COP. En exportación la conversión USD→COP (× tasa) ocurre
**antes** de `calcularItem()`; el motor luego divide por la misma tasa como siempre → el número final
es idéntico al de antes, pero el **USD ingresado pasa a ser la fuente de verdad**.

Se congelan en el snapshot, **por ítem**: `precioListaBase` (lo tecleado), `monedaBase` (`'COP'|'USD'`)
y `tasaUsdAplicada` (la `tasaUsd` del store, la misma que ya alimenta el cotizador). Campos
**opcionales** en el snapshot: los especiales VIEJOS no los traen y se muestran sin romperse con su
costo/precio ya congelado (al reconstruirlos caen a `0/'COP'/0`).

Bloqueo anti-carrera: en exportación el botón "Agregar especial" queda **deshabilitado hasta que la
tasa real cargó**, vía un flag explícito `tasaUsdCargada` en el store (lo pone `setTasaUsd`, que llaman
las páginas de borrador al resolver `getTasaUsdActual()`). NO se infiere por `tasaUsd === 4000`.

**Recálculo de especiales:** esta rebanada **deja guardados** los datos que faltaban para recalcular
(precio base + moneda + tasa), pero **NO reactiva** el recálculo en `recalcular.ts` (sigue saltándolos).
La limitación documentada queda **parcialmente desbloqueada** (datos disponibles), pendiente de activar
en una rebanada futura.

- **Archivos:** `store/carrito.ts` (tipo `ItemEspecial` + flag `tasaUsdCargada` + `buildEspecialDesdeSnapshot`),
  `components/cotizador/buscador-modulos.tsx` (panel especial: etiqueta dinámica, conversión, bloqueo, 3 campos),
  `lib/firebase/tipos-firestore.ts` (`ItemEspecialSnapshot` + `ValoracionEspecialSnapshot`),
  `lib/firestore/{cotizaciones,valoraciones}.ts` (`serializarEspeciales`), `docs/ESTADO_ACTUAL.md`.
- **No tocados:** `packages/core` (motor, git status vacío), `recalcular.ts`.
- `tsc` limpio en `apps/portal`, sin `any`. Motor 7/7.

### 2026-06-29 — Imágenes de herrajes en el buscador (3 listas), fallback a iniciales

Las tres listas de herrajes del cotizador no pintaban la miniatura, aunque el objeto `Accesorio`
trae `imagen_url` intacto desde la caché (`delben_accesorios_v1` guarda el objeto completo, sin el
recorte que sí aplica a módulos). Era un problema de **render**, no de caché. Se reusa el componente
`ModuloImagen` (que ya hace `<img>` con fallback a iniciales del nombre) en las tres listas:
buscador del carrito (`PanelHerrajes`, antes mostraba los 3 dígitos del código → ahora imagen
`size="md"`), herrajes en la ficha de módulo (`size="sm"`) y panel de ítems especiales (`size="sm"`).
El fallback ahora son **iniciales del nombre**, no el código.

- **Archivos:** `apps/portal/src/components/cotizador/buscador-modulos.tsx` (3 listas).
- **No tocados:** caché (`lib/firestore/modulos.ts`), motor `packages/core`, reglas de negocio.
- `tsc` limpio en `apps/portal`, sin `any`. Cambio solo de presentación.
- **PENDIENTE ABIERTO (datos, no render):** varios herrajes en Firestore (`/accesorios`) no
  tienen `imagen_url` poblado — ahora se nota porque se pinta la imagen real (caen al fallback de
  iniciales). Es un problema de datos/matching de imágenes, separado de este cambio de render.

### 2026-06-18 — "Actualizar precios" en VALORACIONES (paridad con cotizaciones)

Las **valoraciones** (documento interno de Delben, **SOLO COSTO DELBEN**; actor `delben_facturacion`)
ya tienen el botón **"Actualizar precios"** que existía en cotizaciones: re-lee precios de lista del
catálogo + la config de cálculo vigente (sede/descuentos/servicios/campañas/tasa) y re-corre el motor.
`tsc` limpio en `apps/portal`, sin `any`; motor `packages/core` 7/7 (intacto).

- **Refactor previo** (commit `66779d6`): se extrajo el **núcleo de recálculo por-ítem** a
  `lib/firestore/recompute-core.ts` (`recomputeItemModulo` / `recomputeItemHerraje` + `buildMotorParams`
  + los stubs de ítems sin IDs), **sin cambio de comportamiento**. `recalcularCotizacion` ahora **consume
  ese helper** y queda como pura orquestación. Es el **ÚNICO punto de recálculo por-ítem** del sistema.
- **Botón** (commit `7f22fec`): `recalcularValoracion` (`lib/firestore/recalcular-valoracion.ts`) re-lee
  catálogo + config vigente (por `valoracion.distribuidor_id` / `sede_id`) y recalcula **vía el helper
  compartido**; los especiales se arrastran (precio fijo a mano). Botón en `admin/valoraciones/[id]` **solo
  en estado `'borrador'`** (ausente en `'facturada'`). El guardado **actualiza la MISMA valoración** —
  nueva acción del carrito `cargarValoracionRecalculada` conserva `valoracionGuardadaId` (y setea
  `distribuidorData`) — no crea un doc nuevo.
- **Seguridad por rol — sin filtración de venta.** Verificado en un doc real de Firestore: el `resultado`
  guardado contiene solo `moneda / costo_tras_descuentos / servicios_subtotal1 / costo_delben / cantidad`;
  **ningún campo de venta**. La persistencia recorta vía `resultadoCosto` (`serializarItems`); no se creó
  guardado alterno que evite ese recorte. La UI del borrador solo muestra costo.

> **Deuda registrada (no bloqueante):** el recálculo corre **client-side**, así que el motor computa la
> venta en memoria del navegador de facturación aunque **no se persista ni se muestre**. El blindaje 100%
> sería calcular **server-side** y filtrar con `filtrarPorRol` antes de devolver (Opción C / deuda §1).

> **CLAVE para Push 2 (rebanada B):** cuando se corte el motor (ajuste por par categoría×subcategoría en
> desarmado), se inyecta en **`recomputeItemModulo` — un solo sitio** — y **cotizaciones + valoraciones lo
> heredan juntas y consistentes**. Ese es el objetivo del refactor de extracción.

> **Observación pendiente (config, no código):** la sede **PRADA DESING** mostró los servicios Delben y la
> gestión comercial en **0%** en una valoración recalculada. Confirmar con el dueño si es intencional (sede
> sin condiciones cargadas) o un dato a corregir.

### 2026-06-18 — Rebanada B (Push 1): adicional por par categoría × subcategoría — datos + UI, SOLO DESARMADO

Arranca la **rebanada B**: un ajuste adicional (descuento/recargo) que depende del par
(**categoría × subcategoría**), **solo en DESARMADO** (tradicional no se toca). Este Push 1 es
**puramente aditivo y NO toca el motor**: **los cálculos NO cambian todavía**. Se despliegan datos + UI
primero; el corte del motor va en el Push 2. `tsc` limpio en `apps/portal`, sin `any`. No se tocó
`packages/core` ni el cableado de cálculo.

- **Colección nueva `/ajustes_par`** con **id determinista** `{categoria_id}__{subcategoria_id}` (separador
  `__` seguro: los ids de `/categorias` y `/subcategorias` son slugs `[a-z0-9-]` o auto-ids `[A-Za-z0-9]`,
  nunca contienen `_`). Modelo **"solo excepciones"**: un par sin ajuste = **doc inexistente** (no se guarda
  `'ninguno'`). Campos: `categoria_id`, `subcategoria_id`, `tipo_ajuste` (`'descuento'|'recargo'`),
  `ajuste_pct` (0..100), `activo`, `created_at`/`updated_at` (epoch ms). Tipo `AjusteParDoc` en
  `lib/firebase/tipos-firestore.ts`.
- **CRUD** `lib/firestore/ajustes-par.ts`: `listarAjustesPar`, `listarAjustesParPorSubcategoria`,
  `upsertAjustePar` (created_at solo al crear, updated_at siempre), `eliminarAjustePar` (idempotente).
  Validación `tipo_ajuste`/`ajuste_pct` 0..100.
- **Regla** `match /ajustes_par/{id}` (read: autenticado, write: `esSuperAdmin()`), junto a `/categorias`.
  **YA publicada a mano en la consola de producción.**
- **Pantalla admin "Ajustes por categoría"** (`/admin/ajustes-par`, solo super_admin, en el nav de
  Herramientas tras "Subcategorías"): selector de subcategoría → lista de las categorías de lista activas,
  cada una con `Ninguno|Descuento|Recargo` + `%`. **Precarga real** desde `/ajustes_par`, **guardado
  global** (upsert para las que tienen ajuste, delete para las puestas en `Ninguno` → la excepción
  desaparece), validación 0..100 (clamp). Reutiliza patrones de `categorias`/`acabados`.

> **Estado intermedio INTENCIONAL**: la pantalla queda en producción y funcional, pero **el motor todavía
> NO consume estos ajustes**. Magenta en desarmado **sigue con su +12% genérico** (paso 2 actual) hasta el
> Push 2. **Cargar pares ahora NO afecta ningún cálculo.**

> **[CERRADO el 2026-09-24 — ver la entrada de esa fecha.]** El Push 2 se hizo SIN tocar el motor:
> el ajuste se resuelve en la app (`lib/ajuste-acabado.ts`) y el motor sigue recibiendo un único
> ajuste plano. Texto original del pendiente, para contexto:
>
> **Pendiente Push 2** (requiere aprobación de `packages/core`): corte del motor — **opción M1**: rama por
> modalidad en el paso 2 (tradicional usa el genérico intacto; desarmado usa el par); cableado
> (`carrito`/`recalcular`/`buscador`/`ficha`); y **persistir el adicional resuelto en el snapshot**.
> Antes del Push 2: **cargar y verificar en producción la matriz de Magenta (13 categorías)** para que el
> desarmado no quede sin adicional durante el corte.

> **Inventario de producción** (script de solo lectura `scripts/inventario-subcategorias.mjs`, ADC sin
> escritura): **7 subcategorías**, **2 con ajuste** — *Magenta* (descuento 12%, **activa**) y *DURATEX*
> (recargo 7%, **inactiva**); **13 categorías activas**.

### 2026-06-17 — Rebanada A: descuento base por categoría editable + remoción total del "premium" de subcategoría

Decisión de negocio (dueño): en DESARMADO el descuento es **uno solo, general por categoría**.
El "premium" de categoría NO representaba ninguna regla real y se **eliminó por completo** (Camino B,
opción b). El adicional real por subcategoría (ej. Magenta) se modelará en una **rebanada B** posterior
como **categoría × subcategoría** — NO se tocó nada de eso aquí. El **ajuste de subcategoría** del motor
(paso 2: `tipo_ajuste`/`ajuste_pct`, lee de `/subcategorias`) quedó **intacto**: es el cimiento de B.

`npm test` en `packages/core` → **7/7 verde** (Caso 1 desarmado/cocina = **1.562.495 intacto**; Caso 4
Magenta recargo +12% verde → prueba que el paso 2 sobrevive). `tsc --noEmit` **limpio** en `packages/core`
y `apps/portal`, sin `any`. Cambio solo de config de super_admin → **no expone costo Delben** al comercial.
`firestore.rules` de `/categorias` sin cambios (escritura ya restringida a `esSuperAdmin()`).

⚠️ **No confundir** con el OTRO `es_premium`: el de `TipoEstructuraDoc` (+`colores_premium`, selector de
color de estructura) quedó **totalmente fuera de alcance** y sigue funcionando.

- **Fase 1 — motor** (`packages/core`, con aprobación explícita): se borró el bloque override del premium
  en desarmado (`if (modelo==='desarmado' && linea_acabado.es_premium) { at='descuento'; ap=desc_premium_pct }`)
  → `at`/`ap` quedan siempre con los valores de la subcategoría. Se eliminaron los campos huérfanos
  `Categoria.desc_premium_pct` y `LineaAcabado.es_premium`. Fixtures de tests ajustados (sin cambiar
  valores esperados) + **1 test de regresión nuevo** (desarmado con subcategoría `recargo` 20% aplica el
  recargo, no un premium).
- **Fase 2 — cableado** (guiado por `tsc`): se quitó `desc_premium_pct` de los objetos `categoria` y
  `es_premium` de los `linea_acabado` construidos para el motor en `buscador-modulos.tsx`,
  `ficha-modulo.tsx`, `recalcular.ts`, `store/carrito.ts` (incl. herrajes con `0`) y `bench/persist-bench.ts`.
- **Fase 3 — doc + importador**: se eliminó `CategoriaDoc.desc_desarmado_premium_pct` (tipos-firestore),
  su cableado en `catalogo.ts` (crear/actualizar) y `datos-demo.ts`; en el importador se quitó la columna
  `premium` de `DESC_CATEGORIA`, la escritura del campo en `parser-modulos.ts`, y `desc_desarmado_premium_pct`
  de `CAMPOS_CATEGORIA` en `writer-firestore.ts`.
- **Fase 4 — `SubcategoriaDoc.es_premium`** (opción b): campo eliminado del tipo (tipos-firestore, demo) y
  de su UI en `admin/acabados/page.tsx` (badge "Premium" + checkbox "Línea premium" + estado). Objetos
  `Subcategoria` reconstruidos desde snapshot en `carrito.ts` limpiados.
- **Fase 5 — UI rebanada A** (`admin/categorias/page.tsx`, solo sección "Categorías de lista de precios",
  NO macros): input numérico **"Descuento desarmado (%)"** validado 0–100 (`clampPct`) en CREAR
  (`NuevaCategoriaInline`, antes hardcodeado a 0) y EDITAR (`CategoriaFila`, precargado del doc, incluido en
  `actualizarCategoria`). El valor también se muestra en la vista de solo lectura de cada categoría.

> **Pendiente rebanada B**: el adicional por subcategoría (categoría × subcategoría, ej. Magenta) sigue
> sin modelar. Hoy una subcategoría con `tipo_ajuste:'recargo'` aplica ese recargo plano vía el paso 2;
> el cruce con la categoría es trabajo de B.
> **Sin desplegar**: cambios solo en código (push a `main` → Netlify). No se tocaron reglas. **Sin commit
> aún** (pendiente de revisión del diff por el dueño).

### 2026-06-12 — Logo de marca en el header de la web pública (server-side) + favicons estáticos
La web institucional (apps/web) ya no toca Firestore solo vía el portal: ahora lee **directo** el
logo de marca (`config/delben.logo_url`) **server-side**, y ambas apps tienen favicon. `tsc` limpio
en apps/web y apps/portal. NO se tocó `packages/core` ni el motor.

- **firestore.rules** — se abrió lectura **pública** SOLO del doc `config/delben` (nuevo `match
  /config/delben` con `allow read: if true`, comentario "lectura pública: solo logo de marca, sin
  datos sensibles"). Escritura sigue restringida a `esSuperAdmin()`. El resto de `/config/*` conserva
  la lectura autenticada (el `match /config/{docId}` de siempre). Reglas se evalúan en OR, así que el
  doc específico no relaja la escritura. **Falta desplegar a mano en Firebase Console.**
- **apps/web/src/lib/firebase.ts** (nuevo) — init mínimo de Firebase para la web (solo `db`; sin
  Auth/Storage/Admin). Reusa la config pública `NEXT_PUBLIC_FIREBASE_*` (las mismas del portal).
  ⚠️ Hay que configurar esas env vars en el **sitio Netlify de la web** (hoy no las tiene).
- **apps/web/src/lib/logo.ts** (nuevo) — `getLogoUrl()`: lee `config/delben.logo_url` server-side,
  envuelto en `unstable_cache` con `revalidate: 3600` (1h). Si falla o viene vacío → `null` (fallback,
  nunca rompe la página).
- **apps/web/src/app/layout.tsx** — `RootLayout` ahora es `async`, hace `await getLogoUrl()` y pasa
  `logoUrl` a `SiteHeader`. + `metadata.icons` (favicon.ico / icon-512 / apple-touch-icon).
- **apps/web/src/components/site-header.tsx** — `SiteHeader({ logoUrl })` pinta `<img alt="Delben"
  className="h-8 w-auto object-contain">` si hay logo; si no, el rótulo de texto "Delben". Mismo
  tamaño/posición del diseño actual.
- **apps/portal/src/app/layout.tsx** — + `metadata.icons` (mismos favicons).
- **scripts/generar-favicons.mjs** (nuevo) — genera `favicon.ico` (16/32/48 PNG embebido),
  `apple-touch-icon.png` (180), `icon-512.png`, logo negro centrado sobre fondo blanco con margen,
  y los escribe en `public/` de web y portal. Uso: `node scripts/generar-favicons.mjs <URL-o-ruta>`.
  Pipeline validado con sharp + empaquetado .ico (file → "3 icons"). **Pendiente:** correrlo con la
  URL real del logo (no había credenciales locales para leer Firestore/Storage en esta sesión).

### 2026-06-10 — Valoración: total canónico = COSTO DELBEN antes de IVA + deja de persistir venta (cierra §1/§10)
Fallo (3) del diagnóstico. La valoración es interna de Delben: su total ahora es el **costo Delben antes
de IVA** (sin venta, sin IVA), y el doc **deja de persistir el precio de venta** (regla de oro #2). Motor
intacto (`tsc` limpio, 6/6 verde). NO se tocó el tipo compartido de cotizaciones ni sus lectores.

- **Tipos solo-costo (opción 4b)** en `tipos-firestore.ts`: `ValoracionResultadoSnapshot` (moneda,
  costo_tras_descuentos, servicios_subtotal1, costo_delben, cantidad), `ValoracionItemSnapshot`,
  `ValoracionItemHerrajeSnapshot`, `ValoracionEspecialSnapshot` (conserva `precioDelbenUnitario`; sin
  `precioClienteUnitario` ni `resultado`), y `ValoracionTotales { totalCostoDelben }`. `ValoracionDoc`
  pasa a usarlos (no más `ItemCotizacionSnapshot`/`TotalesCotizacion` de venta).
- **Total canónico**: nuevo `calcularTotalCostoDelben()` en `store/carrito.ts` (Σ costo_delben de módulos
  + herrajes asociados + herrajes sueltos + Σ precioDelbenUnitario de especiales; **sin** transporte/
  instalación fijos). `guardarValoracion` lo usa y guarda `totales = { totalCostoDelben }` (ya no depende
  de `calcularTotalesCotizacion`, que es de venta).
- **Escritura recortada (cierra §1/§10)**: los serializadores de `lib/firestore/valoraciones.ts`
  construyen el `resultado` solo-costo, **omitiendo** (patrón omit, no undefined) `distribuidor_subtotal2`,
  `precio_sin_iva`, `iva_aplicado`, `iva_monto`, `precio_final_unitario`, `subtotal_linea`, y
  `precioClienteUnitario`/`resultado` en especiales. La venta **ya no sale del servidor** en valoraciones.
- **UI migrada a costo (compat viejos+nuevos)**: lista, detalle y dashboard admin muestran
  `totalCostoDelbenDeValoracion()` (usa el campo persistido; para docs viejos lo deriva de los costo_delben
  del snapshot, nunca del `total` viejo). Detalle: titular **"Total costo Delben"**, subtotales en costo,
  **fila de muebles especiales añadida** (antes se omitían y no cuadraban con el titular), filas de
  transporte/instalación **eliminadas**, número grande por ítem/herraje en costo.
- **PDF/Excel**: conversores solo-costo nuevos en `pdf-helpers.ts` (`itemValoracionSnapshotToPDF`, etc.,
  venta en 0); `OrdenCompraPDF` y el Excel ya leían solo costo → su salida no cambia. No se degradó el lado
  de cotización.
- **Backfill** `scripts/backfill-valoraciones-costo.mjs` (Admin SDK/ADC, dry-run por defecto, `--write`):
  recalcula `totalCostoDelben` desde los costo_delben ya persistidos (sin motor/catálogo), reescribe
  `totales` y elimina la venta de cada `resultado` + `precioClienteUnitario`. **Pendiente de correr**: el
  dry-run no pudo completarse en este entorno por ADC expirada (`invalid_rapt`); requiere
  `gcloud auth application-default login` antes de ejecutarlo. NO se corrió `--write`.
- Archivos: `lib/firebase/tipos-firestore.ts`, `store/carrito.ts`, `lib/firestore/valoraciones.ts`,
  `lib/pdf-helpers.ts`, `app/(portal)/admin/valoraciones/page.tsx`, `app/(portal)/admin/valoraciones/[id]/page.tsx`,
  `app/(portal)/admin/page.tsx`, `scripts/backfill-valoraciones-costo.mjs` (nuevo).
- **Deuda §1/§10**: la mitad de valoraciones queda **cerrada** (no se persiste ni se muestra venta). Sigue
  abierta la de `distribuidor_comercial` ↔ `costo_delben` en cotizaciones (snapshot monolítico) — sin cambios.

### 2026-06-10 — Duplicar pide nombre de la copia (cotizaciones y valoraciones). `tsc` limpio, motor 6/6
Antes, "Duplicar" creaba un registro con el mismo nombre → dos indistinguibles. Ahora pide el nombre de
la copia ANTES de abrir el borrador. Mismo comportamiento en ambos flujos. Motor intacto.

- **Componente nuevo `components/cotizador/boton-duplicar.tsx`**: botón "Duplicar" + popover con input
  (patrón de `boton-reset-password.tsx`, acorde a DESIGN.md — caoba/stone, animación `aparecer`, no usa
  `window.prompt`). Input **pre-relleno** con `"<nombre actual> (copia)"`, foco + selección al abrir.
  Valida nombre no vacío (trim); si vacío, no deja confirmar. Cancelar/Escape/click-fuera cierra sin
  duplicar. `onConfirmar(nombre)` recibe el nombre elegido (con fallback al original, nunca undefined).
- **Qué campo es "el nombre" (confirmado por lectura, no asumido):**
  - *Cotizaciones*: el **espacio** (`espacio_nombre`). En la lista, las cotizaciones de un proyecto se
    agrupan y distinguen por la cabecera de espacio (la tarjeta usa el nombre del doc Proyecto, y el
    `proyectoNombre` del doc cotización no se muestra ahí). Duplicar una legacy sin `proyecto_id` ya
    fallaba en `guardarCotizacion` (requiere proyectoId), así que el caso real siempre tiene proyecto.
  - *Valoraciones*: el `proyectoNombre` (título que muestra la lista de valoraciones).
- **Store (`store/carrito.ts`)**: `copiarBorrador` y `copiarValoracion` reciben un 3er parámetro
  opcional `nuevoNombre`. `copiarBorrador` lo aplica a `espacioNombre` y **recalcula la versión contra
  ese nombre** (`getSiguienteVersion`); `copiarValoracion` lo aplica a `proyectoNombre`. Ambos con
  fallback al original si llega vacío (no reintroduce el bug de undefined). No se tocó numeración real,
  sede ni cálculo.
- **UI**: el botón inline de Duplicar en `cotizaciones/[id]/page.tsx` y `admin/valoraciones/[id]/page.tsx`
  se reemplazó por `<BotonDuplicar>`; routing al borrador idéntico al previo. Imports `Copy` y el
  `handleDuplicar` de valoraciones quedaron sin uso y se eliminaron.
- Archivos: `components/cotizador/boton-duplicar.tsx` (nuevo), `store/carrito.ts`,
  `app/(portal)/cotizaciones/[id]/page.tsx`, `app/(portal)/admin/valoraciones/[id]/page.tsx`.

### 2026-06-10 — Fix: duplicar cotización + duplicar valoración (nuevo). `tsc` limpio, motor 6/6
Dos bugs preexistentes del diagnóstico (el (3), totales inconsistentes en valoraciones, queda PENDIENTE
para otra tanda). Motor intacto.

**Fallo (1) — duplicar cotización no dejaba guardar (campo `undefined`).** `copiarBorrador` armaba el
`CotizacionInfo` **sin `version`**; al guardar, `guardarCotizacion` escribía `version: undefined` y
Firestore (`getFirestore` sin `ignoreUndefinedProperties`) rechazaba el `setDoc`.
- `store/carrito.ts`: `copiarBorrador` ahora es **async** y calcula la **siguiente versión** del espacio
  con `getSiguienteVersion` (igual que el flujo de "nueva cotización"), con fallback a `version ?? 1` si
  no hay proyecto/espacio o la consulta falla → `version` nunca queda `undefined`. La acción pasó de
  `=> void` a `=> Promise<void>`; el botón Duplicar en `cotizaciones/[id]/page.tsx` ahora hace `await`.
- `lib/firestore/cotizaciones.ts`: `guardarCotizacion` **omite** `espacio_nombre` y `version` cuando son
  `undefined` (mismo patrón omit que `clienteDireccion`). Cubre el secundario: una cotización **legacy sin
  `espacio_nombre`** ya no manda `undefined` a Firestore. NO se activó `ignoreUndefinedProperties` global
  (el diagnóstico lo desaconseja).

**Fallo (2) — duplicar valoración: no existía, se construyó.** No había `copiarValoracion`; valoraciones
solo tenía `reabrirValoracion` (editar en sitio).
- `store/carrito.ts`: nueva acción `copiarValoracion(valoracion, sede)` análoga a `copiarBorrador`: carga
  la valoración en el borrador con `valoracionGuardadaId: null` (fuerza doc NUEVO al guardar) y
  `fecha: new Date()`. **No hereda `numero_op`** (identificador único de OP: queda vacío para que
  facturación asigne uno nuevo) — se omite para no arrastrar `undefined`.
- `admin/valoraciones/[id]/page.tsx`: botón **Duplicar** (ícono `Copy`, disponible para cualquier estado),
  mismo patrón visual/routing que el de cotizaciones; `handleDuplicar` carga la sede y enruta al borrador.
  No toca la valoración original.
- Archivos: `store/carrito.ts`, `lib/firestore/cotizaciones.ts`, `app/(portal)/cotizaciones/[id]/page.tsx`,
  `app/(portal)/admin/valoraciones/[id]/page.tsx`.

### 2026-06-10 — Visor de contraseña + error honesto en endpoints del Admin SDK
Dos cambios pequeños e independientes; motor intacto (6/6 verde), `tsc` limpio.

**1. Visor mostrar/ocultar en todos los campos de contraseña.** Nuevo componente reutilizable
`components/ui/input-password.tsx` (`forwardRef`, compatible con `react-hook-form` vía spread de
`register`): botón-ojo `Eye`/`EyeSlash` de Phosphor (16px, stone-400→stone-600), `absolute` dentro
de wrapper `relative`, input con `pr-10`, `aria-label` "Mostrar/Ocultar contraseña", `tabIndex={-1}`.
Estado de visibilidad local por instancia. Solo cambia la visibilidad; no toca envío ni validación.
Aplicado en los 4 campos que no lo tenían: `components/admin/boton-reset-password.tsx` (modal
"Restablecer contraseña"), `admin/distribuidores/[id]/page.tsx` (crear usuario),
`admin/equipo/page.tsx` (crear usuario Delben), `configuracion/page.tsx` (crear usuario distribuidor).
El `login-form.tsx` ya tenía el toggle inline: se migró al componente compartido para no duplicar.

**2. Error honesto en `/api/admin/reset-password`.** Antes, la falta de credenciales del Admin SDK
(en Netlify faltan `FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY`, ver entradas 2026-06-08) afloraba
en `verifyIdToken` y se reportaba como **401 "Token inválido"** engañoso. Ahora se distingue:
inicialización del Admin SDK envuelta en su propio try/catch (CAPA 0) y clasificación del error de
`verifyIdToken` con `esErrorDeCredenciales()` (detecta "Unable to detect a Project Id", default
credentials, códigos `app/*`):
- Credenciales/inicialización → **503** "Servicio no configurado: faltan credenciales del Admin SDK".
- Token realmente inválido → **401** (sin cambios).
- Fallos inesperados aguas abajo (buscar/actualizar usuario) → **500** con el error real logueado en
  servidor (antes no se logueaba). La lógica de reseteo en sí NO cambió.
El cliente (`restablecerContrasenaUsuario`) ya propaga `data.error`, así que el 503 llega a la UI.
Mismo patrón aplicado a `/api/red` (503 ante credenciales, antes 500 genérico). `/api/catalogo` ya
no existe en el código (solo se menciona en docs); no había nada que cambiar.
- Archivos: `components/ui/input-password.tsx` (nuevo), `app/(auth)/login/login-form.tsx`,
  `components/admin/boton-reset-password.tsx`, `admin/distribuidores/[id]/page.tsx`,
  `admin/equipo/page.tsx`, `configuracion/page.tsx`, `api/admin/reset-password/route.ts`, `api/red/route.ts`.
- ⚠️ Esto NO resuelve la causa raíz del reset de contraseñas: siguen faltando las credenciales del
  Admin SDK en Netlify (deuda 2026-06-08). El cambio solo hace que el fallo sea diagnosticable.

### 2026-06-08 — Confirmado: faltan las 3 variables del Admin SDK en Netlify (portal)
Revisadas las variables de entorno del sitio del portal en Netlify: solo están las **6
`NEXT_PUBLIC_FIREBASE_*`** (config de cliente). **Faltan las 3 del Admin SDK**:
`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`. Por eso `/api/red` devuelve
**500 "Unable to detect a Project Id"**. Afecta también `/api/catalogo` y `/api/admin/reset-password`
(mismo `lib/firebase/admin.ts`).
- **Pendiente**: definir cómo inyectar las credenciales del Admin SDK en Netlify respetando la
  política de la organización sobre claves de service account.
- Mientras tanto, "Nuestra red" en la web cae a estado "Próximamente".

### 2026-06-08 — Producción: endpoints Admin SDK fallan en Netlify por falta de credenciales
Detectado en producción: los endpoints del portal que usan Firebase Admin SDK (`/api/red`, y
probablemente `/api/catalogo` y `/api/admin/reset-password`) fallan con **"Unable to detect a
Project Id"** porque faltan las credenciales del Admin SDK en las variables de entorno de Netlify
(`FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`). En local funciona vía
ADC; en Netlify no hay ADC.
- **Pendiente**: resolver la inyección de credenciales en Netlify, considerando la política de la
  organización sobre claves de service account.
- **Consecuencia visible**: la sección "Nuestra red" de la web institucional cae a su estado
  "Próximamente".

### 2026-06-05 — Descargas de la valoración: PDF + Excel (solo costo Delben)
El detalle de valoración (`admin/valoraciones/[id]/page.tsx`) no tenía forma de descargar nada.
Se agregaron dos botones: **Valoración PDF** y **Valoración Excel (.xlsx)**. Decisión del dueño:
**solo costo Delben**, nunca precio de venta al cliente ni IVA (regla de oro #2 — facturación no
ve la venta).
- **PDF**: reusa `OrdenCompraPDF` (que ya muestra costo Delben, sin venta, sin IVA) parametrizado
  con un nuevo prop `titulo` (default "Orden de Compra" → aquí "Valoración"). Nuevo
  `components/cotizador/valoracion-pdf-button.tsx`. Verificado que el layout NO renderiza ninguna
  columna de venta/IVA (solo comentarios lo mencionan).
- **Excel**: nuevo `components/cotizador/valoracion-excel-button.tsx`. **Se agregó `exceljs`** al
  `apps/portal` (aprobación de stack del dueño). exceljs se importa de forma diferida (solo al
  hacer clic) para no inflar el bundle. Columnas EXCLUSIVAMENTE de costo (Ítem, Código,
  Configuración, Cant., Costo unit., Costo subtotal) + metadatos + total costo Delben; formato de
  número por moneda (COP/USD).
- Datos vía los conversores existentes de `pdf-helpers.ts` (`itemSnapshotToPDF`, etc.). Los tipos
  *PDF traen también venta, pero PDF y Excel solo leen los campos de costo.
- ⚠️ Recordatorio §1/§10: el doc de valoración que llega al cliente **todavía contiene** la venta
  en `resultado` (el detalle hasta muestra "Total con IVA" = venta). El fix de fondo (no enviar la
  venta a facturación) sigue siendo Opción C (endpoint que filtre por rol). Estas descargas NO
  empeoran eso: solo escriben costo.
- Archivos: `orden-compra-pdf.tsx` (prop `titulo`), `valoracion-pdf-button.tsx` (nuevo),
  `valoracion-excel-button.tsx` (nuevo), `admin/valoraciones/[id]/page.tsx` (barra de descargas),
  `apps/portal/package.json` (`exceljs`). `tsc` limpio; motor intacto.

### 2026-06-05 — Número de consecutivo en el PDF de la cotización (cierra deuda §8)
El `numero_consecutivo` se guardaba y se veía en pantalla, pero NO en el PDF. Ahora se muestra
"N.º SIGLA_DIST-SIGLA_SEDE-AÑO-####" bajo el título "Cotización". `InfoPDF.numeroConsecutivo?`
(opcional; el borrador/preview no lo trae porque aún no está numerado); el detalle
(`cotizaciones/[id]/page.tsx`) lo pasa desde `cotizacion.numero_consecutivo`. Archivos:
`lib/pdf-helpers.ts`, `components/cotizador/cotizacion-pdf.tsx`, `cotizaciones/[id]/page.tsx`.
Por decisión del dueño NO va en la orden de compra a Delben, solo en la cotización al cliente.
`tsc` limpio; motor intacto.

### 2026-06-05 — Resiliencia: desacoplar el número consecutivo del guardado (Opción B)
**Causa del incidente**: guardar una cotización fallaba para TODOS con "Error al guardar".
Raíz: el guardado escribía el contador del consecutivo en la MISMA transacción que el doc,
y el permiso del contador (`match /contadores/{anio}`) entró en el commit `2959145`, que
**no se había desplegado a Firebase** (las reglas se despliegan aparte del app, que Netlify
sí auto-desplegó). Sin esa regla en producción, Firestore denegaba la escritura del contador
→ la transacción entera fallaba → nadie podía guardar. (No era sigla: el único distribuidor,
DCA, y sus 3 sedes tienen sigla.)

**Arreglo (decisión del dueño: "guardar siempre")**: se desacopló numerar de guardar en
`lib/firestore/cotizaciones.ts`.
- `guardarCotizacion` ahora **escribe el doc primero** (`setDoc`, esencial — usa la regla de
  cotización que ya existía desde antes del consecutivo) y luego asigna el número en una
  operación APARTE y **best-effort** (try/catch): si falla (reglas no desplegadas, sigla,
  permiso), la cotización YA quedó guardada y el número queda **pendiente**.
- Nueva `asignarNumeroConsecutivo(distId, proyectoId, cotId)`: idempotente (aborta si ya tiene
  número), atómica (contador +1 y número del doc en una transacción → sin duplicados ni huecos),
  deriva el año de `createdAt`. Lanza si no se puede numerar; el llamador decide si es error o
  "pendiente".
- `getCotizacion` **auto-sana**: al abrir una cotización sin número, intenta asignarlo
  (best-effort). Así, una vez desplegadas las reglas, las pendientes se numeran solas al verlas.

**Efecto**: numerar o un permiso de contador desactualizado ya **no pueden** impedir que un
comercial/costos/admin guarde. "Error al guardar" solo puede aparecer ahora por un permiso
GENUINO (p. ej. comercial sin sede asignada), no por la numeración.

**Trade-off aceptado**: bajo fallo de numeración, los números se asignan por orden de
asignación (al verlas), no estrictamente cronológico por creación → puede haber huecos o
desorden raros. El dueño priorizó "guardar nunca falla" sobre numeración perfecta.

**Paso 0 (HECHO 2026-06-05)**: el dueño publicó `firestore.rules` a mano en Firebase Console →
el contador ya tiene permiso y el número se asigna al instante. (Sin esto, con el app nuevo el
guardado igual funcionaría pero los números quedarían pendientes hasta abrir cada cotización.)

**Despliegue del arreglo**: commit `94f66a1`, **pusheado a `main` el 2026-06-05** junto con el número
en el PDF y las descargas de la valoración → Netlify auto-build. (Antes del push, el app en prod
tenía el guardado acoplado pero ya no fallaba porque las reglas del contador estaban desplegadas.)

**Verificación**: `tsc` del portal limpio (sin `any`); `packages/core` 6/6 (motor intacto).
**Pendiente C (futuro)**: guardado por endpoint servidor (Admin SDK) que además cierre la fuga
de costo Delben al comercial (deuda §1/§10).

### 2026-06-05 — Backfill de números consecutivos para las cotizaciones viejas de DCA
Las 11 cotizaciones de Del Corte Angarita (`o29oR2xWsChtrYwyGNGd`) guardadas antes del
consecutivo no tenían `numero_consecutivo`. Se numeraron con Admin SDK (ignora Security
Rules, correcto para un script de una vez). Decisiones del dueño: las 7 sin `sede_id`
(anteriores a sedes) son todas de Colombia → se les asignó `sede_id = pD2WuYjnQpYYCQ8FTc0a`;
todas con formato uniforme `DCA-COL-2026-####`; orden cronológico ascendente por `createdAt`.

- **Diagnóstico previo** (`tests/catalogo/diagnostico-consecutivos.mjs`, SOLO LECTURA):
  recorre `collectionGroup('cotizaciones')` y reporta con/sin número, agrupación por
  distribuidor/sede, casos sin `sede_id`, estado de siglas y contadores, rangos de `numero_seq`
  y de fechas. Reutilizable para futuros backfills.
- **Backfill** (`tests/catalogo/backfill-consecutivos.mjs`, dry-run por defecto, `--write` para
  aplicar): asignó `DCA-COL-2026-0001…0011` (siglas LEÍDAS del doc dist/sede, no hardcodeadas;
  aborta si no coinciden con DCA/COL). Resultado: 7 viejas → 0001–0007 (+ `sede_id`), 4 con sede
  → 0008–0011. Escritura todo-o-nada en un batch (11 updates + contador). Idempotente
  (segunda corrida: 0 a numerar). Aborta si el contador ya tuviera `ultimo > 0`.
- **Contador** `distribuidores/o29oR2xWsChtrYwyGNGd/sedes/pD2WuYjnQpYYCQ8FTc0a/contadores/2026`
  creado con `ultimo = 11`. La próxima cotización nueva por el SDK cliente escribirá 11→12
  (paso +1), cumpliendo el constraint de `firestore.rules`. No se tocó el motor, ni las reglas,
  ni `guardarCotizacion`.

> Pendiente relacionado (deuda §8): el número de consecutivo aún NO se muestra en el PDF
> (`cotizacion-pdf.tsx`), requisito previo al deploy del consecutivo.

### 2026-06-04 — Rendimiento: primera tanda (throttle persist, caché herrajes, waterfall, memo)
Cuatro mejoras de rendimiento del cotizador, sin tocar el motor (`packages/core`)
ni reglas de negocio. Diagnóstico previo en sesión aparte.

1. **Throttle de la escritura de `persist`** (`store/carrito.ts`): el persist
   serializaba TODO el carrito a localStorage en cada `set`, incluido cada tick de
   cantidad. Ahora un storage custom (`crearAlmacenThrottled`) difiere 400ms las
   escrituras de alta frecuencia (las tres acciones `cambiarCantidad*`, envueltas en
   `conPersistenciaDiferida`) y escribe de inmediato el resto (agregar/eliminar/
   guardar/reabrir). Flush en `beforeunload`/`pagehide` para no perder el último
   cambio diferido. Mismo `partialize` (no cambia QUÉ se persiste, solo CUÁNDO).
   Medición (store+persist, carrito 25 ítems, sin render React): subir cantidad ±0,5
   pasó de **0,22 ms → 0,02 ms media (~11×)**; agregar ítem se mantiene en ~0,5 ms
   (esperado: sigue siendo escritura inmediata).
2. **Caché de accesorios + recorte del blob de módulos** (`lib/firestore/modulos.ts`):
   los 447 herrajes ahora se cachean en localStorage (`delben_accesorios_v1`, TTL 24h),
   ya no se re-descargan en cada sesión/pestaña. El blob de módulos (`delben_modulos_v2`)
   ya NO guarda `imagen_url` ni `search_keywords` en disco: `search_keywords` es
   redundante con el nombre (la búsqueda matchea contra `normalizar(nombre)`) y
   `imagen_url` son URLs largas de Storage que arriesgan la cuota. La caché en memoria
   conserva el objeto completo; al rehidratar desde disco, `imagen_url`→null (miniatura
   con fallback de iniciales) y `search_keywords`→[] (búsqueda intacta).
3. **`getLogoDelben` fuera del waterfall + `?pid=` al guardar**
   (`cotizaciones/[id]/page.tsx`, `cotizaciones/borrador/page.tsx`): el logo de Delben
   ya no espera a que resuelva la cotización (no depende de ella). El `push` tras
   guardar ahora incluye `?pid=` para leer el doc directo y no caer al fallback que
   escanea todo el tenant. (La fila legacy sin `proyecto_id` SÍ debe usar el fallback;
   se deja como está, es correcto por diseño.)
4. **`React.memo` + `useCallback` en filas del carrito** (`cotizaciones/borrador/page.tsx`):
   `CarritoItemRow`/`HerrajeItemRow`/`EspecialItemRow` memoizadas; los handlers pasan
   referencias estables (acciones del store + `toggleExpandido` con `useCallback`) y la
   firma cambió a basada en `id`. Cambiar la cantidad de un ítem ya no re-renderiza las
   demás filas. Sin cambios de lógica.

Pendiente (no se hizo, queda para revisión): #5 recálculo N+1, #6 búsqueda
server-side por categoría, #7 TanStack Query. Herramienta de medición reproducible
en `apps/portal/bench/` (no se incluye en el build; bundle vía esbuild).
Archivos: `store/carrito.ts`, `lib/firestore/modulos.ts`,
`cotizaciones/[id]/page.tsx`, `cotizaciones/borrador/page.tsx`, `apps/portal/bench/*`.

### 2026-06-04 — Número consecutivo de cotización (anti-duplicados blindado)
Identificador para contratos: `SIGLA_DIST-SIGLA_SEDE-AÑO-####` (ej. PIE-BOG-2026-0001).
- **Consecutivo por distribuidor + sede + año**, reinicia el 1 de enero (contador por año).
- **Anti-duplicados:** contador en `distribuidores/{id}/sedes/{sedeId}/contadores/{anio}` (`ContadorDoc`),
  incrementado en `runTransaction` junto con la escritura del doc de cotización (todo o nada). Firestore
  reintenta ante concurrencia → sin duplicados; transacción atómica → sin huecos. Regla con **constraint +1**
  (`create` exige `ultimo==1`, `update` exige `ultimo==prev+1`) que blinda contra reinicios/saltos por SDK.
- **Asignación al PRIMER `guardarCotizacion`** (no al borrador en memoria, no en re-guardados:
  `actualizarCotizacion` no toca el número).
- **Siglas explícitas** (`DistribuidorDoc.sigla`, `SedeDoc.sigla`), las define el super_admin, editables al
  crear y editar (UI en `admin/distribuidores/nuevo` y `[id]`). **Si falta alguna, la transacción aborta**
  (`SiglaFaltanteError`) sin consumir número y muestra mensaje al comercial. Las siglas se guardan en MAYÚSCULA.
- **Snapshot:** `CotizacionDoc.numero_consecutivo/numero_seq/numero_anio` (opcionales). **Cotizaciones
  existentes NO se renumeran** (se quedan sin número; solo las nuevas lo llevan). Se muestra en detalle y lista.
- **Seguridad:** la `sigla` del distribuidor y de la sede quedan **bloqueadas para el distribuidor_admin**
  (solo super_admin las edita) — en el distribuidor por field-lock (`distribuidor_admin` sí escribe el doc para
  su logo, así que no se pudo restringir todo a super_admin); en la sede, sumando `sigla` a la lista de campos
  fijados. El contador no tiene datos sensibles (regla #2 intacta).
- **DEPLOY (NO hoy):** `firebase deploy --only firestore:rules` **debe ir primero o junto con el app** (la
  transacción escribe el contador; sin la regla desplegada el guardado fallaría). Luego configurar las siglas
  de los distribuidores/sedes activos (por la UI nueva, o manualmente en Firebase Console antes del app deploy
  para que no haya ventana sin número). Hasta que estén configuradas, guardar muestra el `SiglaFaltanteError`.
- Archivos: `tipos-firestore.ts`, `lib/firestore/cotizaciones.ts`, `firestore.rules`,
  `admin/distribuidores/{nuevo,[id]}/page.tsx`, `cotizaciones/borrador/page.tsx`, `cotizaciones/[id]/page.tsx`,
  `cotizaciones/page.tsx`. tsc limpio; el motor no se tocó.

### 2026-06-04 — PDFs: moneda real, IVA real, totales esenciales, marca correcta (display)
Cierra el pendiente que dejó la tanda de IVA. Solo display; no toca el motor.
1. **Moneda real:** los PDFs formatean con la moneda del snapshot (USD en exportación) vía nuevo
   `formatMoneda(n, moneda)`; se acabó el `formatCOP` hardcodeado. `InfoPDF` lleva `moneda`.
2. **IVA real:** el % se deriva de los renglones (`ivaSubtotal`/base gravada), no "19%" fijo. En
   exportación con IVA de sede muestra ese %; donde el IVA es 0 no se muestra la línea. Se agregó
   `ivaSubtotal` (IVA del renglón = `iva_monto × cantidad`) a `ItemPDF`/`HerrajePDF`/`EspecialPDF`
   (esto además corrige un bug latente: el IVA del total no multiplicaba por cantidad).
3. **Totales Opción A:** bloque reducido a lo esencial. Cotización (COP y exportación) = Subtotal/IVA/Total.
   Orden de compra = **Subtotal/Total SIN IVA en todos los casos** (Colombia y exportación por igual; es el
   costo de fábrica Delben al distribuidor, nunca lleva IVA — confirmado con el dueño). Se quitaron las líneas
   redundantes (muebles especiales, herrajes de módulos vs sueltos, transporte/instalación).
4. **Pie:** se quitó "Cotización generada por Plataforma Delben · Precios en COP con IVA" SOLO de la
   cotización al cliente (queda la paginación). La orden de compra (interna) conserva su pie y marca Delben.
5. **Marca:** la cotización al cliente muestra logo/nombre del **distribuidor** (nunca "DELBEN" ni el
   tagline). `InfoPDF.distribuidorNombre` se usa como fallback cuando no hay logo.
- Archivos: `lib/datos-demo.ts` (`formatMoneda`), `lib/pdf-helpers.ts` (InfoPDF + `ivaSubtotal` + converters),
  `components/cotizador/{cotizacion-pdf,orden-compra-pdf}.tsx`, `cotizaciones/borrador/page.tsx`,
  `cotizaciones/[id]/page.tsx`. tsc limpio.

### 2026-06-04 — Regla de negocio: IVA por sede (cualquier país), reemplaza "exportación sin IVA"
- **Cambio confirmado con el dueño:** el IVA se aplica según el `iva_pct` que el distribuidor
  configura por sede, en CUALQUIER país (Colombia y exportación por igual; `iva_pct = 0` → sin IVA).
  Ya NO existe "solo Colombia lleva IVA". Reemplaza `DISENO_SISTEMA.md §2`.
- **Motor (`packages/core/motor-calculo.ts`):** una línea — `ivaAplicado = esColombia && u.iva > 0`
  → `ivaAplicado = u.iva > 0`. **La moneda/conversión a USD NO se tocó** (sigue dependiendo del país).
  La rama Colombia es idéntica (el caso **1.562.495 no se movió**). Único comportamiento que cambia:
  exportación con `iva_pct > 0` ahora SÍ cobra IVA.
- **Test (`packages/core`):** el Caso 3 (antes "exportación USA sin IVA → 328,26 USD") se reemplazó por
  exportación **Venezuela / IVA sede 16% / USD** → `precio_sin_iva` 328,26 (cadena pre-IVA idéntica),
  `iva_monto` 52,52, `precio_final` **380,78 USD**. `npm test` en `packages/core`: **6/6 verde**
  (1.562.495 y los otros 3 caminos Colombia intactos; `filtrarPorRol` intacto).
- **Docs:** actualizados `DISENO_SISTEMA.md` (§1 sedes y §2 motor), `CLAUDE.md`, este doc (tabla de
  validación) y `CASOS_PRUEBA_MOTOR.md`. La copia histórica `docs/_referencia_codigo/motor_calculo.ts`
  se dejó con nota "(regla superada 2026-06-04)".
- **Cotizaciones guardadas:** NO se alteran — el `resultado` se guarda como números congelados; el cambio
  solo afecta cotizaciones **nuevas** o **recalculadas** ("Actualizar precios"). Las de exportación viejas
  siguen sin IVA tal como se guardaron. (Nota: `reconstruirResultadoEspecial` en las vistas detalle conserva
  la regla vieja para reconstruir desgloses de especiales históricos — correcto por fidelidad; deuda de
  lógica duplicada.)
- **UI:** etiqueta engañosa "Total con IVA" → **"Total final"** en borrador y detalles de cotización
  (`cotizaciones/borrador`, `cotizaciones/[id]`, `admin/cotizaciones/[distribuidorId]/[id]`).
- **Operativo:** el motor solo cobra IVA en exportación si la sede tiene `iva_pct > 0` configurado; el default
  al crear sede sigue sembrando 0 en export (por decisión: el distribuidor configura el real). Verificar las
  sedes de exportación reales (ej. Venezuela) tras el cambio.
- **PENDIENTE (siguiente tanda):** arreglar el PDF (`cotizacion-pdf.tsx`) — moneda USD + IVA reales del
  snapshot ("IVA 19%" y `formatCOP` hoy hardcodeados). NO se tocó en esta tanda.
- Archivos: `packages/core/src/motor-calculo.ts`, `packages/core/src/__tests__/motor-calculo.test.ts`,
  `docs/{DISENO_SISTEMA,ESTADO_ACTUAL,_referencia_codigo/CASOS_PRUEBA_MOTOR,_referencia_codigo/motor_calculo}`,
  `CLAUDE.md`, `cotizaciones/borrador/page.tsx`, `cotizaciones/[id]/page.tsx`, `admin/cotizaciones/[distribuidorId]/[id]/page.tsx`.

### 2026-06-04 — Seguridad: `delben_facturacion` veía el dashboard del super_admin con precios de venta
- **Síntoma:** facturación caía en `/admin` (dashboard super_admin) y veía "Volumen cotizado" (~$332M),
  "Cotizaciones recientes" con montos por proyecto/cliente y accesos rápidos de admin. Esos montos son
  **precio de venta al cliente final** (`totales.total` = Σ `precio_final_unitario`), dato prohibido para
  ese rol (regla de oro #2).
- **Causa raíz (3 capas):** (A) la home redirige a facturación a `/admin`; (B) `admin/page.tsx` y
  `admin/cotizaciones/page.tsx` no gateaban por rol; (C) **la regla del `collectionGroup('cotizaciones')`
  incluía `esFacturacionDelben()`** → el backend entregaba el doc completo (con precio de venta). Falla de
  backend, no solo UI. El cambio de hoy (dar lectura de `distribuidores` a facturación) **destapó** la fuga:
  antes, el `Promise.all` del dashboard rechazaba al pedir `distribuidores` (denegado) y enmascaraba los
  datos; al permitir `distribuidores`, resolvió y los montos se renderizaron.
- **Arreglo B (backend, fuga real):** se quitó `esFacturacionDelben()` de los 3 reads de cotizaciones en
  `firestore.rules` (collectionGroup + cotizaciones legacy + cotizaciones anidadas en proyectos). Facturación
  ya no lee cotizaciones de distribuidores ni por SDK ni por URL. **Se conservó** su acceso a valoraciones,
  distribuidores (selector de sede) y sedes/historial.
- **Arreglo A (UI/routing):** `admin/page.tsx` y `admin/cotizaciones/page.tsx` ramifican por rol; para
  facturación **no se llama** a `getCotizacionesTodas()` (evita el permission-denied que volvería a romper el
  `Promise.all` en silencio) y se redirige a `/admin/valoraciones`.
- **Pendiente operativo:** desplegar reglas — `firebase deploy --only firestore:rules` (lo corre el dueño).
- **Estructural:** esto cierra la mitad **facturación↔precio de venta** del problema de fondo. La otra mitad
  (**deuda §1: `distribuidor_comercial`↔`costo_delben`**) sigue **abierta** y comparte la misma causa raíz:
  snapshot de cotización monolítico (costo + venta en un doc legible entero) con separación solo visual. La
  solución sistémica de ambas es la **Opción C** (separar campos costo/venta en otro doc/colección, o servir
  cálculos por endpoint que filtre por rol como `/api/catalogo`).
- Archivos: `firestore.rules`, `app/(portal)/admin/page.tsx`, `app/(portal)/admin/cotizaciones/page.tsx`.

### 2026-06-04 — Valoraciones: campo "N.º de OP" (Orden de Producción)
- Nuevo campo `numero_op` en las valoraciones internas de `delben_facturacion`: texto libre
  alfanumérico, uno por valoración, lo escribe facturación. **Obligatorio al crear** (validación
  Zod en `/admin/valoraciones/nueva`), **opcional en el tipo** (`ValoracionDoc.numero_op?: string`)
  para no romper la lectura de valoraciones guardadas antes de esto (las viejas no lo tienen y abren
  sin problema). Dato interno de referencia: **NO va en ningún PDF**.
- Flujo: viaja por `CotizacionInfo.numeroOp` (nueva → store → `guardarValoracion`); editable en el
  borrador (la superficie de "Editar" que ya existía) vía nueva acción `actualizarNumeroOp`, y
  persistido también por `actualizarValoracion`. Editar una valoración vieja permite backfillear su OP.
  `reabrirValoracion` restaura el OP al editar.
- Se muestra en la lista (`· OP …` bajo el cliente) y en el detalle (línea "OP:" en el encabezado).
- No se tocó el motor ni la seguridad por rol (facturación escribiendo en su propio flujo; no expone nada).
- Archivos: `lib/firebase/tipos-firestore.ts`, `store/carrito.ts`, `lib/firestore/valoraciones.ts`,
  `app/(portal)/admin/valoraciones/{nueva,borrador,[id]}/page.tsx`, `app/(portal)/admin/valoraciones/page.tsx`.

### 2026-06-04 — Fix: `delben_facturacion` no veía selectores de distribuidor/sede al valorar
- **Síntoma:** en `/admin/valoraciones/nueva`, facturación no veía el selector de distribuidor ni el de sede.
- **Causa raíz:** al introducir sedes (2026-06-02) se agregó `esFacturacionDelben()` a la lectura de
  `sedes` en `firestore.rules`, pero **no** a la del padre `distribuidores`. `getDistribuidores()` (list query)
  quedaba en permission-denied para facturación → lista vacía → sin distribuidor seleccionable, el selector de
  sede (gated por el distribuidor) nunca aparecía. Agravado por falta de `.catch` en la página (fallo mudo).
- **Arreglo:** (1) `firestore.rules` — `distribuidores` read ahora incluye `esFacturacionDelben()` (el doc es
  identitario, sin precio de venta; completa lo que ya tenía `sedes`). (2) `valoraciones/nueva/page.tsx` —
  `.catch` + banner de error y estado vacío (el fallo deja de ser mudo).
- **Pendiente operativo:** desplegar reglas — `firebase deploy --only firestore:rules` (lo corre el dueño).
- **Regla de oro:** el borrador de valoración solo muestra costo Delben (no precio de venta); el arreglo no
  expone precios. Matiz registrado en deuda técnica §1: `precio_final_unitario` se persiste en `resultado`
  de las valoraciones (no se muestra, pero queda almacenado) — no se arregla ahora.
- Archivos: `firestore.rules`, `app/(portal)/admin/valoraciones/nueva/page.tsx`.

### 2026-06-03 — Consolidación de la documentación
- Se unificaron los documentos del repo para reducir desorden: el changelog del
  README se movió a esta bitácora; `RESUMEN_PROYECTO_COMPLETO.md` se absorbió en
  "Deuda técnica y riesgos" y el estado por rebanadas; `REBANADA_SEDES.md` se volcó
  en `DISENO_SISTEMA.md` (§1 Sedes, §3 datos) + la sección de sedes de este doc;
  `LEEME.md` y `_LEEME.md` se retiraron (su contenido vivo ya está en `CLAUDE.md`).
- Toda la documentación de lectura quedó en `docs/`; en la raíz solo permanecen los dos
  archivos con función técnica: `CLAUDE.md` (lo lee Claude Code automáticamente desde la
  raíz) y `README.md` (portada del repo). `PRODUCT.md` y `DESIGN.md` se movieron a `docs/`,
  y los archivos de referencia sueltos a `docs/_referencia_codigo/`.
- Documentos resultantes: raíz → `CLAUDE.md`, `README.md`; `docs/` → `DISENO_SISTEMA.md`,
  `ESTADO_ACTUAL.md`, `PRODUCT.md`, `DESIGN.md`, `_referencia_codigo/` (casos del motor +
  motor de referencia + spec del importador + prototipo).

### 2026-06-02 — Sedes por distribuidor + catálogo de consulta de precios
- **Sedes**: las condiciones de cálculo pasan del distribuidor a `sedes/{id}` (país,
  accesos, capa Delben, universo). El super_admin crea/edita sedes (capa Delben) y el
  distribuidor_admin configura el universo por sede. El cotizador, la persistencia y
  las vistas Delben arrastran `sede_id`. Aislamiento por sede en `firestore.rules`. El
  motor no se tocó (1.562.495 intacto). Ver sección "Sedes por distribuidor" arriba.
- **Catálogo `/catalogo`**: módulos y herrajes con precio lista − descuento por
  modalidad; el costo se calcula y filtra server-side (`/api/catalogo` con Admin SDK):
  el comercial no lo recibe. Ver "Catálogo de consulta de precios" arriba y
  `tests/catalogo/SEGURIDAD.md`.
- Archivos: ver las dos secciones "qué se construyó" correspondientes.

### 2026-06-01 — Desglose de cotización guardada: especiales fundidos + fix de utilidad
- Síntomas en el detalle guardado (no en el carrito): "Utilidad (margin)" mostraba ~$5; el "Precio base" no incluía los muebles especiales; aparecía una línea suelta "Muebles especiales" confusa. El total final SÍ era correcto.
- **Bug de utilidad:** en `calcularDesglose` la utilidad se calculaba como `distribuidor_subtotal2 − universo_aditivo`, pero `universo_aditivo` era idéntico a `distribuidor_subtotal2` → ≈0. Corregido a `precio_sin_iva − distribuidor_subtotal2`. (Era solo de visualización; el total nunca dependió de esto.)
- **Especiales fundidos en el desglose (incl. costo Delben y utilidad):** cada mueble especial nuevo guarda su `resultado` del motor; `calcularResumenTotal` lo descompone por capas igual que un módulo. Para los especiales **viejos** (sin `resultado`), `reconstruirResultadoEspecial()` reconstruye la descomposición desde su costo Delben unitario + parámetros del distribuidor. Desaparece la línea suelta "Muebles especiales" del desglose por capas.
- Archivos: `lib/firebase/tipos-firestore.ts`, `store/carrito.ts`, `components/cotizador/buscador-modulos.tsx`, `lib/firestore/cotizaciones.ts`, `valoraciones.ts`, `cotizaciones/[id]/page.tsx`, `admin/cotizaciones/[distribuidorId]/[id]/page.tsx`.

### 2026-06-01 — Muebles especiales pasan por el motor completo (costo consistente con el catálogo)
- Síntoma: el costo total a Delben salía **más bajo** en cotizaciones con muebles especiales. Causa: los especiales solo restaban el descuento, pero NO sumaban los servicios Delben que sí incluye un módulo normal en su `costo_delben`.
- Fix: el panel de especiales ahora llama a `calcularItem()` (el motor validado) con el precio de lista como `precio_base_cop` y `tipo_item: 'mueble'`. El costo del especial queda **idéntico** al de un módulo del catálogo con el mismo precio de lista.
- Decisión confirmada con el dueño: "motor completo" (reemplaza la decisión previa de "lista − descuento").
- **Limitación conocida:** "Actualizar precios" no recalcula los especiales (guardan su costo/precio unitario, no el precio de lista base).
- Archivo: `components/cotizador/buscador-modulos.tsx`.

### 2026-05-30 — Fix crítico: un único total consistente en carrito, lista, PDF cotización y orden de compra
- **Causa raíz:** el total se calculaba con tres fórmulas distintas. **Solución:** función única `calcularTotalesCotizacion()` en `store/carrito.ts` (fuente de verdad del total). La usan la pantalla del carrito, `guardar()` y `guardarValoracion()`. Los PDFs derivan el mismo total.
- **Muebles especiales** ahora se persisten en Firestore (`itemsEspeciales`), sobreviven al refresco, se restauran al reabrir/copiar/recalcular, y aparecen en el PDF de cotización (precio cliente) y en la orden de compra (costo Delben). La orden de compra NO incluye transporte/instalación fijos.
- **Pendiente operativo:** cotizaciones guardadas ANTES de este fix conservan su total viejo; para corregirlas, abrir → "Actualizar precios" → guardar.
- Archivos: `lib/firebase/tipos-firestore.ts`, `store/carrito.ts`, `lib/firestore/{cotizaciones,valoraciones,recalcular}.ts`, `lib/pdf-helpers.ts`, `components/cotizador/{cotizacion-pdf,orden-compra-pdf,cotizacion-pdf-button,orden-compra-pdf-button}.tsx`, `cotizaciones/{borrador,[id]}/page.tsx`, `admin/cotizaciones/[distribuidorId]/[id]/page.tsx`.

### 2026-05-30 — Fix: el costo de muebles especiales ahora aplica el descuento del distribuidor
- Antes, "Precio Delben al distribuidor" se usaba tal cual como costo (sin descuento), inflando el costo y el precio al cliente. Ahora el campo es **"Precio de lista Delben (antes de descuento)"** y el costo real = lista × (1 − `descuento_muebles_pct`). (Esta decisión fue reemplazada el 2026-06-01 por "motor completo".)
- Archivo: `components/cotizador/buscador-modulos.tsx`.

### 2026-05-29 — Polish pass: shimmer consistente, stagger cap, page title, DESIGN.md sincronizado
- `SkeletonProyectoCard` migrado de `animate-pulse` a `.skeleton`. Stagger cap a 5 ítems (`Math.min(i, 4) * 40ms`). `h1 "Proyectos"` corregido a `text-2xl`. DESIGN.md sincronizado con los valores de animación actuales.
- Archivos: `cotizaciones/page.tsx`, `cotizaciones/borrador/page.tsx`, `valoraciones/borrador/page.tsx`, `DESIGN.md`.

### 2026-05-29 — Design engineering: correcciones de animación (Emil Kowalski)
- `aparecer` 500ms → 200ms, `translateY(10px)` → `5px`. `aparecer-lento` eliminado. `shimmer` `ease-in-out` → `linear`. `FichaModulo` panel lateral: `animate-deslizarse-derecha`. `transition-all` → `transition-colors` en inputs/selects. `prefers-reduced-motion` añadido. Nuevo keyframe `deslizarse-derecha`.
- Archivos: `tailwind.config.ts`, `globals.css`, `ficha-modulo.tsx`, `buscador-modulos.tsx`.

### 2026-05-29 — Design polish: 7 mejoras de UI (caoba, divide-y, shimmer, stagger, nav, empty states)
- Color caoba en CTAs primarios; cards → `divide-y` en borrador; shimmer en skeletons; stagger en listas; nav con indicador de ruta activa (`border-b-2 border-caoba-500`); avatar de usuario; empty states con jerarquía.
- Archivos: `tailwind.config.ts`, `globals.css`, `nav-portal.tsx`, `cotizaciones/page.tsx`, `cotizaciones/borrador/page.tsx`, `valoraciones/borrador/page.tsx`, `buscador-modulos.tsx`, `ficha-modulo.tsx`.

### 2026-05-29 — UX: mejoras al cotizador (observaciones, staging herrajes, costos unitarios)
- Observaciones visibles en la fila del carrito; staging de herrajes en el buscador antes de confirmar; costo unitario por ítem para roles con acceso a costo cuando la cantidad > 1.
- Archivos: `buscador-modulos.tsx`, `cotizaciones/borrador/page.tsx`, `valoraciones/borrador/page.tsx`.

### 2026-05-28/29 — Fixes de fecha al rehidratar el store
- Al rehidratar desde localStorage, `fecha`/`cotizacionInfo.fecha` quedaba como string ISO; el motor llamaba `.getTime()` y fallaba. Solución: `new Date(...)` en los puntos donde se construye `motorBase` / payload de herrajes y al duplicar.
- Archivos: `store/carrito.ts`, `lib/firestore/cotizaciones.ts`.

### 2026-05-28 — Cantidades decimales en todos los campos
- Soporte decimal en todos los controles de cantidad (herrajes, especiales, store): botones ±0.5, input editable, mínimo 0.1.
- Archivos: `carrito.ts`, `buscador-modulos.tsx`, `cotizaciones/borrador/page.tsx`.

### 2026-05-27 — Arreglos solicitados por Cindy
- Correcciones varias en UI/UX del cotizador según revisión interna.

### 2026-05 — Hitos previos
- **Resumen de proyecto PDF**: PDF consolidado con versiones seleccionadas desde `ProyectoCard`.
- **Design polish pass**: `PRODUCT.md` y `DESIGN.md` creados; skeletons, stagger, nav activo, home distribuidor.
- **Valoraciones internas** (`delben_facturacion`): colección `valoraciones/`, 4 páginas `/admin/valoraciones/*`, Security Rules.
- **Mejoras transversales (R6)**: Security Rules con aislamiento por tenant, tasa USD con historial, historial de condiciones, categoría en cotización, costos fijos transporte/instalación, desglose por ítem.

### 2026-04 — Multi-tenant y cotizador conectado (Rebanada 3) / Catálogo en Firestore (Rebanada 2)
- R3: panel de distribuidores y gestión de usuarios por tenant; cotizador conectado a Firestore (módulos, precios, herrajes); deduplicación por variantes; herrajes asociados en la ficha.
- R2: panel admin de importación desde Excel (idempotente); ~2.076 módulos + ~447 herrajes; imágenes en Storage con matching automático.
### 2026-06-24 — Corrección de emails mal escritos en Auth + Firestore (2 usuarios)
Fernando había creado dos usuarios con el correo de autenticación mal escrito. Firebase Console no
permite editar el email desde la UI, así que se corrigió vía Admin SDK con script suelto de
mantenimiento (fuera del monorepo, no versionado).

Correcciones aplicadas (el uid NO cambia → rol, sede y distribuidor intactos):
- `nanaquizena@hotmail.com` → `naziraquizena@quivanni.com`  (uid 6FkZLSmvbDREZauw6gkEtkH76eT2)
- `lindakarq@gmail.com`     → `linda.arq@gmail.com`          (uid GFfD1OBR6aXbvFSaKOXV7mUq5fg1)

Cada caso actualizó DOS lugares: `auth().updateUser(uid, { email })` + el campo `email` del doc
`usuarios/{uid}` en Firestore (Auth y Firestore son fuentes separadas; el primero no toca el segundo).
Script con patrón dry-run → --write; validó existencia en Auth y ausencia de colisión
(`email-already-exists`) antes de escribir. Corrido local con ADC apuntando a `delben---web`.
Motor intacto (no se tocó). Pendiente operativo: que ambas personas reentren con el correo nuevo
(la contraseña no cambió).

Nota: `linda.arq@gmail.com` y `lindakarq@gmail.com` son el mismo buzón físico (Gmail ignora puntos),
pero para Firebase Auth son logins distintos — el cambio sí tiene efecto en el string de acceso.

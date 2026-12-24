# Informe de pendientes del backend

**Revalidado:** 21 de diciembre de 2026, 11:38 (hora local)
**API revisada:** `https://contabilidadapi.orohotelboutique.com`
**Alcance:** endpoints referenciados por las pantallas de compras, contabilidad, ventas y tributación del frontend. Las pruebas fueron de solo lectura (`GET` y `OPTIONS`); no se enviaron altas, modificaciones ni eliminaciones.

## Resumen ejecutivo

Tras la actualización del backend, las rutas principales de compras, retenciones, pagos, unidades e impuestos ya responden. En esta revalidación permanecen errores `500` en ventas y bancos, y `404` en los reportes de saldos mensuales y ATS.

Mientras esos servicios no estén disponibles, el dashboard de compras y el resumen tributario muestran su estructura con cero para los datos no cargados. Un cero en esas pantallas puede significar “endpoint no disponible”, no necesariamente que no existan registros.

## Actualización: asiento contable al guardar compras

El frontend ahora genera el asiento después de guardar la cabecera, los detalles, los pagos y las retenciones, antes de marcar la compra como `grabado`. Usa `POST /contabilidad/nrodocumento/` y luego `POST /contabilidad/asientos_diario_list/` y `/contabilidad/asientos_detalle_list/`; el documento contable se toma de `documento_con`.

El endpoint `/contabilidad/asiento_automatico/` no respondió durante la comprobación (`404`), por eso el frontend utiliza las rutas manuales existentes. Para los casos sin cuenta asignada se usan cuentas predeterminadas verificadas en el plan contable: productos `5020226`, IVA pagado `101050401`, retención FTE `201070112`, retención IVA `201070121` y proveedores por pagar `201030101`. La cuenta de pago configurada se registra al Haber; retenciones y saldos pendientes también se registran al Haber para balancear el asiento.

La pantalla cargó correctamente y la construcción/pruebas locales pasaron; todavía no se creó una compra ni un asiento real, así que falta validar la persistencia integral en un entorno de prueba controlado. Las rutas manuales no ofrecen una transacción atómica; el frontend identifica el asiento por el ID de compra y puede continuar detalles faltantes en un reintento.

## Revalidación más reciente

| Endpoint | Resultado observado | Campos/observación |
|---|---:|---|
| `GET /compras/Factura_compra_list/` | `200`, lista vacía | `OPTIONS` confirma el contrato completo de cabecera, incluidos `estado_compra` y `estado_retencion`. No hay registros para probar un ejemplo de lectura. |
| `GET /compras/Detalle_compra_list/` | `200`, lista vacía | `OPTIONS` publica campos de producto, impuestos y retenciones. |
| `GET /compras/FormaPago_compra_list/` | `200`, lista vacía | La ruta responde; no hay pagos registrados en la respuesta. |
| `GET /compras/Tipo_retencion_list/` | `200`, 29 registros | Incluye `tipoimpuesto`; los valores observados son `fte` e `iva`, con `porcentaje`. |
| `GET /configuraciones/codigo_impuesto_list/` | `200`, 3 registros | Incluye `nombre_impuesto`, `por_impuesto`, `codigo_imp`, `cod_porcentaje`, `desde` y `hasta`; ofrece los códigos IVA vigentes por fecha. |
| `GET /productos/saldos_contable_list/` | `200`, 10 registros | Incluye `id`, `nombre`, `descripcion`; resuelve el catálogo de unidades usado por compras. |
| `GET /contabilidad/formas_pago_list/` | `200`, 5 registros | Incluye `id`, `nombre`, `codigo_sri`, `cuenta`. |
| `GET /ventas/factura_venta_list/` | `500` | Revisar logs/serializer de facturas de venta. |
| `GET /ventas/cliente_list/` | `500` | Revisar logs/serializer de clientes. |
| `GET /contabilidad/bancos_moviemientos_list/` | `500` | Revisar servicio de movimientos bancarios. |
| `GET /contabilidad/cuenta_bancaria_list/` | `500` | Revisar servicio de cuentas bancarias. |
| `GET /contabilidad/saldos_contable_ctas_mes/` | `404` | Confirmar/implementar ruta mensual. |
| `GET /contabilidad/saldos_contable_ctas/` | `404` | Confirmar/implementar ruta de saldos por rango. |
| `GET /tributacion/ats/` | `404` | El frontend espera `POST`; la ruta tampoco respondió a `OPTIONS`. |

El primer sondeo de las 09:09 había registrado errores de compras; esos resultados quedaron superados por la revalidación posterior. `HTTP 200` con lista vacía confirma que responde la ruta, pero no valida el resultado para facturas reales.

### Contratos confirmados por `OPTIONS`

| Endpoint | Campos publicados |
|---|---|
| `OPTIONS /compras/Factura_compra_list/` | `comprobante_electronico`, `fecha_compra`, `usuario`, `total_compra`, `observaciones`, `tipo_comprobante_sri`, `numero_documento`, `autorizacion`, `codigo_interno_documento`, `fecha_registro`, `subtotal`, `descuentos`, `iva`, `retencion_fuente`, `retencion_iva`, `pagos_registrados`, `neto_luego_retenciones`, `saldo_por_pagar`, `estado_compra`, `estado_retencion`, `proveedor`. |
| `OPTIONS /compras/Detalle_compra_list/` | Incluye cantidad, costo, descuentos, importes, porcentajes de impuestos/retención, factura, producto, bodega, unidad y códigos de retención. |
| `OPTIONS /compras/Tipo_retencion_list/` | `codigo`, `anio`, `nombre`, `porcentaje`, `cantidad`, `tipo_retencion`, `codigo_ats`, `tipoimpuesto`. |
| `OPTIONS /configuraciones/codigo_impuesto_list/` | `id`, `nombre_impuesto`, `por_impuesto`, `codigo_imp`, `cod_porcentaje`, `sec_impuesto`, `desde`, `hasta`, `cuenta`. |

`estado_compra` y `estado_retencion` están publicados como cadenas opcionales sin opciones enumeradas. El frontend usa `borrador` y `grabado` para el estado de compra y presenta el estado de retención sin permitir cambiarlo manualmente. El backend debe validar los valores finales y proveer la integración SRI.

La ruta antigua `/contabilidad/codigo_impuesto_list/` devolvió `404` en el primer sondeo. La ruta válida comprobada es `/configuraciones/codigo_impuesto_list/`.

## Pendientes que requieren atención del backend

1. **Retenciones SRI**: el campo `estado_retencion` ya está en la cabecera, pero falta el endpoint de envío/consulta que lo actualice con el estado real de SRI. Definir método, ruta, valores admitidos y manejo de errores. El frontend solo muestra el estado recibido; no permite marcarlo manualmente.
2. **Saldos mensuales** (`/contabilidad/saldos_contable_ctas_mes/`): definir/implementar la ruta y sus filtros (`fecha_inicio`, `fecha_fin`) y campos de salida. Las pantallas esperan datos por cuenta/mes, incluyendo saldos debe/haber/final.
3. **Saldos por rango** (`/contabilidad/saldos_contable_ctas/`): definir/implementar la ruta que necesita el balance de comprobación, o indicar su reemplazo.
4. **ATS** (`/tributacion/ats/`): definir/implementar `POST`, formato XML, errores de validación y si además de año/mes requiere otros parámetros.
5. **Ventas y bancos**: revisar logs de `HTTP 500` para `/ventas/factura_venta_list/`, `/ventas/cliente_list/`, `/contabilidad/bancos_moviemientos_list/` y `/contabilidad/cuenta_bancaria_list/`.
6. **Retenciones recibidas**: no se identificó un endpoint para consultar retenciones recibidas; definir modelo, ruta y filtro por periodo si se requiere ese resumen.
7. **Prueba integral de compra**: las listas de factura, detalle y pagos respondieron vacías. Después de crear una compra de prueba en un entorno controlado, validar que el serializer devuelve todos los campos, que los estados persisten y que `PATCH` de `estado_compra` solo se realiza al terminar cabecera, detalles y pagos.

## Próximos pasos para backend

1. Revisar los `500` de ventas y bancos en los logs del servidor.
2. Confirmar/implementar saldos mensuales, saldos por rango y ATS.
3. Implementar la integración de envío/consulta de retenciones SRI y documentar los valores de `estado_retencion`.
4. Ejecutar el flujo completo de compra en un entorno de prueba con datos controlados.

## Límites de esta revisión

- Los estados HTTP corresponden a una comprobación puntual; pueden cambiar con el estado del servicio o la base de datos.
- No se inspeccionaron logs ni código del backend.
- No se enviaron solicitudes que creen, cambien o eliminen datos.
- `HTTP 200` con lista vacía confirma que la ruta respondió, pero no valida el comportamiento con registros reales.

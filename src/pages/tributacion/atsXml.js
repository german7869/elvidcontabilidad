import { documentSriType } from '../compras/purchaseDocuments.js';

const numericValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const textValue = (value) => String(value ?? '').trim();

const xmlEscape = (value) => textValue(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const element = (name, value) => `<${name}>${xmlEscape(value)}</${name}>`;

const formatAmount = (value) => {
  const rounded = Math.round((numericValue(value) + Number.EPSILON) * 100) / 100;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
};

const relationId = (value) => {
  if (value && typeof value === 'object') {
    return value.id ?? value.codigo ?? value.pk ?? value.cedula ?? value.ruc ?? '';
  }
  return value ?? '';
};

const findRelatedRecord = (value, records) => {
  if (value && typeof value === 'object') {
    const identity = relationId(value);
    const matched = records.find((record) =>
      [record.id, record.codigo, record.ruc_emisor, record.ruc, record.cedula]
        .some((candidate) => String(candidate ?? '') === String(identity))
    );
    return { ...(matched ?? {}), ...value };
  }

  const matched = records.find((record) =>
    [record.id, record.codigo, record.ruc_emisor, record.ruc, record.cedula]
      .some((candidate) => String(candidate ?? '') === String(value ?? ''))
  );
  return matched ?? {};
};

const periodRows = (rows, period) => rows.filter((row) => {
  const date = String(row.fecha_compra || row.fecha_emision || '').slice(0, 7);
  const excludedValue = (value) =>
    value === true || value === 1 || ['1', 'V', 'T', 'TRUE', 'SI', 'SÍ'].includes(String(value ?? '').toUpperCase());
  const status = String(row.estado_compra ?? '').toLowerCase();
  return date === period
    && !excludedValue(row.anulado)
    && !excludedValue(row.borrador)
    && !['borrador', 'borrado', 'anulado'].includes(status);
});

const formatSriDate = (value, label) => {
  const raw = textValue(value);
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
  throw new Error(`${label} no tiene una fecha válida.`);
};

const seriesParts = (invoice) => {
  const number = textValue(invoice.numero_documento ?? invoice.numero ?? '');
  const match = number.match(/^(\d{3})[-\s]?(\d{3})[-\s]?(\d{1,9})$/);
  if (match) {
    return { establishment: match[1], point: match[2], sequence: match[3].padStart(9, '0') };
  }

  const establishment = textValue(invoice.codigo_establecimiento ?? invoice.establecimiento);
  const point = textValue(invoice.punto_emision ?? invoice.puntoEmision);
  const sequence = textValue(invoice.numero_secuencial ?? invoice.secuencial ?? number);
  if (/^\d{3}$/.test(establishment) && /^\d{3}$/.test(point) && /^\d{1,9}$/.test(sequence)) {
    return { establishment, point, sequence: sequence.padStart(9, '0') };
  }
  throw new Error(`La compra ${number || invoice.id || ''} no tiene una serie 001-001-000000001 válida.`);
};

const identifierType = (identifier, isCustomer) => {
  const digits = textValue(identifier).replace(/\D/g, '');
  if (isCustomer && digits === '9999999999999') return '07';
  if (digits.length === 13) return isCustomer ? '04' : '01';
  if (digits.length === 10) return isCustomer ? '05' : '02';
  return isCustomer ? '06' : '03';
};

const partyIdentifier = (party, fallback) => {
  const direct = textValue(
    party.ruc_emisor ?? party.ruc ?? party.cedula ?? party.identificacion ?? party.identification
  );
  if (direct) {
    return /^\d[\d\s-]*$/.test(direct)
      ? direct.replace(/\D/g, '')
      : direct.replace(/\s/g, '');
  }
  const candidate = textValue(fallback);
  return /^\d{10,13}$/.test(candidate) ? candidate : '';
};

const invoiceDetails = (invoice, detailsByInvoice) =>
  detailsByInvoice.get(String(invoice.id)) ?? [];

const detailsForInvoice = (details, invoiceId) =>
  details.filter((detail) =>
    String(relationId(detail.factura ?? detail.factura_id)) === String(invoiceId)
  );

const detailBase = (detail) => {
  const gross = detail.valor !== undefined && detail.valor !== null && detail.valor !== ''
    ? numericValue(detail.valor)
    : numericValue(detail.cantidad) * numericValue(detail.costo);
  const discount = detail.val_descuento !== undefined
    && detail.val_descuento !== null
    && detail.val_descuento !== ''
    ? numericValue(detail.val_descuento)
    : gross * numericValue(detail.por_descuento) / 100;
  return Math.max(0, gross - discount);
};

const retentionRecord = (reference, catalog) => {
  if (reference && typeof reference === 'object') {
    const identity = relationId(reference);
    const matched = catalog.find((item) =>
      String(item.id ?? item.codigo) === String(identity)
    );
    return { ...(matched ?? {}), ...reference };
  }
  return catalog.find((item) =>
    [item.id, item.codigo, item.tipo_retencion]
      .some((candidate) => String(candidate ?? '') === String(reference ?? ''))
  ) ?? {};
};

const retentionRate = (detailValue, retention) => {
  if (detailValue !== undefined && detailValue !== null && detailValue !== '') {
    return numericValue(detailValue);
  }
  return numericValue(retention.porcentaje);
};

const paymentCode = (reference, paymentMethods) => {
  const method = findRelatedRecord(reference, paymentMethods);
  const directCode = textValue(method.codigo_ats ?? method.codigo_sri ?? method.codigo);
  if (/^\d{2}$/.test(directCode)) return directCode;

  const name = textValue(method.nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (!name) return '';
  if (/CTA POR PAGAR|CUENTA POR PAGAR/.test(name)) return '';
  if (/TARJETA.*CRED|CREDITO/.test(name)) return '19';
  if (/TARJETA.*DEB|DEBITO/.test(name)) return '16';
  if (/DINERO ELECTRONICO/.test(name)) return '17';
  if (/PREPAGO/.test(name)) return '18';
  if (/COMPENSACION/.test(name)) return '15';
  if (/CHEQUE|TRANSFER|DEPOSITO|BANCO/.test(name)) return '20';
  if (/EFECTIVO|CAJA/.test(name)) return '01';
  return '';
};

const salesDocumentType = (invoice, fallbackType) => {
  const document = invoice.documento;
  const codeCandidates = [
    document && typeof document === 'object' ? document.codigo_ats : '',
    document && typeof document === 'object' ? document.codigo_sri : '',
    document && typeof document === 'object' ? document.codigo : '',
    invoice.tipo_comprobante_sri,
  ];
  const code = codeCandidates.map(textValue).find((candidate) => /^\d{1,2}$/.test(candidate));
  if (code) return code.padStart(2, '0');
  const documentLabel = document && typeof document === 'object'
    ? document.nombre ?? document.descripcion
    : typeof document === 'string' && !/^\d+$/.test(document) ? document : '';
  const normalized = textValue(documentLabel).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (/NOTA.*CREDITO/.test(normalized)) return '04';
  if (/NOTA.*DEBITO/.test(normalized)) return '05';
  return fallbackType;
};

const saleBases = (invoice) => {
  const zeroRated = numericValue(invoice.subtotal_cer ?? invoice.subtotal_exc);
  const taxable = invoice.subtotal_imp !== undefined && invoice.subtotal_imp !== null
    ? numericValue(invoice.subtotal_imp)
    : Math.max(0, numericValue(invoice.subtotal) - zeroRated);
  const nonTaxable = numericValue(invoice.base_no_gra_iva ?? invoice.subtotal_no_gravado);
  return {
    nonTaxable: Math.abs(nonTaxable),
    zeroRated: Math.abs(zeroRated),
    taxable: Math.abs(taxable),
    vat: Math.abs(numericValue(invoice.val_impuesto_iva ?? invoice.iva)),
    ice: Math.abs(numericValue(invoice.val_impuesto_c ?? invoice.ice)),
  };
};

const purchaseBreakdown = (invoice, details, retentions, retentionDetails = [], useRetentionApi = false) => {
  const vatRetentionTags = {
    10: 'valRetBien10',
    20: 'valRetServ20',
    30: 'valorRetBienes',
    50: 'valRetServ50',
    70: 'valorRetServicios',
    100: 'valRetServ100',
  };
  if (!details.length) {
    const subtotal = Math.max(0, numericValue(invoice.subtotal) - numericValue(invoice.descuentos));
    const zeroRated = numericValue(invoice.subtotal_cer);
    const hasZeroRatedBase = invoice.subtotal_cer !== undefined && invoice.subtotal_cer !== null;
    const hasTaxedBase = invoice.subtotal_imp !== undefined && invoice.subtotal_imp !== null;
    const taxable = hasTaxedBase
      ? numericValue(invoice.subtotal_imp)
      : hasZeroRatedBase
        ? Math.max(0, subtotal - zeroRated)
        : numericValue(invoice.iva) > 0 ? subtotal : 0;
    const vatWithholdings = {
      valRetBien10: 0,
      valRetServ20: 0,
      valorRetBienes: 0,
      valRetServ50: 0,
      valorRetServicios: 0,
      valRetServ100: 0,
    };
    const airByType = new Map();
    const warnings = [];
    retentionDetails.forEach((detail) => {
      const reference = detail.tipo_retencion_id ?? detail.tipo_retencion;
      const retention = retentionRecord(reference, retentions);
      const taxType = textValue(retention.tipoimpuesto).toLowerCase();
      const code = textValue(retention.codigo_ats || retention.codigo || reference);
      const rate = numericValue(detail.porcentaje ?? retention.porcentaje);
      const base = numericValue(detail.base_imponible);
      const retained = numericValue(detail.valor_retenido);
      if (taxType === 'fte') {
        const key = `${code}|${rate}`;
        const summary = airByType.get(key) ?? { code, rate, base: 0, retained: 0 };
        summary.base += base;
        summary.retained += retained;
        airByType.set(key, summary);
      } else if (taxType === 'iva' && vatRetentionTags[rate]) {
        vatWithholdings[vatRetentionTags[rate]] += retained;
      } else if (retained > 0) {
        warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene un detalle de retención sin categoría ATS válida.`);
      }
    });
    if (!useRetentionApi && !retentionDetails.length && (numericValue(invoice.retencion_fuente) || numericValue(invoice.retencion_iva))) {
      warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene retenciones en cabecera, pero no se cargaron sus detalles para clasificarlas en ATS.`);
    }
    return {
      baseNoVat: numericValue(invoice.base_no_gra_iva),
      baseZero: hasZeroRatedBase ? zeroRated : numericValue(invoice.iva) > 0 ? 0 : subtotal,
      baseTaxed: taxable,
      baseExempt: numericValue(invoice.base_imp_exe),
      vat: numericValue(invoice.iva),
      ice: numericValue(invoice.val_impuesto_c ?? invoice.ice),
      vatWithholdings,
      air: [...airByType.values()],
      warnings,
    };
  }

  const breakdown = {
    baseNoVat: numericValue(invoice.base_no_gra_iva),
    baseZero: 0,
    baseTaxed: 0,
    baseExempt: numericValue(invoice.base_imp_exe),
    vat: 0,
    ice: 0,
    vatWithholdings: {
      valRetBien10: 0,
      valRetServ20: 0,
      valorRetBienes: 0,
      valRetServ50: 0,
      valorRetServicios: 0,
      valRetServ100: 0,
    },
  };
  const warnings = [];
  const air = new Map();

  details.forEach((detail) => {
    const base = detailBase(detail);
    const taxRate = numericValue(detail.por_impuesto_iva);
    const vat = base * taxRate / 100;
    if (taxRate > 0) {
      breakdown.baseTaxed += base;
      breakdown.vat += vat;
    } else {
      breakdown.baseZero += base;
    }
    breakdown.ice += base * numericValue(detail.por_impuesto) / 100;

    const incomeReference = detail.tip_retencion ?? detail.tip_retencion_id;
    if (!useRetentionApi && incomeReference) {
      const retention = retentionRecord(incomeReference, retentions);
      const code = textValue(retention.codigo_ats || retention.codigo || retention.tipo_retencion);
      const rate = retentionRate(detail.por_retencion_fte, retention);
      if (!code && rate > 0) {
        throw new Error(`La compra ${invoice.numero_documento || invoice.id} tiene una retención de fuente sin código ATS.`);
      }
      if (code) {
        const key = `${code}|${rate}`;
        const summary = air.get(key) ?? { code, rate, base: 0, retained: 0 };
        summary.base += base;
        summary.retained += base * rate / 100;
        air.set(key, summary);
      }
    }

    const vatReference = detail.tip_retencion_iva_id ?? detail.tip_retencion_iva_id_id;
    const vatRetention = retentionRecord(vatReference, retentions);
    const vatRate = retentionRate(detail.por_retencion_iva, vatRetention);
    if (!useRetentionApi && vatRate > 0) {
      const amount = vat * vatRate / 100;
      const tag = vatRetentionTags[vatRate];
      if (tag) {
        breakdown.vatWithholdings[tag] += amount;
      } else {
        warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene una retención de IVA del ${vatRate}% sin campo ATS asignable.`);
      }
    }
  });

  retentionDetails.forEach((detail) => {
    const reference = detail.tipo_retencion_id ?? detail.tipo_retencion;
    const retention = retentionRecord(reference, retentions);
    const taxType = textValue(retention.tipoimpuesto).toLowerCase();
    const code = textValue(retention.codigo_ats || retention.codigo || reference);
    const rate = numericValue(detail.porcentaje ?? retention.porcentaje);
    const base = numericValue(detail.base_imponible);
    const retained = numericValue(detail.valor_retenido);
    if (taxType === 'fte') {
      if (!code && retained > 0) {
        throw new Error(`La compra ${invoice.numero_documento || invoice.id} tiene una retención de fuente sin código ATS.`);
      }
      const key = `${code}|${rate}`;
      const summary = air.get(key) ?? { code, rate, base: 0, retained: 0 };
      summary.base += base;
      summary.retained += retained;
      air.set(key, summary);
    } else if (taxType === 'iva') {
      const tag = vatRetentionTags[rate];
      if (tag) {
        breakdown.vatWithholdings[tag] += retained;
      } else if (retained > 0) {
        warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene una retención de IVA del ${rate}% sin campo ATS asignable.`);
      }
    } else if (retained > 0) {
      warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene una retención sin tipoimpuesto FTE o IVA.`);
    }
  });

  breakdown.vat = numericValue(invoice.iva) && !breakdown.vat
    ? numericValue(invoice.iva)
    : breakdown.vat;
  breakdown.ice = numericValue(invoice.val_impuesto_c ?? invoice.ice) || breakdown.ice;
  const calculatedIncomeRetention = [...air.values()].reduce((sum, row) => sum + row.retained, 0);
  const calculatedVatRetention = Object.values(breakdown.vatWithholdings)
    .reduce((sum, value) => sum + value, 0);
  if (numericValue(invoice.retencion_fuente) > calculatedIncomeRetention + 0.01) {
    warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene retención de fuente en cabecera que no se pudo clasificar desde sus detalles.`);
  }
  if (numericValue(invoice.retencion_iva) > calculatedVatRetention + 0.01) {
    warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene retención de IVA en cabecera que no se pudo clasificar desde sus detalles.`);
  }
  return { ...breakdown, air: [...air.values()], warnings };
};

const paymentMethodsForInvoice = (invoice, payments, paymentMethods, warnings) => {
  const invoicePayments = detailsForInvoice(payments, invoice.id);
  const codes = new Set();
  invoicePayments.forEach((payment) => {
    const reference = payment.forma_pago ?? payment.forma_pago_id;
    const code = paymentCode(reference, paymentMethods);
    if (code) {
      codes.add(code);
    } else if (reference) {
      const method = findRelatedRecord(reference, paymentMethods);
      const name = textValue(method.nombre);
      if (name) {
        warnings.push(`No se pudo asignar un código SRI a la forma de pago "${name}" de la compra ${invoice.numero_documento || invoice.id}.`);
      }
    }
  });
  return [...codes].sort();
};

const renderPurchase = (invoice, context) => {
  const providerReference = invoice.proveedor ?? invoice.proveedor_id;
  const provider = findRelatedRecord(providerReference, context.providers);
  const providerId = partyIdentifier(provider, relationId(providerReference));
  if (!providerId) {
    throw new Error(`La compra ${invoice.numero_documento || invoice.id} no tiene identificación del proveedor.`);
  }

  const series = seriesParts(invoice);
  const invoiceDate = formatSriDate(invoice.fecha_compra || invoice.fecha_emision, `La fecha de emisión de la compra ${invoice.numero_documento || invoice.id}`);
  const registerDate = formatSriDate(invoice.fecha_registro || invoice.fecha_compra || invoice.fecha_emision, `La fecha de registro de la compra ${invoice.numero_documento || invoice.id}`);
  const invoiceType = textValue(
    documentSriType(invoice.documentos ?? invoice.documentos_id)
    || invoice.tipo_comprobante_sri
    || invoice.tipo_comprobante
    || '01'
  );
  const authorization = textValue(invoice.autorizacion);
  if (!/^\d{2}$/.test(invoiceType)) {
    throw new Error(`La compra ${invoice.numero_documento || invoice.id} tiene un tipo de comprobante SRI inválido.`);
  }
  if (!authorization) {
    throw new Error(`La compra ${invoice.numero_documento || invoice.id} no tiene número de autorización.`);
  }

  const details = invoiceDetails(invoice, context.detailsByInvoice);
  const receipt = context.retentionVouchers.find((record) =>
    String(relationId(record.compra_id ?? record.compra)) === String(invoice.id)
  );
  const receiptIsVoided = receipt && (receipt.anulado === true || receipt.anulado === 1 ||
    ['1', 'true', 'si', 'sí'].includes(String(receipt.anulado).toLowerCase()));
  const receiptDetails = receipt && !receiptIsVoided
    ? context.retentionDetails.filter((record) =>
      String(relationId(record.retencion_id ?? record.retencion)) === String(receipt.id)
    )
    : [];
  if (receiptIsVoided) {
    context.warnings.push(`El comprobante de retención de la compra ${invoice.numero_documento || invoice.id} está anulado y no se reportó.`);
  }
  const breakdown = purchaseBreakdown(
    invoice,
    details,
    context.retentions,
    receiptDetails,
    Boolean(receipt)
  );
  context.warnings.push(...(breakdown.warnings ?? []));
  const paymentCodes = paymentMethodsForInvoice(invoice, context.payments, context.paymentMethods, context.warnings);
  const sustento = textValue(invoice.cod_sustento || context.profile.codSustento);
  const documentXml = [
    element('codSustento', sustento),
    element('tpIdProv', identifierType(providerId, false)),
    element('idProv', providerId),
    element('tipoComprobante', invoiceType),
    element('fechaRegistro', registerDate),
    element('establecimiento', series.establishment),
    element('puntoEmision', series.point),
    element('secuencial', series.sequence),
    element('fechaEmision', invoiceDate),
    element('autorizacion', authorization),
    element('baseNoGraIva', formatAmount(breakdown.baseNoVat)),
    element('baseImponible', formatAmount(breakdown.baseZero)),
    element('baseImpGrav', formatAmount(breakdown.baseTaxed)),
    element('baseImpExe', formatAmount(breakdown.baseExempt)),
    element('montoIce', formatAmount(breakdown.ice)),
    element('montoIva', formatAmount(breakdown.vat)),
    element('valRetBien10', formatAmount(breakdown.vatWithholdings.valRetBien10)),
    element('valRetServ20', formatAmount(breakdown.vatWithholdings.valRetServ20)),
    element('valorRetBienes', formatAmount(breakdown.vatWithholdings.valorRetBienes)),
    element('valRetServ50', formatAmount(breakdown.vatWithholdings.valRetServ50)),
    element('valorRetServicios', formatAmount(breakdown.vatWithholdings.valorRetServicios)),
    element('valRetServ100', formatAmount(breakdown.vatWithholdings.valRetServ100)),
    element('totbasesImpReemb', '0'),
    `<pagoExterior>${element('pagoLocExt', '01')}${element('paisEfecPago', 'NA')}${element('aplicConvDobTrib', 'NA')}${element('pagExtSujRetNorLeg', 'NA')}</pagoExterior>`,
  ];

  if (paymentCodes.length) {
    documentXml.push(`<formasDePago>${paymentCodes.map((code) => element('formaPago', code)).join('')}</formasDePago>`);
  }

  if (breakdown.air?.length) {
    const airRows = breakdown.air
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((row) => `<detalleAir>${element('codRetAir', row.code)}${element('baseImpAir', formatAmount(row.base))}${element('porcentajeAir', formatAmount(row.rate))}${element('valRetAir', formatAmount(row.retained))}</detalleAir>`)
      .join('');
    documentXml.push(`<air>${airRows}</air>`);
  }

  const receiptNumber = textValue(receipt?.numero_documento);
  const receiptSeries = receiptNumber.match(/^(\d{3})-(\d{3})-(\d{1,9})$/);
  const hasWithholding = breakdown.air?.some((row) => row.retained > 0)
    || Object.values(breakdown.vatWithholdings).some((value) => value > 0);
  if (!receiptIsVoided && receipt && hasWithholding && receiptSeries && receipt.autorizacion && receipt.fecha_emision) {
    documentXml.push(element('estabRetencion1', receiptSeries[1]));
    documentXml.push(element('ptoEmiRetencion1', receiptSeries[2]));
    documentXml.push(element('secRetencion1', receiptSeries[3].padStart(9, '0')));
    documentXml.push(element('autRetencion1', receipt.autorizacion));
    documentXml.push(element(
      'fechaEmiRet1',
      formatSriDate(receipt.fecha_emision, `La fecha de retención de la compra ${invoice.numero_documento || invoice.id}`)
    ));
  } else if (hasWithholding) {
    context.warnings.push(`La compra ${invoice.numero_documento || invoice.id} tiene retenciones, pero el API no proporciona todos los datos del comprobante de retención.`);
  }

  return `<detalleCompras>${documentXml.join('')}</detalleCompras>`;
};

const renderSales = (sales, customers, profile) => {
  const groups = new Map();
  const establishmentTotals = new Map();

  sales.forEach((invoice) => {
    const customerReference = invoice.cliente ?? invoice.cliente_id;
    const customer = findRelatedRecord(customerReference, customers);
    const customerId = partyIdentifier(customer, relationId(customerReference));
    if (!customerId) {
      throw new Error(`La venta ${invoice.numero ?? invoice.id} no tiene identificación del cliente.`);
    }

    const documentType = salesDocumentType(invoice, profile.tipoComprobanteVenta);
    const bases = saleBases(invoice);
    const sign = documentType === '04' ? -1 : 1;
    const relatedParty = textValue(invoice.parteRelVtas ?? profile.parteRelVtas).toUpperCase();
    const emissionType = textValue(invoice.tipoEmision ?? profile.tipoEmision).toUpperCase();
    const key = `${identifierType(customerId, true)}|${customerId}|${relatedParty}|${documentType}|${emissionType}`;
    const group = groups.get(key) ?? {
      customerType: identifierType(customerId, true),
      customerId,
      relatedParty,
      documentType,
      emissionType,
      count: 0,
      nonTaxable: 0,
      zeroRated: 0,
      taxable: 0,
      vat: 0,
      ice: 0,
      vatRetention: 0,
      incomeRetention: 0,
    };
    group.count += 1;
    group.nonTaxable += bases.nonTaxable;
    group.zeroRated += bases.zeroRated;
    group.taxable += bases.taxable;
    group.vat += bases.vat;
    group.ice += bases.ice;
    group.vatRetention += Math.abs(numericValue(invoice.valor_ret_iva));
    group.incomeRetention += Math.abs(numericValue(invoice.valor_ret_renta));
    groups.set(key, group);

    const establishment = textValue(
      invoice.codigo_establecimiento ?? invoice.establecimiento ?? profile.codEstabVentas
    );
    const previous = establishmentTotals.get(establishment) ?? 0;
    establishmentTotals.set(establishment, previous + sign * (bases.nonTaxable + bases.zeroRated + bases.taxable));
  });

  const detailXml = [...groups.values()]
    .sort((a, b) => `${a.customerId}|${a.documentType}`.localeCompare(`${b.customerId}|${b.documentType}`))
    .map((group) => `<detalleVentas>${element('tpIdCliente', group.customerType)}${element('idCliente', group.customerId)}${element('parteRelVtas', group.relatedParty)}${element('tipoComprobante', group.documentType)}${element('tipoEmision', group.emissionType)}${element('numeroComprobantes', group.count)}${element('baseNoGraIva', formatAmount(group.nonTaxable))}${element('baseImponible', formatAmount(group.zeroRated))}${element('baseImpGrav', formatAmount(group.taxable))}${element('montoIva', formatAmount(group.vat))}${element('montoIce', formatAmount(group.ice))}${element('valorRetIva', formatAmount(group.vatRetention))}${element('valorRetRenta', formatAmount(group.incomeRetention))}</detalleVentas>`)
    .join('');

  if (!establishmentTotals.size) establishmentTotals.set(profile.codEstabVentas, 0);
  const totalSales = [...establishmentTotals.values()].reduce((sum, value) => sum + value, 0);
  const establishmentsXml = [...establishmentTotals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, value]) => `<ventaEst>${element('codEstab', code)}${element('ventasEstab', formatAmount(value))}</ventaEst>`)
    .join('');

  return {
    xml: `<ventas>${detailXml}</ventas><ventasEstablecimiento>${establishmentsXml}</ventasEstablecimiento>`,
    totalSales,
  };
};

export const buildAtsXml = ({
  period,
  profile,
  purchases,
  purchaseDetails,
  sales,
  providers,
  customers,
  payments,
  paymentMethods,
  retentions,
  retentionVouchers,
  retentionDetails,
}) => {
  const [year, month] = String(period ?? '').split('-');
  if (!/^\d{4}$/.test(year ?? '') || !/^(0[1-9]|1[0-2])$/.test(month ?? '')) {
    throw new Error('Selecciona un periodo ATS válido.');
  }
  if (!profile || !/^\d{13}$/.test(textValue(profile.ruc))) {
    throw new Error('Ingresa el RUC del informante (13 dígitos).');
  }
  if (!textValue(profile.razonSocial)) throw new Error('Ingresa la razón social del informante.');
  if (!/^\d{3}$/.test(textValue(profile.numEstabRuc))) {
    throw new Error('El número de establecimientos del RUC debe tener 3 dígitos.');
  }
  if (!/^\d{3}$/.test(textValue(profile.codEstabVentas))) {
    throw new Error('El código del establecimiento de ventas debe tener 3 dígitos.');
  }
  if (!/^\d{2}$/.test(textValue(profile.codSustento))) {
    throw new Error('El código de sustento de compras debe tener 2 dígitos.');
  }
  if (!['01', '04', '05'].includes(textValue(profile.tipoComprobanteVenta))) {
    throw new Error('Selecciona el tipo de comprobante de venta predeterminado.');
  }
  if (!['E', 'F'].includes(textValue(profile.tipoEmision).toUpperCase())) {
    throw new Error('El tipo de emisión de ventas debe ser E o F.');
  }
  if (!['SI', 'NO'].includes(textValue(profile.parteRelVtas).toUpperCase())) {
    throw new Error('Indica si las ventas corresponden a partes relacionadas: SI o NO.');
  }

  const requiredLists = {
    purchases,
    purchaseDetails,
    sales,
    providers,
    customers,
    payments,
    paymentMethods,
    retentions,
    retentionVouchers,
    retentionDetails,
  };
  Object.entries(requiredLists).forEach(([name, rows]) => {
    if (!Array.isArray(rows)) throw new Error(`No se cargó la lista requerida de ${name} para el ATS.`);
  });

  const purchaseRows = periodRows(purchases, period);
  const salesRows = periodRows(sales, period);
  const detailsByInvoice = new Map(purchaseRows.map((invoice) => [
    String(invoice.id),
    detailsForInvoice(purchaseDetails, invoice.id),
  ]));
  const context = {
    profile: {
      ...profile,
      tipoEmision: textValue(profile.tipoEmision).toUpperCase(),
      parteRelVtas: textValue(profile.parteRelVtas).toUpperCase(),
    },
    providers,
    detailsByInvoice,
    retentions,
    retentionVouchers,
    retentionDetails,
    payments,
    paymentMethods,
    warnings: [],
  };

  const purchasesXml = purchaseRows.map((invoice) => renderPurchase(invoice, context)).join('');
  const salesResult = renderSales(salesRows, customers, context.profile);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<iva>',
    element('TipoIDInformante', 'R'),
    element('IdInformante', textValue(profile.ruc)),
    element('razonSocial', textValue(profile.razonSocial)),
    element('Anio', year),
    element('Mes', String(Number(month))),
    element('numEstabRuc', textValue(profile.numEstabRuc)),
    element('totalVentas', formatAmount(salesResult.totalSales)),
    element('codigoOperativo', 'IVA'),
    `<compras>${purchasesXml}</compras>`,
    salesResult.xml,
    '<anulados></anulados>',
    '</iva>',
  ].join('\n');

  return { xml, warnings: [...new Set(context.warnings)] };
};

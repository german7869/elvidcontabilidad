const DEFAULT_ACCOUNTS = {
  product: '5020226',
  vat: '101050401',
  incomeTaxRetention: '201070112',
  vatRetention: '201070121',
  payable: '201030101',
};

const amount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundMoney = (value) => Math.round((amount(value) + Number.EPSILON) * 100) / 100;

const accountCode = (value) => {
  if (value && typeof value === 'object') {
    return String(value.codigo ?? value.cuenta ?? value.id ?? value.pk ?? '').trim();
  }
  return String(value ?? '').trim();
};

const relatedCode = (value) => {
  if (value && typeof value === 'object') {
    return value.codigo ?? value.id ?? value.pk ?? '';
  }
  return value ?? '';
};

const retentionType = (retention) => String(retention?.tipoimpuesto ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toUpperCase();

const retentionAccount = (retention, type) => {
  const configuredAccount = accountCode(retention?.cuenta_id);
  if (configuredAccount) return configuredAccount;
  if (type === 'FTE') return DEFAULT_ACCOUNTS.incomeTaxRetention;
  if (type === 'IVA') return DEFAULT_ACCOUNTS.vatRetention;
  throw new Error('No se pudo determinar la cuenta contable de la retención.');
};

const addAmount = (groups, account, side, value) => {
  const normalizedAccount = accountCode(account);
  const normalizedValue = amount(value);
  if (!normalizedAccount) throw new Error('Falta una cuenta contable para generar el asiento.');
  if (normalizedValue <= 0) return;
  const key = `${side}:${normalizedAccount}`;
  const current = groups.get(key) || { account: normalizedAccount, debit: 0, credit: 0 };
  current[side] += normalizedValue;
  groups.set(key, current);
};

const detailBase = (detail) => {
  const lineTotal = amount(detail.valor) || amount(detail.cantidad) * amount(detail.costo);
  const discount = amount(detail.val_descuento) ||
    lineTotal * amount(detail.por_descuento) / 100;
  return Math.max(0, lineTotal - discount);
};

export const purchaseJournalMarker = (invoiceId) => `[COMPRA:${invoiceId}]`;

export const purchaseJournalConcept = (invoiceId, invoiceSeries) =>
  `${purchaseJournalMarker(invoiceId)} ${invoiceSeries}`;

export const buildPurchaseAccountingLines = ({
  details,
  products,
  taxCodes,
  retentions,
  payments,
  paymentMethods,
  total,
}) => {
  const groups = new Map();

  details.forEach((detail) => {
    const product = products.find((item) => String(item.id ?? item.ID) === String(detail.producto));
    if (!product) throw new Error('No se encontró el producto seleccionado para contabilizar.');
    const base = detailBase(detail);
    const otherTax = base * amount(detail.por_impuesto) / 100;
    const productAccount = accountCode(product.cuenta) || DEFAULT_ACCOUNTS.product;
    addAmount(groups, productAccount, 'debit', base + otherTax);

    const vatRate = amount(detail.por_impuesto_iva);
    if (vatRate > 0) {
      const taxCode = taxCodes.find((item) => String(item.id) === String(detail.codigo_impuesto));
      const vatAccount = accountCode(taxCode?.cuenta) || DEFAULT_ACCOUNTS.vat;
      const vatAmount = base * vatRate / 100;
      addAmount(groups, vatAccount, 'debit', vatAmount);
    }

    [
      ['tip_retencion', 'por_retencion_fte', 'FTE', base],
      ['tip_retencion_iva_id', 'por_retencion_iva', 'IVA', base * vatRate / 100],
    ].forEach(([retentionField, rateField, type, retentionBase]) => {
      const reference = detail[retentionField];
      const rate = amount(detail[rateField]);
      if (!reference && rate > 0) {
        throw new Error('Selecciona el tipo de retención antes de contabilizar.');
      }
      if (!reference || rate <= 0) return;
      const retention = retentions.find((item) =>
        String(relatedCode(item.codigo ?? item.id)) === String(reference)
      );
      if (!retention) throw new Error('No se encontró el tipo de retención seleccionado.');
      if (retentionType(retention) && retentionType(retention) !== type) {
        throw new Error('El tipo de retención seleccionado no corresponde al campo de la compra.');
      }
      const retentionAmount = retentionBase * rate / 100;
      addAmount(groups, retentionAccount(retention, type), 'credit', retentionAmount);
    });
  });

  payments.forEach((payment) => {
    const value = roundMoney(payment.valor);
    if (value <= 0) return;
    const method = paymentMethods.find((item) =>
      String(item.id ?? item.codigo) === String(payment.forma_pago)
    );
    if (!method) throw new Error('No se encontró la forma de pago seleccionada.');
    const paymentAccount = accountCode(method.cuenta);
    if (!paymentAccount) {
      throw new Error(`La forma de pago ${method.nombre || payment.forma_pago} no tiene cuenta contable.`);
    }
    addAmount(groups, paymentAccount, 'credit', value);
  });

  const debitTotal = roundMoney([...groups.values()].reduce(
    (sum, line) => sum + roundMoney(line.debit),
    0
  ));
  if (debitTotal !== roundMoney(total)) {
    throw new Error('Las cuentas de productos e impuestos no cuadran con el total de la compra.');
  }

  const currentCredits = roundMoney([...groups.values()].reduce(
    (sum, line) => sum + roundMoney(line.credit),
    0
  ));
  const payable = roundMoney(debitTotal - currentCredits);
  if (payable < 0) {
    throw new Error('Los pagos y retenciones superan el total contabilizable de la compra.');
  }
  if (payable > 0) addAmount(groups, DEFAULT_ACCOUNTS.payable, 'credit', payable);

  const lines = [...groups.values()]
    .map((line) => ({
      ...line,
      debit: roundMoney(line.debit),
      credit: roundMoney(line.credit),
    }))
    .filter((line) => line.debit || line.credit);
  const creditTotal = roundMoney(lines.reduce((sum, line) => sum + line.credit, 0));
  if (debitTotal !== creditTotal) {
    throw new Error('El asiento de compra no cuadra; no se guardó la contabilización.');
  }

  return { lines, debitTotal, creditTotal };
};

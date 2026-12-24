export const findXmlProvider = (providers, ruc) =>
  providers.find((provider) =>
    [provider.ruc, provider.ruc_emisor].some((value) =>
      String(value ?? '').replace(/\D/g, '') === ruc
    )
  );

export const matchXmlVatTax = (vatTaxes, taxCodes) => {
  if (vatTaxes.length !== 1) return null;
  const [vatTax] = vatTaxes;
  const matches = taxCodes.filter((taxCode) =>
    String(taxCode.codigo_imp) === '2' &&
    (!vatTax.code || String(taxCode.cod_porcentaje) === vatTax.code) &&
    Number(taxCode.por_impuesto) === vatTax.rate
  );
  return matches.length === 1 ? matches[0] : null;
};

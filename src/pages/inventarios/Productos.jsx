import React, { useEffect, useMemo, useState } from 'react';
import { FaEdit, FaPlusSquare, FaFilePdf } from 'react-icons/fa';
import { jsPDF } from 'jspdf';
import Header2 from '../../componets/header2';
import axiosInstance from '../../utils/api';

const PRODUCTS_ENDPOINT = '/productos/Producto_list/';
const ACCOUNTS_ENDPOINT = '/contabilidad/plan_ctas_list/';
const PAGE_SIZE = 12;

const getProducts = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  throw new Error('El API no devolvió una lista.');
};

const productId = (product) => product.id ?? product.ID ?? '';
const productCode = (product) => product.codigo ?? product.i301_codigo ?? '';
const productName = (product) => product.nombre ?? product.Nombre ?? product.i301_nombre ?? '';
const productPrice = (product) => product.pre_lista ?? product.Precio ?? product.i301_pre_lista ?? '';
const productCategory = (product) => product.tipo_producto ?? product.Categoria ?? '';
const productImage = (product) => product.imagen ?? product.Imagen ?? '';
const productIva = (product) => product.iva ?? product.Iva ?? '';
const productTotalIva = (product) => product.totaliva ?? product.Totaliva ?? '';
const accountCode = (account) => {
  if (account && typeof account === 'object') {
    return account.codigo ?? account.cuenta ?? account.id ?? '';
  }
  return account ?? '';
};
const accountName = (account, accounts) => {
  if (account && typeof account === 'object') {
    return account.nombre_cuenta ?? account.nombre ?? accountName(accountCode(account), accounts);
  }
  const found = accounts.find((item) => String(item.cuenta ?? item.codigo ?? item.id) === String(account));
  return found?.nombre_cuenta ?? found?.nombre ?? '';
};
const createEmptyDraft = () => ({
  id: '',
  code: '',
  name: '',
  price: '',
  category: '',
  image: '',
  iva: '',
  totalIva: '',
  account: '',
});
const imageUrl = (value) => {
  const image = String(value || '').trim();
  if (!image) return '';
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  return `${axiosInstance.defaults.baseURL}/${image.replace(/^\/+/, '')}`;
};

const formatPrice = (value) => {
  if (value === '' || value === null || value === undefined) return '—';
  const price = Number(value);
  if (!Number.isFinite(price)) return '—';
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(price);
};

const responseError = (error) => {
  const data = error.response?.data;
  if (typeof data === 'string') return data;
  if (data?.detail) return data.detail;
  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
      .join(' ');
  }
  return error.message || 'Error desconocido.';
};

const Productos = () => {
  const [products, setProducts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [accountError, setAccountError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [draft, setDraft] = useState(createEmptyDraft);

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const response = await axiosInstance.get(PRODUCTS_ENDPOINT);
        if (active) setProducts(getProducts(response.data));
      } catch (requestError) {
        console.error('Error al cargar productos:', requestError);
        if (active) setError('No se pudo cargar el catálogo de productos.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadAccounts = async () => {
      try {
        const response = await axiosInstance.get(ACCOUNTS_ENDPOINT);
        if (active) setAccounts(getProducts(response.data));
      } catch (requestError) {
        console.error('Error al cargar las cuentas contables:', requestError);
        if (active) setAccountError('No se pudo cargar el plan de cuentas contables.');
      }
    };

    loadAccounts();
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [
        productId(product),
        productCode(product),
        productName(product),
        productCategory(product),
        productIva(product),
        productTotalIva(product),
        accountCode(product.cuenta),
        accountName(product.cuenta, accounts),
      ]
        .some((value) => String(value).toLocaleLowerCase().includes(query))
    );
  }, [products, accounts, search]);

  const pageCount = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openNewProduct = () => {
    setFormOpen(true);
    setSelectedProduct(null);
    setDraft(createEmptyDraft());
    setFormError('');
  };

  const openEditProduct = (product) => {
    setFormOpen(true);
    setSelectedProduct(product);
    setDraft({
      id: String(productId(product)),
      code: String(productCode(product)),
      name: String(productName(product)),
      price: String(productPrice(product)),
      category: String(productCategory(product)),
      image: String(productImage(product)),
      iva: String(productIva(product)),
      totalIva: String(productTotalIva(product)),
      account: String(accountCode(product.cuenta)),
    });
    setFormError('');
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setSelectedProduct(null);
    setDraft(createEmptyDraft());
    setFormError('');
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!draft.code.trim() || !draft.name.trim()) {
      setFormError('Ingresa el código y el nombre del producto.');
      return;
    }
    if (!draft.price.trim() || draft.price.trim().length > 10 || !Number.isFinite(Number(draft.price)) || Number(draft.price) < 0) {
      setFormError('Ingresa un precio válido de hasta 10 caracteres.');
      return;
    }
    if (!draft.category.trim() || !draft.image.trim() || !draft.iva.trim() || !draft.totalIva.trim()) {
      setFormError('Completa categoría, imagen, IVA y total de IVA.');
      return;
    }
    if (!draft.id || !Number.isInteger(Number(draft.id)) || Number(draft.id) < 1) {
      setFormError('Ingresa un ID entero positivo para el producto.');
      return;
    }
    if (draft.code.trim().length > 15 || draft.name.trim().length > 100 ||
      draft.category.trim().length > 30 || draft.image.trim().length > 60 ||
      draft.iva.trim().length > 2 || draft.totalIva.trim().length > 5) {
      setFormError('Uno o más campos superan el límite de caracteres permitido.');
      return;
    }

    const payload = {
      codigo: draft.code.trim(),
      nombre: draft.name.trim(),
      pre_lista: draft.price.trim(),
      tipo_producto: draft.category.trim(),
      imagen: draft.image.trim(),
      iva: draft.iva.trim(),
      totaliva: draft.totalIva.trim(),
      cuenta: draft.account || null,
    };
    if (!selectedProduct) payload.id = Number(draft.id);
    setSaving(true);
    try {
      let savedProduct;
      if (selectedProduct) {
        const id = productId(selectedProduct);
        if (id === '') throw new Error('El producto no tiene un ID para actualizarlo.');
        const response = await axiosInstance.patch(
          `${PRODUCTS_ENDPOINT}${encodeURIComponent(id)}/`,
          payload
        );
        savedProduct = response.data && typeof response.data === 'object'
          ? response.data
          : { ...selectedProduct, ...payload };
        setProducts((current) => current.map((product) =>
          String(productId(product)) === String(id) ? { ...product, ...savedProduct } : product
        ));
      } else {
        const response = await axiosInstance.post(PRODUCTS_ENDPOINT, payload);
        savedProduct = response.data && typeof response.data === 'object'
          ? response.data
          : payload;
        setProducts((current) => [savedProduct, ...current]);
        setCurrentPage(1);
      }
      setFormOpen(false);
      setSelectedProduct(null);
      setDraft(createEmptyDraft());
      setFormError('');
    } catch (requestError) {
      console.error('Error al guardar producto:', requestError);
      setFormError(`No se pudo guardar el producto. ${responseError(requestError)}`);
    } finally {
      setSaving(false);
    }
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const pageHeight = doc.internal.pageSize.getHeight();
    const left = 10;
    const columns = [
      { title: 'ID', width: 10, value: (product) => productId(product) },
      { title: 'Código', width: 18, value: (product) => productCode(product) },
      { title: 'Producto', width: 50, value: (product) => productName(product) },
      { title: 'Precio', width: 20, value: (product) => productPrice(product) },
      { title: 'Categoría', width: 34, value: (product) => productCategory(product) },
      { title: 'IVA', width: 12, value: (product) => productIva(product) },
      { title: 'Total IVA', width: 17, value: (product) => productTotalIva(product) },
      { title: 'Cuenta', width: 67, value: (product) => `${accountCode(product.cuenta)} ${accountName(product.cuenta, accounts)}` },
      { title: 'Imagen', width: 38, value: (product) => productImage(product) },
    ];
    const tableWidth = columns.reduce((total, column) => total + column.width, 0);
    let y = 18;

    const drawTableHeader = () => {
      doc.setFillColor(36, 91, 67);
      doc.rect(left, y, tableWidth, 9, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      let x = left + 2;
      columns.forEach((column) => {
        doc.text(column.title, x, y + 6);
        x += column.width;
      });
      y += 9;
    };

    const drawTitle = () => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(36, 65, 50);
      doc.text('Catálogo de productos', left, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(95, 105, 98);
      doc.text(`Generado: ${new Date().toLocaleDateString('es-EC')} | Productos: ${filteredProducts.length}`, left, y);
      y += 7;
      drawTableHeader();
    };

    drawTitle();
    filteredProducts.forEach((product, index) => {
      const values = columns.map((column) => String(column.value(product) || '—'));
      const cellLines = values.map((value, columnIndex) =>
        doc.splitTextToSize(value, columns[columnIndex].width - 3)
      );
      const rowHeight = Math.max(9, Math.max(...cellLines.map((lines) => lines.length)) * 4 + 4);
      if (y + rowHeight > pageHeight - 14) {
        doc.addPage();
        y = 18;
        drawTitle();
      }
      if (index % 2 === 0) {
        doc.setFillColor(245, 248, 246);
        doc.rect(left, y, tableWidth, rowHeight, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(45, 54, 48);
      let x = left + 2;
      cellLines.forEach((lines, columnIndex) => {
        doc.text(lines, x, y + 5);
        x += columns[columnIndex].width;
      });
      y += rowHeight;
    });

    doc.save('catalogo_productos.pdf');
  };

  const updateDraft = (field) => (event) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }));
  };

  const customButtons = [
    { label: 'Nuevo', onClick: openNewProduct, icono: 'FaPlusSquare' },
    { label: 'PDF', onClick: exportPdf, icono: 'FaFilePdf' },
  ];

  return (
    <div className="app">
      <div className="container">
        <Header2 opcionesmenu={[]} customButtons={customButtons} titulo="Productos" />
        {error && <div className="error" role="alert">{error}</div>}
        {accountError && <div className="error" role="alert">{accountError}</div>}

        <div className="consultar-content">
          <div className="search-filtro">
            <label htmlFor="products-search">Buscar</label>
            <input
              id="products-search"
              type="search"
              className="search-input"
              placeholder="Código o nombre del producto..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {loading ? <p>Cargando productos...</p> : (
            <div className="table-responsive">
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Categoría</th>
                    <th>IVA</th>
                    <th>Total IVA</th>
                    <th>Cuenta contable</th>
                    <th>Imagen</th>
                    <th>Opciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product, index) => (
                    <tr key={productId(product) || productCode(product) || index}>
                      <td>{productId(product) || '—'}</td>
                      <td>{productCode(product) || '—'}</td>
                      <td>{productName(product) || '—'}</td>
                      <td>{formatPrice(productPrice(product))}</td>
                      <td>{productCategory(product) || '—'}</td>
                      <td>{productIva(product) || '—'}</td>
                      <td>{productTotalIva(product) || '—'}</td>
                      <td>{[accountCode(product.cuenta), accountName(product.cuenta, accounts)].filter(Boolean).join(' - ') || '—'}</td>
                      <td>
                        {productImage(product) ? (
                          <img
                            className="product-thumbnail"
                            src={imageUrl(productImage(product))}
                            alt={productName(product) || 'Imagen del producto'}
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                          />
                        ) : '—'}
                      </td>
                      <td>
                        <button
                          className="action-button edit"
                          type="button"
                          onClick={() => openEditProduct(product)}
                          aria-label={`Editar ${productName(product)}`}
                          title="Editar producto"
                        >
                          <FaEdit />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!visibleProducts.length && (
                    <tr><td colSpan="10">No hay productos para mostrar.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="list-pagination">
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage <= 1}
          >
            Anterior
          </button>
          <span>Página {pageCount ? currentPage : 0} de {pageCount}</span>
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
            disabled={!pageCount || currentPage >= pageCount}
          >
            Siguiente
          </button>
        </div>
      </div>

      {formOpen && (
        <div className="product-modal-overlay" onMouseDown={closeForm}>
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="product-modal-heading">
              <h2 id="product-form-title">{selectedProduct ? 'Editar producto' : 'Nuevo producto'}</h2>
              <button type="button" onClick={closeForm} disabled={saving} aria-label="Cerrar formulario">×</button>
            </div>
            {formError && <div className="error" role="alert">{formError}</div>}
            <form className="product-edit-form" onSubmit={saveProduct}>
              <div className="product-form-grid">
                {!selectedProduct && (
                  <div className="form-group">
                    <label htmlFor="product-id">ID</label>
                    <input
                      id="product-id"
                      type="number"
                      min="1"
                      step="1"
                      value={draft.id}
                      onChange={updateDraft('id')}
                      disabled={saving}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                <label htmlFor="product-code">Código</label>
                <input
                  id="product-code"
                  maxLength="15"
                  value={draft.code}
                  onChange={updateDraft('code')}
                  disabled={Boolean(selectedProduct) || saving}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="product-name">Nombre</label>
                <input
                  id="product-name"
                  maxLength="100"
                  value={draft.name}
                  onChange={updateDraft('name')}
                  disabled={saving}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="product-price">Precio de lista</label>
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price}
                  onChange={updateDraft('price')}
                  disabled={saving}
                  required
                />
              </div>
                <div className="form-group">
                  <label htmlFor="product-category">Categoría</label>
                  <input id="product-category" maxLength="30" value={draft.category} onChange={updateDraft('category')} disabled={saving} required />
                </div>
                <div className="form-group">
                  <label htmlFor="product-image">Ruta o URL de imagen</label>
                  <input id="product-image" maxLength="60" value={draft.image} onChange={updateDraft('image')} disabled={saving} required />
                </div>
                <div className="form-group">
                  <label htmlFor="product-iva">IVA (código)</label>
                  <input id="product-iva" maxLength="2" value={draft.iva} onChange={updateDraft('iva')} disabled={saving} required />
                </div>
                <div className="form-group">
                  <label htmlFor="product-total-iva">Total IVA</label>
                  <input id="product-total-iva" maxLength="5" value={draft.totalIva} onChange={updateDraft('totalIva')} disabled={saving} required />
                </div>
                <div className="form-group">
                  <label htmlFor="product-account">Cuenta contable</label>
                  <select id="product-account" value={draft.account} onChange={updateDraft('account')} disabled={saving}>
                    <option value="">Sin cuenta asignada</option>
                    {accounts.map((account) => {
                      const code = String(account.cuenta ?? account.codigo ?? account.id);
                      return <option key={code} value={code}>{code} - {account.nombre_cuenta ?? account.nombre ?? ''}</option>;
                    })}
                  </select>
                </div>
                {draft.image && (
                  <div className="form-group product-image-preview">
                    <span>Vista previa</span>
                    <img src={imageUrl(draft.image)} alt="Vista previa del producto" />
                  </div>
                )}
              </div>
              <div className="product-edit-actions">
                <button className="action-button" type="button" onClick={closeForm} disabled={saving}>Cancelar</button>
                <button className="action-button button_opcion" type="submit" disabled={saving}>
                  {saving ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default Productos;

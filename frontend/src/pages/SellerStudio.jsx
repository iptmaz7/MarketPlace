import ProductImage from '../components/ProductImage';
import Pagination from '../components/Pagination';
import { useCatalog } from '../hooks/usePagedList';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import formatCurrency from '../utils/formatCurrency';
import { productCategories } from '../utils/categories';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: String(productCategories[0].value),
  image: null,
};

export default function SellerStudio({ user, onClose, onSaved }) {
  const imageInput = useRef(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const catalog = useCatalog({ authorId: user.id });
  const ownProducts = catalog.items;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const startEdit = (product) => {
    imageInput.current.value = '';
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: String(product.categoryValue ?? 0),
      image: null,
    });
    setFeedback('');
  };

  const resetForm = () => {
    imageInput.current.value = '';
    setEditing(null);
    setForm(emptyForm);
  };

  const save = async (event) => {
    event.preventDefault();
    setLoading(true);
    setFeedback('');
    try {
      const saved = editing
        ? await api.updateProduct(
            editing.id,
            form.name.trim(),
            form.description.trim(),
            Number(form.price),
            Number(form.category),
          )
        : await api.createProduct(
            form.name.trim(),
            form.description.trim(),
            Number(form.price),
            Number(form.category),
          );

      if (form.image) {
        try {
          await api.uploadProductImage(saved.id, form.image);
        } catch (error) {
          setEditing(saved);
          await Promise.all([catalog.load(), onSaved()]);
          setFeedback(`Product saved, image upload failed. ${error.message}`);
          return;
        }
      }
      await Promise.all([catalog.load(), onSaved()]);
      resetForm();
      setFeedback(editing ? 'Product updated.' : 'Product created.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to save product.');
    } finally {
      setLoading(false);
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setLoading(true);
    setFeedback('');
    try {
      await api.deleteProduct(product.id);
      await Promise.all([catalog.load(), onSaved(product.id)]);
      if (editing?.id === product.id) resetForm();
      setFeedback('Product deleted.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to delete product.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="seller-overlay" onClick={onClose}>
      <section
        className="seller-studio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="login-heading">
          <div>
            <span className="eyebrow">Seller Workspace</span>
            <h2 id="seller-title">Manage Products</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close seller workspace">✕</button>
        </div>

        <div className="seller-layout">
          <form className="seller-form" onSubmit={save}>
            <h3>{editing ? 'Edit Product' : 'Add Product'}</h3>
            <label>
              Product Name
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                minLength="1"
                maxLength="150"
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows="5"
                maxLength="3000"
              />
            </label>
            <label>
              Product Type
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                required
              >
                {productCategories.map((category) => (
                  <option value={category.value} key={category.value}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Price
              <input
                type="number"
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
                min="0.01"
                max="10000000"
                step="0.01"
                required
              />
            </label>
            <label>
              {editing ? 'Replace Image (optional)' : 'Product Image (optional)'}
              <input
                type="file"
                ref={imageInput}
                accept="image/jpeg,image/png"
                onChange={(event) =>
                  setForm({ ...form, image: event.target.files?.[0] ?? null })
                }
              />
            </label>
            <div className="seller-form-actions">
              <button className="primary-button" disabled={loading} type="submit">
                {loading ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
              </button>
              {editing && (
                <button type="button" className="secondary-button" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
            {feedback && <p className="seller-feedback" role="status">{feedback}</p>}
          </form>

          <div className="seller-products">
            <div className="seller-products-heading">
              <h3>Your Products</h3>
              <span>{catalog.totalCount}</span>
            </div>
            {catalog.loading ? (
              <p role="status">Loading products…</p>
            ) : catalog.error ? null : ownProducts.length ? (
              ownProducts.map((product) => (
                <article className="seller-product" key={product.id}>
                  <div className="seller-product-image" style={{ background: product.color }}>
                    <ProductImage product={product} />
                  </div>
                  <div className="seller-product-copy">
                    <strong>{product.name}</strong>
                    <span>{product.category} · {formatCurrency(product.price)}</span>
                  </div>
                  <div className="seller-product-actions">
                    <button type="button" disabled={loading} onClick={() => startEdit(product)}>Edit</button>
                    <button type="button" className="danger-button" disabled={loading} onClick={() => remove(product)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="seller-empty">
                <span>📦</span>
                <p>Your products will appear here.</p>
              </div>
            )}
            <Pagination list={catalog} />
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, PackageCheck, Plus, Search, X } from 'lucide-react';
import API from '../services/api';
import { EmptyState, PageHeader, ProductImage, StatusBadge } from '../components/ui';
import { formatDate } from '../lib/shop';

interface Warehouse {
  id: number;
  name: string;
  location: string;
  maxCapacity: number;
}

interface StockRow {
  id: number;
  stockQuantity: number;
  product: { id: number; name: string; sku: string; imageUrl?: string };
}

interface PurchaseOrder {
  id: number;
  quantity: number;
  status: string;
  deliveryTrackingNumber?: string;
  createdAt?: string;
  product: { id: number; name: string; sku: string; imageUrl?: string };
  warehouse: { id: number; name: string };
  supplier: { id: number; name: string };
}

interface Option {
  id: number;
  name: string;
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } };
  return e.response?.data?.message || fallback;
}

export const WarehouseDashboard: React.FC = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [products, setProducts] = useState<Option[]>([]);
  const [suppliers, setSuppliers] = useState<Option[]>([]);
  const [filter, setFilter] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [transfer, setTransfer] = useState({ source: '', target: '', productId: '', quantity: '' });
  const [newWarehouse, setNewWarehouse] = useState<{ name: string; location: string; capacity: string } | null>(null);
  const [newPo, setNewPo] = useState<{ supplierId: string; warehouseId: string; productId: string; quantity: string } | null>(null);

  const flash = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const loadData = useCallback(async () => {
    const [wh, po, prod, sup] = await Promise.allSettled([
      API.get('/warehouses'),
      API.get('/suppliers/pos'),
      API.get('/products?size=100&sortBy=name&direction=ASC'),
      API.get('/suppliers'),
    ]);
    if (wh.status === 'fulfilled') {
      setWarehouses(wh.value.data);
      if (wh.value.data.length) setSelectedId((prev) => prev ?? wh.value.data[0].id);
    }
    if (po.status === 'fulfilled') setOrders(po.value.data);
    if (prod.status === 'fulfilled') setProducts(prod.value.data.content || []);
    if (sup.status === 'fulfilled') setSuppliers(sup.value.data);
  }, []);

  const loadStock = useCallback(async () => {
    if (!selectedId) return;
    try {
      const res = await API.get(`/warehouses/${selectedId}/stock`);
      setStock(res.data);
    } catch {
      setStock([]);
    }
  }, [selectedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const selected = warehouses.find((w) => w.id === selectedId);
  const totalUnits = stock.reduce((n, s) => n + s.stockQuantity, 0);
  const incoming = orders.filter((o) => ['PENDING', 'APPROVED', 'SHIPPED'].includes(o.status));
  const visibleStock = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const rows = q ? stock.filter((s) => s.product.name.toLowerCase().includes(q) || s.product.sku.toLowerCase().includes(q)) : stock;
    return [...rows].sort((a, b) => a.stockQuantity - b.stockQuantity);
  }, [stock, filter]);

  const createWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWarehouse) return;
    try {
      await API.post('/warehouses', { name: newWarehouse.name, location: newWarehouse.location, maxCapacity: Number(newWarehouse.capacity) });
      setNewWarehouse(null);
      flash('success', 'Warehouse created.');
      loadData();
    } catch (err) {
      flash('error', errorMessage(err, 'Could not create the warehouse.'));
    }
  };

  const transferStock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await API.post('/warehouses/transfer', {
        sourceWarehouseId: Number(transfer.source),
        targetWarehouseId: Number(transfer.target),
        productId: Number(transfer.productId),
        quantity: Number(transfer.quantity),
      });
      setTransfer((t) => ({ ...t, quantity: '' }));
      flash('success', 'Stock transferred.');
      loadStock();
    } catch (err) {
      flash('error', errorMessage(err, 'Transfer failed.'));
    }
  };

  const createPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPo) return;
    try {
      await API.post('/suppliers/pos', {
        supplierId: Number(newPo.supplierId),
        warehouseId: Number(newPo.warehouseId),
        productId: Number(newPo.productId),
        quantity: Number(newPo.quantity),
      });
      setNewPo(null);
      flash('success', 'Purchase order sent to the supplier.');
      loadData();
    } catch (err) {
      flash('error', errorMessage(err, 'Could not create the purchase order.'));
    }
  };

  const receive = async (po: PurchaseOrder) => {
    try {
      await API.put(`/suppliers/pos/${po.id}/status?status=DELIVERED`);
      flash('success', `Received ${po.quantity} × ${po.product.name} into ${po.warehouse.name}.`);
      loadData();
      loadStock();
    } catch (err) {
      flash('error', errorMessage(err, 'Could not receive this shipment.'));
    }
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <PageHeader
        title="Warehouse"
        description="Stock levels, transfers and incoming supplier shipments."
        actions={
          <>
            <button
              type="button"
              onClick={() => setNewPo({ supplierId: suppliers[0] ? String(suppliers[0].id) : '', warehouseId: selectedId ? String(selectedId) : '', productId: products[0] ? String(products[0].id) : '', quantity: '' })}
              className="btn btn-secondary"
            >
              New purchase order
            </button>
            <button type="button" onClick={() => setNewWarehouse({ name: '', location: '', capacity: '' })} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Add warehouse
            </button>
          </>
        }
      />

      {message && <div className={`alert mb-6 ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {newWarehouse && (
        <form onSubmit={createWarehouse} className="card mb-6 p-6">
          <FormHeader title="New warehouse" onClose={() => setNewWarehouse(null)} />
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="wh-name">Name</label>
              <input id="wh-name" required value={newWarehouse.name} onChange={(e) => setNewWarehouse({ ...newWarehouse, name: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="wh-loc">Location</label>
              <input id="wh-loc" required value={newWarehouse.location} onChange={(e) => setNewWarehouse({ ...newWarehouse, location: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="wh-cap">Capacity (units)</label>
              <input id="wh-cap" type="number" min="1" required value={newWarehouse.capacity} onChange={(e) => setNewWarehouse({ ...newWarehouse, capacity: e.target.value })} className="input" />
            </div>
          </div>
          <div className="mt-5 flex justify-end"><button type="submit" className="btn btn-primary">Create warehouse</button></div>
        </form>
      )}

      {newPo && (
        <form onSubmit={createPo} className="card mb-6 p-6">
          <FormHeader title="New purchase order" onClose={() => setNewPo(null)} />
          {suppliers.length === 0 ? (
            <p className="text-sm text-muted">There are no suppliers yet. Suppliers add their company profile from the supplier portal.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="label" htmlFor="po-sup">Supplier</label>
                <select id="po-sup" value={newPo.supplierId} onChange={(e) => setNewPo({ ...newPo, supplierId: e.target.value })} className="input">
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="po-wh">Deliver to</label>
                <select id="po-wh" value={newPo.warehouseId} onChange={(e) => setNewPo({ ...newPo, warehouseId: e.target.value })} className="input">
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="po-prod">Product</label>
                <select id="po-prod" value={newPo.productId} onChange={(e) => setNewPo({ ...newPo, productId: e.target.value })} className="input">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="po-qty">Quantity</label>
                <input id="po-qty" type="number" min="1" required value={newPo.quantity} onChange={(e) => setNewPo({ ...newPo, quantity: e.target.value })} className="input" />
              </div>
            </div>
          )}
          <div className="mt-5 flex justify-end"><button type="submit" disabled={suppliers.length === 0} className="btn btn-primary">Send order</button></div>
        </form>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {warehouses.map((w) => {
          const active = w.id === selectedId;
          return (
            <button key={w.id} type="button" onClick={() => setSelectedId(w.id)} className={`card p-5 text-left transition cursor-pointer ${active ? 'ring-2 ring-fg' : 'hover:border-line-strong'}`}>
              <p className="font-medium text-fg">{w.name}</p>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" /> {w.location}</p>
              {active ? (
                <>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-fg" style={{ width: `${Math.min(100, (totalUnits / Math.max(1, w.maxCapacity)) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted tabular-nums">{totalUnits.toLocaleString()} of {w.maxCapacity.toLocaleString()} units</p>
                </>
              ) : (
                <p className="mt-4 text-xs text-muted tabular-nums">Capacity {w.maxCapacity.toLocaleString()} units</p>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <h2 className="font-semibold">{selected ? `Stock in ${selected.name}` : 'Stock'}</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name or SKU" className="input h-8 w-56 pl-8 text-sm" aria-label="Filter stock" />
            </div>
          </div>
          <div className="max-h-[560px] overflow-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th className="text-right">On hand</th>
                </tr>
              </thead>
              <tbody>
                {visibleStock.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <ProductImage src={s.product.imageUrl} alt={s.product.name} className="h-9 w-9 shrink-0 rounded-md" />
                        <span className="font-medium text-fg">{s.product.name}</span>
                      </div>
                    </td>
                    <td className="font-mono text-xs">{s.product.sku}</td>
                    <td className="text-right tabular-nums">
                      {s.stockQuantity <= 10 ? <span className="badge badge-danger">{s.stockQuantity} low</span> : s.stockQuantity}
                    </td>
                  </tr>
                ))}
                {visibleStock.length === 0 && (
                  <tr><td colSpan={3} className="py-10 text-center text-muted">No stock records.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <form onSubmit={transferStock} className="card space-y-4 p-5">
          <h2 className="font-semibold">Transfer stock</h2>
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label className="label" htmlFor="t-from">From</label>
              <select id="t-from" required value={transfer.source} onChange={(e) => setTransfer({ ...transfer, source: e.target.value })} className="input">
                <option value="">Select</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <ArrowRight className="mb-2.5 h-4 w-4 text-muted" />
            <div>
              <label className="label" htmlFor="t-to">To</label>
              <select id="t-to" required value={transfer.target} onChange={(e) => setTransfer({ ...transfer, target: e.target.value })} className="input">
                <option value="">Select</option>
                {warehouses.filter((w) => String(w.id) !== transfer.source).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="t-prod">Product</label>
            <select id="t-prod" required value={transfer.productId} onChange={(e) => setTransfer({ ...transfer, productId: e.target.value })} className="input">
              <option value="">Select a product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="t-qty">Quantity</label>
            <input id="t-qty" type="number" min="1" required value={transfer.quantity} onChange={(e) => setTransfer({ ...transfer, quantity: e.target.value })} className="input" />
          </div>
          <button type="submit" className="btn btn-primary w-full">Transfer</button>
        </form>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Incoming shipments</h2>
        {incoming.length === 0 ? (
          <EmptyState icon={<PackageCheck className="h-5 w-5" />} title="Nothing on the way" description="Purchase orders you send to suppliers will appear here until they arrive." />
        ) : (
          <div className="card overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>PO</th>
                  <th>Product</th>
                  <th>Supplier</th>
                  <th>Destination</th>
                  <th className="text-right">Qty</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {incoming.map((po) => (
                  <tr key={po.id}>
                    <td className="whitespace-nowrap">
                      <p className="font-medium text-fg">#{po.id}</p>
                      <p className="text-xs text-muted">{formatDate(po.createdAt)}</p>
                    </td>
                    <td>{po.product.name}</td>
                    <td>{po.supplier.name}</td>
                    <td>{po.warehouse.name}</td>
                    <td className="text-right tabular-nums">{po.quantity}</td>
                    <td>
                      <StatusBadge status={po.status} />
                      {po.deliveryTrackingNumber && <p className="mt-1 font-mono text-xs text-muted">{po.deliveryTrackingNumber}</p>}
                    </td>
                    <td className="text-right">
                      {po.status === 'SHIPPED' ? (
                        <button type="button" onClick={() => receive(po)} className="btn btn-primary btn-sm">Receive</button>
                      ) : (
                        <span className="text-xs text-muted">Awaiting supplier</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

const FormHeader: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => (
  <div className="mb-5 flex items-center justify-between">
    <h2 className="font-semibold">{title}</h2>
    <button type="button" onClick={onClose} className="icon-btn" aria-label="Close"><X className="h-4 w-4" /></button>
  </div>
);

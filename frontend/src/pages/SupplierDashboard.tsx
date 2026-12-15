import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Truck, X } from 'lucide-react';
import API from '../services/api';
import { EmptyState, PageHeader, ProductImage, StatusBadge } from '../components/ui';
import { formatDate } from '../lib/shop';

interface Supplier {
  id: number;
  name: string;
  contactEmail?: string;
  phone?: string;
  address?: string;
}

interface PurchaseOrder {
  id: number;
  quantity: number;
  status: string;
  deliveryTrackingNumber?: string;
  createdAt?: string;
  product: { name: string; sku: string; imageUrl?: string };
  warehouse: { name: string };
  supplier: { id: number };
}

const EMPTY = { name: '', contactEmail: '', phone: '', address: '' };

export const SupplierDashboard: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [shippingId, setShippingId] = useState<number | null>(null);
  const [tracking, setTracking] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const flash = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const loadData = useCallback(async () => {
    const [sup, po] = await Promise.allSettled([API.get('/suppliers'), API.get('/suppliers/pos')]);
    if (sup.status === 'fulfilled') {
      setSuppliers(sup.value.data);
      if (sup.value.data.length) setSelectedId((prev) => prev ?? sup.value.data[0].id);
    }
    if (po.status === 'fulfilled') setOrders(po.value.data);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selected = suppliers.find((s) => s.id === selectedId);
  const supplierOrders = orders.filter((po) => po.supplier.id === selectedId).sort((a, b) => b.id - a.id);
  const openOrders = supplierOrders.filter((po) => po.status === 'PENDING' || po.status === 'APPROVED');

  const saveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    try {
      if (editingId) await API.put(`/suppliers/${editingId}`, form);
      else {
        const res = await API.post('/suppliers', form);
        setSelectedId(res.data.id);
      }
      flash('success', editingId ? 'Company details updated.' : 'Supplier added.');
      setForm(null);
      loadData();
    } catch {
      flash('error', 'Could not save the supplier.');
    }
  };

  const ship = async (e: React.FormEvent, poId: number) => {
    e.preventDefault();
    if (!tracking.trim()) return;
    try {
      await API.put(`/suppliers/pos/${poId}/ship?trackingNumber=${encodeURIComponent(tracking.trim())}`);
      flash('success', `PO #${poId} marked as shipped.`);
      setShippingId(null);
      setTracking('');
      loadData();
    } catch {
      flash('error', 'Could not ship this order.');
    }
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <PageHeader
        title="Supplier portal"
        description="Review purchase orders and ship them to our warehouses."
        actions={
          <button type="button" onClick={() => { setEditingId(null); setForm({ ...EMPTY }); }} className="btn btn-secondary">
            <Plus className="h-4 w-4" /> Add supplier
          </button>
        }
      />

      {message && <div className={`alert mb-6 ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {form && (
        <form onSubmit={saveSupplier} className="card mb-6 p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">{editingId ? 'Edit company details' : 'New supplier'}</h2>
            <button type="button" onClick={() => setForm(null)} className="icon-btn" aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="s-name">Company name</label>
              <input id="s-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="s-email">Email</label>
              <input id="s-email" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="s-phone">Phone</label>
              <input id="s-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="s-address">Address</label>
              <input id="s-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setForm(null)} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      )}

      {suppliers.length === 0 ? (
        <EmptyState icon={<Building2 className="h-5 w-5" />} title="No suppliers yet" description="Add your company to start receiving purchase orders." action={<button type="button" onClick={() => setForm({ ...EMPTY })} className="btn btn-primary">Add supplier</button>} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-2">
            {suppliers.map((s) => {
              const open = orders.filter((po) => po.supplier.id === s.id && (po.status === 'PENDING' || po.status === 'APPROVED')).length;
              return (
                <button key={s.id} type="button" onClick={() => setSelectedId(s.id)} className={`card flex w-full items-center justify-between gap-3 p-4 text-left transition cursor-pointer ${s.id === selectedId ? 'ring-2 ring-fg' : 'hover:border-line-strong'}`}>
                  <span className="truncate font-medium">{s.name}</span>
                  {open > 0 && <span className="badge badge-warning">{open} open</span>}
                </button>
              );
            })}
          </aside>

          <div className="space-y-6">
            {selected && (
              <section className="card flex flex-wrap items-start justify-between gap-4 p-6">
                <div>
                  <h2 className="text-lg font-semibold">{selected.name}</h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-muted">
                    {selected.contactEmail && <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> {selected.contactEmail}</li>}
                    {selected.phone && <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {selected.phone}</li>}
                    {selected.address && <li className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {selected.address}</li>}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(selected.id);
                    setForm({ name: selected.name, contactEmail: selected.contactEmail || '', phone: selected.phone || '', address: selected.address || '' });
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit details
                </button>
              </section>
            )}

            <section>
              <h2 className="mb-3 font-semibold">
                Purchase orders {openOrders.length > 0 && <span className="font-normal text-muted">· {openOrders.length} waiting to ship</span>}
              </h2>
              {supplierOrders.length === 0 ? (
                <EmptyState icon={<Truck className="h-5 w-5" />} title="No purchase orders" description="Orders from our warehouse team will appear here." />
              ) : (
                <ul className="card divide-y divide-line">
                  {supplierOrders.map((po) => (
                    <li key={po.id} className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-4">
                        <ProductImage src={po.product.imageUrl} alt={po.product.name} className="h-12 w-12 shrink-0 rounded-md" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{po.quantity} × {po.product.name}</p>
                          <p className="text-sm text-muted">
                            PO #{po.id} · to {po.warehouse.name}
                            {po.createdAt && <> · {formatDate(po.createdAt)}</>}
                          </p>
                          {po.deliveryTrackingNumber && <p className="mt-1 font-mono text-xs text-muted">Tracking {po.deliveryTrackingNumber}</p>}
                        </div>
                        <StatusBadge status={po.status} />
                        {(po.status === 'PENDING' || po.status === 'APPROVED') && shippingId !== po.id && (
                          <button type="button" onClick={() => { setShippingId(po.id); setTracking(''); }} className="btn btn-primary btn-sm">
                            <Truck className="h-3.5 w-3.5" /> Ship
                          </button>
                        )}
                      </div>
                      {shippingId === po.id && (
                        <form onSubmit={(e) => ship(e, po.id)} className="mt-4 flex flex-wrap items-end gap-2 rounded-lg bg-subtle p-3">
                          <div className="min-w-56 flex-1">
                            <label className="label" htmlFor={`track-${po.id}`}>Tracking number</label>
                            <input id={`track-${po.id}`} autoFocus required value={tracking} onChange={(e) => setTracking(e.target.value)} className="input font-mono" placeholder="e.g. 1Z999AA10123456784" />
                          </div>
                          <button type="submit" className="btn btn-primary">Confirm shipment</button>
                          <button type="button" onClick={() => setShippingId(null)} className="btn btn-ghost">Cancel</button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

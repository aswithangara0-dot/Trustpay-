import { useEffect } from 'react';
import { CheckCircle2, Package, Truck, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { OrderRecord, OrderStage } from '../types/store';

interface OrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onAdvanceOrderStage: (orderNumber: string) => void;
}

const STAGES: OrderStage[] = ['Confirmed', 'Packed', 'Shipped', 'Delivered'];

export function OrderHistoryModal({
  isOpen,
  onClose,
  orders,
  onAdvanceOrderStage,
}: OrderHistoryModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Your Orders and Live Shipment Tracking"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] bg-white rounded-lg border border-zinc-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0 bg-[#2874F0] text-white">
          <div className="flex items-center gap-2.5">
            <Package className="w-4 h-4 text-[#FFE500]" />
            <h2 className="font-editorial text-xl font-semibold">Orders &amp; Tracking</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders"
            className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#111827]">No orders placed yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Completed orders appear here with live 4-stage shipment tracking.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const currentIdx = STAGES.indexOf(order.stage);
                return (
                  <div
                    key={order.orderNumber}
                    className="border border-zinc-200 rounded-lg p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#111827]">
                          Order #{order.orderNumber}
                        </span>
                        <span className="mx-2 text-zinc-300">·</span>
                        <span className="text-xs text-zinc-500">
                          Placed{' '}
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{order.stage}</span>
                      </span>
                    </div>

                    {/* 4-Stage Tracking Timeline */}
                    <div className="py-2">
                      <div className="grid grid-cols-4 gap-2">
                        {STAGES.map((stageName, idx) => {
                          const completed = idx <= currentIdx;
                          return (
                            <div key={stageName} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  completed ? 'bg-emerald-600' : 'bg-zinc-200'
                                }`}
                              />
                              <p
                                className={`text-[11px] font-medium ${
                                  completed ? 'text-[#111827]' : 'text-zinc-400'
                                }`}
                              >
                                {stageName}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-sm text-zinc-700">
                      {order.items.map((item) => (
                        <li
                          key={`${item.productId}-${item.variantName}`}
                          className="flex justify-between gap-4"
                        >
                          <span className="truncate">
                            {item.name} ({item.variantName}) × {item.quantity}
                          </span>
                          <span className="font-mono tabular-nums text-[#111827] shrink-0">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                      <div className="flex items-center gap-2">
                        <Truck className="w-3.5 h-3.5 text-zinc-400" />
                        <span>
                          {order.customer.city}, {order.customer.postalCode} ·{' '}
                          {order.paymentMethod.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {currentIdx < STAGES.length - 1 && (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStage(order.orderNumber)}
                            className="px-2.5 py-1 border border-zinc-300 rounded text-xs font-medium text-[#111827] hover:bg-zinc-50"
                          >
                            Update Tracking Status
                          </button>
                        )}
                        <span className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                          Total: {formatINR(order.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

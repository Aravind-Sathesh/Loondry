'use client';

import { useState, useEffect } from 'react';
import { PackageCheck } from 'lucide-react';

interface OrderLineItem {
  product_name: string;
  product_quantity: number;
  unit_of_measure?: string;
}

interface OrderData {
  _mo_week: string;
  status: string;
  date_given?: number | string;
  wash_no?: string | null;
  _mo_token_no?: string;
  _mo_rack?: string;
  _mo_row_no?: string;
  _mo_instance_id: string;
  _mo_recorded_at?: number | string;
  _mo_updated_at?: number | string;
  pickup_date?: number | string;
  received_date?: number | string;
  receive_date?: number | string;
  received_at?: number | string;
  ready_for_pickup_date?: number | string;
  ready_date?: number | string;
  collected_date?: number | string;
  collected_at?: number | string;
  _mo_pickup_date?: number | string;
  laundry_received_at?: number | string;
  enter_washing_load?: {
    summary?: {
      total_units?: number;
    };
    values?: OrderLineItem[];
  };
}

interface Order {
  _id: string;
  _mo_updated_at?: number | string;
  data: OrderData;
}

interface OrderHistoryProps {
  auth: {
    accessToken: string;
    userProfile;
  };
}

export default function OrderHistory({ auth }: OrderHistoryProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [collectingIds, setCollectingIds] = useState<Set<string>>(new Set());
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const isValidDateValue = (value: unknown) => {
    if (value === null || value === undefined || value === '') return false;

    const normalized =
      typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value)
        : value;

    return !Number.isNaN(new Date(normalized as string | number).getTime());
  };

  const firstValidDate = (...values: unknown[]) =>
    values.find((value) => isValidDateValue(value));

  const formatDateTime = (value: unknown) => {
    if (!isValidDateValue(value)) return 'Not yet';

    const normalized =
      typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value)
        : value;

    return new Date(normalized as string | number).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getStatusDateInfo = (order: Order) => {
    const status = order.data.status;

    if (status === 'COLLECTED') {
      return {
        label: 'Collected',
        value: firstValidDate(
          order.data.pickup_date,
          order.data.collected_date,
          order.data.collected_at,
          order.data._mo_pickup_date,
          order.data._mo_updated_at,
          order._mo_updated_at,
          order.data._mo_recorded_at,
          order.data.date_given,
        ),
      };
    }

    if (status === 'READY FOR PICKUP') {
      return {
        label: 'Ready',
        value: firstValidDate(
          order.data.received_date,
          order.data.receive_date,
          order.data.received_at,
          order.data.ready_for_pickup_date,
          order.data.ready_date,
          order.data.laundry_received_at,
          order.data._mo_updated_at,
          order._mo_updated_at,
          order.data._mo_recorded_at,
          order.data.date_given,
        ),
      };
    }

    return {
      label: 'Submitted',
      value: firstValidDate(
        order.data.date_given,
        order.data._mo_recorded_at,
        order.data._mo_updated_at,
        order._mo_updated_at,
      ),
    };
  };

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      setError('');
      try {
        const res = await fetch('/api/get-history', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${auth.accessToken}`,
          },
        });
        const data = await res.json();
        if (res.ok) {
          setOrders(data);
        } else {
          setError(data.message || 'Failed to fetch history.');
        }
      } catch {
        setError('A client-side error occurred.');
      }
      setIsLoading(false);
    };

    if (auth.accessToken) {
      fetchHistory();
    }
  }, [auth.accessToken]);

  const handleCollectOrder = async (instanceId: string) => {
    setCollectingIds((prev) => new Set(prev).add(instanceId));

    try {
      const res = await fetch('/api/collect-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify({
          instanceId: instanceId,
          userProfile: auth.userProfile,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const now = Date.now();
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order.data._mo_instance_id === instanceId
              ? {
                  ...order,
                  data: {
                    ...order.data,
                    status: 'COLLECTED',
                    pickup_date: now,
                    _mo_updated_at: now,
                  },
                  _mo_updated_at: now,
                }
              : order,
          ),
        );
      } else {
        alert(`Failed to collect order: ${data.message || 'Unknown error'}`);
      }
    } catch {
      alert('Client-side error while collecting order.');
    } finally {
      setCollectingIds((prev) => {
        const next = new Set(prev);
        next.delete(instanceId);
        return next;
      });
    }
  };

  if (isLoading) {
    return (
      <div className='min-h-dvh pb-24 px-6 pt-8'>
        <div className='h-8 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-lg animate-pulse mb-8'></div>
        <div className='space-y-4'>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className='p-5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl animate-pulse'
            >
              <div className='flex justify-between items-center mb-4'>
                <div className='h-6 w-20 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                <div className='h-6 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-full'></div>
              </div>
              <div className='space-y-2'>
                <div className='flex justify-between'>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                  <div className='h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                </div>
                <div className='flex justify-between'>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                  <div className='h-4 w-20 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                </div>
                <div className='flex justify-between'>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                  <div className='h-4 w-20 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                </div>
                <div className='flex justify-between'>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                </div>
                <div className='flex justify-between'>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                  <div className='h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded'></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='min-h-dvh flex items-center justify-center'>
        <p className='text-red-600 dark:text-red-400'>{error}</p>
      </div>
    );
  }

  return (
    <div className='min-h-dvh pb-24 px-6 pt-8'>
      <h1 className='text-3xl font-bold mb-8 text-zinc-900 dark:text-white'>
        Order History
      </h1>
      <div className='space-y-4'>
        {orders.length > 0 ? (
          orders.map((order) => {
            const isReady = order.data.status === 'READY FOR PICKUP';
            const isCollecting = collectingIds.has(order.data._mo_instance_id);
            const isExpanded = expandedOrderId === order.data._mo_instance_id;
            const lineItems =
              order.data.enter_washing_load?.values?.filter(
                (item) => Number(item.product_quantity) > 0,
              ) || [];
            const totalUnits =
              order.data.enter_washing_load?.summary?.total_units ||
              lineItems.reduce(
                (sum, item) => sum + Number(item.product_quantity || 0),
                0,
              );
            const statusDateInfo = getStatusDateInfo(order);

            return (
              <div
                key={order._id}
                className='p-5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl'
              >
                <button
                  type='button'
                  onClick={() =>
                    setExpandedOrderId((prev) =>
                      prev === order.data._mo_instance_id
                        ? null
                        : order.data._mo_instance_id,
                    )
                  }
                  className='w-full text-left'
                >
                  <div className='flex justify-between items-center mb-4 gap-3'>
                    <span className='text-lg font-semibold text-zinc-900 dark:text-white'>
                      Week {order.data._mo_week}
                    </span>
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${
                        order.data.status === 'COLLECTED'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          : order.data.status === 'READY FOR PICKUP'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-400'
                      }`}
                    >
                      {order.data.status}
                    </span>
                  </div>

                  <div className='space-y-2 text-sm text-zinc-600 dark:text-zinc-400'>
                    <div className='flex justify-between'>
                      <span>{statusDateInfo.label}:</span>
                      <span className='font-medium text-zinc-900 dark:text-white'>
                        {formatDateTime(statusDateInfo.value)}
                      </span>
                    </div>
                    <div className='flex justify-between'>
                      <span>Items:</span>
                      <span className='font-medium text-zinc-900 dark:text-white'>
                        {totalUnits} units
                      </span>
                    </div>
                    <div className='flex justify-between'>
                      <span>Wash #:</span>
                      <span className='font-medium text-zinc-900 dark:text-white'>
                        {order.data.wash_no || '-'}
                      </span>
                    </div>
                    <div className='flex justify-between'>
                      <span>Token:</span>
                      <span className='font-medium text-zinc-900 dark:text-white'>
                        {order.data._mo_token_no || '-'}
                      </span>
                    </div>
                    {order.data._mo_rack?.trim() && (
                      <div className='flex justify-between'>
                        <span>Rack:</span>
                        <span className='font-medium text-zinc-900 dark:text-white'>
                          {(order.data._mo_rack || '-') +
                            (order.data._mo_row_no || '')}
                        </span>
                      </div>
                    )}
                  </div>
                </button>

                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isExpanded ? 'grid-rows-[1fr] mt-3' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className='overflow-hidden'>
                    <div className='border-t border-zinc-200 dark:border-zinc-800 pt-4'>
                      <div>
                        {lineItems.length > 0 ? (
                          <div className='rounded-lg border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800'>
                            {lineItems.map((item) => (
                              <div
                                key={`${order._id}-${item.product_name}`}
                                className='flex items-center justify-between text-sm px-3 py-2'
                              >
                                <span className='text-zinc-600 dark:text-zinc-400'>
                                  {item.product_name}
                                </span>
                                <span className='font-medium text-zinc-700 dark:text-zinc-300'>
                                  {item.product_quantity}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className='text-sm text-zinc-500 dark:text-zinc-400'>
                            No line-item details available for this order.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {isReady && (
                  <button
                    type='button'
                    onClick={() =>
                      handleCollectOrder(order.data._mo_instance_id)
                    }
                    disabled={isCollecting}
                    className='w-full mt-4 px-5 py-3 bg-sky-400 hover:bg-sky-500 active:scale-[0.98] disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-600 disabled:cursor-not-allowed disabled:active:scale-100 rounded-lg font-semibold text-white shadow-sm hover:shadow transition-all flex items-center justify-center gap-2'
                  >
                    {isCollecting ? (
                      <span>Collecting...</span>
                    ) : (
                      <>
                        <PackageCheck size={18} />
                        Mark as Collected
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <div className='text-center py-12'>
            <p className='text-zinc-500 dark:text-zinc-400'>
              No recent orders found.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { PackageCheck } from 'lucide-react';

interface Order {
  _id: string;
  data: {
    _mo_week: string;
    status: string;
    date_given: number;
    wash_no: string;
    _mo_token_no: string;
    _mo_rack: string;
    _mo_row_no: string;
    _mo_instance_id: string;
    enter_washing_load: {
      summary: {
        total_units: number;
      };
    };
  };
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
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order.data._mo_instance_id === instanceId
              ? { ...order, data: { ...order.data, status: 'COLLECTED' } }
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
      <div className='h-screen overflow-auto pb-24 px-6 pt-8'>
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
      <div className='h-screen flex items-center justify-center'>
        <p className='text-red-600 dark:text-red-400'>{error}</p>
      </div>
    );
  }

  return (
    <div className='h-screen overflow-auto pb-24 px-6 pt-8'>
      <h1 className='text-3xl font-bold mb-8 text-zinc-900 dark:text-white'>
        Order History
      </h1>
      <div className='space-y-4'>
        {orders.length > 0 ? (
          orders.map((order) => {
            const isReady = order.data.status === 'READY FOR PICKUP';
            const isCollecting = collectingIds.has(order.data._mo_instance_id);

            return (
              <div
                key={order._id}
                className='p-5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl'
              >
                <div className='flex justify-between items-center mb-4'>
                  <span className='text-lg font-semibold text-zinc-900 dark:text-white'>
                    Week {order.data._mo_week}
                  </span>
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${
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
                    <span>Date:</span>
                    <span className='font-medium text-zinc-900 dark:text-white'>
                      {new Date(order.data.date_given).toLocaleDateString(
                        'en-GB',
                        {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        },
                      )}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span>Items:</span>
                    <span className='font-medium text-zinc-900 dark:text-white'>
                      {order.data.enter_washing_load.summary.total_units} units
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span>Wash #:</span>
                    <span className='font-medium text-zinc-900 dark:text-white'>
                      {order.data.wash_no}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span>Token:</span>
                    <span className='font-medium text-zinc-900 dark:text-white'>
                      {order.data._mo_token_no}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span>Rack:</span>
                    <span className='font-medium text-zinc-900 dark:text-white'>
                      {order.data._mo_rack}
                      {order.data._mo_row_no}
                    </span>
                  </div>
                </div>

                {isReady && (
                  <button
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

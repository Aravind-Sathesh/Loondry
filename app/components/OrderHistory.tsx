'use client';

import { useState, useEffect } from 'react';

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
  };
}

export default function OrderHistory({ auth }: OrderHistoryProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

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

  if (isLoading) {
    return (
      <div className='h-screen flex items-center justify-center'>
        <p className='text-zinc-500 dark:text-zinc-400'>Loading history...</p>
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
          orders.map((order) => (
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
            </div>
          ))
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

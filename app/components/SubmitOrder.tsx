'use client';

import { useState, useEffect } from 'react';
import {
  Save,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const allLaundryItems = [
  { code: 'LI006', name: 'T-Shirt', price: 1, uom: 'pcs' },
  { code: 'LI005', name: 'Shirt', price: 1, uom: 'pcs' },
  { code: 'LI008', name: 'Jeans', price: 1, uom: 'pcs' },
  { code: 'LI024', name: 'Shorts', price: 1, uom: 'pcs' },
  { code: 'LI025', name: 'Track Pant', price: 1, uom: 'pcs' },
  { code: 'LI007', name: 'Trouser', price: 1, uom: 'pcs' },
  { code: 'LI028', name: 'Socks Pair', price: 1, uom: 'pcs' },
  { code: 'LI040', name: 'Undergarment', price: 1, uom: 'pcs' },
  { code: 'LI029', name: 'Handkerchief', price: 1, uom: 'pcs' },
  { code: 'LI037', name: 'Towel', price: 1, uom: 'pcs' },
  { code: 'LI042', name: 'Others', price: 1, uom: 'pcs' },
  { code: 'LI010', name: 'Sweater / Cardigan/Jerkin', price: 1, uom: 'pcs' },
  { code: 'LI009', name: 'Denim Jacket', price: 1, uom: 'pcs' },
  { code: 'LI001', name: 'Blazer / Sport Jacket', price: 1, uom: 'pcs' },
  { code: 'LI035', name: 'Bedsheet', price: 1, uom: 'pcs' },
  { code: 'LI038', name: 'Pillow Cover', price: 1, uom: 'pcs' },
  { code: 'LI039', name: 'Blanket/Quilt', price: 1, uom: 'pcs' },
  { code: 'LI036', name: 'Curtain', price: 1, uom: 'pcs' },
  { code: 'LI002', name: 'Waist Coat', price: 1, uom: 'pcs' },
  { code: 'LI003', name: 'Sherwani', price: 1, uom: 'pcs' },
  { code: 'LI004', name: 'Safari Suit', price: 1, uom: 'pcs' },
  { code: 'LI011', name: 'Kurta', price: 1, uom: 'pcs' },
  { code: 'LI012', name: 'Ladies Evening Dress', price: 1, uom: 'pcs' },
  { code: 'LI013', name: 'Ghagra Top & Skirt', price: 1, uom: 'pcs' },
  { code: 'LI014', name: 'Lehenga', price: 1, uom: 'pcs' },
  { code: 'LI015', name: 'Ladies Trouser', price: 1, uom: 'pcs' },
  { code: 'LI016', name: 'Ladies Dress', price: 1, uom: 'pcs' },
  { code: 'LI017', name: 'Skirt / Frock', price: 1, uom: 'pcs' },
  { code: 'LI018', name: 'Night Gown', price: 1, uom: 'pcs' },
  { code: 'LI019', name: 'Shawl', price: 1, uom: 'pcs' },
  { code: 'LI020', name: 'Scarf', price: 1, uom: 'pcs' },
  { code: 'LI021', name: 'Stockings', price: 1, uom: 'pcs' },
  { code: 'LI022', name: 'Slips', price: 1, uom: 'pcs' },
  { code: 'LI023', name: 'Dupatta', price: 1, uom: 'pcs' },
  { code: 'LI026', name: 'Track Suit', price: 1, uom: 'pcs' },
  { code: 'LI027', name: 'Tie', price: 1, uom: 'pcs' },
  { code: 'LI030', name: 'Saree', price: 1, uom: 'pcs' },
  { code: 'LI031', name: 'Blouse', price: 1, uom: 'pcs' },
  { code: 'LI032', name: 'Salwar', price: 1, uom: 'pcs' },
  { code: 'LI033', name: 'Kameez', price: 1, uom: 'pcs' },
  { code: 'LI034', name: 'Ladies Top', price: 1, uom: 'pcs' },
].map((item) => ({ ...item, quantity: '' }));

interface SubmitOrderProps {
  auth: {
    accessToken: string;
    userProfile: {
      user_id: string;
      user_alias: string;
      desig_id: string;
      desig_name: string;
      s_email_id: string;
    };
  } | null;
  isCheckingSession?: boolean;
  onLatestOrderPlaced?: (washNumber: string) => void;
}

const LATEST_ORDER_STORAGE_KEY = 'latest_order';

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : null;

const toSixDigitOrderNumber = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const normalized = String(Math.trunc(value));
    return /^\d{6}$/.test(normalized) ? normalized : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{6}$/.test(trimmed)) {
      return trimmed;
    }

    const match = trimmed.match(/\b\d{6}\b/);
    return match ? match[0] : null;
  }

  return null;
};

const extractWashNumber = (response: unknown): string | null => {
  const root = asRecord(response);
  if (!root) return null;

  const data = asRecord(root.data);
  const nestedData = asRecord(data?.data);
  const candidates = [
    root.wash_no,
    data?.wash_no,
    nestedData?.wash_no,
    root.order_no,
    data?.order_no,
    root.order_number,
    data?.order_number,
    root.message,
    data?.message,
  ];

  for (const candidate of candidates) {
    const washNumber = toSixDigitOrderNumber(candidate);
    if (washNumber) return washNumber;
  }

  return null;
};

export default function SubmitOrder({
  auth,
  isCheckingSession,
  onLatestOrderPlaced,
}: SubmitOrderProps) {
  const [laundryItems, setLaundryItems] = useState(allLaundryItems);
  const [weekNumber, setWeekNumber] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [summary, setSummary] = useState({ types: 0, units: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [responseMessage, setResponseMessage] = useState({
    text: '',
    type: '',
  });

  useEffect(() => {
    const today = new Date();
    setOrderDate(today.toISOString().split('T')[0]);
    setWeekNumber(String(getWeekNumber(today)));
  }, []);

  useEffect(() => {
    let types = 0,
      units = 0;
    laundryItems.forEach((item) => {
      const qty = parseInt(item.quantity) || 0;
      if (qty > 0) {
        types++;
        units += qty;
      }
    });
    setSummary({ types, units });
  }, [laundryItems]);

  useEffect(() => {
    if (responseMessage.text && responseMessage.type) {
      const timer = setTimeout(() => {
        setResponseMessage({ text: '', type: '' });
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [responseMessage]);

  const getWeekNumber = (d: Date) => {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  };

  const handleQuantityChange = (code: string, quantity: string) => {
    const newItems = laundryItems.map((item) =>
      item.code === code ? { ...item, quantity } : item,
    );
    setLaundryItems(newItems);
  };

  const handleClear = () => {
    setLaundryItems(allLaundryItems);
    setSearchTerm('');
  };

  const buildPayload = () => {
    if (!auth) return null;
    const values = [];
    let total_line_items = 0,
      total_units = 0,
      total_amount = 0;

    laundryItems.forEach((input) => {
      const quantity = parseInt(input.quantity);
      if (quantity > 0) {
        const price = input.price;
        values.push({
          instance_id: Math.random().toString(36).substring(2, 12),
          product_code: input.code,
          product_name: input.name,
          price_per_unit: price,
          unit_of_measure: input.uom,
          product_quantity: quantity,
          currency: '#',
          status: 'ACTIVE',
          total_dis_amt: 0,
          amt_pre_tx: quantity * price,
          tx_amt: 0,
          amt_post_tx: quantity * price,
          total_price: quantity * price,
        });
        total_line_items++;
        total_units += quantity;
        total_amount += quantity * price;
      }
    });

    const selectedDate = new Date(orderDate);
    const timestamp = selectedDate.getTime();

    return {
      meta: {
        template_id: '648f3c962722d33dc35c8e37',
        view_name: '',
        team_id: 'BPA9NWV7LD6FRYN',
        user_profile: {
          user_id: auth.userProfile.user_id,
          user_alias: auth.userProfile.user_alias,
          desig_id: auth.userProfile.desig_id,
          desig_name:
            localStorage.getItem('custom_roll_number') ||
            auth.userProfile.desig_name,
        },
        time_zone: 'Asia/Calcutta',
        user_agent: navigator.userAgent,
        status: 'PENDING',
      },
      payload: {
        wash_no: null,
        date_given: timestamp,
        s_name: auth.userProfile.user_alias,
        enter_washing_load: {
          label: `${total_line_items} items|${total_units} units # ${total_amount}`,
          values,
          summary: {
            total_line_items,
            total_units,
            total_amount,
            currency: '#',
            total_discount: 0,
            total_tax: 0,
            amount_before_tax: 0,
          },
        },
        wash_type: 'WASH & IRON',
        s_roll_no:
          localStorage.getItem('custom_roll_number') ||
          auth.userProfile.desig_name,
        hostel_name: 'Ram Bhavan',
        s_email_id: auth.userProfile.s_email_id,
        _mo_i_understand_that_any_clothes_exceeding_25_pcs_will_be_returned_by_the_laundry:
          'Yes',
        status: 'WASH ORDER',
        _mo_week: weekNumber,
        _mo_start_time: timestamp,
        _mo_recorded_at: timestamp,
        _mo_end_time: timestamp,
        _mo_instance_id: Math.random().toString(36).substring(2, 12),
      },
    };
  };

  const handleSaveItems = () => {
    localStorage.setItem('saved_laundry_items', JSON.stringify(laundryItems));
    setResponseMessage({ text: 'Items saved locally!', type: 'success' });
  };

  const handleLoadItems = () => {
    const saved = localStorage.getItem('saved_laundry_items');
    if (saved) {
      setLaundryItems(JSON.parse(saved));
      setResponseMessage({ text: 'Items loaded!', type: 'success' });
    } else {
      setResponseMessage({ text: 'No saved items found.', type: 'error' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setResponseMessage({
        text: 'Please login from the Profile tab to submit your order.',
        type: 'error',
      });
      return;
    }
    setIsLoading(true);
    setResponseMessage({ text: 'Submitting order...', type: '' });

    const payload = buildPayload();
    if (!payload || payload.payload.enter_washing_load.values.length === 0) {
      setResponseMessage({
        text: 'Please add at least one item.',
        type: 'error',
      });
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/submit-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        const washNumber = extractWashNumber(data);

        if (washNumber) {
          localStorage.setItem(LATEST_ORDER_STORAGE_KEY, washNumber);
          onLatestOrderPlaced?.(washNumber);
        }

        setResponseMessage({
          text: washNumber
            ? `Success! Order #${washNumber}`
            : `Success! Order ID: ${data._mo_instance_id}`,
          type: 'success',
        });

        // --- FCM Integration ---
        try {
          const { getToken } = await import('firebase/messaging');
          const { messaging } = await import('@/app/lib/firebase-client');

          const msg = await messaging();
          if (msg) {
            // Request permission and get token
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
              const fcmToken = await getToken(msg, {
                vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
              });

              if (fcmToken) {
                // Schedule the QStash poll
                const scheduleRes = await fetch('/api/schedule-poll', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    instance_id: data._mo_instance_id,
                    refresh_token: localStorage.getItem(
                      'laundry_refresh_token',
                    ),
                    fcm_token: fcmToken,
                  }),
                });

                if (!scheduleRes.ok) {
                  console.error(
                    'Failed to schedule poll:',
                    await scheduleRes.text(),
                  );
                }
              }
            }
          }
        } catch (fcmError) {
          console.error(
            'FCM Integration failed (this is non-fatal):',
            fcmError,
          );
        }
        // --- End FCM Integration ---

        handleClear();
      } else {
        setResponseMessage({ text: `Error: ${data.message}`, type: 'error' });
      }
    } catch (error) {
      setResponseMessage({
        text: 'A client-side error occurred.' + error.message,
        type: 'error',
      });
    }
    setIsLoading(false);
  };

  const filteredItems = laundryItems.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className='min-h-dvh pb-24 px-6 pt-8'>
      <div className='flex items-center justify-between mb-8'>
        <div className='flex items-center gap-3'>
          <h1 className='text-3xl font-bold text-zinc-900 dark:text-white'>
            New Order
          </h1>
          {isCheckingSession && (
            <Loader2 size={24} className='text-zinc-500 animate-spin' />
          )}
        </div>
        <div className='flex gap-2'>
          <button
            type='button'
            onClick={handleLoadItems}
            className='p-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors'
            title='Load Saved Items'
          >
            <Download size={20} />
          </button>
          <button
            type='button'
            onClick={handleSaveItems}
            className='p-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors'
            title='Save Items'
          >
            <Save size={20} />
          </button>
        </div>
      </div>
      <form onSubmit={handleSubmit} className='space-y-6'>
        <div className='space-y-4'>
          <div className='space-y-2 pr-8'>
            <label
              htmlFor='orderDate'
              className='block text-sm font-medium text-zinc-600 dark:text-zinc-400'
            >
              Order Date
            </label>
            <input
              type='date'
              id='orderDate'
              value={orderDate}
              onChange={(e) => {
                setOrderDate(e.target.value);
                setWeekNumber(String(getWeekNumber(new Date(e.target.value))));
              }}
              required
              className='w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all'
            />
          </div>
          <div className='space-y-2'>
            <label
              htmlFor='weekNumber'
              className='block text-sm font-medium text-zinc-600 dark:text-zinc-400'
            >
              Week Number
            </label>
            <input
              type='number'
              id='weekNumber'
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value)}
              required
              className='w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all'
            />
          </div>
        </div>

        <div className='space-y-2'>
          <label
            htmlFor='searchInput'
            className='block text-sm font-medium text-zinc-600 dark:text-zinc-400'
          >
            Search Items
          </label>
          <input
            type='text'
            id='searchInput'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder='e.g., T-Shirt, Jeans...'
            className='w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all'
          />
        </div>

        <div className='space-y-3'>
          {filteredItems.map((item) => (
            <div
              key={item.code}
              className='flex items-center gap-3 p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl'
            >
              <div className='flex-1'>
                <div className='text-sm font-medium text-zinc-900 dark:text-white'>
                  {item.name}
                </div>
                <div className='text-xs text-zinc-500 dark:text-zinc-500'>
                  {item.code}
                </div>
              </div>
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() => {
                    const currentQty = parseInt(item.quantity) || 0;
                    if (currentQty > 0) {
                      handleQuantityChange(item.code, String(currentQty - 1));
                    }
                  }}
                  className='w-6 h-10 flex items-center justify-center rounded-lg transition-colors'
                >
                  -
                </button>
                <input
                  type='number'
                  min='0'
                  placeholder='0'
                  value={item.quantity}
                  onChange={(e) =>
                    handleQuantityChange(item.code, e.target.value)
                  }
                  className='w-14 px-2 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-center text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none'
                  style={{ MozAppearance: 'textfield' }}
                />
                <button
                  type='button'
                  onClick={() => {
                    const currentQty = parseInt(item.quantity) || 0;
                    handleQuantityChange(item.code, String(currentQty + 1));
                  }}
                  className='w-6 h-10 flex items-center justify-center rounded-lg transition-colors'
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type='submit'
          disabled={isLoading}
          className='w-full px-5 py-4 mb-24 bg-sky-400 hover:bg-sky-500 active:scale-[0.98] disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-600 disabled:cursor-not-allowed disabled:active:scale-100 rounded-2xl font-semibold text-white shadow-sm hover:shadow transition-all'
        >
          {isLoading ? 'Submitting...' : 'Submit Order'}
        </button>

        {responseMessage.text && (
          <div className='fixed bottom-44 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-in-out'>
            <div
              className={`flex items-center gap-2 px-5 py-3 rounded-full shadow-2xl border backdrop-blur-xl text-sm font-semibold max-w-[90vw] text-center ${
                responseMessage.type === 'success'
                  ? 'bg-green-50/95 dark:bg-green-900/95 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
                  : responseMessage.type === 'error'
                    ? 'bg-red-50/95 dark:bg-red-900/95 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                    : 'bg-zinc-50/95 dark:bg-zinc-800/95 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {responseMessage.type === 'success' && (
                <CheckCircle2 size={18} className='shrink-0' />
              )}
              {responseMessage.type === 'error' && (
                <AlertCircle size={18} className='shrink-0' />
              )}
              {!responseMessage.type && (
                <Loader2 size={18} className='animate-spin shrink-0' />
              )}
              <span className='truncate'>{responseMessage.text}</span>
            </div>
          </div>
        )}
      </form>

      <div className='fixed bottom-24 left-0 right-0 z-20 mx-6'>
        <div className='flex items-center justify-between py-4 px-5 bg-white dark:bg-zinc-800 backdrop-blur-3xl rounded-2xl border border-zinc-200 dark:border-zinc-700 shadow-2xl'>
          <div className='text-sm font-semibold text-zinc-800 dark:text-zinc-100'>
            {summary.types} types | {summary.units} units
          </div>
          <button
            type='button'
            onClick={handleClear}
            className='px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors'
          >
            Clear All
          </button>
        </div>
      </div>
    </div>
  );
}

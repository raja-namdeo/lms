import React, { useEffect, useState } from 'react';
import { Check, CreditCard, ShieldCheck, Sparkles, X, Banknote } from 'lucide-react';
import type { PaymentPlan, Profile } from '../types';
import { api } from '../services/api';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  trialDaysLeft?: number;
}

export function PricingModal({ open, onClose, profile, trialDaysLeft }: Props) {
  const [plans, setPlans] = useState<PaymentPlan[]>([]);
  const [rzpEnabled, setRzpEnabled] = useState(false);
  const [enrolled, setEnrolled] = useState<Array<{ exam_id: string; plan_id: string; expires_at: number }>>([]);
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    api.getPaymentPlans().then(r => {
      setPlans(r.plans);
      setRzpEnabled(r.razorpayEnabled);
    }).catch(() => {});
    api.getPaymentHistory(profile.id).then(r => setEnrolled(r.enrollments || [])).catch(() => {});
  }, [open, profile.id]);

  if (!open) return null;

  const buy = async (plan: PaymentPlan) => {
    setBusyId(plan.id);
    setMsg('');
    setErr('');
    try {
      const { order, keyId } = await api.createPaymentOrder(plan.id, profile.id);
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setErr('Could not load Razorpay Checkout. Check your internet connection.');
        return;
      }
      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Toppercompass LMS',
        description: plan.title,
        order_id: order.id,
        prefill: {
          name: profile.name,
          email: profile.email || ''
        },
        theme: { color: '#0B2545' },
        handler: async (resp: any) => {
          try {
            await api.verifyPayment({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
              planId: plan.id,
              profileId: profile.id
            });
            setMsg(`Payment successful! ${plan.title} is now active across all courses for 1 year.`);
            api.getPaymentHistory(profile.id).then(r => setEnrolled(r.enrollments || []));
          } catch (ve: any) {
            setErr(ve.message || 'Verification failed.');
          }
        }
      });
      rzp.open();
    } catch (e: any) {
      setErr(e.message || 'Could not initiate payment.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-6 tc-no-print" onClick={onClose}>
      <div
        className="w-full max-w-[700px] max-h-[92vh] overflow-y-auto tc-scroll tc-surface rounded-2xl border tc-border shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 bg-gradient-to-b from-[#0b2545] to-[#133b6a] text-white flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3 h-3" /> Razorpay Secured Checkout
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold mt-1">Upgrade Your Exam Pass</h2>
            <p className="text-xs text-white/75 mt-0.5">
              {trialDaysLeft && trialDaysLeft > 0
                ? `Free trial: {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left.`
                : ''}
              1-year validity · UPI / Cards / NetBanking · Unlocks all courses.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {!rzpEnabled && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <Banknote className="w-4 h-4 shrink-0" />
              <span>
                <strong>Setup note:</strong> Add <code className="font-mono">RAZORPAY_KEY_ID</code> and <code className="font-mono">RAZORPAY_KEY_SECRET</code> in your <code className="font-mono">.env</code> to activate live ₹ payments.
              </span>
            </div>
          )}
          {msg && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2"><Check className="w-3.5 h-3.5 shrink-0" /><span>{msg}</span></div>}
          {err && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"><CreditCard className="w-4 h-4 shrink-0 text-red-500" /><span>{err}</span></div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {plans.map(plan => {
              const isOwned = enrolled.some(e => e.plan_id === plan.id && e.expires_at > Date.now());
              const isBundle = plan.id === 'all-access-pro';
              const isTest = plan.id === 'test-1rs';
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                    isBundle ? 'border-[#c96a08] ring-1 ring-[#c96a08]/30 bg-amber-50/40 dark:bg-amber-950/20' : 'tc-border tc-surface-alt'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isBundle ? 'bg-[#c96a08]/15 text-[#c96a08] border border-[#c96a08]/30' : 'bg-[#0b2545]/10 text-[#0b2545] border border-[#0b2545]/20'}`}>
                        {isBundle ? 'Best Value' : plan.badge || 'Annual'}
                      </span>
                      {isTest && <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-[#c96a08] text-[10px] font-bold border border-amber-200 dark:border-amber-800">₹1 Test</span>}
                    </div>
                    <h3 className="font-serif font-bold text-base tc-ink leading-snug">{plan.title}</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold tc-ink">₹{plan.price_inr}</span>
                      <span className="text-[11px] tc-muted">/ year</span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[11px] tc-soft">
                      {plan.features.map(f => (
                        <li key={f} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isOwned || busyId === plan.id}
                    onClick={() => buy(plan)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                      isOwned
                        ? 'bg-emerald-600 text-white cursor-default'
                        : isBundle
                        ? 'bg-[#c96a08] hover:bg-[#9a4a0a] text-white'
                        : isTest
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-[#0b2545] hover:bg-[#133256] text-white'
                    }`}
                  >
                    {isOwned ? (
                      <>Active Pass <Check className="w-3.5 h-3.5" /></>
                    ) : (
                      <>
                        {busyId === plan.id ? (
                          <><CreditCard className="w-3 h-3 animate-spin" /> Opening…</>
                        ) : isTest ? (
                          <><CreditCard className="w-3 h-3" /> Pay ₹1</>
                        ) : (
                          <><CreditCard className="w-3 h-3" /> Pay ₹{plan.price_inr}</>
                        )}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] tc-muted pt-1 border-t tc-border">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            256-bit TLS encrypted payments, verified via HMAC-SHA256 server signature.
          </div>
        </div>
      </div>
    </div>
  );
}

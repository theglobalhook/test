import Link from "next/link";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Payment help | The Global Hook",
  robots: { index: false, follow: false },
};

export default function PaymentErrorPage() {
  return (
    <main className="container commerce-page payment-help-page">
      <div className="payment-help-card">
        <span className="payment-help-icon"><AlertCircle size={28} /></span>
        <p className="eyebrow">Payment assistance</p>
        <h1>We couldn’t confirm your payment</h1>
        <p>
          Your order is created only after Razorpay confirms a successful payment.
          If the payment failed or the checkout window was closed, your order has
          not been placed yet.
        </p>
        <div className="payment-help-note">
          <ShieldCheck size={19} />
          <span>
            If money was deducted, please check your bank or Razorpay status before
            trying again. Avoid making a second payment while the first one is pending.
          </span>
        </div>
        <ol>
          <li>Return to checkout using the button below.</li>
          <li>Choose the same payment option and retry when the previous transaction is failed or cancelled.</li>
          <li>If the amount was debited but no order appears, contact support with your Razorpay payment reference.</li>
        </ol>
        <Link className="btn solid" href="/checkout"><ArrowLeft size={16} /> Return to checkout</Link>
        <p className="fine">Your cart remains available. Do not share your card, UPI PIN or OTP with anyone.</p>
      </div>
    </main>
  );
}

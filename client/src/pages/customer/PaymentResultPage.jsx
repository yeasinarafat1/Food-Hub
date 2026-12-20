import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useCart } from '../../hooks/useCart.js'
import { cn } from '../../lib/cn.js'

const RESULT_META = {
  success: {
    icon: 'check_circle',
    iconClassName: 'bg-secondary-container text-on-secondary-container',
    badgeTone: 'success',
    badgeLabel: 'Payment Confirmed',
    title: 'Thank you — your payment succeeded!',
    description:
      'Your order has been confirmed and sent to the kitchen. You can track its live progress anytime.',
  },
  cancelled: {
    icon: 'cancel',
    iconClassName: 'bg-warning/15 text-warning',
    badgeTone: 'warning',
    badgeLabel: 'Payment Cancelled',
    title: 'Payment was cancelled',
    description:
      'No charge was made. Your cart items are still saved so you can try again whenever you are ready.',
  },
  failed: {
    icon: 'error',
    iconClassName: 'bg-error-container text-on-error-container',
    badgeTone: 'error',
    badgeLabel: 'Payment Failed',
    title: 'Payment could not be completed',
    description:
      'The payment gateway could not verify your transaction. Your cart is still intact — please retry checkout.',
  },
}

export function PaymentResultPage() {
  const [searchParams] = useSearchParams()
  const { clear } = useCart()

  const statusParam = searchParams.get('status') || 'failed'
  const status = RESULT_META[statusParam] ? statusParam : 'failed'
  const orderNumber = searchParams.get('order') || ''
  const tranId = searchParams.get('tran_id') || ''
  const meta = RESULT_META[status]

  useEffect(() => {
    if (status === 'success') {
      clear()
    }
  }, [status, clear])

  return (
    <section className="mx-auto max-w-xl px-4 py-14 sm:px-6 sm:py-20">
      <Card className="flex flex-col items-center gap-5 p-6 text-center sm:p-8">
        <span
          className={cn(
            'flex size-16 items-center justify-center rounded-full',
            meta.iconClassName,
          )}
        >
          <Icon name={meta.icon} size={34} />
        </span>

        <div className="flex flex-col items-center gap-2">
          <Badge tone={meta.badgeTone}>{meta.badgeLabel}</Badge>
          <h1 className="text-headline-md text-on-surface">{meta.title}</h1>
          <p className="max-w-md text-body-md text-on-surface-variant">{meta.description}</p>
        </div>

        {orderNumber || tranId ? (
          <dl className="grid w-full grid-cols-1 gap-3 rounded-base border border-outline bg-surface-container-low p-4 text-left sm:grid-cols-2">
            {orderNumber ? (
              <div>
                <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                  Order Number
                </dt>
                <dd className="mt-0.5 font-mono text-mono-md text-on-surface">{orderNumber}</dd>
              </div>
            ) : null}
            {tranId ? (
              <div>
                <dt className="font-label text-label-sm text-on-surface-variant uppercase">
                  Transaction ID
                </dt>
                <dd className="mt-0.5 break-all font-mono text-mono-sm text-on-surface">
                  {tranId}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {status === 'success' ? (
            <>
              <Link
                to="/my-orders"
                className="inline-flex h-10 items-center gap-2 rounded-base bg-primary px-5 font-label text-label-lg text-on-primary transition-opacity motion-state hover:opacity-90"
              >
                Track My Orders
              </Link>
              <Link
                to="/profile"
                className="inline-flex h-10 items-center gap-2 rounded-base border border-outline bg-surface px-5 font-label text-label-lg text-on-surface transition-colors motion-state hover:bg-surface-container-low"
              >
                View My Payments
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/menu#checkout"
                className="inline-flex h-10 items-center gap-2 rounded-base bg-primary px-5 font-label text-label-lg text-on-primary transition-opacity motion-state hover:opacity-90"
              >
                Return to Checkout
              </Link>
              <Link
                to="/menu"
                className="inline-flex h-10 items-center gap-2 rounded-base border border-outline bg-surface px-5 font-label text-label-lg text-on-surface transition-colors motion-state hover:bg-surface-container-low"
              >
                Browse Menu
              </Link>
            </>
          )}
        </div>
      </Card>
    </section>
  )
}

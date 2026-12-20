import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { BarChart, LineChart } from '../../components/ui/Charts.jsx'
import { Select } from '../../components/ui/Form.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { formatMoney, formatMoneyCompact, formatMoneyWhole } from '../../lib/format.js'
import {
  BEST_SELLERS,
  CATEGORY_PERFORMANCE,
  DAILY_REVENUE,
  MONTHLY_REVENUE,
  REPORTS_SUMMARY,
} from '../../data/reports.js'

const DATE_RANGES = [
  { value: '30d', label: 'Last 30 Days' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'ytd', label: 'Year to Date' },
]

export function ReportsPage() {
  const [range, setRange] = useState('30d')
  const { message, show, dismiss } = useToast()

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Reports & Analytics' }]}
        title="Reports & Analytics"
        description="Daily and monthly revenue performance, category breakdown, and best-selling items."
        actions={
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="reports-range" className="sr-only">
                Date range
              </label>
              <Select
                id="reports-range"
                value={range}
                onChange={(event) => setRange(event.target.value)}
                className="w-44 bg-surface-container-lowest"
              >
                {DATE_RANGES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="outline"
              icon="table_view"
              onClick={() => show('Demo only — CSV export is not wired.')}
            >
              Export CSV
            </Button>
            <Button icon="picture_as_pdf" onClick={() => show('Demo only — PDF export is not wired.')}>
              Export PDF
            </Button>
          </>
        }
      />

      <p className="text-body-sm text-on-surface-variant">
        Demo figures. The date range is visual only until reports are wired to the API.
      </p>

      <section aria-label="Revenue charts" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <CardHeader
            title="Daily Revenue"
            description={`Average ${formatMoney(REPORTS_SUMMARY.averageDaily)} / day`}
            action={<Badge tone="secondary">{REPORTS_SUMMARY.dailyChange}</Badge>}
          />
          <BarChart
            series={DAILY_REVENUE}
            ariaLabel="Daily revenue bar chart, Monday to Sunday, peaking Saturday at ৳6.4k"
            formatValue={formatMoneyCompact}
          />
        </Card>

        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <CardHeader
            title="Monthly Revenue Trend"
            description="6-month cumulative performance"
            action={
              <span className="text-headline-sm text-primary tabular-nums">
                {formatMoneyWhole(REPORTS_SUMMARY.monthlyTotal)}
              </span>
            }
          />
          <LineChart
            series={MONTHLY_REVENUE}
            area
            ariaLabel="Monthly revenue line chart, July to December, rising to ৳27.8k in December"
            formatValue={formatMoneyCompact}
          />
        </Card>
      </section>

      <section aria-label="Performance breakdown" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-3 p-5 sm:p-6">
          <CardHeader title="Best-Selling Food Items" />
          <ul className="divide-y divide-outline">
            {BEST_SELLERS.map((item) => (
              <li key={item.name} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="text-body-md text-on-surface">{item.name}</span>
                <span className="text-title-sm text-on-surface tabular-nums">
                  {item.orders} orders · {formatMoney(item.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <CardHeader title="Category Performance" />
          <ul className="flex flex-col gap-3">
            {CATEGORY_PERFORMANCE.map((category) => (
              <li key={category.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between font-label text-label-md text-on-surface">
                  <span>{category.label}</span>
                  <span className="tabular-nums">{category.share}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${category.label} share of sales`}
                  aria-valuenow={category.share}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-surface-container"
                >
                  <span
                    className={`block h-full rounded-full ${category.barClassName}`}
                    style={{ width: `${category.share}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}

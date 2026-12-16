import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, BadgeNumeric } from '../src/components/ui/Badge.jsx'
import { Brand } from '../src/components/ui/Brand.jsx'
import { Button } from '../src/components/ui/Button.jsx'
import { Card, CardHeader } from '../src/components/ui/Card.jsx'
import { Input, Field, Select, Textarea, Checkbox, Switch } from '../src/components/ui/Form.jsx'
import { Icon } from '../src/components/ui/Icon.jsx'
import { IconButton } from '../src/components/ui/IconButton.jsx'
import { Modal } from '../src/components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../src/components/ui/PageHeader.jsx'
import { EmptyState, StatCard } from '../src/components/ui/StatCard.jsx'
import { Avatar, Pagination, Progress, Tabs } from '../src/components/ui/Tabs.jsx'
import { Table, TBody, Td, Th, THead, Tr } from '../src/components/ui/Table.jsx'

const COLOR_GROUPS = [
  {
    label: 'Brand',
    colors: [
      { name: 'primary', hex: '#174D3A', swatch: 'bg-primary' },
      { name: 'on-primary', hex: '#FFFFFF', swatch: 'bg-on-primary' },
      { name: 'primary-container', hex: '#E6F2ED', swatch: 'bg-primary-container' },
      { name: 'secondary', hex: '#20A36B', swatch: 'bg-secondary' },
      { name: 'on-secondary', hex: '#002111', swatch: 'bg-on-secondary' },
      { name: 'secondary-container', hex: '#E8F6EF', swatch: 'bg-secondary-container' },
    ],
  },
  {
    label: 'Surfaces and borders',
    colors: [
      { name: 'surface', hex: '#F8FAF8', swatch: 'bg-surface' },
      { name: 'surface-container-lowest', hex: '#FFFFFF', swatch: 'bg-surface-container-lowest' },
      { name: 'surface-container-low', hex: '#F1F5F2', swatch: 'bg-surface-container-low' },
      { name: 'surface-container', hex: '#EAF0EC', swatch: 'bg-surface-container' },
      { name: 'outline', hex: '#E7ECE8', swatch: 'bg-outline' },
      { name: 'outline-variant', hex: '#D9E6DD', swatch: 'bg-outline-variant' },
    ],
  },
  {
    label: 'Text',
    colors: [
      { name: 'on-surface', hex: '#202923', swatch: 'bg-on-surface' },
      { name: 'on-surface-variant', hex: '#55615B', swatch: 'bg-on-surface-variant' },
      { name: 'muted', hex: '#78847D', swatch: 'bg-muted' },
    ],
  },
  {
    label: 'Semantic',
    colors: [
      { name: 'success', hex: '#1B7A4B', swatch: 'bg-success' },
      { name: 'warning', hex: '#B45309', swatch: 'bg-warning' },
      { name: 'error', hex: '#DC2626', swatch: 'bg-error' },
      { name: 'info', hex: '#2563EB', swatch: 'bg-info' },
      { name: 'success-container', hex: '#E6F6EE', swatch: 'bg-success-container' },
      { name: 'warning-container', hex: '#FEF3C7', swatch: 'bg-warning-container' },
      { name: 'error-container', hex: '#FEE2E2', swatch: 'bg-error-container' },
      { name: 'info-container', hex: '#DBEAFE', swatch: 'bg-info-container' },
    ],
  },
]

const TYPE_SCALE = [
  { name: 'display-lg', className: 'text-display-lg', spec: '40 / 48 · 700 · -0.75px' },
  { name: 'display-lg-mobile', className: 'text-display-lg-mobile', spec: '28 / 36 · 700 · -0.5px' },
  { name: 'headline-lg', className: 'text-headline-lg', spec: '28 / 36 · 700 · -0.5px' },
  { name: 'headline-md', className: 'text-headline-md', spec: '22 / 30 · 600 · -0.25px' },
  { name: 'headline-sm', className: 'text-headline-sm', spec: '18 / 26 · 600 · -0.15px' },
  { name: 'title-lg', className: 'text-title-lg', spec: '16 / 24 · 600' },
  { name: 'title-md', className: 'text-title-md', spec: '14 / 20 · 600' },
  { name: 'title-sm', className: 'text-title-sm', spec: '13 / 18 · 600' },
  { name: 'body-lg', className: 'text-body-lg', spec: '15 / 24 · 400' },
  { name: 'body-md', className: 'text-body-md', spec: '14 / 20 · 400' },
  { name: 'body-sm', className: 'text-body-sm', spec: '12 / 18 · 400' },
  { name: 'label-lg', className: 'text-label-lg', spec: '14 / 20 · 500' },
  { name: 'label-md', className: 'text-label-md', spec: '12 / 16 · 500 · 0.1px' },
  { name: 'label-sm', className: 'text-label-sm', spec: '11 / 14 · 600 · 0.25px' },
  { name: 'mono-md', className: 'text-mono-md font-mono', spec: '13 / 18 · 500 · Source Code Pro' },
]

const RADII = [
  { name: 'rounded-sm', className: 'rounded-sm', value: '6px' },
  { name: 'rounded-base', className: 'rounded-base', value: '10px' },
  { name: 'rounded-md', className: 'rounded-md', value: '12px' },
  { name: 'rounded-lg', className: 'rounded-lg', value: '14px' },
  { name: 'rounded-xl', className: 'rounded-xl', value: '18px' },
  { name: 'rounded-full', className: 'rounded-full', value: '9999px' },
]

const MOTION = [
  { name: 'motion-state', value: '120ms · ease-out', usage: 'hover, press, colour changes' },
  { name: 'motion-enter', value: '200ms · cubic-bezier(0.2, 0, 0, 1)', usage: 'surfaces entering' },
  { name: 'motion-exit', value: '150ms · cubic-bezier(0.3, 0, 1, 1)', usage: 'surfaces leaving' },
]

const ICONS = [
  'dashboard',
  'receipt_long',
  'restaurant_menu',
  'category',
  'table_restaurant',
  'group',
  'badge',
  'account_balance_wallet',
  'bar_chart',
  'settings',
  'search',
  'notifications',
  'shopping_cart',
  'inventory_2',
  'pending_actions',
  'payments',
  'calendar_today',
  'schedule',
  'check_circle',
  'warning',
  'error',
  'info',
  'add',
  'edit',
  'delete',
  'filter_list',
  'visibility',
  'visibility_off',
  'person',
  'location_on',
  'phone',
  'arrow_back',
  'chevron_right',
  'trending_up',
]

const SAMPLE_ORDERS = [
  { id: '#ORD-1042', customer: 'Elena Rostova', total: '$64.50', status: 'Preparing', tone: 'warning' },
  { id: '#ORD-1041', customer: 'Marcus Lee', total: '$38.00', status: 'Ready', tone: 'info' },
  { id: '#ORD-1040', customer: 'Ayesha Karim', total: '$92.75', status: 'Completed', tone: 'success' },
]

function Section({ id, title, description, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-heading`} className="text-headline-md text-on-surface">
          {title}
        </h2>
        {description ? <p className="max-w-2xl text-body-md text-on-surface-variant">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}

function Swatch({ name, hex, swatch }) {
  return (
    <li className="overflow-hidden rounded-md border border-outline bg-surface-container-lowest">
      <div className={`h-14 ${swatch}`} />
      <div className="flex flex-col gap-0.5 px-3 py-2">
        <span className="font-label text-label-md text-on-surface">{name}</span>
        <span className="font-mono text-mono-md text-on-surface-variant">{hex}</span>
      </div>
    </li>
  )
}

export function DesignSystemPage() {
  const [tab, setTab] = useState('overview')
  const [page, setPage] = useState(2)
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Brand subtitle="Design System" />
          <nav aria-label="Design system links" className="flex flex-wrap items-center gap-2">
            <Button as={Link} to="/admin/dashboard" variant="outline" size="sm" icon="dashboard">
              Admin dashboard
            </Button>
            <Button as={Link} to="/signin" variant="ghost" size="sm">
              Auth screens
            </Button>
            <Button as={Link} to="/menu" variant="ghost" size="sm">
              Storefront
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1200px] flex-col gap-12 px-4 py-10 sm:px-6">
        <PageHeader
          breadcrumb={[{ label: 'Reference' }, { label: 'Design system' }]}
          title="FoodHub design system"
          description="Every token and component the app is built from. This page is the visual contract: if it is not here, it does not belong in a screen."
        />

        <Section
          id="colors"
          title="Colours"
          description="Forest green carries brand authority, fresh green marks activity. Surfaces stay off-white with 1px borders; semantic colours always pair with a text label."
        >
          <div className="flex flex-col gap-6">
            {COLOR_GROUPS.map((group) => (
              <div key={group.label} className="flex flex-col gap-2">
                <h3 className="font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
                  {group.label}
                </h3>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {group.colors.map((color) => (
                    <Swatch key={color.name} {...color} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section id="typography" title="Typography" description="Inter for everything, Source Code Pro for IDs and figures.">
          <Card className="divide-y divide-outline">
            {TYPE_SCALE.map((type) => (
              <div key={type.name} className="flex flex-col gap-1 px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-mono-md text-on-surface-variant">{type.name}</span>
                  <span className="text-body-sm text-muted">{type.spec}</span>
                </div>
                <p className={`${type.className} text-on-surface`}>
                  Honest ingredients, elevated everyday dining.
                </p>
              </div>
            ))}
          </Card>
        </Section>

        <Section id="shape" title="Shape and elevation" description="Borders and tonal contrast do the work; shadows stay almost invisible.">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-5">
              <CardHeader title="Radii" />
              <ul className="mt-4 grid grid-cols-3 gap-3">
                {RADII.map((radius) => (
                  <li key={radius.name} className="flex flex-col gap-1">
                    <span className={`h-14 border border-outline-variant bg-surface-container-low ${radius.className}`} />
                    <span className="font-mono text-mono-md text-on-surface-variant">{radius.value}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex flex-col gap-4 p-5">
              <CardHeader title="Elevation" />
              <div className="rounded-md border border-outline bg-surface-container-lowest px-4 py-6 text-center text-body-sm text-on-surface-variant shadow-card">
                shadow-card · 0 1px 2px rgba(23, 77, 58, 0.04)
              </div>
              <p className="text-body-sm text-on-surface-variant">
                Cards sit on the off-white canvas with a 1px outline. No glassmorphism, no gradients.
              </p>
            </Card>
          </div>
        </Section>

        <Section id="motion" title="Motion" description="Crisp and purposeful. Nothing loops, nothing bounces.">
          <ul className="grid gap-3 sm:grid-cols-3">
            {MOTION.map((motion) => (
              <li key={motion.name} className="rounded-md border border-outline bg-surface-container-lowest p-4">
                <p className="font-mono text-mono-md text-primary">{motion.name}</p>
                <p className="mt-1 text-body-md text-on-surface">{motion.value}</p>
                <p className="mt-1 text-body-sm text-on-surface-variant">{motion.usage}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="buttons" title="Buttons" description="One primary action per view. Icon-only buttons always carry an aria-label.">
          <div className="flex flex-col gap-6">
            <Card className="flex flex-wrap items-center gap-3 p-5">
              {['primary', 'secondary', 'outline', 'ghost', 'danger'].map((variant) => (
                <Button key={variant} variant={variant}>
                  {variant}
                </Button>
              ))}
              <Button disabled>Disabled</Button>
            </Card>

            <Card className="flex flex-wrap items-center gap-3 p-5">
              <Button size="sm" icon="add">
                Small
              </Button>
              <Button size="md" icon="add">
                Medium
              </Button>
              <Button variant="outline" icon="download" iconPosition="end">
                Export
              </Button>
              <Button variant="secondary" icon="print">
                Print receipt
              </Button>
              <span className="mx-2 h-6 w-px bg-outline" aria-hidden="true" />
              <IconButton icon="notifications" label="Notifications" />
              <IconButton icon="search" label="Search" variant="ghost" />
              <IconButton icon="close" label="Close" size="sm" />
            </Card>
          </div>
        </Section>

        <Section id="badges" title="Badges" description="Status pills pair a tinted container with a dot and text, so colour is never the only signal.">
          <Card className="flex flex-wrap items-center gap-3 p-5">
            <Badge tone="success" dot>
              Completed
            </Badge>
            <Badge tone="info" dot>
              Ready
            </Badge>
            <Badge tone="warning" dot>
              Preparing
            </Badge>
            <Badge tone="error" dot>
              Cancelled
            </Badge>
            <Badge tone="neutral" dot>
              Pending
            </Badge>
            <Badge tone="primary">Dine-in</Badge>
            <BadgeNumeric value={8} label="Pending orders" />
          </Card>
        </Section>

        <Section id="cards" title="Cards" description="White surfaces, 1px outline, 12px radius. Interactive cards change tone on hover only.">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <CardHeader title="Elevated" description="Default container for content" />
            </Card>
            <Card variant="interactive" as="a" href="#cards" className="block p-5">
              <CardHeader title="Interactive" description="Hover to see the tone shift" />
            </Card>
            <Card variant="flat" className="p-5">
              <CardHeader title="Flat" description="Nested or secondary content" />
            </Card>
          </div>
        </Section>

        <Section id="forms" title="Form controls" description="Labels are always visible, hints explain, errors are announced next to the field.">
          <Card className="grid gap-5 p-5 md:grid-cols-2">
            <Field id="ds-name" label="Food item name" hint="Shown on the menu and receipts." required>
              {(props) => <Input {...props} placeholder="Wood-Fired Margherita" />}
            </Field>

            <Field id="ds-category" label="Category">
              {(props) => (
                <Select {...props} defaultValue="mains">
                  <option value="starters">Starters</option>
                  <option value="mains">Mains</option>
                  <option value="desserts">Desserts</option>
                </Select>
              )}
            </Field>

            <Field id="ds-price" label="Price" error="Price must be greater than zero.">
              {(props) => <Input {...props} type="number" defaultValue={0} />}
            </Field>

            <Field id="ds-notes" label="Kitchen notes" hint="Visible to the kitchen only.">
              {(props) => <Textarea {...props} placeholder="No chilli, extra napkins…" />}
            </Field>

            <div className="flex flex-col gap-3">
              <Checkbox id="ds-checkbox" label="Available today" defaultChecked />
              <Switch id="ds-switch" label="Accept online orders" defaultChecked />
            </div>

            <div className="flex flex-col gap-2">
              <SearchField id="ds-search" label="Search dishes" placeholder="Search dishes…" />
              <div className="flex items-center gap-2">
                <Avatar name="Daniel Mercer" />
                <Avatar name="Elena Rostova" size="sm" />
                <Avatar name="Ayesha Karim" size="lg" />
              </div>
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
              <Tabs
                label="Order status"
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'overview', label: 'Overview' },
                  { value: 'orders', label: 'Orders' },
                  { value: 'menu', label: 'Menu' },
                ]}
              />
              <p className="text-body-sm text-on-surface-variant">Selected: {tab}</p>
            </div>
          </Card>
        </Section>

        <Section id="data" title="Data display" description="Tables, progress and pagination stay quiet; the numbers carry the emphasis.">
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4 p-5">
              <CardHeader title="Recent orders" action={<Button size="sm" variant="outline" icon="filter_list">Filter</Button>} />
              <Table>
                <THead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer</Th>
                    <Th className="text-right">Total</Th>
                    <Th>Status</Th>
                  </tr>
                </THead>
                <TBody>
                  {SAMPLE_ORDERS.map((order) => (
                    <Tr key={order.id} interactive>
                      <Td className="font-mono text-mono-md">{order.id}</Td>
                      <Td>{order.customer}</Td>
                      <Td className="text-right tabular-nums">{order.total}</Td>
                      <Td>
                        <Badge tone={order.tone} dot>
                          {order.status}
                        </Badge>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </Card>

            <div className="grid gap-4 md:grid-cols-3">
              <Card className="flex flex-col gap-3 p-5">
                <CardHeader title="Progress" />
                <Progress value={72} label="Monthly revenue target" />
                <Progress value={38} tone="warning" label="Stock level" />
              </Card>

              <Card className="flex flex-col gap-3 p-5">
                <CardHeader title="Pagination" />
                <Pagination page={page} pageCount={5} onChange={setPage} />
              </Card>

              <Card className="flex flex-col gap-3 p-5">
                <CardHeader title="Empty state" />
                <EmptyState
                  icon="inbox"
                  title="No orders yet"
                  description="New orders will appear here as soon as the floor opens."
                />
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total Revenue" value="$28,750" icon="payments" trend={{ direction: 'up', value: '+12.4%' }} caption="vs last week" />
              <StatCard label="Orders" value="142" icon="receipt_long" trend={{ direction: 'up', value: '+8.1%' }} caption="vs last week" />
              <StatCard label="Pending Orders" value="18" icon="pending_actions" trend={{ direction: 'down', value: '-3.2%' }} caption="vs last week" />
              <StatCard label="Total Customers" value="820" icon="group" trend={{ direction: 'flat', value: '0.0%' }} caption="vs last week" />
            </div>
          </div>
        </Section>

        <Section id="overlays" title="Overlays" description="Dialogs trap focus, close on Escape and hand focus back to the trigger.">
          <Card className="flex flex-wrap items-center gap-3 p-5">
            <Button onClick={() => setModalOpen(true)} icon="open_in_new">
              Open dialog
            </Button>
            <span className="text-body-sm text-on-surface-variant">Escape closes it; focus returns to this button.</span>
          </Card>

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Add food item"
            description="Demo dialog. No data is saved."
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setModalOpen(false)}>Save item</Button>
              </>
            }
          >
            <div className="flex flex-col gap-4">
              <Field id="ds-modal-name" label="Name" required>
                {(props) => <Input {...props} placeholder="Crispy Chicken Burger" />}
              </Field>
              <Field id="ds-modal-price" label="Price" hint="Stored in poisha on the server.">
                {(props) => <Input {...props} type="number" placeholder="850" />}
              </Field>
            </div>
          </Modal>
        </Section>

        <Section id="icons" title="Icons" description="Material Symbols Outlined, always decorative; the label lives in the control.">
          <Card className="grid grid-cols-4 gap-3 p-5 sm:grid-cols-6 lg:grid-cols-11">
            {ICONS.map((name) => (
              <span
                key={name}
                className="flex flex-col items-center gap-1 rounded-base border border-outline bg-surface px-2 py-3 text-on-surface-variant"
                title={name}
              >
                <Icon name={name} size={22} />
                <span className="w-full truncate text-center font-mono text-[10px] text-muted">{name}</span>
              </span>
            ))}
          </Card>
        </Section>

        <Section id="surfaces" title="Layouts" description="Three shells cover every route. Open one to check the real page chrome.">
          <div className="grid gap-4 md:grid-cols-3">
            <Card variant="interactive" as={Link} to="/admin/dashboard" className="block p-5">
              <CardHeader title="Admin shell" description="Sidebar, topbar, 1440px content" />
            </Card>
            <Card variant="interactive" as={Link} to="/menu" className="block p-5">
              <CardHeader title="Customer shell" description="Sticky navbar, storefront footer" />
            </Card>
            <Card variant="interactive" as={Link} to="/signin" className="block p-5">
              <CardHeader title="Auth shell" description="Brand panel, centred form" />
            </Card>
          </div>
        </Section>
      </main>

      <footer className="border-t border-outline bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-body-sm text-on-surface-variant sm:px-6">
          <p>FoodHub design system · tokens from design.md</p>
          <Link to="/admin/dashboard" className="rounded-base text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary">
            Go to the dashboard
          </Link>
        </div>
      </footer>
    </div>
  )
}

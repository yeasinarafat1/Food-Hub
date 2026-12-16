import { Button } from '../../components/ui/Button.jsx'
import { Field, Input, Switch } from '../../components/ui/Form.jsx'
import { FormSection } from '../../components/ui/FormSection.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { ORDER_PREFERENCES, RESTAURANT_PROFILE, TAX_SETTINGS } from '../../data/settings.js'

export function SettingsPage() {
  const { message, show, dismiss } = useToast()

  function handleSubmit(event) {
    event.preventDefault()
    show('Demo only — settings were not saved.')
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'System' }, { label: 'Settings' }]}
        title="Restaurant Settings"
        description="Configure your restaurant profile, tax rates, order preferences, and notifications."
      />

      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-4xl flex-col gap-5">
        <FormSection
          title="Restaurant Profile"
          description="Shown on receipts, the storefront, and customer emails."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="settings-name" label="Restaurant Name">
              {(props) => <Input {...props} name="name" defaultValue={RESTAURANT_PROFILE.name} />}
            </Field>
            <Field id="settings-phone" label="Contact Phone">
              {(props) => (
                <Input {...props} name="phone" type="tel" defaultValue={RESTAURANT_PROFILE.phone} />
              )}
            </Field>
            <Field id="settings-email" label="Contact Email">
              {(props) => (
                <Input {...props} name="email" type="email" defaultValue={RESTAURANT_PROFILE.email} />
              )}
            </Field>
            <Field id="settings-hours" label="Opening Hours">
              {(props) => <Input {...props} name="hours" defaultValue={RESTAURANT_PROFILE.hours} />}
            </Field>
            <Field id="settings-address" label="Street Address" className="sm:col-span-2">
              {(props) => <Input {...props} name="address" defaultValue={RESTAURANT_PROFILE.address} />}
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Tax & Service Charge"
          description="Applied by the server to every order total."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="settings-tax" label="Sales Tax (%)">
              {(props) => (
                <Input
                  {...props}
                  name="tax"
                  type="number"
                  step="0.1"
                  defaultValue={TAX_SETTINGS.tax}
                />
              )}
            </Field>
            <Field id="settings-service" label="Dine-In Service Charge (%)">
              {(props) => (
                <Input
                  {...props}
                  name="service"
                  type="number"
                  step="0.1"
                  defaultValue={TAX_SETTINGS.service}
                />
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection title="Order & Notification Preferences">
          <ul className="flex flex-col divide-y divide-outline">
            {ORDER_PREFERENCES.map((preference) => (
              <li
                key={preference.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex max-w-xl flex-col gap-0.5">
                  <span className="text-title-sm text-on-surface">{preference.title}</span>
                  <span className="text-body-sm text-on-surface-variant">{preference.description}</span>
                </div>
                <Switch
                  id={preference.id}
                  aria-label={preference.title}
                  defaultChecked={preference.defaultChecked}
                />
              </li>
            ))}
          </ul>
        </FormSection>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-on-surface-variant">
            Demo settings — changes are not saved to the server.
          </p>
          <Button type="submit">Save Settings</Button>
        </div>
      </form>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}

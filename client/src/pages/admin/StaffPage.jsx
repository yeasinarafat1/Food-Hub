import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Avatar } from '../../components/ui/Tabs.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { ROLE_TONES, STAFF, STAFF_ROLES } from '../../data/staff.js'

export function StaffPage() {
  const [staff, setStaff] = useState(STAFF)
  const [formOpen, setFormOpen] = useState(false)
  const { message, show, dismiss } = useToast()

  function toggleActive(id) {
    setStaff((current) =>
      current.map((member) => (member.id === id ? { ...member, active: !member.active } : member)),
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    setStaff((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        email: String(data.get('email') ?? ''),
        phone: String(data.get('phone') ?? '') || '+1 (555) 000-0000',
        role: String(data.get('role') ?? 'Staff'),
        active: true,
      },
    ])
    show(`${name} added to the demo team`)
    setFormOpen(false)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Business Management' }, { label: 'Staff' }]}
        title="Staff Management"
        description="Manage restaurant team members, roles, and account access."
        actions={
          <Button icon="person_add" onClick={() => setFormOpen(true)}>
            Add Staff Member
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
        {staff.map((member) => (
          <Card key={member.id} className="flex h-full flex-col justify-between gap-4 p-5" variant="elevated">
            <div className="flex items-start justify-between gap-3">
              <span className="flex items-center gap-3">
                <Avatar name={member.name} size="lg" />
                <span className="flex flex-col items-start gap-1">
                  <h2 className="text-title-md text-on-surface">{member.name}</h2>
                  <Badge tone={ROLE_TONES[member.role]}>{member.role}</Badge>
                </span>
              </span>
              <Badge tone={member.active ? 'success' : 'error'}>
                {member.active ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            <div className="flex flex-col gap-0.5 text-body-sm text-on-surface-variant">
              <span className="break-all">{member.email}</span>
              <span className="tabular-nums">{member.phone}</span>
            </div>

            <footer className="flex items-center justify-end border-t border-outline pt-3">
              <Button variant="outline" size="sm" onClick={() => toggleActive(member.id)}>
                {member.active ? 'Deactivate' : 'Activate'}
              </Button>
            </footer>
          </Card>
        ))}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add Staff Member"
        description="Demo form — nothing is saved to the server."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="staff-form">
              Save Member
            </Button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field id="staff-name" label="Full name" required>
            {(props) => <Input {...props} name="name" placeholder="e.g. Ayesha Karim" required />}
          </Field>

          <Field id="staff-email" label="Email" required>
            {(props) => (
              <Input {...props} name="email" type="email" placeholder="name@foodhub.io" required />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="staff-phone" label="Phone">
              {(props) => <Input {...props} name="phone" type="tel" placeholder="+1 (555) 000-0000" />}
            </Field>
            <Field id="staff-role" label="Role" required>
              {(props) => (
                <Select {...props} name="role" defaultValue="Staff">
                  {STAFF_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </form>
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}

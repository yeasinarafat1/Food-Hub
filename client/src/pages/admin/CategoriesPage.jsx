import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Field, Input } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Table, TableCard, TBody, Td, Th, THead, Tr } from '../../components/ui/Table.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import { CATEGORIES } from '../../data/categories.js'

export function CategoriesPage() {
  const [categories, setCategories] = useState(CATEGORIES)
  const [formOpen, setFormOpen] = useState(false)
  const { message, show, dismiss } = useToast()

  function toggleCategory(id) {
    setCategories((current) =>
      current.map((category) =>
        category.id === id ? { ...category, active: !category.active } : category,
      ),
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    const description = String(data.get('description') ?? '').trim()

    setCategories((current) => [
      {
        id: Date.now(),
        name,
        description: description || 'New menu category',
        itemCount: 0,
        active: true,
        icon: 'restaurant_menu',
      },
      ...current,
    ])
    show(`${name} added to the demo menu`)
    setFormOpen(false)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Categories' }]}
        title="Menu Categories"
        description="Organize your menu into clear sections for dine-in and online ordering."
        actions={
          <Button icon="add" onClick={() => setFormOpen(true)}>
            Add Category
          </Button>
        }
      />

      <TableCard>
        <Table>
          <THead>
            <tr>
              <Th>Category Name</Th>
              <Th>Description</Th>
              <Th className="text-right">Menu Items</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </THead>
          <TBody>
            {categories.map((category) => (
              <Tr key={category.id}>
                <Td label="Category">
                  <span className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
                      <Icon name={category.icon} size={18} />
                    </span>
                    <span className="text-title-md whitespace-nowrap text-on-surface">{category.name}</span>
                  </span>
                </Td>
                <Td label="Description" className="text-on-surface-variant">
                  {category.description}
                </Td>
                <Td label="Menu Items" className="text-right tabular-nums">
                  {category.itemCount}
                </Td>
                <Td label="Status">
                  <Badge tone={category.active ? 'success' : 'neutral'} dot>
                    {category.active ? 'Active' : 'Hidden'}
                  </Badge>
                </Td>
                <Td label="Actions" className="text-right">
                  <Button variant="outline" size="sm" onClick={() => toggleCategory(category.id)}>
                    {category.active ? 'Hide' : 'Activate'}
                  </Button>
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </TableCard>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Add Category"
        description="Demo form — nothing is saved to the server."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form">
              Save Category
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field id="category-name" label="Category name" required>
            {(props) => <Input {...props} name="name" placeholder="e.g. Seafood" required />}
          </Field>
          <Field id="category-description" label="Description" hint="Short description for staff and the menu.">
            {(props) => (
              <Input {...props} name="description" placeholder="e.g. Fresh catch and shellfish" />
            )}
          </Field>
        </form>
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}

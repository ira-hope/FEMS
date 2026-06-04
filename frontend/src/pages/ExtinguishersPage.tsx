// List and manage fire extinguishers; assign to users (admin).
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge, DataTable, type Column } from '@/components/ui/DataTable';
import { DoubleConfirmDialog } from '@/components/DoubleConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  assignExtinguisher,
  createExtinguisher,
  fetchExtinguishers,
  deleteExtinguisher,
  unassignExtinguisher,
  updateExtinguisher,
} from '@/store/slices/extinguisherSlice';
import { userService } from '@/services/userService';
import type {
  ExtinguisherSize,
  ExtinguisherStatus,
  ExtinguisherType,
  FireExtinguisher,
  User,
} from '@/types';
import {
  ISO_DATE_INPUT_FORMAT,
  dayAfterIsoDate,
  todayIsoDate,
  validateExtinguisherDates,
} from '@/utils/dates';

const TYPES: ExtinguisherType[] = ['WATER', 'CO2', 'FOAM', 'DRY_CHEMICAL'];
const SIZES: ExtinguisherSize[] = ['2.5_LBS', '5_LBS', '9_LBS', '10_LBS', '20_LBS'];

const emptyForm = {
  serialNumber: '',
  location: '',
  type: 'WATER' as ExtinguisherType,
  size: '5_LBS' as ExtinguisherSize,
  installationDate: '',
  expiryDate: '',
};

function statusTone(status: ExtinguisherStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'EXPIRING_SOON':
    case 'NEEDS_INSPECTION':
      return 'warning';
    case 'EXPIRED':
    case 'OUT_OF_SERVICE':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function ExtinguishersPage() {
  // Hooks
  const { isAdmin, isInspector } = useAuth();
  const canManage = isAdmin;
  const dispatch = useAppDispatch();
  const { items, loading, error, saving } = useAppSelector((state) => state.extinguishers);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<FireExtinguisher | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [installationDateError, setInstallationDateError] = useState<string | null>(null);
  const [expiryDateError, setExpiryDateError] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<FireExtinguisher | null>(null);
  const [assignTarget, setAssignTarget] = useState<FireExtinguisher | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [assignError, setAssignError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const scope = isAdmin || isInspector ? 'staff' : 'user';

  // Load extinguisher list
  useEffect(() => {
    dispatch(fetchExtinguishers({ scope, page: 1, limit: 50 }));
  }, [dispatch, scope]);

  const refreshList = () => {
    dispatch(fetchExtinguishers({ scope, page: 1, limit: 50 }));
  };

  // Load users for assignment (admin only)
  useEffect(() => {
    if (!canManage) return;
    userService
      .list({ page: 1, limit: 100 })
      .then((result) => setUsers(result.data.filter((u) => u.role === 'user')))
      .catch(() => setUsers([]));
  }, [canManage]);

  const userById = useMemo(
    () => new Map(users.map((u) => [u.id, u])),
    [users],
  );

  // Handlers
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setInstallationDateError(null);
    setExpiryDateError(null);

    const dateMessage = validateExtinguisherDates(form.installationDate, form.expiryDate);
    if (dateMessage) {
      if (dateMessage.includes('Installation date cannot')) {
        setInstallationDateError(dateMessage);
      } else if (dateMessage.includes('Expiry date must')) {
        setExpiryDateError(dateMessage);
      } else {
        setFormError(dateMessage);
      }
      return;
    }

    const payload = { ...form };

    if (editing) {
      const result = await dispatch(updateExtinguisher({ id: editing.id, payload }));
      if (updateExtinguisher.fulfilled.match(result)) {
        setForm(emptyForm);
        setEditing(null);
        refreshList();
      } else {
        setFormError((result.payload as string) ?? 'Save failed');
      }
      return;
    }

    const result = await dispatch(createExtinguisher(payload));
    if (createExtinguisher.fulfilled.match(result)) {
      setForm(emptyForm);
      setEditing(null);
      refreshList();
      setAssignTarget(result.payload);
      setSelectedUserId('');
      setAssignError(null);
    } else {
      setFormError((result.payload as string) ?? 'Save failed');
    }
  };

  const handleAssign = async () => {
    if (!assignTarget || !selectedUserId) return;
    setAssignError(null);
    const result = await dispatch(
      assignExtinguisher({ id: assignTarget.id, userId: selectedUserId }),
    );
    if (assignExtinguisher.fulfilled.match(result)) {
      setAssignTarget(null);
      setSelectedUserId('');
      refreshList();
    } else {
      setAssignError((result.payload as string) ?? 'Assignment failed');
    }
  };

  const handleUnassign = async (item: FireExtinguisher) => {
    await dispatch(unassignExtinguisher(item.id));
    refreshList();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await dispatch(deleteExtinguisher(deleteTarget.id));
    setDeleting(false);
    if (deleteExtinguisher.fulfilled.match(result)) {
      setDeleteTarget(null);
      if (editing?.id === deleteTarget.id) {
        setEditing(null);
        setForm(emptyForm);
      }
    }
  };

  // Table columns
  const adminColumns: Column<FireExtinguisher>[] = [
    { key: 'serialNumber', header: 'Serial' },
    { key: 'location', header: 'Location' },
    { key: 'type', header: 'Type' },
    {
      key: 'size',
      header: 'Size',
      render: (row) => row.size.replace('_', ' '),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status.replace(/_/g, ' ')}</Badge>,
    },
    { key: 'expiryDate', header: 'Expiry' },
    {
      key: 'assignedUserId',
      header: 'Assigned to',
      render: (row) => {
        if (!row.assignedUserId) return <span className="text-muted">Unassigned</span>;
        const user = userById.get(row.assignedUserId);
        return user ? `${user.fullName} (${user.email})` : 'Assigned user';
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditing(row);
              setFormError(null);
              setInstallationDateError(null);
              setExpiryDateError(null);
              setForm({
                serialNumber: row.serialNumber,
                location: row.location,
                type: row.type,
                size: row.size,
                installationDate: row.installationDate,
                expiryDate: row.expiryDate,
              });
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setAssignTarget(row);
              setSelectedUserId(row.assignedUserId ?? '');
              setAssignError(null);
            }}
          >
            {row.assignedUserId ? 'Reassign' : 'Assign'}
          </Button>
          {row.assignedUserId && (
            <Button size="sm" variant="secondary" onClick={() => handleUnassign(row)}>
              Unassign
            </Button>
          )}
          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const userColumns: Column<FireExtinguisher>[] = [
    { key: 'serialNumber', header: 'Serial' },
    { key: 'location', header: 'Location' },
    { key: 'type', header: 'Type' },
    {
      key: 'size',
      header: 'Size',
      render: (row) => row.size.replace('_', ' '),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status.replace(/_/g, ' ')}</Badge>,
    },
    { key: 'installationDate', header: 'Installed' },
    { key: 'expiryDate', header: 'Expiry' },
  ];

  const columns = canManage ? adminColumns : userColumns;

  // Render
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-display text-2xl font-bold uppercase">
          {canManage ? 'Extinguishers' : 'My extinguishers'}
        </h1>
        {!canManage && (
          <p className="mt-1 text-sm text-muted">
            Extinguishers assigned to you by an administrator.
          </p>
        )}
      </div>
      {error && <p className="text-sm text-brand-700">{error}</p>}

      {canManage && (
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">{editing ? 'Edit' : 'Register'} extinguisher</h2>
          <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
            <Input label="Serial" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} required />
            <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
            <label className="text-sm">
              Type
              <select className="mt-1 w-full rounded border px-2 py-2 dark:bg-neutral-900" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ExtinguisherType })}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Size
              <select className="mt-1 w-full rounded border px-2 py-2 dark:bg-neutral-900" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value as ExtinguisherSize })}>
                {SIZES.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </label>
            <Input
              label="Installation date"
              type="date"
              value={form.installationDate}
              onChange={(e) => {
                setForm({ ...form, installationDate: e.target.value });
                setInstallationDateError(null);
                setExpiryDateError(null);
              }}
              max={todayIsoDate()}
              title={`Format: ${ISO_DATE_INPUT_FORMAT}. Cannot be in the future.`}
              error={installationDateError ?? undefined}
              required
            />
            <Input
              label="Expiry date"
              type="date"
              value={form.expiryDate}
              onChange={(e) => {
                setForm({ ...form, expiryDate: e.target.value });
                setExpiryDateError(null);
              }}
              min={dayAfterIsoDate(form.installationDate)}
              title={`Format: ${ISO_DATE_INPUT_FORMAT}. Must be after installation date.`}
              error={expiryDateError ?? undefined}
              required
            />
            {formError && <p className="text-sm text-brand-700 md:col-span-2">{formError}</p>}
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" loading={saving}>{editing ? 'Update' : 'Create'}</Button>
              {editing && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEditing(null);
                    setForm(emptyForm);
                    setFormError(null);
                    setInstallationDateError(null);
                    setExpiryDateError(null);
                  }}
                >
                  Cancel edit
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      <Card className="p-5">
        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          rowKey={(row) => row.id}
          emptyMessage={
            canManage
              ? 'No extinguishers registered yet.'
              : 'You have no extinguishers assigned yet. Contact your administrator to get one assigned.'
          }
        />
      </Card>

      <Modal
        open={!!assignTarget}
        onClose={() => {
          setAssignTarget(null);
          setSelectedUserId('');
          setAssignError(null);
        }}
        title={`Assign ${assignTarget?.serialNumber ?? 'extinguisher'}`}
        size="sm"
        footer={
          <div className="flex justify-end gap-2 border-t border-subtle px-5 py-4">
            <Button
              variant="secondary"
              onClick={() => {
                setAssignTarget(null);
                setSelectedUserId('');
                setAssignError(null);
              }}
            >
              {assignTarget?.assignedUserId ? 'Cancel' : 'Skip for now'}
            </Button>
            <Button onClick={handleAssign} loading={saving} disabled={!selectedUserId}>
              Assign to user
            </Button>
          </div>
        }
      >
        <p className="mb-3 text-sm text-muted">
          Select the user who should be responsible for this extinguisher at{' '}
          <strong>{assignTarget?.location}</strong>.
        </p>
        <label className="text-sm">
          User
          <select
            className="mt-1 w-full rounded border px-2 py-2 dark:bg-neutral-900"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            <option value="">Select a user…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} — {u.email}
              </option>
            ))}
          </select>
        </label>
        {!users.length && (
          <p className="mt-2 text-sm text-muted">No users registered yet. Users must sign up before they can be assigned.</p>
        )}
        {assignError && <p className="mt-2 text-sm text-brand-700">{assignError}</p>}
      </Modal>

      <DoubleConfirmDialog
        open={!!deleteTarget}
        title="Delete extinguisher"
        message={
          deleteTarget
            ? `Are you sure you want to delete extinguisher ${deleteTarget.serialNumber} at ${deleteTarget.location}?`
            : ''
        }
        finalMessage={
          deleteTarget
            ? `This action is permanent and cannot be undone. Do you really want to delete extinguisher ${deleteTarget.serialNumber}?`
            : ''
        }
        confirmLabel="Yes, continue"
        finalConfirmLabel="Delete permanently"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

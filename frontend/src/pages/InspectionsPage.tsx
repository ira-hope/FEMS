// Schedule and complete fire extinguisher inspections.
import { type FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { inspectionService } from '@/services/inspectionService';
import { extinguisherService } from '@/services/extinguisherService';
import { userService } from '@/services/userService';
import type { FireExtinguisher, Inspection, User } from '@/types';
import {
  DATETIME_LOCAL_INPUT_FORMAT,
  datetimeLocalToIso,
  maxDatetimeLocal,
  minDatetimeLocal,
  validateScheduledAt,
} from '@/utils/dates';

export function InspectionsPage() {
  // Hooks
  const { isAdmin, isInspector, isUser } = useAuth();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [extinguishers, setExtinguishers] = useState<FireExtinguisher[]>([]);
  const [extinguisherId, setExtinguisherId] = useState('');
  const [assignedInspectorId, setAssignedInspectorId] = useState('');
  const [inspectors, setInspectors] = useState<User[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const inspectorNameById = (id: string | null) => {
    if (!id) return 'Unassigned';
    const inspector = inspectors.find((u) => u.id === id);
    return inspector?.fullName ?? id;
  };

  const load = async () => {
    const data = await inspectionService.list({ limit: 50 });
    setInspections(data.data);
  };

  // Load inspections, extinguishers, and inspector directory
  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
    const list = isUser
      ? extinguisherService.listMine({ limit: 100 })
      : extinguisherService.listAll({ limit: 100 });
    list.then((r) => setExtinguishers(r.data)).catch(() => undefined);
    if (isUser || isAdmin) {
      userService
        .listInspectors()
        .then(setInspectors)
        .catch(() => setInspectors([]));
    }
  }, [isUser, isAdmin]);

  // Handlers
  const handleSchedule = async (e: FormEvent) => {
    e.preventDefault();
    setScheduleError(null);
    setError(null);

    const dateMessage = validateScheduledAt(scheduledAt);
    if (dateMessage) {
      setScheduleError(dateMessage);
      return;
    }

    const iso = datetimeLocalToIso(scheduledAt);
    if (!iso) {
      setScheduleError('Enter a valid date and time.');
      return;
    }

    if (!assignedInspectorId) {
      setScheduleError('Select an inspector to notify.');
      return;
    }

    try {
      await inspectionService.create({
        extinguisherId,
        scheduledAt: iso,
        assignedInspectorId,
        notes: notes || undefined,
      });
      setScheduledAt('');
      setNotes('');
      setAssignedInspectorId('');
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // Render
  return (
    <div className="space-y-6 p-6">
      <h1 className="font-display text-2xl font-bold uppercase">Inspections</h1>
      {error && <p className="text-sm text-brand-700">{error}</p>}

      {(isUser || isAdmin) && (
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Schedule inspection</h2>
          <form onSubmit={handleSchedule} className="grid gap-3 md:grid-cols-2">
            <label className="text-sm">
              Extinguisher
              <select
                className="mt-1 w-full rounded border border-stone-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-900"
                value={extinguisherId}
                onChange={(e) => setExtinguisherId(e.target.value)}
                required
              >
                <option value="">Select…</option>
                {extinguishers.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.serialNumber} — {ex.location}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Inspector to notify
              <select
                className="mt-1 w-full rounded border border-stone-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-900"
                value={assignedInspectorId}
                onChange={(e) => {
                  setAssignedInspectorId(e.target.value);
                  setScheduleError(null);
                }}
                required
              >
                <option value="">Select inspector…</option>
                {inspectors.map((inspector) => (
                  <option key={inspector.id} value={inspector.id}>
                    {inspector.fullName}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Date & time"
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => {
                setScheduledAt(e.target.value);
                setScheduleError(null);
              }}
              min={minDatetimeLocal()}
              max={maxDatetimeLocal()}
              title={`Format: ${DATETIME_LOCAL_INPUT_FORMAT}. Must be after the current date and time.`}
              error={scheduleError ?? undefined}
              required
            />
            <Input
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="md:col-span-2"
            />
            <Button type="submit">Schedule</Button>
          </form>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Scheduled inspections</h2>
        <ul className="space-y-2 text-sm">
          {inspections.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle py-2">
              <span>
                {new Date(i.scheduledAt).toLocaleString()} — {i.status}
                {(isUser || isAdmin) && i.assignedInspectorId && (
                  <span className="text-muted"> · Inspector: {inspectorNameById(i.assignedInspectorId)}</span>
                )}
              </span>
              {(isInspector || isAdmin) && i.status === 'SCHEDULED' && (
                <Button size="sm" onClick={() => inspectionService.complete(i.id).then(load)}>
                  Complete
                </Button>
              )}
            </li>
          ))}
          {!inspections.length && <p className="text-muted">No inspections yet.</p>}
        </ul>
      </Card>
    </div>
  );
}

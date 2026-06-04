// Inspector maintenance log entry and history list.
import { type FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { maintenanceService } from '@/services/maintenanceService';
import { extinguisherService } from '@/services/extinguisherService';
import type { FireExtinguisher, MaintenanceLog } from '@/types';
import {
  ISO_DATE_INPUT_FORMAT,
  todayIsoDate,
  validateMaintenanceActionDate,
} from '@/utils/dates';

export function MaintenancePage() {
  // State
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [extinguishers, setExtinguishers] = useState<FireExtinguisher[]>([]);
  const [extinguisherId, setExtinguisherId] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [actionDate, setActionDate] = useState('');
  const [conditionsNoted, setConditionsNoted] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  const load = () =>
    maintenanceService.list({ limit: 50 }).then((r) => setLogs(r.data));

  // Load logs and extinguishers on mount
  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
    extinguisherService.listAll({ limit: 100 }).then((r) => setExtinguishers(r.data));
  }, []);

  // Handlers
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDateError(null);
    setError(null);

    const dateMessage = validateMaintenanceActionDate(actionDate);
    if (dateMessage) {
      setDateError(dateMessage);
      return;
    }

    try {
      await maintenanceService.create({
        extinguisherId,
        actionTaken,
        actionDate,
        conditionsNoted,
      });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // Render
  return (
    <div className="space-y-6 p-6">
      <h1 className="font-display text-2xl font-bold uppercase">Maintenance log</h1>
      {error && <p className="text-sm text-brand-700">{error}</p>}

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Log activity</h2>
        <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
          <label className="text-sm md:col-span-2">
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
                  {ex.serialNumber}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Action date"
            type="date"
            value={actionDate}
            onChange={(e) => {
              setActionDate(e.target.value);
              setDateError(null);
            }}
            min={todayIsoDate()}
            title={`Format: ${ISO_DATE_INPUT_FORMAT}. Today or later only.`}
            error={dateError ?? undefined}
            required
          />
          <Input label="Action taken" value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} required className="md:col-span-2" />
          <Input label="Conditions noted" value={conditionsNoted} onChange={(e) => setConditionsNoted(e.target.value)} required className="md:col-span-2" />
          <Button type="submit">Save log</Button>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Recent maintenance</h2>
        <ul className="space-y-2 text-sm">
          {logs.map((log) => (
            <li key={log.id} className="border-b border-subtle py-2">
              <strong>{log.actionDate}</strong> — {log.actionTaken}
              <p className="text-muted">{log.conditionsNoted}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

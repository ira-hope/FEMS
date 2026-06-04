// Admin user list with search and pagination.
import { useEffect, useState } from 'react';
import { Badge, DataTable, PageHeader, type Column } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import type { User } from '@/types';
import { userService } from '@/services/userService';
import { roleLabel } from '@/utils/roles';
import { formatDate } from '@/utils';

export function UsersPage() {
  // State
  const [items, setItems] = useState<User[]>([]);
  const [meta, setMeta] = useState<{ page: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // Load users when page or search changes
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await userService.list({ page, limit: 20 });
        let data = result.data;
        const term = search.trim().toLowerCase();
        if (term) {
          data = data.filter(
            (u) =>
              u.fullName.toLowerCase().includes(term) ||
              u.email.toLowerCase().includes(term) ||
              u.role.toLowerCase().includes(term),
          );
        }
        setItems(data);
        setMeta({ page: result.meta.page, totalPages: result.meta.totalPages });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, search]);

  // Table columns
  const columns: Column<User>[] = [
    { key: 'fullName', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <Badge tone={row.role === 'admin' ? 'info' : 'neutral'}>{roleLabel(row.role)}</Badge>
      ),
    },
    {
      key: 'emailVerified',
      header: 'Email verified',
      render: (row) => (
        <Badge tone={row.emailVerified ? 'success' : 'warning'}>
          {row.emailVerified ? 'Yes' : 'Pending'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (row) => formatDate(row.createdAt),
    },
  ];

  // Render
  return (
    <div className="page-container">
      <PageHeader
        title="Users"
        description="All accounts that can sign in (self-registered customers and admins)"
      />

      <div className="mb-4 max-w-md">
        <Input
          placeholder="Filter by name, email, or role…"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
        />
      </div>

      {error && <p className="mb-3 text-sm text-brand-700 dark:text-brand-400">{error}</p>}

      <DataTable
        columns={columns}
        data={items}
        loading={loading}
        rowKey={(row) => row.id}
        page={meta?.page}
        totalPages={meta?.totalPages}
        onPageChange={setPage}
        emptyMessage="No users yet. Customers appear here after they register."
      />
    </div>
  );
}

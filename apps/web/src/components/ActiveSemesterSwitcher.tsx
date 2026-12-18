import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { activateSemester, listSemesters, type Semester } from '../lib/academic';
import { Select } from './ui/Select';

export function ActiveSemesterSwitcher() {
  const { accessToken } = useAuth();
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    void (async () => {
      try {
        const data = await listSemesters(accessToken);
        setSemesters(data.semesters.filter((s) => s.status !== 'archived'));
      } catch {
        setSemesters([]);
      }
    })();
  }, [accessToken]);

  const active = semesters.find((s) => s.isActive);

  if (semesters.length === 0) {
    return (
      <Link className="semester-setup-link" to="/app/semesters" title="Create a new semester">
        New semester
      </Link>
    );
  }

  return (
    <label className="semester-switcher">
      <span className="sr-only">Active semester</span>
      <Select
        compact
        disabled={pending}
        value={active?.id ?? ''}
        aria-label={active ? `Active semester: ${active.name}` : 'Active semester'}
        onChange={(e) => {
          const id = e.target.value;
          if (!accessToken || !id) return;
          setPending(true);
          void (async () => {
            try {
              await activateSemester(accessToken, id);
              setSemesters((prev) =>
                prev.map((s) => ({ ...s, isActive: s.id === id })),
              );
            } finally {
              setPending(false);
            }
          })();
        }}
      >
        {semesters.map((semester) => (
          <option key={semester.id} value={semester.id}>
            {semester.name}
          </option>
        ))}
      </Select>
    </label>
  );
}

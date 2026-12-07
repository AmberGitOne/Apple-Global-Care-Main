"use client";

import { useCallback, useEffect, useState } from "react";
import { employeesApi, type Employee, type EmployeeKpis } from "@/lib/api";

/**
 * Owns all server state for the Employees & Benefits screen: the full
 * employee list and the dashboard KPI counts (on payroll / on probation /
 * missing docs). Replaces the legacy runtime's `S.employees` + renderEmployees()
 * with real queries against the backend (restricted to ADMIN/DADMIN there).
 */
export function useEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [kpis, setKpis] = useState<EmployeeKpis>({ onPayroll: 0, onProbation: 0, missingDocs: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const refresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([employeesApi.list(), employeesApi.kpis()])
      .then(([emps, k]) => {
        if (cancelled) return;
        setEmployees(emps);
        setKpis(k);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load employees");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  return { employees, kpis, loading, error, refresh };
}

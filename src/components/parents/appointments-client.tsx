"use client";

import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DataTable } from "@/components/data-table";
import { StatusBadge, FLOW_STATUS } from "@/components/status-badge";
import { updateAppointmentStatus } from "@/app/(app)/parents/actions";

export interface AppointmentRow {
  id: string;
  parentName: string;
  studentName: string | null;
  scheduledAt: string;
  purpose: string | null;
  status: "proposed" | "confirmed" | "done" | "cancelled";
}

export function AppointmentsClient({ rows }: { rows: AppointmentRow[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // r23 L: action tra {error} - phai hien, khong chi ket thuc pending.
  async function act(id: string, status: "confirmed" | "done" | "cancelled") {
    setPendingId(id);
    setErr(null);
    const res = await updateAppointmentStatus(id, status);
    if (res?.error) setErr(res.error);
    setPendingId(null);
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="Chưa có lịch hẹn trao đổi nào với phụ huynh."
      />
    );
  }

  return (
    <>
      {err && (
        <p className="mb-3 rounded-lg border border-error/30 bg-error-bg px-3 py-2 text-sm text-error">
          {err}
        </p>
      )}
      <DataTable
        columns={[
        "Phụ huynh",
        "Học sinh",
        "Thời gian",
        "Mục đích",
        "Trạng thái",
        "Thao tác",
      ]}
    >
      {rows.map((r) => {
        const st = FLOW_STATUS[r.status];
        const busy = pendingId === r.id;
        return (
          <tr key={r.id}>
            <td className="font-medium">{r.parentName}</td>
            <td>{r.studentName ?? "-"}</td>
            <td>{r.scheduledAt}</td>
            <td className="max-w-64 truncate">{r.purpose ?? "-"}</td>
            <td>
              <StatusBadge label={st.label} tone={st.tone} />
            </td>
            <td>
              <div className="flex gap-1.5">
                {r.status === "proposed" && (
                  <Button
                    size="xs"
                    onClick={() => act(r.id, "confirmed")}
                    disabled={busy}
                  >
                    Xác nhận
                  </Button>
                )}
                {r.status === "confirmed" && (
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => act(r.id, "done")}
                    disabled={busy}
                  >
                    Hoàn thành
                  </Button>
                )}
                {(r.status === "proposed" || r.status === "confirmed") && (
                  <Button
                    size="xs"
                    variant="destructive"
                    onClick={() => act(r.id, "cancelled")}
                    disabled={busy}
                  >
                    Hủy
                  </Button>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </DataTable>
    </>
  );
}

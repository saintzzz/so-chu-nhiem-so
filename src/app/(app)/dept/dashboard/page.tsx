import { requireRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { QuickActions } from "@/components/quick-actions";
import { DEPT_QUICK_ACTIONS } from "@/lib/quick-actions";
import { StatCard } from "@/components/stat-card";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ChartCard, BarChart } from "@/components/charts";
import { AiInsightCard } from "@/components/ai/ai-insight-card";
import type { AttendanceRecord, ClassRoom } from "@/types";
import { currentPeriodVN, isoDateVN, todayVN } from "@/lib/utils";
import { hasRole } from "@/lib/roles";
import { must } from "@/lib/supabase/must";

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T00:00:00");
  d.setDate(d.getDate() + days);
  return isoDateVN(d);
}

export default async function DeptDashboardPage() {
  const profile = await requireRoles(["so_gd", "ubnd", "admin"]);
  const supabase = await createClient();
  const EMULATION_PERIOD = currentPeriodVN();

  // Phạm vi theo cấp: so_gd xem toàn tỉnh; ubnd chỉ xem trường thuộc đơn vị mình.
  const { data: orgData } = await must(supabase
    .from("org_units")
    .select("id,type,name,parent_id"), "org_units");
  const orgs = (orgData ?? []) as {
    id: string;
    type: string;
    name: string;
    parent_id: string | null;
  }[];

  let scopedOrgIds: Set<string> | null = null;
  if (hasRole(profile, "ubnd") && profile.org_unit_id) {
    scopedOrgIds = new Set([profile.org_unit_id]);
  }

  const { data: schoolRows } = await must(supabase
    .from("schools")
    .select("id,name,code,org_unit_id"), "schools");
  const allSchools = (schoolRows ?? []) as {
    id: string;
    name: string;
    code: string | null;
    org_unit_id: string | null;
  }[];
  const scopedSchools = scopedOrgIds
    ? allSchools.filter(
        (s) => s.org_unit_id && scopedOrgIds.has(s.org_unit_id),
      )
    : allSchools;
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));

  // Anchor to the newest attendance date so demo stats are never empty.
  const { data: latestAtt } = await must(supabase
    .from("attendance_records")
    .select("date")
    .order("date", { ascending: false })
    .limit(1), "attendance_records");
  const anchor =
    ((latestAtt ?? [])[0] as Pick<AttendanceRecord, "date"> | undefined)
      ?.date ?? todayVN();
  const windowStart = addDays(anchor, -29);

  // CR-034: aggregate trong Postgres - khong kéo toàn bộ students/classes về app
  const { data: dash } = await must(supabase.rpc("scn_dept_dashboard", {
    p_school_ids: scopedSchools.map((s) => s.id),
    p_window_start: windowStart,
    p_period: EMULATION_PERIOD,
  }), "scn_dept_dashboard");
  const D = (dash ?? {}) as {
    teachers?: number; classes?: number; students?: number;
    att_total?: number; att_present?: number; incidents?: number;
    emulation?: { class_id: string; score: number }[];
    class_list?: { id: string; name: string; school_id: string }[];
  };
  const classes = (D.class_list ?? []) as Pick<ClassRoom, "id" | "name" | "school_id">[];
  const attTotal = D.att_total ?? 0;
  const attPresent = D.att_present ?? 0;
  const openIncidents = D.incidents ?? 0;
  const teacherCount = D.teachers ?? 0;
  const studentCount = D.students ?? 0;

  const attRate =
    attTotal > 0 ? ((attPresent / attTotal) * 100).toFixed(1) + "%" : "-";

  const totals = new Map<string, number>();
  for (const row of D.emulation ?? []) {
    totals.set(row.class_id, (totals.get(row.class_id) ?? 0) + row.score);
  }
  const schoolOf = new Map(allSchools.map((s) => [s.id, s]));
  const ranking = classes
    .map((c) => ({
      id: c.id,
      name: c.name,
      school: schoolOf.get(c.school_id),
      value: totals.get(c.id) ?? 0,
    }))
    .sort((a, b) => b.value - a.value);
  const seenLabels = new Set<string>();
  const chartData = ranking.map((r, i) => {
    let label = `${r.name} (${r.school?.code ?? r.school?.name ?? "?"})`;
    if (seenLabels.has(label)) label = `${label} #${i + 1}`;
    seenLabels.add(label);
    return { label, value: r.value };
  });

  return (
    <>
      <PageHeader
        section="Quản trị"
        title={
          hasRole(profile, "so_gd") || hasRole(profile, "admin")
            ? "Dashboard cấp Sở Giáo dục và Đào tạo"
            : `Dashboard ${orgName.get(profile.org_unit_id ?? "") ?? "đơn vị"}`
        }
        description={
          scopedOrgIds
            ? `Phạm vi: ${orgName.get(profile.org_unit_id ?? "") ?? "đơn vị của bạn"} - ${scopedSchools.length} trường`
            : "Số liệu tổng hợp toàn hệ thống - trường, lớp, giáo viên, học sinh"
        }
      />

      <QuickActions items={DEPT_QUICK_ACTIONS} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Trường học" value={scopedSchools.length} />
        <StatCard label="Lớp học" value={classes.length} />
        <StatCard label="Giáo viên" value={teacherCount} />
        <StatCard label="Học sinh" value={studentCount} />
      </div>

      <div className="mt-4">
        <AiInsightCard
          endpoint="/api/ai/dept-brief"
          payload={{}}
          title="Báo cáo AI cho cấp quản lý"
          buttonLabel="Tổng hợp báo cáo"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <StatCard
          label={`Tỷ lệ chuyên cần 30 ngày (đến ${anchor
            .split("-")
            .reverse()
            .join("/")})`}
          value={attRate}
          tone="success"
        />
        <StatCard
          label="Sự cố đang mở"
          value={openIncidents}
          tone={openIncidents > 0 ? "warning" : "success"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={`Điểm thi đua theo lớp - ${EMULATION_PERIOD}`}
          ariaDescription="Biểu đồ cột điểm thi đua các lớp"
          data={chartData}
        >
          {chartData.length ? (
            <BarChart data={chartData} emptyLabel="Chưa có điểm thi đua tháng này." />
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Chưa có dữ liệu thi đua.
            </p>
          )}
        </ChartCard>

        <DataTable
          columns={["Hạng", "Lớp", "Tổng điểm thi đua", "Ghi chú"]}
          footer={<span>Kỳ {EMULATION_PERIOD}</span>}
        >
          {ranking.map((r, i) => (
            <tr key={r.id}>
              <td className="font-medium">{i + 1}</td>
              <td>
                {r.name}
                <span className="block text-xs text-muted-foreground">
                  {r.school?.name ?? "-"}
                </span>
              </td>
              <td className="font-semibold">{r.value}</td>
              <td>
                {i === 0 && r.value > 0 && (
                  <StatusBadge label="Dẫn đầu" tone="success" />
                )}
                {i === ranking.length - 1 && ranking.length > 1 && (
                  <StatusBadge label="Cuối bảng" tone="warning" />
                )}
              </td>
            </tr>
          ))}
          {ranking.length === 0 && (
            <tr>
              <td colSpan={4} className="py-8 text-center text-muted-foreground">
                Chưa có dữ liệu.
              </td>
            </tr>
          )}
        </DataTable>
      </div>

      {/* Phân cấp quản lý: Sở -> Phòng -> UBND -> Trường */}
      <h2 className="mb-3 mt-6 text-base font-semibold">
        Phân cấp quản lý địa bàn
      </h2>
      <DataTable columns={["Cấp", "Đơn vị", "Trực thuộc", "Số trường"]}>
        {orgs
          .filter((o) => !scopedOrgIds || scopedOrgIds.has(o.id))
          .map((o) => {
            const schoolCount = allSchools.filter(
              (s) => s.org_unit_id === o.id,
            ).length;
            return (
              <tr key={o.id}>
                <td>
                  <StatusBadge
                    label={o.type === "so" ? "Sở GD&ĐT" : "UBND"}
                    tone={o.type === "so" ? "primary" : "muted"}
                  />
                </td>
                <td className="font-medium">{o.name}</td>
                <td className="text-muted-foreground">
                  {o.parent_id ? (orgName.get(o.parent_id) ?? "-") : "-"}
                </td>
                <td>{schoolCount}</td>
              </tr>
            );
          })}
        {orgs.length === 0 && (
          <tr>
            <td colSpan={4} className="py-8 text-center text-muted-foreground">
              Chưa cấu hình đơn vị hành chính.
            </td>
          </tr>
        )}
      </DataTable>

      {/* Trường trong phạm vi */}
      <h2 className="mb-3 mt-6 text-base font-semibold">
        Trường trong phạm vi quản lý ({scopedSchools.length})
      </h2>
      <DataTable columns={["Trường", "Thuộc đơn vị", "Số lớp"]}>
        {scopedSchools.map((s) => (
          <tr key={s.id}>
            <td className="font-medium">{s.name}</td>
            <td className="text-muted-foreground">
              {s.org_unit_id ? (orgName.get(s.org_unit_id) ?? "-") : "-"}
            </td>
            <td>
              {classes.filter((c) => c.school_id === s.id).length}
            </td>
          </tr>
        ))}
        {scopedSchools.length === 0 && (
          <tr>
            <td colSpan={3} className="py-8 text-center text-muted-foreground">
              Không có trường nào trong phạm vi đơn vị.
            </td>
          </tr>
        )}
      </DataTable>
    </>
  );
}

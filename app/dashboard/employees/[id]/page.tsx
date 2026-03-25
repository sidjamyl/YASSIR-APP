// app/dashboard/employees/[id]/page.tsx
import EmployeeDetailsPageClient from "./components/EmployeeDetailsPageClient";

export default async function EmployeeDetailsPage(
  props: { params: Promise<{ id: string }> }
) {
  const { id: employeeId } = await props.params;
  return <EmployeeDetailsPageClient employeeId={employeeId} />;
}

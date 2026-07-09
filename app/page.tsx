import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getActiveLearningHours,
  getCourses,
  getGeneratedContent,
  getStudents,
} from "@/lib/store";
import { aiEnabled } from "@/lib/ai";
import { Dashboard } from "@/components/Dashboard";
import type { Role } from "@/lib/types";

// Server component: reads the tenant-scoped store + the signed-in role, hands plain data to the view.
export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { role?: Role; tenantId?: string } | undefined;
  const role = (user?.role ?? "student") as Role;
  const tenantId = user?.tenantId ?? "";

  const students = getStudents(tenantId);
  const courses = getCourses(tenantId);
  return (
    <Dashboard
      role={role}
      aiOn={aiEnabled()}
      activeLearningHours={getActiveLearningHours(tenantId)}
      contentCount={getGeneratedContent(tenantId).length}
      courses={courses.map((c) => ({ id: c.id, name: c.name, teacher: c.teacher }))}
      students={students}
    />
  );
}

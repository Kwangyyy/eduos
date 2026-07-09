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

// Server component: reads the store + the signed-in role, hands plain data to the client view.
export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const role = ((session?.user as { role?: Role } | undefined)?.role ?? "student") as Role;

  const students = getStudents();
  const courses = getCourses();
  return (
    <Dashboard
      role={role}
      aiOn={aiEnabled()}
      activeLearningHours={getActiveLearningHours()}
      contentCount={getGeneratedContent().length}
      courses={courses.map((c) => ({ id: c.id, name: c.name, teacher: c.teacher }))}
      students={students}
    />
  );
}

import {
  getActiveLearningHours,
  getCourses,
  getGeneratedContent,
  getStudents,
} from "@/lib/store";
import { aiEnabled } from "@/lib/ai";
import { Dashboard } from "@/components/Dashboard";

// Server component: reads the in-memory store, hands plain data to the client view.
export default function HomePage() {
  const students = getStudents();
  const courses = getCourses();
  return (
    <Dashboard
      aiOn={aiEnabled()}
      activeLearningHours={getActiveLearningHours()}
      contentCount={getGeneratedContent().length}
      courses={courses.map((c) => ({ id: c.id, name: c.name, teacher: c.teacher }))}
      students={students}
    />
  );
}

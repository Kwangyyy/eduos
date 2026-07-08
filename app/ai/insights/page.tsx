import { getCourses } from "@/lib/store";
import { InsightsClient } from "@/components/InsightsClient";

export default function InsightsPage() {
  const courses = getCourses().map((c) => ({ id: c.id, name: c.name }));
  return <InsightsClient courses={courses} />;
}

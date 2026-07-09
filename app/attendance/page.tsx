import { getCourses, getStudentsInCourse } from "@/lib/store";
import { currentActor } from "@/lib/auth";
import { AttendanceClient } from "@/components/AttendanceClient";

export default async function AttendancePage() {
  const actor = await currentActor();
  const courses = actor
    ? getCourses(actor.tenantId).map((c) => ({
        id: c.id,
        name: c.name,
        students: getStudentsInCourse(actor.tenantId, c.id).map((s) => ({ id: s.id, name: s.name, nickname: s.nickname })),
      }))
    : [];
  return <AttendanceClient courses={courses} />;
}

import { getCourses, getStudentsInCourse } from "@/lib/store";
import { AttendanceClient } from "@/components/AttendanceClient";

export default function AttendancePage() {
  const courses = getCourses().map((c) => ({
    id: c.id,
    name: c.name,
    students: getStudentsInCourse(c.id).map((s) => ({ id: s.id, name: s.name, nickname: s.nickname })),
  }));
  return <AttendanceClient courses={courses} />;
}

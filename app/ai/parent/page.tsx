import { getStudents } from "@/lib/store";
import { ParentClient } from "@/components/ParentClient";

export default function ParentPage() {
  const students = getStudents().map((s) => ({
    id: s.id,
    name: s.name,
    nickname: s.nickname,
    guardian: s.guardian,
  }));
  return <ParentClient students={students} />;
}

import { getStudents } from "@/lib/store";
import { currentActor } from "@/lib/auth";
import { ParentClient } from "@/components/ParentClient";

export default async function ParentPage() {
  const actor = await currentActor();
  const students = actor
    ? (await getStudents(actor.tenantId)).map((s) => ({
        id: s.id,
        name: s.name,
        nickname: s.nickname,
        guardian: s.guardian,
      }))
    : [];
  return <ParentClient students={students} />;
}

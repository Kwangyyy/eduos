import { getCourses } from "@/lib/store";
import { currentActor } from "@/lib/auth";
import { InsightsClient } from "@/components/InsightsClient";

export default async function InsightsPage() {
  const actor = await currentActor();
  const courses = actor ? (await getCourses(actor.tenantId)).map((c) => ({ id: c.id, name: c.name })) : [];
  return <InsightsClient courses={courses} />;
}

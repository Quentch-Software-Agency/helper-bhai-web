import { TaskDetailPage } from "@/components/customer-pages";
import { createDemoStore } from "@/lib/mock-data";

export function generateStaticParams() {
  return createDemoStore().tasks.map((task) => ({ taskId: task.id }));
}

export default async function Page({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  return <TaskDetailPage taskId={taskId} />;
}


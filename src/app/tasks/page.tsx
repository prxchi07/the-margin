import PageHeader from "@/components/PageHeader";
import TaskList from "@/components/tasks/TaskList";

// The page itself stays a server component; only TaskList (which needs
// clicks and browser storage) runs in the browser.
export default function TasksPage() {
  return (
    <>
      <PageHeader title="Tasks" subtitle="Plan what to do and when." />
      <TaskList />
    </>
  );
}

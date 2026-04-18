import { ChatConsole } from "@/components/chat-console";
import { requireRole } from "@/lib/auth";

export default async function ChatPage() {
  await requireRole(["standard_user", "admin", "super_admin"]);

  return (
    <section className="page-stack">
      <div className="panel">
        <h1>AI Homeopathic Consultant</h1>
        <p>
          Describe your symptoms and goals. The assistant uses live product and
          practitioner data to recommend herbs and specialists.
        </p>
      </div>
      <ChatConsole />
    </section>
  );
}

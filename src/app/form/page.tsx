import { Suspense } from "react";
import { AuthShell, Spinner } from "@/components/ui";
import { requireMember } from "@/lib/session";
import { UploadForm } from "./upload-form";

export default function FormPage() {
  return (
    <AuthShell wide>
      <Suspense fallback={<Spinner />}>
        <MemberForm />
      </Suspense>
    </AuthShell>
  );
}

async function MemberForm() {
  const member = await requireMember();
  return <UploadForm username={member.username} />;
}

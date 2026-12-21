"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireStaffUser } from "@/lib/auth/current-user";
import { canManagePortal, isPortalRegistrationExempt } from "@/lib/auth/portal-access";
import { normalizeDomain } from "@/lib/developer-portal/domain";
import { createApplication, listApplicationsByUser, reviewApplication } from "@/lib/developer-portal/store";

const MAX_PENDING_PER_USER = 5;

export type ApplicationFormState = {
  errors?: { domain?: string[]; purpose?: string[]; form?: string[] };
  values?: { domain: string; purpose: string };
  success?: string;
};

export async function applyDeveloperPortal(
  _state: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const user = await getCurrentUser();
  if (!user || user.role === "evaluation") return { errors: { form: ["COMET 계정으로 로그인해 주세요."] } };
  if (isPortalRegistrationExempt(user)) return { errors: { form: ["가입 대상이 아닌 계정입니다."] } };

  const values = {
    domain: String(formData.get("domain") || "").slice(0, 300),
    purpose: String(formData.get("purpose") || "").trim().slice(0, 1000),
  };
  const domain = normalizeDomain(values.domain);
  const errors: NonNullable<ApplicationFormState["errors"]> = {};
  if (!domain) errors.domain = ["올바른 도메인을 입력해 주세요. 예: example.com"];
  if (values.purpose.length < 10 || values.purpose.length > 500) {
    errors.purpose = ["개발 내용을 10자 이상 500자 이하로 입력해 주세요."];
  }
  if (!domain || Object.keys(errors).length) return { errors, values };

  try {
    const mine = await listApplicationsByUser(user.id);
    if (mine.filter((item) => item.status === "pending").length >= MAX_PENDING_PER_USER) {
      return { errors: { form: ["심사 대기 중인 신청이 너무 많습니다. 심사 후 다시 신청해 주세요."] }, values };
    }

    const created = await createApplication({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      domain,
      purpose: values.purpose,
    });
    if (!created) return { errors: { domain: ["이미 신청했거나 승인된 도메인입니다."] }, values };
  } catch (error) {
    console.error("applyDeveloperPortal error:", error);
    return { errors: { form: ["신청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요."] }, values };
  }

  revalidatePath("/portal");
  revalidatePath("/staff/portal");
  return { success: `${domain} 가입 신청을 접수했습니다.` };
}

export async function reviewDeveloperApplication(formData: FormData) {
  const user = await requireStaffUser();
  if (!canManagePortal(user)) return;

  const id = String(formData.get("id") || "");
  const decision = formData.get("decision");
  if (!id || (decision !== "approved" && decision !== "rejected")) return;

  await reviewApplication({
    id,
    status: decision,
    reviewedBy: user.name,
    note: String(formData.get("note") || "").trim().slice(0, 200),
  });
  revalidatePath("/portal");
  revalidatePath("/staff/portal");
}

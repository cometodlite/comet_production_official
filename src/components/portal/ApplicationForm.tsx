"use client";

import { useActionState } from "react";
import { applyDeveloperPortal, type ApplicationFormState } from "@/app/actions/developer-portal";

const initialState: ApplicationFormState = {};

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/[0.28] focus:border-indigo-400/70 focus:bg-white/[0.09]";

export default function ApplicationForm() {
  const [state, action, pending] = useActionState(applyDeveloperPortal, initialState);

  return (
    <form action={action} className="space-y-5">
      {state.errors?.form && <p className="text-sm text-red-300">{state.errors.form[0]}</p>}
      {state.success && <p className="text-sm text-emerald-300">{state.success}</p>}

      <div>
        <label htmlFor="domain" className="mb-2 block text-sm font-medium text-white/85">
          빌려 사용하는 도메인
        </label>
        <input
          id="domain"
          name="domain"
          required
          placeholder="example.com"
          defaultValue={state.values?.domain}
          className={inputClass}
        />
        {state.errors?.domain && <p className="mt-2 text-xs text-red-300">{state.errors.domain[0]}</p>}
      </div>

      <div>
        <label htmlFor="purpose" className="mb-2 block text-sm font-medium text-white/85">
          개발 내용
        </label>
        <textarea
          id="purpose"
          name="purpose"
          required
          minLength={10}
          maxLength={500}
          rows={4}
          placeholder="이 도메인에서 무엇을 개발하는지 적어 주세요."
          defaultValue={state.values?.purpose}
          className={inputClass}
        />
        {state.errors?.purpose && <p className="mt-2 text-xs text-red-300">{state.errors.purpose[0]}</p>}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "처리 중..." : "가입 신청"}
      </button>
    </form>
  );
}

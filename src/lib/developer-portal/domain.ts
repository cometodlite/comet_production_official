const HOSTNAME = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

/** 입력값을 호스트 이름으로 정리합니다. 도메인 형식이 아니면 null. */
export function normalizeDomain(input: string) {
  const value = input.trim();
  if (!value || value.includes("@") || /\s/.test(value)) return null;
  try {
    const { hostname } = new URL(/^https?:\/\//i.test(value) ? value : `http://${value}`);
    const domain = hostname.toLowerCase().replace(/\.$/, "");
    return HOSTNAME.test(domain) ? domain : null;
  } catch {
    return null;
  }
}

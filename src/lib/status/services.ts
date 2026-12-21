import { isAcistantRetired } from "@/lib/acistant-retirement";

export type MonitoredService = {
  id: string;
  label: string;
  labelEn?: string;
  url: string;
};

const SERVICES: MonitoredService[] = [
  // cometprod.com 루트는 사용하지 않는 외부 페이지, COMET Bundle은 폐기되어 감시하지 않는다.
  { id: "comet-kenet", label: "COMET (kenet)", url: "https://comet.kenet.co.kr" },
  { id: "acistant", label: "ACistant (2026.12.31 폐기 예정)", labelEn: "ACistant (retiring Dec 31, 2026)", url: "https://comet.kenet.co.kr/acistant" },
  { id: "lister", label: "Lister", url: "https://comet.kenet.co.kr/lister" },
  { id: "stutant", label: "COMET AI · Stutant", url: "https://stutant.kenet.co.kr" },
  { id: "dailia", label: "COMET AI · DAILIA", url: "https://stutant.kenet.co.kr/dailia" },
  { id: "minit", label: "Minit.", url: "https://minit.cometprod.com" },
];

/** 종료 시각이 지난 서비스를 뺀 감시 대상. */
export function getMonitoredServices(): MonitoredService[] {
  return isAcistantRetired() ? SERVICES.filter((service) => service.id !== "acistant") : SERVICES;
}

export type MonitoredService = {
  id: string;
  label: string;
  url: string;
};

export const MONITORED_SERVICES: MonitoredService[] = [
  // cometprod.com은 이 앱이 아니라 외부(Squarespace) 페이지다. "정상"은 페이지가 열린다는 뜻일 뿐이다.
  { id: "cometprod", label: "cometprod.com (외부 페이지)", url: "https://cometprod.com" },
  { id: "comet-kenet", label: "COMET (kenet)", url: "https://comet.kenet.co.kr" },
  { id: "acistant", label: "Acistant", url: "https://comet.kenet.co.kr/acistant" },
  { id: "lister", label: "Lister", url: "https://comet.kenet.co.kr/lister" },
  { id: "app-bundles", label: "COMET Bundle", url: "https://comet.kenet.co.kr/app-bundles" },
  { id: "stutant", label: "Stutant", url: "https://stutant.kenet.co.kr" },
  { id: "dailia", label: "DAILIA", url: "https://stutant.kenet.co.kr/dailia" },
  { id: "minit", label: "MINIT", url: "https://minit.cometprod.com" },
];

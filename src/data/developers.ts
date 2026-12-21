import { isAcistantRetired } from "@/lib/acistant-retirement";

export type DevWorkStatus = "live" | "development" | "beta" | "ending" | "discontinued" | "abandoned" | "retiring";

export const STATUS_META: Record<DevWorkStatus, { ko: string; en: string; className: string }> = {
  live:         { ko: "운영 중",         en: "Live",              className: "text-green-300 border-green-500/30 bg-green-500/10" },
  development:  { ko: "개발 중",         en: "In Development",    className: "text-sky-300 border-sky-500/30 bg-sky-500/10" },
  beta:         { ko: "베타 서비스",      en: "Beta Service",       className: "text-cyan-300 border-cyan-500/30 bg-cyan-500/10" },
  ending:       { ko: "서비스 종료 예정", en: "Service Ending",    className: "text-amber-300 border-amber-500/30 bg-amber-500/10" },
  discontinued: { ko: "개발 중단",       en: "Discontinued",      className: "text-orange-300 border-orange-500/30 bg-orange-500/10" },
  abandoned:    { ko: "폐기",           en: "Abandoned",         className: "text-white/40 border-white/15 bg-white/5" },
  retiring:     { ko: "폐기 예정",       en: "Retiring",          className: "text-amber-300 border-amber-500/30 bg-amber-500/10" },
};

export type DevWork = {
  name: string;
  description?: { ko: string; en: string };
  status: DevWorkStatus;
  url?: string;
  children?: DevWork[];
};

export type DevOtherGroup = {
  label: { ko: string; en: string };
  items: { name: string; description?: { ko: string; en: string } }[];
};

export type Developer = {
  slug: string;
  name: string;
  role: { ko: string; en: string };
  number: string;
  description: { ko: string; en: string };
  specialties: string[];
  games: DevWork[];
  web: DevWork[];
  other: DevOtherGroup[];
  hasPage: boolean;
};

export const developers: Developer[] = [
  {
    slug: "yure0211",
    name: "yure0211",
    role: { ko: "게임 개발자", en: "Game Developer" },
    number: "01",
    description: {
      ko: "개발·기획·총괄 디렉팅을 아우르며, 음성합성엔진 조교로도 활동합니다. Unity 기반 게임 개발과 시스템·시나리오 기획에 강점을 갖고 있습니다. 대표 작업물은 KE 활동 특성상 비공개입니다.",
      en: "Spans development, planning, and overall directing, and also serves as a voice-synthesis engine assistant. Strong in Unity-based game development and system/scenario planning. Representative works are kept confidential due to the nature of KE Group activities.",
    },
    specialties: ["UNITY / C# / C++", "KOTLIN · PYTHON · JS", "SYNTHESIZER V"],
    games: [],
    web: [],
    other: [],
    hasPage: true,
  },
  {
    slug: "luna-1o",
    name: "Luna-1o",
    role: { ko: "웹 개발자", en: "Web Developer" },
    number: "02",
    description: {
      ko: "HTML/CSS/JS와 React를 중심으로 웹사이트 및 관련 웹개발을 담당합니다. COMET PRODUCTION 웹사이트 전반과 Stutant, DAILIA를 개발했으며, 두 AI는 COMET AI에 편입되었습니다. HCSiG 시리즈 등 웹게임도 개발했습니다.",
      en: "Builds websites and related web experiences with HTML/CSS/JS and React. Developed the COMET PRODUCTION website, Stutant, and DAILIA (both now part of COMET AI), as well as web games including the HCSiG series.",
    },
    specialties: ["HTML / CSS / JS", "REACT", "WEB GAMES"],
    games: [
      {
        name: "HCSiG",
        description: { ko: "해킹을 소재로 한 IDLE류 웹게임.", en: "An idle-style web game themed around hacking." },
        status: "live",
        url: "https://cometodlite.github.io/hacking-code-simulation-game/",
      },
      {
        name: "HCSiG II",
        description: { ko: "HCSiG의 후속 웹게임 프로젝트. 공식 폐기되었습니다.", en: "A follow-up web game project to HCSiG. Officially retired." },
        status: "abandoned",
      },
      {
        name: "Aquarelle",
        description: { ko: "PULSE BLOOM이 Aquarelle라는 이름으로 다시 개발을 시작했습니다. 꽃이 핀다라는 것을 모티브로 한 웹 기반 리듬게임.", en: "PULSE BLOOM, back in development as Aquarelle. A web-based rhythm game motivated by blooming flowers." },
        status: "development",
      },
      {
        name: "PROJECT: HW",
        description: { ko: "편안하게 플레이하기 좋은 힐링 게임. 공식 폐기되었습니다.", en: "A healing game meant for comfortable, relaxing play. Officially retired." },
        status: "abandoned",
      },
      {
        name: "UTOPIA SYNDROME",
        description: { ko: "신드롬들을 피해 생존하는 생존게임. 공식 폐기되었습니다.", en: "A survival game escaping Syndromes. Officially retired." },
        status: "abandoned",
      },
      {
        name: "DREAM ON",
        description: { ko: "UNITED를 기반으로 한 스토리 MMORPG. 공식 폐기되었습니다.", en: "A story-driven MMORPG built on UNITED. Officially retired." },
        status: "abandoned",
      },
      {
        name: "Chemistry Lab",
        description: { ko: "COMET DEVELOPS의 웹게임. 폐기되었습니다.", en: "A COMET DEVELOPS web game. Retired." },
        status: "abandoned",
      },
    ],
    web: [
      { name: "COMET PRODUCTION Co. 홈페이지", status: "live" },
      {
        name: "Minit.",
        description: { ko: "Study Lab의 후속 서비스. 모바일 우선 시험 대비 학습 플랫폼이며, COMET AI 산하 Stutant를 합병합니다.", en: "The successor to Study Lab: a mobile-first exam prep platform. It merges Stutant from COMET AI." },
        status: "live",
        url: "https://minit.cometprod.com",
      },
      {
        name: "ACistant",
        // 종료 시각이 지나면 배포 없이 "폐기"로 바뀌도록 읽을 때마다 판단한다.
        get description() {
          return isAcistantRetired()
            ? { ko: "코딩 전용 AI 어시스턴트. 2026년 12월 31일에 폐기되었습니다.", en: "A coding assistant. It was retired on December 31, 2026." }
            : { ko: "코딩 전용 AI 어시스턴트. 2026년 12월 31일에 폐기됩니다.", en: "A coding assistant. It will be retired on December 31, 2026." };
        },
        get status(): DevWorkStatus {
          return isAcistantRetired() ? "abandoned" : "retiring";
        },
        get url() {
          return isAcistantRetired() ? undefined : "https://comet.kenet.co.kr/acistant";
        },
      },
      {
        name: "Study Lab",
        description: { ko: "서비스를 종료하고 폐기되었습니다. 후속 서비스는 Minit.입니다.", en: "The service has ended and been retired. Its successor is Minit." },
        status: "abandoned",
      },
      {
        name: "COMET Bundle",
        description: { ko: "폐기된 서비스입니다.", en: "A retired service." },
        status: "abandoned",
      },
      {
        name: "COMET AI",
        description: { ko: "Stutant와 DAILIA가 편입된 COMET AI 서비스 브랜드.", en: "The COMET AI service brand, now home to Stutant and DAILIA." },
        status: "beta",
        children: [
          {
            name: "Stutant",
            description: { ko: "학습을 돕는 AI 작업 공간. Minit.에 합병됩니다.", en: "An AI workspace for learning. Being merged into Minit." },
            status: "beta",
            url: "https://stutant.kenet.co.kr",
          },
          {
            name: "DAILIA",
            description: { ko: "일상적인 생각과 작업을 돕는 AI 작업 공간", en: "An AI workspace for everyday life" },
            status: "beta",
            url: "https://stutant.kenet.co.kr/dailia",
          },
        ],
      },
    ],
    other: [
      {
        label: { ko: "Minecraft 인게임 서버", en: "Minecraft In-Game Servers" },
        items: [
          { name: "CRAFTORIA: REALM QUEST", description: { ko: "26.1.2 자바 지원 + 최신 베드락 지원", en: "Java 26.1.2 support + latest Bedrock support" } },
          { name: "24/7 야생서버", description: { ko: "26.2 자바 지원", en: "Java 26.2 support" } },
        ],
      },
      {
        label: { ko: "Discord 보안 봇", en: "Discord Security Bot" },
        items: [
          { name: "하월아 도와줘" },
        ],
      },
    ],
    hasPage: true,
  },
];

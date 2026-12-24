export function Icon({ name, size = 18 }: { name: "arrow-left" | "arrow-right" | "heart" | "copy" | "check" | "eye" | "arrow-up-right" | "compass" | "library" | "motion" | "prompt" | "folder" | "layout" | "image"; size?: number }) {
  const d: Record<string, React.ReactNode> = {
    "arrow-left": <path d="M15 6l-6 6 6 6" />,
    "arrow-right": <path d="M9 6l6 6-6 6" />,
    "arrow-up-right": <path d="M7 17L17 7M8 7h9v9" />,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
    copy: <><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6a2 2 0 012-2h9" /></>,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
    library: <><rect x="4" y="4" width="5" height="16" rx="1.2" /><rect x="11" y="4" width="4" height="16" rx="1.2" /><path d="M17.5 5.5l3 .8-3.6 13.4-3-.8" /></>,
    motion: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5.5 3.5-5.5 3.5z" /></>,
    prompt: <><path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H11l-5 4v-4h-.5A1.5 1.5 0 014 14.5z" /><path d="M8.5 8.5h7M8.5 11.5h4" /></>,
    folder: <path d="M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z" />,
    layout: <><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M3.5 9.5h17M10 9.5V20" /></>,
    image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 4 3.5 3-2.5 4.5 3.5" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  };
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {d[name]}
    </svg>
  );
}

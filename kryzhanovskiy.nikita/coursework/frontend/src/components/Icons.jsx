export function GridIcon({size = 17}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect width="7" height="7" rx="2" />
      <rect y="9" width="7" height="7" rx="2" />
      <rect x="9" width="7" height="7" rx="2" />
      <rect x="9" y="9" width="7" height="7" rx="2" />
    </svg>
  );
}

export function UserIcon({size = 16}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="8" cy="4" r="4" />
      <path d="M16 15v-1c0-3.3-2.7-6-6-6H6c-3.3 0-6 2.7-6 6v1h16Z" />
    </svg>
  );
}

export function CartIcon({size = 16}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="6" cy="14" r="2" />
      <circle cx="12" cy="14" r="2" />
      <path d="M15.7 3.6c-.3-.4-.8-.7-1.3-.7H5.3l-.5-1.7C4.6.5 4 0 3.2 0H1.6C.7 0 0 .7 0 1.6s.7 1.6 1.6 1.6h.2l1.4 6.5c.2.8.8 1.3 1.6 1.3h8c.7 0 1.3-.5 1.5-1.1l1.6-4.9c.2-.5.1-1-.2-1.4Z" />
    </svg>
  );
}

export function StarIcon({size = 14}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1L12 2Z" />
    </svg>
  );
}

export function CloseIcon({size = 18}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 5l14 14M19 5 5 19"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChevronIcon({size = 18, direction = 'right'}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{transform: direction === 'left' ? 'rotate(180deg)' : undefined}}
    >
      <path
        d="m9 5 7 7-7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PhoneIcon({size = 22}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.5 3.5h9A2.5 2.5 0 0 1 19 6v12a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18V6a2.5 2.5 0 0 1 2.5-2.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M10 18h4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MailIcon({size = 22}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m4 7 8 6 8-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PinIcon({size = 22}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <circle cx="12" cy="10" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function FlameIcon({size = 30}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16.8 3.2c.7 4.7 3.3 6.6 5.6 9.2 2.4 2.8 3.1 6.4 1.3 9.4-1.3 2.2-3.5 3.4-6.1 3.4-3.3 0-5.9-2.3-5.9-5.3 0-1.6.8-2.8 1.7-3.7.2 1.8 1.3 2.9 2.7 3.2-.3-5 1.1-8.2 3.6-10.8-3.3.7-6.8 4-7.1 9.9-.7-1.2-1.1-2.7-1.1-4.4 0-1.9.7-3.8 2.2-5.5 1.8-2 3.2-3.6 3.1-5.4Z"
        fill="#FF2E93"
      />
    </svg>
  );
}

export function SparklesIcon({size = 30}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M18.7 3.3 21 10l6.7 2.3-6.7 2.3-2.3 6.7-2.3-6.7L9.7 12.3 16.4 10l2.3-6.7Z"
        fill="#20C997"
      />
      <path
        d="m8.2 19.5 1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4L3.6 24l3.4-1.2 1.2-3.4Z"
        fill="#7B61FF"
      />
    </svg>
  );
}

export function RocketIcon({size = 38}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M29.7 5.3c-6.4.3-11.2 2.6-14.4 6L12.7 14l-4.2-1.2L5 16.4l5.1 3.2c.5 2 1.7 3.8 3.3 5.4 1.6 1.6 3.4 2.8 5.4 3.3l3.2 5.1 3.6-3.5-1.2-4.2 2.7-2.6c3.4-3.2 5.7-8 6-14.4.1-1.9-1.5-3.5-3.4-3.4Z"
        fill="#FF2E93"
      />
      <circle cx="25.4" cy="14.6" r="3.1" fill="#fff" />
    </svg>
  );
}

export function RefundIcon({size = 38}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20 7.5c7 0 12.5 5.6 12.5 12.5S26.9 32.5 20 32.5c-4.8 0-9-2.7-11.1-6.7"
        stroke="#115EFB"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M7 8v8.5h8.5"
        stroke="#115EFB"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.2 14.5h5.6v11h2.8"
        stroke="#115EFB"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShieldIcon({size = 38}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20 5 8 9.5v7.8c0 7.5 4.8 14.4 12 17.7 7.2-3.3 12-10.2 12-17.7V9.5L20 5Z"
        fill="#20C997"
      />
      <path
        d="m14.3 19 3.5 3.5 7-7"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

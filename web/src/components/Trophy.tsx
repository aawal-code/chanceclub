export function Trophy({ size = 48 }: { size?: number }) {
  return (
    <svg className="trophy" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M14 6h20v12a10 10 0 0 1-20 0V6Z" fill="currentColor" opacity=".18" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M14 10H7v4a7 7 0 0 0 7 7M34 10h7v4a7 7 0 0 1-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 28v7M16 42h16M18 35h12v7H18z" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 11l1.9 3.8 4.1.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.1-.6L24 11Z" fill="currentColor" />
    </svg>
  );
}

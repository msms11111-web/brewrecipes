/** قطرة بداخلها حبة بن: الشق المنحني هو خط الحبة ومسار الماء معًا */
export default function QatraMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 2C15 10.5 6.5 16.4 6.5 25.2A13.5 13.5 0 0 0 20 38.5 13.5 13.5 0 0 0 33.5 25.2C33.5 16.4 25 10.5 20 2Z" fill="currentColor" />
      <path d="M22 9.5C16.5 16.5 25 21 20.5 27.2 18.6 29.8 18 32 18.8 35" fill="none" stroke="var(--mark-cut, #fff)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

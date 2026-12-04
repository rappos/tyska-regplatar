import type { LicensePlate } from '../types/plate';
import { formatPlateSuffix } from '../utils/plateSearch';

interface MiniPlateBadgeProps {
  code: string;
}

/**
 * Miniature German license plate badge for result rows.
 * Strict 0px border-radius, 2px solid #111111 border, #003399 Euroband left strip.
 */
export function MiniPlateBadge({ code }: MiniPlateBadgeProps) {
  return (
    <span
      className="inline-flex items-stretch border-2 border-[#111111] bg-white shrink-0 h-8 rounded-none select-none"
      aria-hidden="true"
    >
      <span className="w-[7px] bg-[#003399] shrink-0" />
      <span className="px-2 flex items-center justify-center font-plate text-[14px] leading-4 tracking-[0.8px] font-bold text-[#111111] uppercase min-w-[46px] sm:min-w-[50px]">
        {code}
      </span>
    </span>
  );
}

interface RealisticPlateGraphicProps {
  plate: LicensePlate;
}

/**
 * 12-star EU circle SVG inside the #003399 Euroband.
 */
function EuStarsSvg() {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 30 - 90) * (Math.PI / 180);
    const cx = 12 + 7.5 * Math.cos(angle);
    const cy = 12 + 7.5 * Math.sin(angle);
    return { cx, cy, key: i };
  });

  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[20px] h-[20px] sm:w-[22px] sm:h-[22px]"
      aria-hidden="true"
    >
      {stars.map((s) => (
        <circle key={s.key} cx={s.cx} cy={s.cy} r="1.15" fill="#FFCC00" />
      ))}
    </svg>
  );
}

/**
 * Circular German inspection (HU) & state registration seal (Zulassungsplakette) graphic.
 */
function RegistrationSealSvg({ isSpecial }: { isSpecial: boolean }) {
  return (
    <svg
      viewBox="0 0 24 44"
      className="w-[18px] h-[34px] sm:w-[22px] sm:h-[42px] shrink-0"
      aria-hidden="true"
    >
      {/* Upper HU / TÜV inspection sticker placeholder */}
      <circle
        cx="12"
        cy="10"
        r="6.5"
        fill="#F3F4F5"
        stroke="#9CA3AF"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="10" r="2.2" fill="#6B7280" />
      {/* Lower Zulassungsplakette (registration seal) */}
      <circle
        cx="12"
        cy="31"
        r="9"
        fill="#FFFFFF"
        stroke={isSpecial ? '#003399' : '#6B7280'}
        strokeWidth="1.4"
      />
      <circle
        cx="12"
        cy="31"
        r="6"
        fill="none"
        stroke={isSpecial ? '#003399' : '#D1D5DB'}
        strokeWidth="1"
        strokeDasharray="2 1.5"
      />
      <circle cx="12" cy="31" r="2.3" fill={isSpecial ? '#003399' : '#111111'} />
    </svg>
  );
}

/**
 * Large, realistic inline German license plate graphic (DIN-inspired).
 */
export function RealisticPlateGraphic({ plate }: RealisticPlateGraphicProps) {
  const suffix = formatPlateSuffix(plate);

  return (
    <div
      className="inline-flex items-stretch border-2 border-[#111111] bg-white h-[56px] sm:h-[66px] rounded-none select-none max-w-full overflow-hidden"
      role="img"
      aria-label={`Tysk registreringsskylt med kod ${plate.code} ${suffix}`}
    >
      {/* Left Euroband: #003399 with EU stars and white "D" */}
      <div className="w-[28px] sm:w-[32px] bg-[#003399] text-white flex flex-col items-center justify-between py-1.5 shrink-0">
        <EuStarsSvg />
        <span className="font-label text-[12px] sm:text-[13px] font-bold leading-none tracking-[0.2px]">
          D
        </span>
      </div>

      {/* Main white stamped plate face */}
      <div className="px-3 sm:px-4 flex items-center gap-2 sm:gap-3 min-w-0">
        <span className="font-plate text-[24px] sm:text-[32px] leading-none tracking-[1.5px] sm:tracking-[2px] font-bold text-[#111111] uppercase">
          {plate.code}
        </span>

        <RegistrationSealSvg isSpecial={plate.isSpecial} />

        <span className="font-plate text-[24px] sm:text-[32px] leading-none tracking-[1.5px] sm:tracking-[2px] font-bold text-[#111111] uppercase whitespace-nowrap">
          {suffix}
        </span>
      </div>
    </div>
  );
}

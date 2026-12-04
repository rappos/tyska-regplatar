import type { LicensePlate } from '../types/plate';
import { buildGoogleMapsUrl } from '../utils/plateSearch';
import { MiniPlateBadge, RealisticPlateGraphic } from './PlatePreview';

interface PlateRowProps {
  plate: LicensePlate;
  isExpanded: boolean;
  isHighlighted?: boolean;
  anchorLetter?: string;
  onToggle: (plate: LicensePlate) => void;
}

export function PlateRow({
  plate,
  isExpanded,
  isHighlighted = false,
  anchorLetter,
  onToggle,
}: PlateRowProps) {
  const mapUrl = buildGoogleMapsUrl(plate);
  const stateDisplay = plate.state === 'Federal' ? 'Federal (Specialskylt)' : plate.state;

  return (
    <li
      id={anchorLetter ? `letter-anchor-${anchorLetter}` : undefined}
      data-row-code={plate.code}
      className={anchorLetter ? 'scroll-mt-[64px]' : undefined}
    >
      <button
        type="button"
        onClick={() => onToggle(plate)}
        aria-expanded={isExpanded}
        className={`w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 sm:gap-4 text-left rounded-none transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-[#003399] focus-visible:outline-offset-[-2px] cursor-pointer ${
          isHighlighted
            ? 'bg-[#EFF0FF]'
            : isExpanded
              ? 'bg-[#F8F9FA]'
              : 'bg-white hover:bg-[#F8F9FA]'
        }`}
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <MiniPlateBadge code={plate.code} />
          <div className="flex flex-col min-w-0">
            <span className="font-title text-[15px] leading-5 font-semibold text-[#111111] truncate">
              {plate.city}
            </span>
            <span className="font-body text-[13px] leading-[18px] text-[#6B7280] truncate">
              {plate.origin} · {plate.type}
            </span>
          </div>
        </div>
        <span className="font-body text-[13px] leading-[18px] text-[#6B7280] shrink-0 text-right max-w-[125px] sm:max-w-none truncate">
          {plate.state}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-[#D1D5DB] bg-[#F8F9FA] px-4 py-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <RealisticPlateGraphic plate={plate} />
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center min-h-[40px] font-label text-[13px] leading-4 tracking-[0.2px] font-semibold text-[#003399] underline underline-offset-4 hover:text-[#00164E] focus-visible:outline-2 focus-visible:outline-[#003399] whitespace-nowrap"
            >
              Visa på karta ↗
            </a>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#D1D5DB] pt-4">
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280]">
                Förkortningens betydelse
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111]">
                {plate.origin}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280]">
                Typ
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111]">
                {plate.type}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280]">
                Förbundsland
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111]">
                {stateDisplay}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </li>
  );
}

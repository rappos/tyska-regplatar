import { ArrowUpRight, MapPin } from 'lucide-react';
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
  const stateDisplay = plate.state === 'Federal' ? 'Federal (Specialregplåt)' : plate.state;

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
        className={`w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 sm:gap-4 text-left rounded-none transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-[-2px] cursor-pointer ${
          isHighlighted
            ? 'bg-[#EFF0FF] dark:bg-[#1A2948]'
            : isExpanded
              ? 'bg-[#F8F9FA] dark:bg-[#1C222B]'
              : 'bg-white dark:bg-[#161B22] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
        }`}
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <MiniPlateBadge code={plate.code} />
          <div className="flex flex-col min-w-0">
            <span className="font-title text-[15px] leading-5 font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
              {plate.city}
            </span>
            <span className="font-body text-[13px] leading-[18px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
              {plate.origin} · {plate.type}
            </span>
          </div>
        </div>
        <span className="font-body text-[13px] leading-[18px] text-[#6B7280] dark:text-[#9CA3AF] shrink-0 text-right max-w-[125px] sm:max-w-none truncate">
          {plate.state}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-[#D1D5DB] dark:border-[#2D3542] bg-[#F8F9FA] dark:bg-[#1C222B] px-4 py-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <RealisticPlateGraphic plate={plate} />
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-[#003399] hover:bg-[#002266] active:bg-[#00164E] text-white border border-[#003399] dark:border-[#6B9EFF] rounded-none font-label text-[13px] leading-4 tracking-[0.2px] font-semibold transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Visa på karta</span>
              <ArrowUpRight className="w-4 h-4 shrink-0 opacity-85" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#D1D5DB] dark:border-[#2D3542] pt-4">
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                Förkortningens betydelse
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111] dark:text-[#F3F4F6]">
                {plate.origin}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                Typ
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111] dark:text-[#F3F4F6]">
                {plate.type}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                Förbundsland
              </dt>
              <dd className="font-body text-[13px] leading-[18px] text-[#111111] dark:text-[#F3F4F6]">
                {stateDisplay}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </li>
  );
}

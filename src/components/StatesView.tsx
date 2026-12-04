import { useState } from 'react';
import type { LicensePlate } from '../types/plate';
import type { StateGroup } from '../utils/plateSearch';
import { PlateRow } from './PlateRow';

interface StatesViewProps {
  groups: StateGroup[];
  expandedCode: string | null;
  onTogglePlate: (plate: LicensePlate) => void;
  onJumpToPlate: (plate: LicensePlate) => void;
}

export function StatesView({
  groups,
  expandedCode,
  onTogglePlate,
  onJumpToPlate,
}: StatesViewProps) {
  const [selectedState, setSelectedState] = useState<string>('ALL');

  const activeGroup =
    selectedState === 'ALL'
      ? null
      : groups.find((g) => g.state === selectedState) ?? null;

  return (
    <div className="flex flex-col gap-3">
      <nav
        aria-label="Filtrera på förbundsland"
        className="bg-white dark:bg-[#161B22] border border-[#D1D5DB] dark:border-[#2D3542] p-2 flex flex-wrap gap-1.5 rounded-none"
      >
        <button
          type="button"
          onClick={() => setSelectedState('ALL')}
          aria-pressed={selectedState === 'ALL'}
          className={`min-h-[36px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] ${
            selectedState === 'ALL'
              ? 'bg-[#003399] text-white border-[#003399] dark:border-[#6B9EFF]'
              : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border-[#D1D5DB] dark:border-[#2D3542] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
          }`}
        >
          Alla ({groups.length})
        </button>
        {groups.map((group) => {
          const isSelected = selectedState === group.state;
          return (
            <button
              key={group.state}
              type="button"
              onClick={() => setSelectedState(group.state)}
              aria-pressed={isSelected}
              className={`min-h-[36px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] ${
                isSelected
                  ? 'bg-[#003399] text-white border-[#003399] dark:border-[#6B9EFF]'
                  : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border-[#D1D5DB] dark:border-[#2D3542] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
              }`}
            >
              {group.displayLabel}{' '}
              <span
                className={`tabular-nums ${
                  isSelected ? 'text-white/80' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                ({group.plates.length})
              </span>
            </button>
          );
        })}
      </nav>

      {activeGroup ? (
        <div className="flex flex-col border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22]">
          <div className="px-4 py-3 bg-[#F8F9FA] dark:bg-[#1C222B] border-b border-[#D1D5DB] dark:border-[#2D3542] flex items-baseline justify-between gap-3">
            <h2 className="font-title text-[15px] leading-5 font-semibold text-[#111111] dark:text-[#F3F4F6]">
              {activeGroup.displayLabel}
            </h2>
            <span className="font-label text-[12px] leading-4 font-semibold text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              {activeGroup.plates.length} regplåtar
            </span>
          </div>
          <ul className="divide-y divide-[#D1D5DB] dark:divide-[#2D3542]">
            {activeGroup.plates.map((plate) => (
              <PlateRow
                key={plate.code}
                plate={plate}
                isExpanded={expandedCode === plate.code}
                onToggle={onTogglePlate}
              />
            ))}
          </ul>
        </div>
      ) : (
        <ul className="border border-[#D1D5DB] dark:border-[#2D3542] divide-y divide-[#D1D5DB] dark:divide-[#2D3542] bg-white dark:bg-[#161B22]">
          {groups.map((group) => (
            <li key={group.state} className="p-4 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedState(group.state)}
                  className="font-title text-[15px] leading-5 font-semibold text-[#111111] dark:text-[#F3F4F6] hover:text-[#003399] dark:hover:text-[#6B9EFF] hover:underline underline-offset-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF]"
                >
                  {group.displayLabel}
                </button>
                <span className="font-label text-[12px] leading-4 font-semibold text-[#6B7280] dark:text-[#9CA3AF] tabular-nums shrink-0">
                  {group.plates.length} regplåtar
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.plates.map((plate) => (
                  <button
                    key={plate.code}
                    type="button"
                    onClick={() => onJumpToPlate(plate)}
                    className="min-h-[34px] px-2.5 py-1 border border-[#D1D5DB] dark:border-[#2D3542] bg-[#F8F9FA] dark:bg-[#0E1116] hover:border-[#003399] dark:hover:border-[#6B9EFF] hover:bg-[#EFF0FF] dark:hover:bg-[#1A2948] text-left rounded-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF]"
                  >
                    <span className="font-plate text-[12px] font-bold text-[#111111] dark:text-[#F3F4F6] uppercase">
                      {plate.code}
                    </span>
                    <span className="font-body text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
                      {' '}
                      · {plate.city}
                    </span>
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

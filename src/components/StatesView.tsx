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
      {/* State quick-filter bar */}
      <nav
        aria-label="Filtrera på förbundsland"
        className="bg-white border border-[#D1D5DB] p-2 flex flex-wrap gap-1.5 rounded-none"
      >
        <button
          type="button"
          onClick={() => setSelectedState('ALL')}
          aria-pressed={selectedState === 'ALL'}
          className={`min-h-[36px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold transition-colors duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] ${
            selectedState === 'ALL'
              ? 'bg-[#003399] text-white border-[#003399]'
              : 'bg-white text-[#111111] border-[#D1D5DB] hover:bg-[#F8F9FA]'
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
              className={`min-h-[36px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold transition-colors duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] ${
                isSelected
                  ? 'bg-[#003399] text-white border-[#003399]'
                  : 'bg-white text-[#111111] border-[#D1D5DB] hover:bg-[#F8F9FA]'
              }`}
            >
              {group.displayLabel}{' '}
              <span className={`tabular-nums ${isSelected ? 'text-white/80' : 'text-[#6B7280]'}`}>
                ({group.plates.length})
              </span>
            </button>
          );
        })}
      </nav>

      {/* Single selected Bundesland -> full interactive PlateRows */}
      {activeGroup ? (
        <div className="flex flex-col gap-0 border border-[#D1D5DB] bg-white">
          <div className="px-4 py-3 bg-[#F8F9FA] border-b border-[#D1D5DB] flex items-baseline justify-between gap-3">
            <h2 className="font-title text-[15px] leading-5 font-semibold text-[#111111]">
              {activeGroup.displayLabel}
            </h2>
            <span className="font-label text-[12px] leading-4 font-semibold text-[#6B7280] tabular-nums">
              {activeGroup.plates.length} koder
            </span>
          </div>
          <ul className="divide-y divide-[#D1D5DB]">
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
        /* All Bundesländer grouped cleanly */
        <ul className="border border-[#D1D5DB] divide-y divide-[#D1D5DB] bg-white">
          {groups.map((group) => (
            <li key={group.state} className="p-4 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedState(group.state)}
                  className="font-title text-[15px] leading-5 font-semibold text-[#111111] hover:text-[#003399] hover:underline underline-offset-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399]"
                >
                  {group.displayLabel}
                </button>
                <span className="font-label text-[12px] leading-4 font-semibold text-[#6B7280] tabular-nums shrink-0">
                  {group.plates.length} koder
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.plates.map((plate) => (
                  <button
                    key={plate.code}
                    type="button"
                    onClick={() => onJumpToPlate(plate)}
                    className="min-h-[34px] px-2.5 py-1 border border-[#D1D5DB] bg-[#F8F9FA] hover:border-[#003399] hover:bg-[#EFF0FF] text-left rounded-none transition-colors duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399]"
                  >
                    <span className="font-plate text-[12px] font-bold text-[#111111] uppercase">
                      {plate.code}
                    </span>
                    <span className="font-body text-[12px] text-[#6B7280]">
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

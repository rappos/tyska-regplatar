import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import type { LicensePlate } from '../types/plate';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onClear: () => void;
  suggestions: LicensePlate[];
  showDropdown: boolean;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onSelectSuggestion: (plate: LicensePlate) => void;
  onCloseDropdown: () => void;
  recentCodes: string[];
  onSelectRecent: (code: string) => void;
}

export function SearchBar({
  query,
  onQueryChange,
  onClear,
  suggestions,
  showDropdown,
  activeIndex,
  onActiveIndexChange,
  onSelectSuggestion,
  onCloseDropdown,
  recentCodes,
  onSelectRecent,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isDropdownOpen = showDropdown && query.trim().length > 0 && suggestions.length > 0;

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onCloseDropdown();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isDropdownOpen, onCloseDropdown]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (query) {
        onClear();
      } else {
        onCloseDropdown();
      }
      return;
    }

    if (!suggestions.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = activeIndex < suggestions.length - 1 ? activeIndex + 1 : 0;
      onActiveIndexChange(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = activeIndex > 0 ? activeIndex - 1 : suggestions.length - 1;
      onActiveIndexChange(prev);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = activeIndex >= 0 ? suggestions[activeIndex] : suggestions[0];
      if (chosen) {
        onSelectSuggestion(chosen);
      }
    }
  };

  const handleClearClick = () => {
    onClear();
    inputRef.current?.focus();
  };

  return (
    <section aria-label="Sök registreringsskylt" className="flex flex-col gap-3">
      <div ref={containerRef} className="relative w-full">
        <label htmlFor="plate-search" className="sr-only">
          Sök förkortning eller stad
        </label>
        <div className="relative flex items-center w-full bg-white border border-[#D1D5DB] focus-within:border-[#003399] focus-within:ring-1 focus-within:ring-[#003399] rounded-none">
          <span
            aria-hidden="true"
            className="pl-3 sm:pl-4 text-[#6B7280] flex items-center shrink-0"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={2} />
          </span>
          <input
            ref={inputRef}
            id="plate-search"
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder="Sök förkortning (t.ex. HL, M) eller stad (t.ex. Lübeck)..."
            className="w-full min-h-[48px] bg-transparent border-0 rounded-none px-3 py-3 font-body text-[14px] leading-5 text-[#111111] placeholder:text-[#6B7280] focus:ring-0 focus:outline-none"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="autocomplete-list"
            aria-expanded={isDropdownOpen}
            aria-activedescendant={
              isDropdownOpen && activeIndex >= 0 ? `ac-opt-${activeIndex}` : undefined
            }
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={handleClearClick}
              aria-label="Rensa sökning"
              className="inline-flex items-center justify-center w-12 h-12 shrink-0 text-[#6B7280] hover:text-[#111111] hover:bg-[#F3F4F5] rounded-none transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-[#003399] focus-visible:outline-offset-[-2px] cursor-pointer"
            >
              <X className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {isDropdownOpen && (
          <ul
            id="autocomplete-list"
            role="listbox"
            aria-label="Sökförslag"
            className="absolute left-0 right-0 top-full z-30 bg-white border-x border-b border-[#D1D5DB] divide-y divide-[#D1D5DB] rounded-none"
          >
            {suggestions.map((item, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <li
                  key={item.code}
                  role="option"
                  id={`ac-opt-${idx}`}
                  aria-selected={isHighlighted}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectSuggestion(item);
                  }}
                  onMouseEnter={() => onActiveIndexChange(idx)}
                  className={`min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer ${
                    isHighlighted
                      ? 'bg-[#EFF0FF] text-[#00164E]'
                      : 'bg-white text-[#111111] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-plate text-[14px] leading-4 tracking-[0.8px] font-bold min-w-[44px] shrink-0 uppercase">
                      {item.code}
                    </span>
                    <span className="font-title text-[15px] leading-5 font-semibold truncate">
                      — {item.city}
                    </span>
                  </div>
                  <span className="font-body text-[13px] leading-[18px] text-[#6B7280] shrink-0">
                    {item.state === 'Federal' ? 'Federal' : item.state}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Recent Searches */}
      {recentCodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Senaste sökningar">
          <span className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] mr-1 shrink-0">
            Senaste sökningar:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {recentCodes.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onSelectRecent(code)}
                aria-label={`Visa senaste sökning ${code}`}
                className="min-h-[36px] px-3 py-1.5 bg-white text-[#111111] border border-[#D1D5DB] rounded-none font-plate text-[13px] leading-4 font-bold tracking-[0.6px] uppercase hover:border-[#111111] hover:bg-[#F8F9FA] focus-visible:outline-2 focus-visible:outline-[#003399] cursor-pointer"
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

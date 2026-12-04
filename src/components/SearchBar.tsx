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
    <section aria-label="Sök regplåt" className="flex flex-col gap-3">
      <div ref={containerRef} className="relative w-full">
        <label htmlFor="plate-search" className="sr-only">
          Sök regplåt eller stad
        </label>
        <div className="relative flex items-center w-full bg-white dark:bg-[#161B22] border border-[#D1D5DB] dark:border-[#2D3542] focus-within:border-[#003399] dark:focus-within:border-[#6B9EFF] focus-within:ring-1 focus-within:ring-[#003399] dark:focus-within:ring-[#6B9EFF] rounded-none">
          <span
            aria-hidden="true"
            className="pl-3 sm:pl-4 text-[#6B7280] dark:text-[#9CA3AF] flex items-center shrink-0"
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
            placeholder="Sök regplåt (t.ex. HL, M) eller stad (t.ex. Lübeck)..."
            className="w-full min-h-[48px] bg-transparent border-0 rounded-none px-3 py-3 font-body text-[14px] leading-5 text-[#111111] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:ring-0 focus:outline-none"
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
              className="inline-flex items-center justify-center w-12 h-12 shrink-0 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F5] dark:hover:bg-[#222933] rounded-none transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-[-2px] cursor-pointer"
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
            className="absolute left-0 right-0 top-full z-30 bg-white dark:bg-[#161B22] border-x border-b border-[#D1D5DB] dark:border-[#2D3542] divide-y divide-[#D1D5DB] dark:divide-[#2D3542] rounded-none"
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
                      ? 'bg-[#EFF0FF] text-[#00164E] dark:bg-[#1A2948] dark:text-[#F3F4F6]'
                      : 'bg-white dark:bg-[#161B22] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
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
                  <span className="font-body text-[13px] leading-[18px] text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                    {item.state === 'Federal' ? 'Federal' : item.state}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

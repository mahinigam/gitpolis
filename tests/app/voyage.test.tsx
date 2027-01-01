import { render, screen, fireEvent, act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CityConstructionSequence } from '../../src/components/hud/CityConstructionSequence';
import { usePassport } from '../../src/app/hooks/usePassport';
import { buildCityBlueprint } from '../../src/domain/city/planning';
import { makePayload, makeRepo } from '../fixtures/github';

describe('airship crossing', () => {
  it('supports changing arrival light, cancelling and flying to the sample during a slow request', () => {
    vi.useFakeTimers();
    try {
      const props = {
        username: 'ada',
        light: 0,
        choose: vi.fn(),
        onCancel: vi.fn(),
        onLoadShowcase: vi.fn(),
      };
      const { rerender, unmount } = render(<CityConstructionSequence {...props} />);
      expect(screen.getByRole('heading')).toHaveTextContent('@ada');
      fireEvent.click(screen.getByRole('button', { name: 'Night' }));
      expect(props.choose).toHaveBeenCalledWith(3);
      act(() => vi.advanceTimersByTime(8000));
      expect(screen.getByRole('status')).toHaveTextContent('Still waiting');
      rerender(<CityConstructionSequence {...props} light={3} count={14} />);
      expect(screen.getByRole('button', { name: 'Night' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('status')).toHaveTextContent('14 public projects');
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(screen.getByRole('button', { name: 'Explore the sample city' }));
      expect(props.onCancel).toHaveBeenCalledOnce();
      expect(props.onLoadShowcase).toHaveBeenCalledOnce();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });
  it('reuses the same local index, deduplicates visits and clears the passport on city changes', () => {
    const city = buildCityBlueprint(
      makePayload({ repos: [makeRepo({ name: 'harbor' }), makeRepo({ name: 'bay' })] })
    );
    const { result, rerender } = renderHook(({ place, profile }) => usePassport(profile, place), {
      initialProps: { place: 'harbor', profile: city },
    });
    const index = result.current?.model;
    act(() => result.current?.toggle('harbor'));
    rerender({ place: 'bay', profile: city });
    rerender({ place: 'harbor', profile: city });
    expect(result.current?.model).toBe(index);
    expect(result.current?.history).toEqual(['bay', 'harbor']);
    expect(result.current?.saved).toEqual(['harbor']);
    act(() => result.current?.reset());
    expect(result.current?.history).toEqual([]);
    act(() => result.current?.toggle('bay'));
    rerender({
      place: 'quay',
      profile: buildCityBlueprint(makePayload({ repos: [makeRepo({ name: 'quay' })] })),
    });
    expect(result.current?.history).toEqual(['quay']);
    expect(result.current?.saved).toEqual([]);
  });
});

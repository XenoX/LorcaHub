import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { ProxyProvider, useProxy } from './ProxyContext';

describe('ProxyContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with empty state', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    expect(result.current.selectedCards).toEqual([]);
    expect(result.current.getTotalCards()).toBe(0);
  });

  it('should add a card to the selection', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 2 },
    ]);
    expect(result.current.isSelected('card1')).toBe(true);
    expect(result.current.getTotalCards()).toBe(2);
  });

  it('should add a card with default quantity of 1', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1');
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 1 },
    ]);
  });

  it('should increment quantity when adding existing card', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
    });

    act(() => {
      result.current.addCard('card1', 3);
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 5 },
    ]);
    expect(result.current.getTotalCards()).toBe(5);
  });

  it('should remove a card from the selection', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
      result.current.addCard('card2', 3);
    });

    act(() => {
      result.current.removeCard('card1');
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card2', quantity: 3 },
    ]);
    expect(result.current.isSelected('card1')).toBe(false);
    expect(result.current.getTotalCards()).toBe(3);
  });

  it('should update card quantity', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
    });

    act(() => {
      result.current.updateQuantity('card1', 5);
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 5 },
    ]);
    expect(result.current.getTotalCards()).toBe(5);
  });

  it('should remove card when quantity is set to 0 or less', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
    });

    act(() => {
      result.current.updateQuantity('card1', 0);
    });

    expect(result.current.selectedCards).toEqual([]);
    expect(result.current.isSelected('card1')).toBe(false);
  });

  it('should cap quantity at 99', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
    });

    act(() => {
      result.current.updateQuantity('card1', 150);
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 99 },
    ]);
  });

  it('should clear all selections', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
      result.current.addCard('card2', 3);
    });

    act(() => {
      result.current.clearAll();
    });

    expect(result.current.selectedCards).toEqual([]);
    expect(result.current.getTotalCards()).toBe(0);
  });

  it('should persist selections to localStorage', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
      result.current.addCard('card2', 3);
    });

    const stored = JSON.parse(localStorage.getItem('proxy_selectedCards') || '[]');
    expect(stored).toEqual([
      { cardId: 'card1', quantity: 2 },
      { cardId: 'card2', quantity: 3 },
    ]);
  });

  it('should load selections from localStorage on mount', () => {
    localStorage.setItem(
      'proxy_selectedCards',
      JSON.stringify([
        { cardId: 'card1', quantity: 2 },
        { cardId: 'card2', quantity: 3 },
      ])
    );

    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    expect(result.current.selectedCards).toEqual([
      { cardId: 'card1', quantity: 2 },
      { cardId: 'card2', quantity: 3 },
    ]);
    expect(result.current.getTotalCards()).toBe(5);
  });

  it('should calculate total cards correctly with multiple cards', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
      result.current.addCard('card2', 3);
      result.current.addCard('card3', 5);
    });

    expect(result.current.getTotalCards()).toBe(10);
  });

  it('should return correct cards list with getCards', () => {
    const { result } = renderHook(() => useProxy(), {
      wrapper: ProxyProvider,
    });

    act(() => {
      result.current.addCard('card1', 2);
      result.current.addCard('card2', 3);
    });

    const cards = result.current.getCards();
    expect(cards).toEqual([
      { cardId: 'card1', quantity: 2 },
      { cardId: 'card2', quantity: 3 },
    ]);
  });

  it('should throw error when used outside provider', () => {
    expect(() => {
      renderHook(() => useProxy());
    }).toThrow('useProxy must be used within a ProxyProvider');
  });
});

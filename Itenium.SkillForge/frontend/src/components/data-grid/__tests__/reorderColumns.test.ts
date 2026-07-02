import { describe, expect, it } from 'vitest';
import { reorderColumns } from '../reorderColumns';

describe('reorderColumns', () => {
  it('moves a column to the position of the target column', () => {
    const result = reorderColumns(['a', 'b', 'c'], 'a', 'c');

    expect(result).toEqual(['b', 'c', 'a']);
  });

  it('moves a column earlier in the order', () => {
    const result = reorderColumns(['a', 'b', 'c'], 'c', 'a');

    expect(result).toEqual(['c', 'a', 'b']);
  });

  it('returns the same order when active and over are identical', () => {
    const result = reorderColumns(['a', 'b', 'c'], 'b', 'b');

    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('returns the same order when active id is unknown', () => {
    const result = reorderColumns(['a', 'b', 'c'], 'missing', 'a');

    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('returns the same order when over id is unknown', () => {
    const result = reorderColumns(['a', 'b', 'c'], 'a', 'missing');

    expect(result).toEqual(['a', 'b', 'c']);
  });
});

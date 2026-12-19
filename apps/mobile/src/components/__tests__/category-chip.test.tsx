import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { CategoryChip } from '../desktop/category-chip';

describe('CategoryChip', () => {
  it('shows the category name with the category color on the border', async () => {
    await render(<CategoryChip name="Saúde" color="#2f9e44" />);
    const chip = screen.getByLabelText('Saúde');
    expect(screen.getByText('Saúde')).toBeTruthy();
    expect(StyleSheet.flatten(chip.props.style).borderColor).toBe('#2f9e44');
  });
});

import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { FavoriteProvider, FavoriteContext } from '../../FavoriteContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const renderWithCtx = (ui) => render(<FavoriteProvider>{ui}</FavoriteProvider>);

test('loads favorites from storage on mount', async () => {
  AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(['44011']));
  let current;
  renderWithCtx(<FavoriteContext.Consumer>{(ctx) => (current = ctx, null)}</FavoriteContext.Consumer>);
 await waitFor(() => {
    expect(current.favorites).toEqual(['44011']);
  });
});

test('toggleFavorite persists add/remove', async () => {
  AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify([]));
  let api;
  renderWithCtx(<FavoriteContext.Consumer>{(ctx) => (api = ctx, null)}</FavoriteContext.Consumer>);
    await waitFor(() => {
    expect(api).toBeTruthy();
  });

  await act(async () => { api.toggleFavorite('12345'); });
  await waitFor(() => {
    expect(api.favorites).toEqual(['12345']);
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith('favorites', JSON.stringify(['12345']));
  });

  await act(async () => { api.toggleFavorite('12345'); });
  await waitFor(() => {
    expect(api.favorites).toEqual([]);
    expect(AsyncStorage.setItem).toHaveBeenLastCalledWith('favorites', JSON.stringify([]));
  });
});

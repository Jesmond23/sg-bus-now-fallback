import { handleWebViewMessage } from '../webviewHandlers';

test('labelClick navigates with correct stop payload', () => {
  const nav = { navigate: jest.fn() };
  const e = { nativeEvent: { data: JSON.stringify({ type:'labelClick', code:'44011', desc:'Opp ABC', lat:1.3, lng:103.8 }) } };
  handleWebViewMessage(e, nav);
  expect(nav.navigate).toHaveBeenCalledWith('BusStopDetails', {
    stop: { BusStopCode:'44011', Description:'Opp ABC', Latitude:1.3, Longitude:103.8 }
  });
});

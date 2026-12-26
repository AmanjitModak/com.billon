import { StyleSheet, Dimensions } from 'react-native';
const { height, width } = Dimensions.get('window');
import config from '../config.json';

export const home = StyleSheet.create({
  webView: {
    flex: 1,
  },
  loadingView: {
    height: height,
    width: width,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: config.colorCode,
  },
  loadingImage: {
    height: '100%',
    width: '100%',
    marginBottom: 100,
  },
});

export const noInternet = StyleSheet.create({
  noConnectionView: {
    height: height,
    width: width,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  noConnectionImage: {
    height: 280,
    width: 380,
  },
  noConnectionText: {
    fontSize: 24,
  },
});

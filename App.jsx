import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PlayInstallReferrer } from 'react-native-play-install-referrer';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import NetInfo from '@react-native-community/netinfo';
import { home, noInternet } from './controller/Style';
import { useEffect, useRef, useState } from 'react';
import WebView from 'react-native-webview';
import {
  getMessaging,
  onMessage,
  subscribeToTopic,
} from '@react-native-firebase/messaging';
import {
  handleContacts,
  handleMail,
  handleNotification,
  handleOtp,
  handleSim,
  handleUpdate,
} from './controller/Action';
import {
  BackHandler,
  Image,
  View,
  Linking,
  Text,
  ToastAndroid,
  NativeModules,
} from 'react-native';
import config from './config.json';

export default function App() {
  const webViewRef = useRef(null);
  const backTimeout = useRef(null);
  const [webviewurl, setWebviewurl] = useState(config.domain);
  const [isConnected, setIsConnected] = useState(true);
  const [currentUrl, setCurrentUrl] = useState('');
  const [canGoBack, setCanGoBack] = useState(false);
  const [backPressCount, setBackPressCount] = useState(0);

  const isHomeScreen = () => {
    const validUrls = [config.domain, config.domain + 'home'];
    return validUrls.includes(currentUrl);
  };

  const handleExternalLink = request => {
    const { url } = request;

    if (url.startsWith('http://') || url.startsWith('https://')) return true;
    Linking.openURL(url).catch(err => console.log(err));

    return false;
  };

  const handleCommunicate = async e => {
    try {
      const { event, data } = JSON.parse(e.nativeEvent.data);

      switch (event) {
        case 'subscribeFcm':
          await subscribeToTopic(getMessaging(), data);
          return;

        case 'notification':
          return handleNotification(webViewRef);

        case 'contacts':
          return handleContacts(webViewRef);

        case 'appUpdate':
          return handleUpdate(webViewRef);

        case 'detectSim':
          return handleSim(webViewRef);

        case 'detectMail':
          return handleMail(webViewRef);

        case 'detectOtp':
          return handleOtp(webViewRef);

        default:
          return console.log('Unknown event', event);
      }
    } catch (error) {
      console.log('handleCommunicate', error);
    }
  };

  useEffect(() => {
    GoogleSignin.configure({ webClientId: config.webClientId });

    PlayInstallReferrer.getInstallReferrerInfo((installReferrerInfo, error) => {
      if (error) return;

      const referCode = installReferrerInfo?.installReferrer;

      if (referCode) {
        setWebviewurl(config.domain + encodeURIComponent(referCode));
      }
    });

    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (isHomeScreen()) {
        if (backPressCount === 0) {
          ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);

          setBackPressCount(1);

          clearTimeout(backTimeout.current);

          backTimeout.current = setTimeout(() => {
            setBackPressCount(0);
          }, 2500);

          return true;
        }

        BackHandler.exitApp();
        return true;
      }

      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }

      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress,
    );

    return () => {
      backHandler.remove();
      clearTimeout(backTimeout.current);
    };
  }, [backPressCount, canGoBack, currentUrl]);

  useEffect(() => {
    const unsubscribe = onMessage(getMessaging(), async remoteMessage => {
      const title =
        remoteMessage.notification?.title ||
        remoteMessage.data?.title ||
        config.defaultPush.title;

      const body =
        remoteMessage.notification?.body ||
        remoteMessage.data?.body ||
        config.defaultPush.body;

      try {
        await NativeModules.ForegroundNotification.show(title, body);
      } catch (error) {
        console.log('Foreground notification error:', error);
      }
    });

    return unsubscribe;
  }, []);

  return isConnected ? (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} backgroundColor={config.colorCode}>
        <WebView
          ref={webViewRef}
          style={home.webView}
          source={{ uri: webviewurl }}
          startInLoadingState
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={handleExternalLink}
          onMessage={handleCommunicate}
          userAgent="Mozilla/5.0 (Linux; Android 11; Pixel 5 Build/RQ3A.210705.001) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Mobile Safari/537.36"
          onNavigationStateChange={nav => {
            setCurrentUrl(nav.url);
            setCanGoBack(nav.canGoBack);
          }}
          // Zoom Disable
          scalesPageToFit={false}
          setBuiltInZoomControls={false}
          setDisplayZoomControls={false}
          // Zoom Disable
          //
          // Best Practices
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          // Best Practices
          renderLoading={() => (
            <View style={home.loadingView}>
              <Image
                style={home.loadingImage}
                source={require('./assets/brand.png')}
                resizeMode="contain"
              />
            </View>
          )}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  ) : (
    <NoInternet />
  );
}

export function NoInternet() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} backgroundColor={config.colorCode}>
        <View style={noInternet.noConnectionView}>
          <Image
            style={noInternet.noConnectionImage}
            source={require('./assets/noInternet.jpg')}
          />
          <Text style={noInternet.noConnectionText}>
            No Internet Connection
          </Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

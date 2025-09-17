import { View, Text, StyleSheet, TouchableOpacity, Share, Alert, ScrollView, Image} from 'react-native';
import { Ionicons, Feather, FontAwesome5 } from '@expo/vector-icons';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useNavigation } from '@react-navigation/native';

import {Switch} from 'react-native';
import {useTheme} from './ThemeContext';

const supportIcon = require('./assets/icons/support.png');
const supportIconDark = require('./assets/icons/support-modified.png');

const heartIcon = require('./assets/icons/hearts.png');
const heartIconDark = require('./assets/icons/hearts-modified.png');

const coffeeIcon = require('./assets/icons/coffee.png');
const coffeeIconDark = require('./assets/icons/coffee-modified.png');

export default function MoreScreen() {
  const { mode, isDark, setThemeMode } = useTheme();

   const rowBorderColor = isDark ? '#333' : '#ccc';
  const cardColor      = isDark ? '#000' : '#fff';
  const borderColor    = isDark ? '#333' : '#ccc';
  const rowTextColor   = isDark ? '#ddd' : '#000';
  const iconBgColor    = isDark ? '#3b2c2e' : '#fff';
  const backgroundColor = isDark ? 'black' : 'white';
  const textColor       = isDark ? 'white' : 'black';

  const icons = {
    heart:   isDark ? require('./assets/icons/hearts-modified.png') : require('./assets/icons/hearts.png'),
    coffee:  isDark ? require('./assets/icons/coffee-modified.png') : require('./assets/icons/coffee.png'),
    support: isDark ? require('./assets/icons/support-modified.png') : require('./assets/icons/support.png'),
  };

  const navigation = useNavigation(); 


  const handleShare = async()=>{
    try{
      await Share.share({
        message:'Check out this new SG Transport App',
      });
    }catch(error){
      Alert.alert('Error', 'Could not share the app');
    }
  };

  return (
<SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
<ScrollView contentContainerStyle={[styles.container, { backgroundColor }]}>
      {/*Header*/}
      <View style={styles.header}>
       <TouchableOpacity onPress={() => navigation.navigate('Home')}>
  <Ionicons name="arrow-back" size={24} color = { textColor } />
</TouchableOpacity>

      </View>

      {/* Donation/Support Section */}
<View style={[styles.section, { backgroundColor: cardColor }]}>
        <Text style={[styles.sectionTitle,  { color : textColor }]}>Enjoy ad-free experience and support our development</Text>
  <View style={styles.invertedTriangle}>
  {/* Top Row (2 items) */}
  <View style={styles.topRow}>
    <TouchableOpacity style={styles.item} onPress={() => Alert.alert("Thank you!", "You tapped Say Thanks!")}>
   <Image source={icons.heart} style={styles.icon} />
      <Text style={[styles.label, { color : textColor }]}>Say Thanks</Text>
      <Text style={[styles.price,  { color : textColor } ]}>$2.99</Text>
    </TouchableOpacity>

    <TouchableOpacity style={styles.item} onPress={() => Alert.alert("Thank you!", "You tapped Buy a Coffee!")}>
      <Image source={icons.coffee} style={styles.icon} />
      <Text style={[styles.label,  { color : textColor }]}>Buy a Coffee</Text>
      <Text style={[styles.price,  { color : textColor }]}>$4.99</Text>
    </TouchableOpacity>
  </View>

  {/* Bottom Single Item */}
  <TouchableOpacity style={styles.item} onPress={() => Alert.alert("Thank you!", "You tapped Support App!")}>
<Image source={icons.support} style={styles.icon} />
    <Text style={[styles.label, { color : textColor }]}>Support App</Text>
    <Text style={[styles.price,  { color : textColor }]}>$7.99</Text>
  </TouchableOpacity>
</View>

      </View>

      {/* Actions Section */}
      <View style={styles.section}>
       <Text style={{ color: textColor }}>Dark Mode</Text>
      <Switch value={isDark} onValueChange={(v) => setThemeMode(v ? 'dark' : 'light')}  />
      <TouchableOpacity style={[styles.row, { borderColor: rowBorderColor }]}>
  <Text style={[styles.rowText, { color: rowTextColor }]}>Privacy Policy</Text>
</TouchableOpacity>

<TouchableOpacity style={[styles.row, { borderColor: rowBorderColor }]}>
  <Text style={[styles.rowText, { color: rowTextColor }]}>Credits</Text>
</TouchableOpacity>

<TouchableOpacity style={[styles.row, { borderColor: rowBorderColor }]}>
  <Text style={[styles.rowText, { color: rowTextColor }]}>Leave a feedback</Text>
  <Feather name="message-square" size={20} color={rowTextColor} />
</TouchableOpacity>

<TouchableOpacity style={[styles.row, { borderColor: rowBorderColor }]}>
  <Text style={[styles.rowText, { color: rowTextColor }]}>Rate the App</Text>
  <Ionicons name="star-outline" size={20} color={rowTextColor} />
</TouchableOpacity>

<TouchableOpacity style={[styles.row, { borderColor: rowBorderColor }]} onPress={handleShare}>
  <Text style={[styles.rowText, { color: rowTextColor }]}>Share the app</Text>
  <Ionicons name="share-social-outline" size={20} color={rowTextColor} />
</TouchableOpacity>

      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
   safeArea: {
    flex: 1,

  },
  container: {
    padding: 16,

  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  section: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    borderColor: '#999'
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center'
  },
invertedTriangle: {
  alignItems: 'center',
  gap: 12,
},

topRow: {
  flexDirection: 'row',
  justifyContent: 'center',
  gap: 16,
},

item: {
  alignItems: 'center',
  padding: 10,
  borderWidth: 1,
  borderRadius: 10,
  borderColor: '#ddd',
  width: 120, // 💡 adjust as needed
  marginHorizontal: 4,
},


  icon: {
    width: 40,
    height: 40,
    marginBottom: 8,
    resizeMode: 'contain',
  },
  label: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  price: {
    fontSize: 12,
    color: 'gray',
    marginTop: 2,
  },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderColor: '#ccc',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  rowText: {
    fontSize: 16
  },
});
